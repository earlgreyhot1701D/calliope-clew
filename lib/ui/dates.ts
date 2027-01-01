// Job: Show and sort stored "YYYY-MM-DD" dates as text, never reading today's date.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-12" becomes "Nov 12". Anything else is returned as it was stored. */
export function shortDate(stored: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(stored);
  if (!parts) return stored;
  const month = MONTHS[Number(parts[2]) - 1];
  return month ? `${month} ${Number(parts[3])}` : stored;
}

/** Newest first by the stored date string; the id breaks ties. */
export function newestFirst(a: { date: string; id: string }, b: { date: string; id: string }): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}

/** Stub number in the mock's style: the oldest gig is rank 1, "No. 01481" for rank 1. */
export function stubNumber(rank: number): string {
  return `No. ${String(1480 + rank).padStart(5, "0")}`;
}