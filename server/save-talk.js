// Job: Save a confirmed proposal for a signed-in speaker: build the rows by code, check them with the contract, give them uuids, write in one transaction.
import { buildTalkRows } from '../lib/demo/save-talk.js';
import { errorsOf, mergeAdditions } from '../lib/demo/load.js';
import { createIdMap } from './id-map.js';

const isList = (v) => Array.isArray(v);
const stamp = (date) => date.toISOString().replace(/\.\d+Z$/, 'Z');

/**
 * @param {{current: any, speakerId: string, body: any, rpc: (name: string, args: any) => Promise<{data: any, error: any}>, now?: Date, makeId?: () => string}} input
 * @returns {Promise<{ok: true, ids: {talkId: string, versionId: string, firstSegmentId: string, number: number}} | {ok: false, code: string}>}
 */
export async function saveTalkForSpeaker({ current, speakerId, body, rpc, now = new Date(), makeId }) {
  if (!body || typeof body !== 'object' || typeof body.versionId !== 'string' || !isList(body.paragraphs) || !isList(body.drafts) || (body.gigs !== undefined && !isList(body.gigs))) {
    return { ok: false, code: 'BAD_SHAPE' };
  }
  let rows;
  try {
    rows = buildTalkRows({ current, ownerId: speakerId, title: body.title, versionId: body.versionId, sourceKind: body.sourceKind, sourceText: body.sourceText, paragraphs: body.paragraphs, drafts: body.drafts, gigs: body.gigs ?? [], now: stamp(now) });
  } catch {
    return { ok: false, code: 'BAD_SHAPE' };
  }
  if (!rows.ok) return rows;
  // The server is the authority: the whole speaker export with these rows added must pass the contract.
  const additions = { talks: rows.newTalk ? [rows.talk] : [], versions: [rows.version], paragraphs: rows.paragraphs, segments: rows.segments, gigs: rows.gigs, segmentRatings: rows.ratings, outlines: [], sources: [] };
  if (errorsOf(mergeAdditions(current, additions)).length > 0) return { ok: false, code: 'INVALID' };
  const fresh = [...(rows.newTalk ? [rows.talk.id] : []), rows.version.id, ...rows.paragraphs.map((p) => p.id), ...rows.segments.map((s) => s.id), ...rows.gigs.map((g) => g.id)];
  const { to } = createIdMap(fresh, makeId);
  const p = {
    talk: rows.newTalk ? { id: to(rows.talk.id), title: rows.talk.title, created_at: rows.talk.createdAt } : null,
    version: { id: to(rows.version.id), talk_id: to(rows.version.talkId), number: rows.version.number, created_at: rows.version.createdAt, source_kind: rows.version.sourceKind, source_text: rows.version.sourceText },
    paragraphs: rows.paragraphs.map((r) => ({ id: to(r.id), version_id: to(r.versionId), index: r.index, text: r.text, origin: r.origin })),
    segments: rows.segments.map((s) => ({ id: to(s.id), version_id: to(s.versionId), title: s.title, paragraph_ids: s.paragraphIds.map(to), text: s.text, minutes: s.minutes, retired: s.retired, replaces_segment_id: s.replacesSegmentId ?? null })),
    gigs: rows.gigs.map((g) => ({ id: to(g.id), talk_id: to(g.talkId), version_id: to(g.versionId), venue: g.venue, date: g.date, minutes: g.minutes, audience: g.audience, rating: g.rating, note: g.note })),
    ratings: rows.ratings.map((r) => ({ gig_id: to(r.gigId), segment_id: to(r.segmentId), rating: r.rating })),
  };
  const { data, error } = await rpc('save_talk_version', { p });
  if (error || !data) return { ok: false, code: 'SAVE_FAILED' };
  return { ok: true, ids: { talkId: data.talkId, versionId: data.versionId, firstSegmentId: to(rows.segments[0].id), number: rows.version.number } };
}
