// Job: Decide which saved outline, if any, gets the "How did it land?" nudge on The Memory.
/**
 * The outline with the earliest event date that is before today, has no gig linked to it, and is not dismissed.
 * @param {{outlines: Array<{id: string, eventDate?: string | null}>, gigs: Array<{outlineId?: string | null}>}} data
 * @param {string[]} dismissed outline ids the speaker sent away
 * @param {string} today "YYYY-MM-DD" in Pacific time
 */
export function nudgeFor(data, dismissed, today) {
  const linked = new Set(data.gigs.map((g) => g.outlineId).filter((id) => typeof id === 'string'));
  const gone = new Set(dismissed);
  const due = data.outlines.filter(
    (o) => typeof o.eventDate === 'string' && o.eventDate < today && !linked.has(o.id) && !gone.has(o.id),
  );
  due.sort((a, b) => (a.eventDate < b.eventDate ? -1 : a.eventDate > b.eventDate ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return due[0] ?? null;
}
