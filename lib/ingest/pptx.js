// Job: Turn a .pptx file's bytes into slide text boxes and notes, with a tag scan instead of an XML parser.
import { inflateEntry, readZip } from './zip.js';

const MAX_ENTRY = 8 * 1024 * 1024;
const MAX_TOTAL = 64 * 1024 * 1024;
const TEXT = new TextDecoder('utf-8');
const ENTITY = /&(amp|lt|gt|quot|apos|#(\d+)|#x([0-9a-fA-F]+));/g;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const BODY = /<(p|a):txBody\b[^>]*>([\s\S]*?)<\/\1:txBody>/g;
const PARAGRAPH = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
const RUN = /<a:t\b[^>]*>([\s\S]*?)<\/a:t>|<a:br\b[^>]*>/g;

/** Decode the five XML entities and numeric references. Nothing else is interpreted. */
export function decodeEntities(text) {
  return text.replace(ENTITY, (whole, name, dec, hex) => {
    if (name in NAMED) return NAMED[name];
    const code = dec !== undefined ? Number(dec) : parseInt(hex, 16);
    return code >= 32 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : whole;
  });
}

/** The text boxes of one slide or notes XML, in document order. Each box is its paragraphs joined by a newline. */
export function boxesOf(xml) {
  const boxes = [];
  const cleaned = xml.replace(/<a:p\b[^>]*\/>/g, '');
  for (const body of cleaned.matchAll(BODY)) {
    const lines = [];
    for (const paragraph of body[2].matchAll(PARAGRAPH)) {
      let line = '';
      for (const run of paragraph[1].matchAll(RUN)) line += run[1] === undefined ? '\n' : decodeEntities(run[1]);
      lines.push(line);
    }
    const text = lines.join('\n').trim();
    if (text) boxes.push(text);
  }
  return boxes;
}

const isNumberOnly = (text) => /^\d+$/.test(text.trim());
const numberOf = (name, pattern) => {
  const m = pattern.exec(name);
  return m ? Number(m[1]) : null;
};

/**
 * Read a .pptx. Never throws.
 * @param {Uint8Array} bytes
 * @param {{maxBytes?: number, maxSlides?: number}} [options]
 * @returns {Promise<{ok: true, slides: Array<{n: number, boxes: string[], notes: string}>} | {ok: false, code: string}>}
 */
export async function readPptx(bytes, { maxBytes = 20 * 1024 * 1024, maxSlides = 200 } = {}) {
  try {
    if (!(bytes instanceof Uint8Array)) return { ok: false, code: 'NOT_ZIP' };
    if (bytes.length > maxBytes) return { ok: false, code: 'TOO_BIG' };
    const zip = readZip(bytes);
    if (!zip.ok) return zip;
    const slideNames = [];
    for (const name of zip.entries.keys()) {
      const n = numberOf(name, /^ppt\/slides\/slide(\d+)\.xml$/);
      if (n !== null) slideNames.push({ n, name });
    }
    if (slideNames.length === 0) return { ok: false, code: 'NOT_PPTX' };
    if (slideNames.length > maxSlides) return { ok: false, code: 'TOO_MANY_SLIDES' };
    slideNames.sort((a, b) => a.n - b.n);
    let budget = MAX_TOTAL;
    const read = async (name) => {
      const entry = zip.entries.get(name);
      if (!entry) return { ok: true, text: null };
      const result = await inflateEntry(bytes, entry, Math.min(MAX_ENTRY, budget));
      if (!result.ok) return result;
      budget -= result.data.length;
      return { ok: true, text: TEXT.decode(result.data) };
    };
    const slides = [];
    for (const { n, name } of slideNames) {
      const slide = await read(name);
      if (!slide.ok) return slide;
      const boxes = boxesOf(slide.text).filter((box) => !isNumberOnly(box));
      let notesName = `ppt/notesSlides/notesSlide${n}.xml`;
      const rels = await read(`ppt/slides/_rels/slide${n}.xml.rels`);
      if (!rels.ok) return rels;
      if (rels.text) {
        for (const rel of rels.text.matchAll(/<Relationship\b[^>]*>/g)) {
          const type = /\bType="([^"]*)"/.exec(rel[0]);
          const target = /\bTarget="([^"]*)"/.exec(rel[0]);
          const file = target ? /notesSlides\/(notesSlide\d+\.xml)$/.exec(target[1]) : null;
          if (type && type[1].endsWith('/notesSlide') && file) notesName = `ppt/notesSlides/${file[1]}`;
        }
      }
      const notesXml = await read(notesName);
      if (!notesXml.ok) return notesXml;
      const notes = notesXml.text ? boxesOf(notesXml.text).filter((box) => !isNumberOnly(box)).join('\n') : '';
      slides.push({ n, boxes, notes });
    }
    return { ok: true, slides };
  } catch {
    return { ok: false, code: 'CORRUPT' };
  }
}

/**
 * One raw paragraph per kept box, then one for the notes, in slide order.
 * @returns {Array<{text: string, origin: string, kind: 'text'}>}
 */
export function slidesToParagraphs(slides) {
  const out = [];
  for (const slide of slides) {
    for (const box of slide.boxes) out.push({ text: box, origin: `slide:${slide.n}`, kind: 'text' });
    if (slide.notes) out.push({ text: slide.notes, origin: `slide:${slide.n}`, kind: 'text' });
  }
  return out;
}
