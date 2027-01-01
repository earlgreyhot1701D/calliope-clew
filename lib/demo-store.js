// Job: Keep a demo speaker's added talks in this browser only: validate, merge with the sample, save, load and clear. The one file that reads the clock or makes ids.
import { validateExportFile } from '../contract/index.js';
import { chars } from '../contract/limits.js';
import { clearCache } from './pick-cache.js';
import { textOf, byIdMap } from './segments.js';

export const STORE_KEY = 'calliope-clew-demo-v1';
const KEYS = ['talks', 'versions', 'paragraphs', 'segments', 'gigs', 'segmentRatings', 'outlines'];
// Data saved by Block 4 has no outlines list; it still loads, with an empty one.
const REQUIRED_KEYS = KEYS.filter((k) => k !== 'outlines');
const TITLE_MAX = 60;

export const emptyAdditions = () => ({ v: 1, talks: [], versions: [], paragraphs: [], segments: [], gigs: [], segmentRatings: [], outlines: [] });
export const hasAdditions = (additions) => KEYS.some((k) => additions[k].length > 0);

/** Eight random hex characters, from the browser's own generator. */
export function randomHex(bytes = globalThis.crypto) {
  const values = new Uint8Array(4);
  bytes.getRandomValues(values);
  return Array.from(values, (v) => v.toString(16).padStart(2, '0')).join('');
}

/** An id that cannot collide with the sample's ids (they are numbered, these carry an "n" and random hex). */
export const newId = (prefix, random = randomHex) => `${prefix}-n${random()}`;

/** Read what this browser saved. Bad data is reported and left where it is; it is never overwritten here. */
export function loadAdditions(storage) {
  try {
    const raw = storage.getItem(STORE_KEY);
    if (raw === null || raw === undefined) return { additions: emptyAdditions(), ignored: false };
    const parsed = JSON.parse(raw);
    const fine = parsed && typeof parsed === 'object' && parsed.v === 1 && REQUIRED_KEYS.every((k) => Array.isArray(parsed[k])) && (parsed.outlines === undefined || Array.isArray(parsed.outlines));
    if (!fine) return { additions: emptyAdditions(), ignored: true };
    return { additions: { v: 1, ...Object.fromEntries(KEYS.map((k) => [k, parsed[k] ?? []])) }, ignored: false };
  } catch {
    return { additions: emptyAdditions(), ignored: true };
  }
}

/** The sample speaker's export with this browser's additions added at the end of each list. */
export function mergeAdditions(fixture, additions) {
  return { ...fixture, ...Object.fromEntries(KEYS.map((k) => [k, [...fixture[k], ...additions[k]]])) };
}

const errorsOf = (data) => validateExportFile(data).problems.filter((p) => p.severity === 'error').map((p) => `${p.path} ${p.code}`);

/** The data every screen draws: the merged export when it is valid, else the sample alone with a plain notice. */
export function loadMerged(fixture, storage) {
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { data: fixture, added: false, notice: 'We could not read your saved talks, so we are showing the sample speaker.' };
  if (!hasAdditions(additions)) return { data: fixture, added: false, notice: null };
  const merged = mergeAdditions(fixture, additions);
  if (errorsOf(merged).length > 0) return { data: fixture, added: false, notice: 'We could not read your saved talks, so we are showing the sample speaker.' };
  return { data: merged, added: true, notice: null };
}

const fold = (title) => title.replace(/\s+/g, ' ').trim().toLowerCase();

/** The talk with this title (trimmed, case-folded), and the next version number for it. */
export function versionFor(data, title) {
  const talk = data.talks.find((t) => fold(t.title) === fold(title)) ?? null;
  const numbers = talk ? data.versions.filter((v) => v.talkId === talk.id).map((v) => v.number) : [];
  return { talk, number: numbers.length > 0 ? Math.max(...numbers) + 1 : 1 };
}

const pad = (n) => String(n).padStart(2, '0');
const stamp = (date) => date.toISOString().replace(/\.\d+Z$/, 'Z');

/**
 * Save one proposal (and any backfilled gigs) after validating the whole merged export. One write, or nothing.
 * @returns {{ok: true, additions: Record<string, any[]>, talkId: string, versionId: string, number: number} | {ok: false, code: string, problems?: string[]}}
 */
