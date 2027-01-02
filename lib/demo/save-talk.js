// Job: Turn a confirmed proposal into its talk, version, paragraph, segment, gig and rating rows, and save them in the demo store.
import { chars } from '../../contract/limits.js';
import { matchVersions } from '../version-match.js';
import { textOf, byIdMap } from '../segments.js';
import { newId, randomHex, stamp } from './clock.js';
import { commit, loadAdditions, mergeAdditions } from './load.js';

const TITLE_MAX = 60;
const fold = (title) => title.replace(/\s+/g, ' ').trim().toLowerCase();

/** The talk with this title (trimmed, case-folded), and the next version number for it. */
export function versionFor(data, title) {
  const talk = data.talks.find((t) => fold(t.title) === fold(title)) ?? null;
  const numbers = talk ? data.versions.filter((v) => v.talkId === talk.id).map((v) => v.number) : [];
  return { talk, number: numbers.length > 0 ? Math.max(...numbers) + 1 : 1 };
}

const pick = (s) => ({ id: s.id, title: s.title, text: s.text });
/** Every segment (retired too) of the talk's latest saved version, or none when it has no version. */
function previousSegments(data, talkId) {
  const versions = data.versions.filter((v) => v.talkId === talkId);
  if (versions.length === 0) return [];
  const latest = versions.reduce((best, v) => (v.number > best.number ? v : best));
  return data.segments.filter((s) => s.versionId === latest.id);
}
const pad = (n) => String(n).padStart(2, '0');

/**
 * The rows one proposal adds to a speaker's data, built by code from the stored paragraphs. Pure: the demo store and
 * the signed-in save route both use it. `current` is the speaker's data before the save.
 * @returns {{ok: true, talk: any, newTalk: boolean, version: any, paragraphs: any[], segments: any[], gigs: any[], ratings: any[]} | {ok: false, code: string}}
 */
export function buildTalkRows({ current, ownerId, title, versionId, sourceKind, sourceText, paragraphs, drafts, gigs = [], now, random = randomHex }) {
  const clean = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim() : '';
  if (clean === '' || chars(clean) > TITLE_MAX) return { ok: false, code: 'BAD_TITLE' };
  if (drafts.length === 0) return { ok: false, code: 'NO_SEGMENTS' };
  if (current.versions.some((v) => v.id === versionId)) return { ok: false, code: 'ALREADY_SAVED' };
  const { talk, number } = versionFor(current, clean);
  const talkRow = talk ?? { id: newId('talk', random), ownerId, title: clean, createdAt: now };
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
  const older = talk ? previousSegments(current, talk.id) : [];
  if (older.length > 0) {
    const { pairs } = matchVersions(older.map(pick), segments.map(pick));
    const replaced = new Map(pairs.map((pair) => [pair.new.id, pair.old.id]));
    segments.forEach((row) => {
      if (replaced.has(row.id)) row.replacesSegmentId = replaced.get(row.id);
    });
  }
  const segmentOf = new Map(drafts.map((d, i) => [d.key, segments[i].id]));
  const gigRows = [];
  const ratingRows = [];
  gigs.forEach((g, i) => {
    const id = `gig-${suffix}-${pad(i + 1)}`;
    gigRows.push({ id, talkId: talkRow.id, versionId, venue: g.venue, date: g.date, minutes: g.minutes ?? null, audience: g.audience ? g.audience : null, rating: g.rating ?? null, note: g.note ?? '' });
    for (const used of g.used ?? []) {
      if (segmentOf.has(used.key)) ratingRows.push({ gigId: id, segmentId: segmentOf.get(used.key), rating: used.rating ?? null });
    }
  });
  return {
    ok: true,
    talk: talkRow,
    newTalk: !talk,
    version: { id: versionId, talkId: talkRow.id, number, createdAt: now, sourceKind, sourceText },
    paragraphs: paragraphs.map((p) => ({ id: p.id, versionId, index: p.index, text: p.text, origin: p.origin })),
    segments,
    gigs: gigRows,
    ratings: ratingRows,
  };
}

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
  const rows = buildTalkRows({ current, ownerId: fixture.owner.id, title, versionId, sourceKind, sourceText, paragraphs, drafts, gigs, now: stamp(clock()), random });
  if (!rows.ok) return rows;
  const next = {
    ...additions,
    v: 1,
    talks: [...additions.talks, ...(rows.newTalk ? [rows.talk] : [])],
    versions: [...additions.versions, rows.version],
    paragraphs: [...additions.paragraphs, ...rows.paragraphs],
    segments: [...additions.segments, ...rows.segments],
    gigs: [...additions.gigs, ...rows.gigs],
    segmentRatings: [...additions.segmentRatings, ...rows.ratings],
  };
  const done = commit(storage, fixture, next);
  if (!done.ok) return done;
  return { ok: true, additions: next, talkId: rows.talk.id, versionId, number: rows.version.number };
}
