// Job: Keep the last verified pick reply in this browser so the same invite on the same segments needs no second model call.
export const CACHE_KEY = 'calliope-clew-pick-cache-v1';

/** A 53-bit hash of a text (cyrb53), so an edited segment changes the signature without storing every segment in full. */
export function hashText(text) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** One string that changes when the invite, the only-from choice, or any candidate's title, minutes, rating, use count or text changes. */
export function signatureOf(invite, candidates) {
  return JSON.stringify({
    invite: [invite.event, invite.minutes, invite.audience, invite.timeOfDay, invite.notes, invite.onlyTalkId ?? null],
    candidates: candidates.map((c) => [c.id, c.title, c.minutes, c.average, c.gigs, hashText(c.text)]),
  });
}

const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The kept entry, or null for nothing kept, bad data or a browser that will not say. Never throws. */
export function readCache(storage) {
  try {
    const raw = storage.getItem(CACHE_KEY);
    if (raw === null || raw === undefined) return null;
    const entry = JSON.parse(raw);
    const reply = entry?.reply;
    const fine =
      plain(entry) && typeof entry.signature === 'string' && plain(reply) && reply.source === 'model' &&
      Array.isArray(reply.picks) && reply.picks.every((p) => plain(p) && typeof p.segmentId === 'string' && typeof p.why === 'string') &&
      Array.isArray(reply.gaps) && reply.gaps.every((g) => plain(g) && typeof g.topic === 'string');
    return fine ? entry : null;
  } catch {
    return null;
  }
}

/** Keep one verified reply. A full or refusing browser is a quiet miss next time, never an error. */
export function writeCache(storage, entry) {
  try {
    storage.setItem(CACHE_KEY, JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

export function clearCache(storage) {
  try {
    storage.removeItem(CACHE_KEY);
    return true;
  } catch {
    return false;
  }
}
