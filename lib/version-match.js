// Job: Match a talk's segments across two versions (same title, then 50% shared words) and assemble the What changed data.
import { diffWords } from './diff.js';

export const MIN_OVERLAP = 0.5;
const fold = (title) => title.replace(/\s+/g, ' ').trim().toLowerCase();
export const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];

/** Shared words (counted as a multiset) over the word count of the longer text. */
export function overlap(a, b) {
  const wa = wordsOf(a);
  const wb = wordsOf(b);
  if (wa.length === 0 || wb.length === 0) return 0;
  const bag = new Map();
  for (const w of wb) bag.set(w, (bag.get(w) ?? 0) + 1);
  let shared = 0;
  for (const w of wa) {
    if ((bag.get(w) ?? 0) > 0) {
      bag.set(w, bag.get(w) - 1);
      shared++;
    }
  }
  return shared / Math.max(wa.length, wb.length);
}

/**
 * @param {Array<{id: string, title: string, text: string}>} older
 * @param {Array<{id: string, title: string, text: string}>} newer
 */
export function matchVersions(older, newer) {
  const usedOld = new Set();
  const usedNew = new Set();
  const pairs = [];
  newer.forEach((n, ni) => {
    const oi = older.findIndex((o, i) => !usedOld.has(i) && fold(o.title) === fold(n.title));
    if (oi >= 0) {
      usedOld.add(oi);
      usedNew.add(ni);
      pairs.push({ old: older[oi], new: n, score: 1, by: 'title', ni });
    }
  });
  const candidates = [];
  older.forEach((o, oi) => {
    if (usedOld.has(oi)) return;
    newer.forEach((n, ni) => {
      if (usedNew.has(ni)) return;
      const score = overlap(o.text, n.text);
      if (score >= MIN_OVERLAP) candidates.push({ oi, ni, score });
    });
  });
  candidates.sort((x, y) => y.score - x.score || x.oi - y.oi || x.ni - y.ni);
  for (const c of candidates) {
    if (usedOld.has(c.oi) || usedNew.has(c.ni)) continue;
    usedOld.add(c.oi);
    usedNew.add(c.ni);
    pairs.push({ old: older[c.oi], new: newer[c.ni], score: c.score, by: 'words', ni: c.ni });
  }
  pairs.sort((x, y) => x.ni - y.ni);
  return {
    pairs: pairs.map(({ ni, ...pair }) => pair),
    added: newer.filter((_, i) => !usedNew.has(i)),
    removed: older.filter((_, i) => !usedOld.has(i)),
  };
}

/** How a matched pair changed, in plain counts: whole paragraphs added and removed, and whether anything changed at all. */
export function changeSummary(pair) {
  if (pair.old.text === pair.new.text) return { same: true, addedLines: 0, removedLines: 0 };
  const before = new Set(pair.old.text.split('\n\n'));
  const after = new Set(pair.new.text.split('\n\n'));
  return {
    same: false,
    addedLines: pair.new.text.split('\n\n').filter((p) => !before.has(p)).length,
    removedLines: pair.old.text.split('\n\n').filter((p) => !after.has(p)).length,
  };
}

/**
 * What changed between a version of a talk and the one before it. Plain data, safe to send to the browser.
 * @param {object} data a valid export (the sample, or the sample plus this browser's talks)
 * @param {string} talkId
 * @param {number} [to] the version number to compare (default: the latest)
 */
export function whatChanged(data, talkId, to) {
  const talk = data.talks.find((t) => t.id === talkId);
  if (!talk) return { status: 'no-talk' };
  const versions = data.versions.filter((v) => v.talkId === talkId).sort((a, b) => a.number - b.number);
  const newer = versions.find((v) => v.number === to) ?? versions[versions.length - 1];
  const index = newer ? versions.indexOf(newer) : -1;
  if (index < 1) return { status: 'one-version', talkTitle: talk.title };
  const older = versions[index - 1];
  const segmentsOf = (v) => data.segments.filter((s) => s.versionId === v.id).map((s) => ({ id: s.id, title: s.title, text: s.text, retired: s.retired }));
  const match = matchVersions(segmentsOf(older), segmentsOf(newer));
  return {
    status: 'ok',
    talkTitle: talk.title,
    fromNumber: older.number,
    toNumber: newer.number,
    pairs: match.pairs.map((p) => ({ old: p.old, new: p.new, by: p.by, summary: changeSummary(p), diff: diffWords(p.old.text, p.new.text) })),
    added: match.added,
    removed: match.removed,
  };
}
