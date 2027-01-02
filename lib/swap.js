// Job: List the segments that can replace one outline row within the time left, and make the swapped row.
import { fallbackPicks } from './fallback-pick.js';
export const SWAP_WHY = 'Swapped in by you.';
/**
 * Candidates not already in the outline whose minutes fit the time left once the swapped row leaves,
 * in the fallback order (rated first, then New).
 * @param {{candidates: Array<Record<string, any>>, rows: Array<Record<string, any>>, index: number, minutes: number}} input
 * @returns {Array<Record<string, any>>}
 */
export function swapOptions({ candidates, rows, index, minutes }) {
  const row = rows[index];
  if (!row) return [];
  const total = rows.reduce((sum, r) => sum + r.minutes, 0);
  const left = minutes - total + row.minutes;
  const inOutline = new Set(rows.map((r) => r.segmentId));
  const fits = candidates.filter((c) => !inOutline.has(c.id) && c.minutes <= left);
  const byId = new Map(fits.map((c) => [c.id, c]));
  return fallbackPicks(/** @type {any} */ (fits), Number.MAX_SAFE_INTEGER).map((p) => byId.get(p.segmentId));
}
/** The rows with one row replaced by the candidate; the others stay. @param {Array<Record<string, any>>} rows @param {number} index @param {Record<string, any>} candidate @returns {Array<Record<string, any>>} */
export function swapRow(rows, index, candidate) {
  if (index < 0 || index >= rows.length) return rows;
  const next = [...rows];
  next[index] = { segmentId: candidate.id, title: candidate.title, minutes: candidate.minutes, average: candidate.average, why: SWAP_WHY };
  return next;
}