export function saveProposal({ storage, fixture, title, versionId, sourceKind, sourceText, paragraphs, drafts, gigs = [], clock = () => new Date(), random = randomHex }) {
  const clean = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim() : '';
  if (clean === '' || chars(clean) > TITLE_MAX) return { ok: false, code: 'BAD_TITLE' };
  if (drafts.length === 0) return { ok: false, code: 'NO_SEGMENTS' };
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { ok: false, code: 'UNREADABLE' };
  const current = mergeAdditions(fixture, additions);
  if (current.versions.some((v) => v.id === versionId)) return { ok: false, code: 'ALREADY_SAVED' };
  const { talk, number } = versionFor(current, clean);
  const now = stamp(clock());
  const talkRow = talk ?? { id: newId('talk', random), ownerId: fixture.owner.id, title: clean, createdAt: now };
  const suffix = versionId.replace(/^ver-/, '');
  const byId = byIdMap(paragraphs);
  const segments = drafts.map((d, i) => ({
    id: `seg-${suffix}-${pad(i + 1)}`,
    versionId,
    title: d.title,
    paragraphIds: d.paragraphIds,
    text: textOf(d, byId),
    minutes: d.minutes,
    retired: false,
  }));
  const segmentOf = new Map(drafts.map((d, i) => [d.key, segments[i].id]));
  const gigRows = [];
  const ratingRows = [];
  gigs.forEach((g, i) => {
    const id = `gig-${suffix}-${pad(i + 1)}`;
    gigRows.push({
      id,
      talkId: talkRow.id,
      versionId,
      venue: g.venue,
      date: g.date,
      minutes: g.minutes ?? null,
      audience: g.audience ? g.audience : null,
      rating: g.rating ?? null,
      note: g.note ?? '',
    });
    for (const used of g.used ?? []) {
      if (segmentOf.has(used.key)) ratingRows.push({ gigId: id, segmentId: segmentOf.get(used.key), rating: used.rating ?? null });
    }
  });
  const next = {
    v: 1,
    talks: [...additions.talks, ...(talk ? [] : [talkRow])],
    versions: [...additions.versions, { id: versionId, talkId: talkRow.id, number, createdAt: now, sourceKind, sourceText }],
    paragraphs: [
      ...additions.paragraphs,
      ...paragraphs.map((p) => ({ id: p.id, versionId, index: p.index, text: p.text, origin: p.origin })),
    ],
    segments: [...additions.segments, ...segments],
    gigs: [...additions.gigs, ...gigRows],
    segmentRatings: [...additions.segmentRatings, ...ratingRows],
    outlines: additions.outlines,
  };
  const problems = errorsOf(mergeAdditions(fixture, next));
  if (problems.length > 0) return { ok: false, code: 'INVALID', problems };
  try {
    storage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    return { ok: false, code: 'STORAGE' };
  }
  return { ok: true, additions: next, talkId: talkRow.id, versionId, number };
}

/** Remove everything this browser saved. Returns false when the browser refuses. */
export function clearAdditions(storage) {
  clearCache(storage);
  try {
    storage.removeItem(STORE_KEY);
    return true;
  } catch {
    return false;
  }
}
/**
 * Save one outline after validating the whole merged export. One write, or nothing.
 * @param {{storage: Storage, fixture: any, invite: any, rows: Array<{segmentId: string, minutes: number, why: string}>, gaps: string[], clock?: () => Date, random?: () => string}} input
 * @returns {{ok: true, outlineId: string} | {ok: false, code: string, problems?: string[]}}
 */
export function saveOutline({ storage, fixture, invite, rows, gaps, clock = () => new Date(), random = randomHex }) {
  if (rows.length === 0 && gaps.length === 0) return { ok: false, code: 'NO_OUTLINE' };
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { ok: false, code: 'UNREADABLE' };
  const outline = {
    id: newId('out', random),
    invite,
    picks: rows.map((r) => ({ segmentId: r.segmentId, why: r.why })),
    gaps: gaps.map((topic) => ({ topic })),
    totalMinutes: rows.reduce((sum, r) => sum + r.minutes, 0),
    createdAt: stamp(clock()),
  };
  const next = { ...additions, v: 1, outlines: [...additions.outlines, outline] };
  const merged = mergeAdditions(fixture, next);
  const known = new Set(merged.segments.map((s) => s.id));
  // The contract lets a saved outline name a removed segment; a new save never may.
  const problems = [...errorsOf(merged), ...outline.picks.filter((p) => !known.has(p.segmentId)).map((p) => `outline.picks UNKNOWN_SEGMENT`)];
  if (problems.length > 0) return { ok: false, code: 'INVALID', problems };
  try {
    storage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    return { ok: false, code: 'STORAGE' };
  }
  return { ok: true, outlineId: outline.id };
}
