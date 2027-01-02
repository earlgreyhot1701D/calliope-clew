// Job: The Log a gig form as plain data: start it blank or from an outline, mark segments, check it, and make the rows to save.
import { chars, LIMITS } from '../contract/limits.js';
/** @typedef {{venue: string, date: string, minutes: string, audience: string, note: string, rating: number | null, talkId: string, outlineId: string | null, used: Record<string, {used: boolean, rating: number | null}>, versionId?: string | null}} GigForm */
const cut = (text, max) => Array.from(text).slice(0, max).join('');
function realDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}
function latestVersion(data, talkId) {
  const versions = data.versions.filter((v) => v.talkId === talkId);
  return versions.length === 0 ? null : versions.reduce((best, v) => (v.number > best.number ? v : best));
}
/** The talk's live segments: latest version, not retired, in export order. */
/** @param {any} data @param {string} talkId @returns {Array<any>} */
export function liveSegmentsOf(data, talkId) {
  const latest = latestVersion(data, talkId);
  return latest ? data.segments.filter((s) => s.versionId === latest.id && !s.retired) : [];
}
function talkOfSegment(data, segmentId) {
  const segment = data.segments.find((s) => s.id === segmentId);
  const version = segment ? data.versions.find((v) => v.id === segment.versionId) : undefined;
  return segment && version ? { segment, talkId: version.talkId } : null;
}
function premarked(data, outlineId, talkId) {
  const outline = data.outlines.find((o) => o.id === outlineId);
  const live = new Set(liveSegmentsOf(data, talkId).map((s) => s.id));
  const used = {};
  for (const pick of outline?.picks ?? []) if (live.has(pick.segmentId)) used[pick.segmentId] = { used: true, rating: null };
  return used;
}
/** @param {any} data @returns {GigForm} */
export function blankForm(data) {
  return { venue: '', date: '', minutes: '', audience: '', note: '', rating: null, talkId: data.talks[0]?.id ?? '', outlineId: null, used: {} };
}
/** The form filled from a saved outline, or null when the outline is not in the data. @param {any} data @param {string} outlineId @returns {GigForm | null} */
export function formFromOutline(data, outlineId) {
  const outline = data.outlines.find((o) => o.id === outlineId);
  if (!outline) return null;
  const first = outline.picks.map((p) => talkOfSegment(data, p.segmentId)).find((hit) => hit !== null);
  const talkId = first?.talkId ?? data.talks[0]?.id ?? '';
  const { minutes } = outline.invite;
  return {
    ...blankForm(data),
    venue: cut(outline.invite.event, LIMITS.venue),
    audience: cut(outline.invite.audience, LIMITS.gigAudience),
    minutes: Number.isInteger(minutes) && minutes >= LIMITS.gigMinutesMin && minutes <= LIMITS.gigMinutesMax ? String(minutes) : '',
    talkId,
    outlineId,
    used: premarked(data, outlineId, talkId),
  };
}
/**
 * The segments the form lists: an edited gig keeps its own version (retired segments too), so no rating is lost;
 * otherwise the talk's live segments. @param {any} data @param {GigForm} form @returns {Array<any>}
 */
export function formSegments(data, form) {
  if (form.versionId) return data.segments.filter((s) => s.versionId === form.versionId);
  return liveSegmentsOf(data, form.talkId);
}
/** Choose another talk: the marks start again, and the outline's picks from that talk are marked. @param {GigForm} form @param {any} data @param {string} talkId @returns {GigForm} */
export function setTalk(form, data, talkId) {
  return { ...form, talkId, versionId: null, used: form.outlineId ? premarked(data, form.outlineId, talkId) : {} };
}
/** The outline's picks that belong to a different talk than the chosen one (listed, never rated). @param {any} data @param {GigForm} form @returns {Array<{segmentId: string, title: string}>} */
export function otherTalkPicks(data, form) {
  const outline = data.outlines.find((o) => o.id === form.outlineId);
  const out = [];
  for (const pick of outline?.picks ?? []) {
    const hit = talkOfSegment(data, pick.segmentId);
    if (hit && hit.talkId !== form.talkId) out.push({ segmentId: pick.segmentId, title: hit.segment.title });
  }
  return out;
}
/** A star marks the segment used with that rating; the same star again clears the rating and keeps it used. @param {GigForm} form @param {string} segmentId @param {number} n @returns {GigForm} */
export function setStar(form, segmentId, n) {
  const current = form.used[segmentId];
  const rating = current && current.rating === n ? null : n;
  return { ...form, used: { ...form.used, [segmentId]: { used: true, rating } } };
}
/** @param {GigForm} form @param {string} segmentId @param {boolean} used @returns {GigForm} */
export function setUsed(form, segmentId, used) {
  const next = { ...form.used };
  if (used) next[segmentId] = { used: true, rating: next[segmentId]?.rating ?? null };
  else delete next[segmentId];
  return { ...form, used: next };
}
/**
 * @param {GigForm} form @param {any} data @param {string} today
 * @returns {{ok: boolean, errors: Record<string, string>, futureNote: string | null, gig: Record<string, any> | null, ratings: Array<{segmentId: string, rating: number | null}>}}
 */
