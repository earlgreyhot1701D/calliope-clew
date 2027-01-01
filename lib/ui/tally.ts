// Job: Turn ratings into an average, a whole-number tally mark and words, with no DOM.
export function average(ratings: Array<number | null>): number | null {
  const given = ratings.filter((r): r is number => typeof r === "number");
  if (given.length === 0) return null;
  return given.reduce((sum, r) => sum + r, 0) / given.length;
}

/** The tally mark for an average: the nearest whole number from 1 to 5, halves round up. */
export function markFor(avg: number | null): number | null {
  if (avg === null) return null;
  return Math.min(5, Math.max(1, Math.floor(avg + 0.5)));
}

/** One decimal, for example "4.5". Never a slash, so no "5/5" text can appear. */
export function averageWords(avg: number): string {
  return avg.toFixed(1);
}