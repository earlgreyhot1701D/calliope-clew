// Job: Save the Memory items in the demo store: an outline, a gig with its ratings (new, edited or deleted), a source, and a dismissed nudge.
import { newId, randomHex, stamp } from './clock.js';
import { commit, errorsOf, loadAdditions, mergeAdditions, STORE_KEY } from './load.js';

/**
 * Save one outline after validating the whole merged export. One write, or nothing.
 * @param {{storage: Storage, fixture: any, invite: any, rows: Array<{segmentId: string, minutes: number, why: string}>, gaps: string[], eventDate?: string | null, clock?: () => Date, random?: () => string}} input
 * @returns {{ok: true, outlineId: string} | {ok: false, code: string, problems?: string[]}}
 */
export function saveOutline({ storage, fixture, invite, rows, gaps, eventDate = null, clock = () => new Date(), random = randomHex }) {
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
    ...(eventDate ? { eventDate } : {}),
  };
  const next = { ...additions, v: 1, outlines: [...additions.outlines, outline] };
  const merged = mergeAdditions(fixture, next);
  const known = new Set(merged.segments.map((s) => s.id));
  // The contract lets a saved outline name a removed segment; a new save never may.
  const problems = [...errorsOf(merged), ...outline.picks.filter((p) => !known.has(p.segmentId)).map(() => `outline.picks UNKNOWN_SEGMENT`)];
  if (problems.length > 0) return { ok: false, code: 'INVALID', problems };
  try {
    storage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    return { ok: false, code: 'STORAGE' };
  }
  return { ok: true, outlineId: outline.id };
}

/**
 * Save one gig and its segment ratings. The contract checks the talk, the version and that each segment
 * belongs to the gig's talk; this also refuses an outlineId that is not one of the speaker's outlines.
 * @param {{storage: Storage, fixture: any, gig: object, ratings: Array<{segmentId: string, rating: number | null}>, random?: () => string}} input
 * @returns {{ok: true, gigId: string} | {ok: false, code: string, problems?: string[]}}
 */
export function saveGig({ storage, fixture, gig, ratings, random = randomHex }) {
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { ok: false, code: 'UNREADABLE' };
  const current = mergeAdditions(fixture, additions);
  if (gig.outlineId !== undefined && gig.outlineId !== null && !current.outlines.some((o) => o.id === gig.outlineId)) return { ok: false, code: 'UNKNOWN_OUTLINE' };
  const id = newId('gig', random);
  const next = {
    ...additions,
    v: 1,
    gigs: [...additions.gigs, { ...gig, id }],
    segmentRatings: [...additions.segmentRatings, ...ratings.map((r) => ({ gigId: id, segmentId: r.segmentId, rating: r.rating }))],
  };
  const done = commit(storage, fixture, next);
  return done.ok ? { ok: true, gigId: id } : done;
}

/**
 * Save one source on a segment.
 * @returns {{ok: true, sourceId: string} | {ok: false, code: string, problems?: string[]}}
 */
export function saveSource({ storage, fixture, segmentId, title, citation, checkedOn, random = randomHex }) {
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { ok: false, code: 'UNREADABLE' };
  if (!mergeAdditions(fixture, additions).segments.some((s) => s.id === segmentId)) return { ok: false, code: 'UNKNOWN_SEGMENT' };
  const id = newId('src', random);
  const source = { id, segmentId, title: title.trim(), citation: citation.trim(), checkedOn };
  const done = commit(storage, fixture, { ...additions, v: 1, sources: [...additions.sources, source] });
  return done.ok ? { ok: true, sourceId: id } : done;
}

/** Remember that the nudge for this outline was sent away. Adds the id once. */
export function dismissNudge({ storage, fixture, outlineId }) {
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { ok: false, code: 'UNREADABLE' };
  if (additions.dismissed.includes(outlineId)) return { ok: true };
  return commit(storage, fixture, { ...additions, v: 1, dismissed: [...additions.dismissed, outlineId] });
}

/** The sample speaker's gigs come from the fixture and stay as they are; only gigs this browser added may change. */
function ownGig(fixture, additions, id) {
  if (fixture.gigs.some((g) => g.id === id)) return { ok: false, code: 'SAMPLE_GIG' };
  return additions.gigs.some((g) => g.id === id) ? { ok: true } : { ok: false, code: 'GIG_NOT_FOUND' };
}

/**
 * Replace a browser-added gig and its ratings in one write.
 * @returns {{ok: true, gigId: string} | {ok: false, code: string, problems?: string[]}}
 */
export function updateGig({ storage, fixture, id, gig, ratings }) {
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { ok: false, code: 'UNREADABLE' };
  const mine = ownGig(fixture, additions, id);
  if (!mine.ok) return mine;
  const current = mergeAdditions(fixture, additions);
  if (gig.outlineId !== undefined && gig.outlineId !== null && !current.outlines.some((o) => o.id === gig.outlineId)) return { ok: false, code: 'UNKNOWN_OUTLINE' };
  const next = {
    ...additions,
    v: 1,
    gigs: additions.gigs.map((g) => (g.id === id ? { ...gig, id } : g)),
    segmentRatings: [...additions.segmentRatings.filter((r) => r.gigId !== id), ...ratings.map((r) => ({ gigId: id, segmentId: r.segmentId, rating: r.rating }))],
  };
  const done = commit(storage, fixture, next);
  return done.ok ? { ok: true, gigId: id } : /** @type {{ok: false, code: string, problems?: string[]}} */ (done);
}

/**
 * Remove a browser-added gig and its ratings in one write.
 * @returns {{ok: true, gigId: string} | {ok: false, code: string, problems?: string[]}}
 */
export function deleteGig({ storage, fixture, id }) {
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { ok: false, code: 'UNREADABLE' };
  const mine = ownGig(fixture, additions, id);
  if (!mine.ok) return mine;
  const next = { ...additions, v: 1, gigs: additions.gigs.filter((g) => g.id !== id), segmentRatings: additions.segmentRatings.filter((r) => r.gigId !== id) };
  const done = commit(storage, fixture, next);
  return done.ok ? { ok: true, gigId: id } : done;
}