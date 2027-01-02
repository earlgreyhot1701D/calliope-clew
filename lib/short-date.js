// Job: Show a stored "YYYY-MM-DD" date as "Mon D", the one copy of the month names.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-11-12" becomes "Nov 12". Anything else is returned as it was stored. */
export function shortDate(stored) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(stored);
  if (!parts) return stored;
  const month = MONTHS[Number(parts[2]) - 1];
  return month ? `${month} ${Number(parts[3])}` : stored;
}
