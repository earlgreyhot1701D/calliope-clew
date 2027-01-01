// Job: Split a pasted or .md draft into paragraphs on blank lines and headings, with the 100,000 character cap.
import { chars, LIMITS } from '../../contract/limits.js';

const HEADING = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;

/**
 * @param {string} input
 * @param {{max?: number}} [options]
 * @returns {{ok: true, paragraphs: Array<{text: string, origin: 'draft', kind: 'text' | 'heading'}>} | {ok: false, code: string}}
 */
export function readDraft(input, { max = LIMITS.sourceText } = {}) {
  if (typeof input !== 'string') return { ok: false, code: 'EMPTY' };
  if (input.length > max * 2 || chars(input) > max) return { ok: false, code: 'TOO_LONG' };
  const lines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const paragraphs = [];
  let current = [];
  const flush = () => {
    const text = current.join('\n').trim();
    if (text) paragraphs.push({ text, origin: 'draft', kind: 'text' });
    current = [];
  };
  for (const line of lines) {
    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      const text = heading[1].trim();
      if (text) paragraphs.push({ text, origin: 'draft', kind: 'heading' });
    } else if (line.trim() === '') {
      flush();
    } else {
      current.push(line.trimEnd());
    }
  }
  flush();
  if (paragraphs.length === 0) return { ok: false, code: 'EMPTY' };
  return { ok: true, paragraphs };
}
