// Job: The deterministic pick when the model does not answer: rated segments by average, then unrated ones, whatever fits the time.
export const FALLBACK_WHY = 'Picked by rating. Fits the time.';

/**
 * Rated segments first (best average, then more gigs, then export order), then unrated in export order.
 * A candidate is added when it fits what is left and skipped when it does not.
 * @param {Array<{id: string, minutes: number, average: number | null, gigs: number}>} candidates in export order
 * @param {number} minutes the invite's minutes
 * @returns {Array<{segmentId: string, why: string}>}
 */
export function fallbackPicks(candidates, minutes) {
  const indexed = candidates.map((c, index) => ({ c, index }));
  const rated = indexed
    .filter(({ c }) => c.average !== null)
    .sort((a, b) => b.c.average - a.c.average || b.c.gigs - a.c.gigs || a.index - b.index);
  const unrated = indexed.filter(({ c }) => c.average === null);
  const picks = [];
  let left = minutes;
  for (const { c } of [...rated, ...unrated]) {
    if (c.minutes > left) continue;
    left -= c.minutes;
    picks.push({ segmentId: c.id, why: FALLBACK_WHY });
  }
  return picks;
}
