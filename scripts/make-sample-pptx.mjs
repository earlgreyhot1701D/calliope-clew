// Job: Build the invented sample deck and the number-only ugly deck as minimal .pptx files, byte for byte the same every run.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';

const root = resolve(import.meta.dirname, '..');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

const box = (id, lines) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/>` +
  lines.map((line) => `<a:p><a:r><a:t>${esc(line)}</a:t></a:r></a:p>`).join('') +
  `</p:txBody></p:sp>`;
const slideXml = (boxes) =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld ${NS}><p:cSld><p:spTree>${boxes.map((lines, i) => box(i + 2, lines)).join('')}</p:spTree></p:cSld></p:sld>`;
const notesXml = (lines, number) =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:notes ${NS}><p:cSld><p:spTree>${box(2, lines)}${box(3, [String(number)])}</p:spTree></p:cSld></p:notes>`;
const rels = (items) =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items
    .map(([id, type, target]) => `<Relationship Id="${id}" Type="${REL}/${type}" Target="${target}"/>`)
    .join('')}</Relationships>`;

/** slides: [{boxes: string[][], notes?: string[]}] where each box is a list of lines. */
function buildDeck(slides) {
  const files = [];
  files.push(['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/></Types>`]);
  files.push(['_rels/.rels', rels([['rId1', 'officeDocument', 'ppt/presentation.xml']])]);
  files.push(['ppt/presentation.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation ${NS}><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 1}"/>`).join('')}</p:sldIdLst></p:presentation>`]);
  files.push(['ppt/_rels/presentation.xml.rels', rels(slides.map((_, i) => [`rId${i + 1}`, 'slide', `slides/slide${i + 1}.xml`]))]);
  slides.forEach((slide, i) => {
    const n = i + 1;
    files.push([`ppt/slides/slide${n}.xml`, slideXml([...slide.boxes, [String(n)]])]);
    if (slide.notes) {
      files.push([`ppt/slides/_rels/slide${n}.xml.rels`, rels([['rId1', 'notesSlide', `../notesSlides/notesSlide${n}.xml`]])]);
      files.push([`ppt/notesSlides/notesSlide${n}.xml`, notesXml(slide.notes, n)]);
    }
  });
  return zip(files);
}

/** A zip with fixed dates and a fixed order, so the bytes never change between runs. */
function zip(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of files) {
    const nameBytes = Buffer.from(name, 'utf8');
    const raw = Buffer.from(text, 'utf8');
    const packed = deflateRawSync(raw, { level: 9 });
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x0021, 12);
    local.writeUInt32LE(crc32(raw), 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    parts.push(local, nameBytes, packed);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt16LE(0, 12);
    entry.writeUInt16LE(0x0021, 14);
    entry.writeUInt32LE(crc32(raw), 16);
    entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt32LE(raw.length, 24);
    entry.writeUInt16LE(nameBytes.length, 28);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, nameBytes);
    offset += local.length + nameBytes.length + packed.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

const sample = buildDeck([
  { boxes: [['Try It Small First'], ['Riverside Library Staff Day']] },
  { boxes: [['Why we start small'], ['Big rollouts fail quietly', 'Small ones get fixed on Tuesday']] },
  { boxes: [['Three questions before any new tool'], ['What problem are we solving?', 'Who will use this every day?', 'How will we know it helped?']], notes: ['Pause here and let the room answer out loud before you move on.'] },
  { boxes: [['Pick one team'], ['One task, two weeks']] },
  { boxes: [['Count before and after'], ['Corrections, not opinions']] },
  { boxes: [['Decide the stop rule'], ['Write it down before you start']] },
  { boxes: [['The front desk test'], ['Let the people who answer the phone try it first']], notes: ['Tell the story about the chatbot nobody tested.'] },
  { boxes: [['Monday morning homework'], ['Watch one repeated task, once, before you suggest a change']] },
  { boxes: [['Thank you'], ['Bring an index card to the next session']] },
]);
const smallPilots = buildDeck([
  { boxes: [['Small Pilots, Big Wins'], ['A talk about trying ideas small']] },
  { boxes: [['One stop, one week'], ['Start where you can see the whole thing']] },
  { boxes: [['Count before and after'], ['A stopwatch beats an opinion']] },
  { boxes: [['Write the stop rule first'], ['Decide in advance what makes you quit']], notes: ['Tell the index card story, then hand one to everyone in the room.'] },
  { boxes: [['Ask the people who do the work'], ['The notebook by the loading door']] },
  { boxes: [['Leave room for surprises'], ['Keep a second card in your pocket']] },
  { boxes: [['Fail nicely'], ['Cheap, quick and written down']] },
  { boxes: [['One page, plain words'], ['Numbers a busy person can check']] },
  { boxes: [['Your first pilot'], ['Try it on Monday']] },
]);const ugly = buildDeck([{ boxes: [] }, { boxes: [] }, { boxes: [] }, { boxes: [], notes: ['4'] }]);
for (const [file, bytes] of [
  ['demo/riverside-sample.pptx', sample],
  ['demo/small-pilots.pptx', smallPilots],
  ['contract/fixtures/ugly/15-binary-numbers-only.pptx', ugly],
]) {
  const target = resolve(root, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes);
  console.log(`${file} ${bytes.length} bytes`);
}
// The new demo talk must be about 2,200 words (15 to 20 minutes at 130 words a minute) in 9 stories, and its deck 9 slides.
const draft = readFileSync(resolve(root, 'demo/small-pilots-draft.md'), 'utf8');
const words = draft.split(/\s+/).filter(Boolean).length;
const stories = (draft.match(/^## /gm) ?? []).length;
console.log(`demo/small-pilots-draft.md ${words} words, ${stories} stories, about ${Math.ceil(words / 130)} minutes`);
if (words < 2000 || words > 2500 || stories !== 9) {
  console.error('The small-pilots draft must be 2,000 to 2,500 words in 9 stories.');
  process.exit(1);
}
