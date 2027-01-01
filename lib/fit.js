// Job: Fit an outline to the invite's minutes by trimming picks from the end, and add up the minutes. Never pads.
/** The sum of the minutes of the rows. Code only; the model never supplies a number. */
export function totalOf(rows) {
  return rows.reduce((sum, row) => sum + row.minutes, 0);
}

/**
 * Drop picks from the end, in the given order, until the total is at most the slot.
 * @template {{minutes: number}} T
 * @param {T[]} picks
 * @param {number} minutes the invite's minutes
 * @returns {{kept: T[], trimmed: number}}
 */
export function fitToMinutes(picks, minutes) {
  const kept = [...picks];
  while (kept.length > 0 && totalOf(kept) > minutes) kept.pop();
  return { kept, trimmed: picks.length - kept.length };
}
