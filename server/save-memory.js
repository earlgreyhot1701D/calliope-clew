// Job: Save a signed-in speaker's outline, gig (new or edited, with its ratings), source, or gig delete, each checked with the contract first.
import { randomUUID } from 'node:crypto';
import { errorsOf, mergeAdditions } from '../lib/demo/load.js';

const none = { talks: [], versions: [], paragraphs: [], segments: [], gigs: [], segmentRatings: [], outlines: [], sources: [] };
const valid = (current, more) => errorsOf(mergeAdditions(current, { ...none, ...more })).length === 0;
const stamp = (date) => date.toISOString().replace(/\.\d+Z$/, 'Z');
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** @returns {Promise<{ok: true, ids: {outlineId: string}} | {ok: false, code: string}>} */
export async function saveOutlineForSpeaker({ current, body, insert, now = new Date(), makeId = randomUUID }) {
  if (!isObject(body) || !isObject(body.invite) || !Array.isArray(body.rows) || !Array.isArray(body.gaps)) return { ok: false, code: 'BAD_SHAPE' };
  if (body.rows.length === 0 && body.gaps.length === 0) return { ok: false, code: 'NO_OUTLINE' };
  if (!body.rows.every((r) => isObject(r) && typeof r.segmentId === 'string' && Number.isInteger(r.minutes)) || !body.gaps.every((g) => typeof g === 'string')) return { ok: false, code: 'BAD_SHAPE' };
  const outline = {
    id: makeId(),
    invite: body.invite,
    picks: body.rows.map((r) => ({ segmentId: r.segmentId, why: r.why })),
    gaps: body.gaps.map((topic) => ({ topic })),
    totalMinutes: body.rows.reduce((sum, r) => sum + r.minutes, 0),
    createdAt: stamp(now),
    ...(body.eventDate ? { eventDate: body.eventDate } : {}),
  };
  // A new save never names a segment the speaker does not own (a saved one may later name a removed one).
  const own = new Set(current.segments.map((s) => s.id));
  if (!outline.picks.every((p) => own.has(p.segmentId))) return { ok: false, code: 'UNKNOWN_SEGMENT' };
  if (!valid(current, { outlines: [outline] })) return { ok: false, code: 'INVALID' };
  const { error } = await insert('outline', { id: outline.id, invite: outline.invite, picks: outline.picks, gaps: outline.gaps, total_minutes: outline.totalMinutes, created_at: outline.createdAt, event_date: outline.eventDate ?? null });
  return error ? { ok: false, code: 'SAVE_FAILED' } : { ok: true, ids: { outlineId: outline.id } };
}

/** New when body.id is absent, an edit of the speaker's own gig when it is given. Gig and ratings in one transaction. */
export async function saveGigForSpeaker({ current, body, rpc, makeId = randomUUID }) {
  if (!isObject(body) || !isObject(body.gig) || !Array.isArray(body.ratings) || (body.id !== undefined && typeof body.id !== 'string')) return { ok: false, code: 'BAD_SHAPE' };
  if (!body.ratings.every((r) => isObject(r) && typeof r.segmentId === 'string')) return { ok: false, code: 'BAD_SHAPE' };
  const edit = typeof body.id === 'string';
  if (edit && !current.gigs.some((g) => g.id === body.id)) return { ok: false, code: 'GIG_NOT_FOUND' };
  const g = body.gig;
  if (g.outlineId !== undefined && g.outlineId !== null && !current.outlines.some((o) => o.id === g.outlineId)) return { ok: false, code: 'UNKNOWN_OUTLINE' };
  const id = edit ? body.id : makeId();
  const gig = { id, talkId: g.talkId, versionId: g.versionId, venue: g.venue, date: g.date, minutes: g.minutes ?? null, audience: g.audience ?? null, rating: g.rating ?? null, note: g.note ?? '', ...(g.outlineId ? { outlineId: g.outlineId } : {}) };
  const ratings = body.ratings.map((r) => ({ gigId: id, segmentId: r.segmentId, rating: r.rating ?? null }));
  // For an edit, the old gig and its ratings leave the export before the new ones are checked.
  const base = edit ? { ...current, gigs: current.gigs.filter((x) => x.id !== id), segmentRatings: current.segmentRatings.filter((r) => r.gigId !== id) } : current;
  if (!valid(base, { gigs: [gig], segmentRatings: ratings })) return { ok: false, code: 'INVALID' };
  const p = {
    edit,
    gig: { id, talk_id: gig.talkId, version_id: gig.versionId, venue: gig.venue, date: gig.date, minutes: gig.minutes, audience: gig.audience, rating: gig.rating, note: gig.note, outline_id: gig.outlineId ?? null },
    ratings: ratings.map((r) => ({ segment_id: r.segmentId, rating: r.rating })),
  };
  const { error } = await rpc('save_gig', { p });
  if (error) return { ok: false, code: String(error.message ?? '').includes('GIG_NOT_FOUND') ? 'GIG_NOT_FOUND' : 'SAVE_FAILED' };
  return { ok: true, ids: { gigId: id } };
}

/** One delete as the speaker; their ratings cascade. Another speaker's gig is invisible, so it deletes nothing. */
export async function deleteGigForSpeaker({ body, remove }) {
  if (!isObject(body) || typeof body.id !== 'string' || body.id === '') return { ok: false, code: 'BAD_SHAPE' };
  const { data, error } = await remove('gig', body.id);
  if (error) return { ok: false, code: 'SAVE_FAILED' };
  return Array.isArray(data) && data.length === 1 ? { ok: true, ids: { gigId: body.id } } : { ok: false, code: 'GIG_NOT_FOUND' };
}

export async function saveSourceForSpeaker({ current, body, insert, makeId = randomUUID }) {
  if (!isObject(body) || typeof body.segmentId !== 'string' || typeof body.title !== 'string' || typeof body.citation !== 'string') return { ok: false, code: 'BAD_SHAPE' };
  if (!current.segments.some((s) => s.id === body.segmentId)) return { ok: false, code: 'UNKNOWN_SEGMENT' };
  const source = { id: makeId(), segmentId: body.segmentId, title: body.title.trim(), citation: body.citation.trim(), checkedOn: body.checkedOn };
  if (!valid(current, { sources: [source] })) return { ok: false, code: 'INVALID' };
  const { error } = await insert('source', { id: source.id, segment_id: source.segmentId, title: source.title, citation: source.citation, checked_on: source.checkedOn });
  return error ? { ok: false, code: 'SAVE_FAILED' } : { ok: true, ids: { sourceId: source.id } };
}
