// Job: Check the model's reply to "build a talk" against the candidates that were sent, and fail on any violation.
import { chars } from '../contract/limits.js';

const MAX_REPLY = 1_000_000;
const WHY_MAX = 120;
const TOPIC_MAX = 60;
const GAPS_MAX = 3;
const QUOTE_WORDS = 9; // a run of 9 matching words is a quote; 8 is allowed
const FENCE = /^```[A-Za-z0-9_-]*[ \t]*\r?\n([\s\S]*?)\r?\n?```$/;

const fail = (reason) => ({ ok: false, reason });
const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const exactly = (value, keys) => Object.keys(value).length === keys.length && keys.every((k) => k in value);

/** Lower-case words, letters and digits and apostrophes only. */
export const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];

function windows(words) {
  const out = [];
  for (let i = 0; i + QUOTE_WORDS <= words.length; i++) out.push(words.slice(i, i + QUOTE_WORDS).join(' '));
  return out;
}

/**
 * @param {unknown} rawText the model's reply text
 * @param {Array<{text: string}>} candidates the candidates that were sent, in order (full text, for the quote check)
 * @param {string[]} labels the labels sent, same order as the candidates
 * @returns {{ok: true, picks: Array<{label: string, why: string}>, gaps: Array<{topic: string}>, dropped: {unknown: number, duplicate: number}, fenceStripped: boolean} | {ok: false, reason: string}}
 */
export function verifyPick(rawText, candidates, labels) {
  try {
    if (typeof rawText !== 'string' || rawText.length > MAX_REPLY) return fail('NOT_JSON');
    if (!Array.isArray(candidates) || !Array.isArray(labels) || candidates.length === 0 || candidates.length !== labels.length) return fail('BAD_SHAPE');
    let text = rawText.trim();
    let fenceStripped = false;
    const fenced = FENCE.exec(text);
    if (fenced) {
      text = fenced[1].trim();
      fenceStripped = true;
    }
    let reply;
    try {
      reply = JSON.parse(text);
    } catch {
      return fail('NOT_JSON');
    }
    if (!isPlain(reply) || !exactly(reply, ['picks', 'gaps']) || !Array.isArray(reply.picks) || !Array.isArray(reply.gaps)) return fail('BAD_SHAPE');
    for (const pick of reply.picks) {
      if (!isPlain(pick) || !exactly(pick, ['id', 'why']) || typeof pick.id !== 'string' || typeof pick.why !== 'string') return fail('BAD_SHAPE');
    }
    // PRD v0.15: a gap may be a plain string; it becomes {topic} here and gets the same checks as an object. Picks stay strict.
    for (const gap of reply.gaps) {
      if (typeof gap !== 'string' && (!isPlain(gap) || !exactly(gap, ['topic']) || typeof gap.topic !== 'string')) return fail('BAD_SHAPE');
    }
    const topics = reply.gaps.map((gap) => (typeof gap === 'string' ? gap : gap.topic).trim());
    for (const pick of reply.picks) {
      const why = pick.why.trim();
      if (why === '' || chars(why) > WHY_MAX) return fail('BAD_WHY');
    }
    if (reply.gaps.length > GAPS_MAX) return fail('BAD_GAPS');
    for (const topic of topics) {
      if (topic === '' || chars(topic) > TOPIC_MAX) return fail('BAD_GAPS');
    }
    const quoted = new Set(candidates.flatMap((c) => windows(wordsOf(c.text))));
    for (const pick of reply.picks) {
      if (windows(wordsOf(pick.why)).some((w) => quoted.has(w))) return fail('QUOTES_TEXT');
    }
    for (const topic of topics) {
      if (windows(wordsOf(topic)).some((w) => quoted.has(w))) return fail('BAD_GAPS');
    }
    const known = new Set(labels);
    const seen = new Set();
    const dropped = { unknown: 0, duplicate: 0 };
    const picks = [];
    for (const pick of reply.picks) {
      if (!known.has(pick.id)) dropped.unknown += 1;
      else if (seen.has(pick.id)) dropped.duplicate += 1;
      else {
        seen.add(pick.id);
        picks.push({ label: pick.id, why: pick.why.trim() });
      }
    }
    const gaps = topics.map((topic) => ({ topic }));
    if (picks.length === 0 && gaps.length === 0) return fail('EMPTY_REPLY');
    return { ok: true, picks, gaps, dropped, fenceStripped };
  } catch {
    return fail('BAD_SHAPE');
  }
}
