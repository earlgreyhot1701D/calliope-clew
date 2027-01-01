// Job: Check the "Given this before?" rows and turn the valid ones into gigs, leaving blank optional fields as null. Reads no clock.
import { chars, LIMITS } from '../contract/limits.js';

export const MAX_ROWS = 12;

/** @typedef {{key: string, venue: string, date: string, rating: number | null, audience: string, minutes: string, note: string, used: Record<string, {marked: boolean, rating: number | null}>}} BackfillRow */

/** @returns {BackfillRow} */
export const blankRow = (key) => ({ key, venue: '', date: '', rating: null, audience: '', minutes: '', note: '', used: {} });

const isBlank = (row) =>
  row.venue.trim() === '' && row.date === '' && row.rating === null && row.audience.trim() === '' && row.minutes.trim() === '' && row.note.trim() === '' &&
  Object.values(row.used).every((u) => !u.marked);

/** A real calendar date in YYYY-MM-DD form (2026-02-30 is not one). */
export function realDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

/**
 * @param {BackfillRow} row
 * @returns {{blank: boolean, errors: Record<string, string>, gig: object | null}}
 */
export function checkRow(row) {
  if (isBlank(row)) return { blank: true, errors: {}, gig: null };
  const errors = {};
  const venue = row.venue.trim();
  if (venue === '') errors.venue = 'Add the venue.';
  else if (chars(venue) > LIMITS.venue) errors.venue = `Keep the venue to ${LIMITS.venue} characters.`;
  if (row.date === '') errors.date = 'Add the date.';
  else if (!realDate(row.date)) errors.date = 'That is not a real date.';
  let minutes = null;
  if (row.minutes.trim() !== '') {
    const n = Number(row.minutes);
    if (!Number.isInteger(n) || n < LIMITS.gigMinutesMin || n > LIMITS.gigMinutesMax) errors.minutes = `Minutes are a whole number from ${LIMITS.gigMinutesMin} to ${LIMITS.gigMinutesMax}, or leave it blank.`;
    else minutes = n;
  }
  const audience = row.audience.trim();
  if (chars(audience) > LIMITS.gigAudience) errors.audience = `Keep the audience to ${LIMITS.gigAudience} characters.`;
  const note = row.note.trim();
  if (chars(note) > LIMITS.gigNote) errors.note = `Keep the note to ${LIMITS.gigNote} characters.`;
  if (Object.keys(errors).length > 0) return { blank: false, errors, gig: null };
  const used = Object.entries(row.used).filter(([, u]) => u.marked).map(([key, u]) => ({ key, rating: u.rating }));
  return { blank: false, errors, gig: { venue, date: row.date, minutes, audience: audience === '' ? null : audience, rating: row.rating, note, used } };
}

/**
 * All rows at once: the gigs to save, or the errors by row key. Fully blank rows are left out.
 * @param {BackfillRow[]} rows
 * @returns {{ok: true, gigs: object[]} | {ok: false, errors: Record<string, Record<string, string>>}}
 */
export function gigsFromRows(rows) {
  const gigs = [];
  const errors = {};
  for (const row of rows) {
    const checked = checkRow(row);
    if (checked.blank) continue;
    if (checked.gig) gigs.push(checked.gig);
    else errors[row.key] = checked.errors;
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, gigs };
}
