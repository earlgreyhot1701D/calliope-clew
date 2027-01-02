// Job: The demo store's clock and ids: random hex, new ids, timestamps and today's Pacific date; the only file that reads the clock or makes ids.
/** Eight random hex characters, from the browser's own generator. */
export function randomHex(bytes = globalThis.crypto) {
  const values = new Uint8Array(4);
  bytes.getRandomValues(values);
  return Array.from(values, (v) => v.toString(16).padStart(2, '0')).join('');
}
/** An id that cannot collide with the sample's ids (they are numbered, these carry an "n" and random hex). */
export const newId = (prefix, random = randomHex) => `${prefix}-n${random()}`;
/** A timestamp in the contract's form, whole seconds with a Z. */
export const stamp = (date) => date.toISOString().replace(/\.\d+Z$/, 'Z');
/** Today's date in Pacific time as "YYYY-MM-DD". The only place the app reads the date. */
export function todayIso(clock = () => new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(clock());
  const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
