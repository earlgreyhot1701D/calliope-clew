// Job: Send one signed-in save to our own route and turn its answer into a plain result; the demo keeps using the browser store.
const PATHS = { talk: '/api/save/talk', outline: '/api/save/outline', gig: '/api/save/gig', 'gig-delete': '/api/save/gig', source: '/api/save/source' };

/**
 * @param {'talk' | 'outline' | 'gig' | 'gig-delete' | 'source'} kind
 * @param {unknown} body
 * @returns {Promise<{ok: true, ids: Record<string, string>} | {ok: false, code: string}>}
 */
export async function postSave(kind, body, fetchFn = globalThis.fetch) {
  try {
    const response = await fetchFn(PATHS[kind], {
      method: kind === 'gig-delete' ? 'DELETE' : 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body),
    });
    const answer = await response.json().catch(() => null);
    if (answer && answer.ok === true) return { ok: true, ids: answer.ids ?? {} };
    return { ok: false, code: answer && typeof answer.code === 'string' ? answer.code : 'SAVE_FAILED' };
  } catch {
    return { ok: false, code: 'NETWORK' };
  }
}

const SENTENCES = {
  NOT_SIGNED_IN: "You're signed out. Sign in again, then save. Nothing was saved.",
  LOAD_FAILED: "We couldn't reach your account, so nothing was saved. Try again.",
  SAVE_FAILED: "Your account didn't take the save, so nothing was saved. Try again.",
  NETWORK: "We can't reach the server, so nothing was saved.",
  TOO_BIG: "That's too big to save in one go. Nothing was saved.",
  GIG_NOT_FOUND: "That gig isn't in your account any more. Nothing was changed.",
  UNKNOWN_SEGMENT: "A segment in this save isn't in your account, so nothing was saved.",
  UNKNOWN_OUTLINE: "We couldn't find the outline this gig came from, so nothing was saved.",
  ALREADY_SAVED: 'This version is already saved.',
};
/** The sentence for an account save's code, or null to let the screen use its own sentence for that code. */
export const accountSaveMessage = (code) => SENTENCES[code] ?? null;
/** The last line of every confirm dialog. */
export const saveLine = (mode) => (mode === 'account' ? 'Saves to your account.' : 'Demo mode: saves stay in this browser only.');
export const SAVED_LINE = { demo: 'Saved in this browser. Nothing left your device.', account: 'Saved to your account.' };
