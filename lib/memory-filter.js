// Job: Build the Memory's Date filter options from stored dates and match a gig's stored date against one.
import { shortDate } from './short-date.js';
/**
 * One option per stored date, newest first. The label is "Mon D", with the year added
 * only when two different stored dates would otherwise share the same label.
 * @param {string[]} dates stored "YYYY-MM-DD" strings
 * @returns {Array<{value: string, label: string}>}
 */
export function dateOptions(dates) {
  const unique = [...new Set(dates)].sort().reverse();
  const counts = new Map();
  for (const d of unique) counts.set(shortDate(d), (counts.get(shortDate(d)) ?? 0) + 1);
  return unique.map((value) => {
    const short = shortDate(value);
    const clash = (counts.get(short) ?? 0) > 1 && /^\d{4}-/.test(value);
    return { value, label: clash ? `${short} ${value.slice(0, 4)}` : short };
  });
}
/** An empty value means every date. */
export function matchesDate(gigDate, value) {
  return value === '' || gigDate === value;
}
