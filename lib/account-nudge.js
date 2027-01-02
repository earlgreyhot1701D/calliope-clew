// Job: A signed-in speaker's dismissed-nudge list, kept in this browser only under a key made from a hash of their id.
const PREFIX = 'calliope-clew-nudge-';

/** FNV-1a, 32 bits, as hex: enough to keep two speakers on one browser apart; not a secret. */
function fnv(text) {
  let h = 0x811c9dc5;
  for (const ch of text) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
const keyFor = (speakerId) => `${PREFIX}${fnv(speakerId)}`;

/** @returns {string[]} outline ids, or [] when nothing is stored or it cannot be read */
export function accountDismissed(storage, speakerId) {
  try {
    const parsed = JSON.parse(storage.getItem(keyFor(speakerId)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Adds the outline id once. Returns false when the browser refuses to store it. */
export function dismissForAccount(storage, speakerId, outlineId) {
  const list = accountDismissed(storage, speakerId);
  if (list.includes(outlineId)) return true;
  try {
    storage.setItem(keyFor(speakerId), JSON.stringify([...list, outlineId]));
    return true;
  } catch {
    return false;
  }
}
