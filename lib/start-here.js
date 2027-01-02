// Job: The Start here rule: show the note unless this browser put it away; ?start=1 brings it back; a browser that refuses storage still shows it.
export const START_KEY = 'calliope-clew-start-dismissed';

/** @param {Storage} storage @param {string} search the page's location.search */
export function startShown(storage, search) {
  if (new URLSearchParams(search).get('start') === '1') return true;
  try {
    return storage.getItem(START_KEY) !== '1';
  } catch {
    return true;
  }
}

/** Put the note away. Returns false when the browser refuses to remember it. */
export function dismissStart(storage) {
  try {
    storage.setItem(START_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

/** Bring the note back for later visits too. */
export function reopenStart(storage) {
  try {
    storage.removeItem(START_KEY);
  } catch {
    // Nothing to undo when the browser keeps nothing.
  }
}