export function checkGigForm(form, data, today) {
  /** @type {Record<string, string>} */
  const errors = {};
  const venue = form.venue.trim();
  if (venue === '') errors.venue = 'Add the venue.';
  else if (chars(venue) > LIMITS.venue) errors.venue = `The venue is ${LIMITS.venue} characters at most.`;
  const date = form.date.trim();
  if (date === '') errors.date = 'Add the date.';
  else if (!realDate(date)) errors.date = 'That is not a real date.';
  const minutesText = form.minutes.trim();
  let minutes = null;
  if (minutesText !== '') {
    const n = /^\d+$/.test(minutesText) ? Number(minutesText) : NaN;
    if (n >= LIMITS.gigMinutesMin && n <= LIMITS.gigMinutesMax) minutes = n;
    else errors.minutes = `Minutes are a whole number from ${LIMITS.gigMinutesMin} to ${LIMITS.gigMinutesMax}, or leave it blank.`;
  }
  const audience = form.audience.trim();
  if (chars(audience) > LIMITS.gigAudience) errors.audience = `The audience is ${LIMITS.gigAudience} characters at most.`;
  const note = form.note.trim();
  if (chars(note) > LIMITS.gigNote) errors.note = `The note is ${LIMITS.gigNote} characters at most.`;
  const { rating } = form;
  if (rating !== null && !(Number.isInteger(rating) && rating >= LIMITS.ratingMin && rating <= LIMITS.ratingMax)) {
    errors.rating = 'Pick a rating from 1 to 5, or leave it blank.';
  }
  const kept = form.versionId ? data.versions.find((v) => v.id === form.versionId && v.talkId === form.talkId) : null;
  const latest = kept ?? latestVersion(data, form.talkId);
  if (!latest) errors.talk = 'Pick a talk.';
  const futureNote = realDate(date) && date > today ? 'That date is in the future. You can log it after the gig.' : null;
  if (Object.keys(errors).length > 0 || !latest) return { ok: false, errors, futureNote, gig: null, ratings: [] };
  const ratings = formSegments(data, form)
    .filter((s) => form.used[s.id])
    .map((s) => ({ segmentId: s.id, rating: form.used[s.id].rating }));
  const gig = { talkId: form.talkId, versionId: latest.id, venue, date, minutes, audience: audience === '' ? null : audience, rating, note };
  if (form.outlineId) gig.outlineId = form.outlineId;
  return { ok: true, errors, futureNote, gig, ratings };
}

/** The form filled from a saved gig and its segment ratings, for an edit; null when the gig is not in the data. @param {any} data @param {string} gigId @returns {GigForm | null} */
export function formFromGig(data, gigId) {
  const gig = data.gigs.find((g) => g.id === gigId);
  if (!gig) return null;
  const used = {};
  for (const r of data.segmentRatings) if (r.gigId === gigId) used[r.segmentId] = { used: true, rating: r.rating ?? null };
  return {
    ...blankForm(data),
    venue: gig.venue,
    date: gig.date,
    minutes: typeof gig.minutes === 'number' ? String(gig.minutes) : '',
    audience: gig.audience ?? '',
    note: gig.note ?? '',
    rating: typeof gig.rating === 'number' ? gig.rating : null,
    talkId: gig.talkId,
    versionId: gig.versionId,
    outlineId: gig.outlineId ?? null,
    used,
  };
}
