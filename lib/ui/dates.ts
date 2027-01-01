// Job: Sort stored "YYYY-MM-DD" dates and number gig stubs, never reading today's date; shortDate is re-exported.
export { shortDate } from "../short-date.js";
/** Newest first by the stored date string; the id breaks ties. */
export function newestFirst(a: { date: string; id: string }, b: { date: string; id: string }): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}

/** Stub number in the mock's style: the oldest gig is rank 1, "No. 01481" for rank 1. */
export function stubNumber(rank: number): string {
  return `No. ${String(1480 + rank).padStart(5, "0")}`;
}