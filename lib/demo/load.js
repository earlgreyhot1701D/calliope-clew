// Job: The demo store's browser key: read it, merge it with the sample, validate it, write it once, and clear it.
import { validateExportFile } from '../../contract/index.js';
import { clearCache } from '../pick-cache.js';

export const STORE_KEY = 'calliope-clew-demo-v1';
export const KEYS = ['talks', 'versions', 'paragraphs', 'segments', 'gigs', 'segmentRatings', 'outlines', 'sources'];
// Data saved by Blocks 4 and 5 has no outlines, sources or dismissed list; it still loads, with empty ones.
const REQUIRED_KEYS = KEYS.filter((k) => k !== 'outlines' && k !== 'sources');

// dismissed (outline ids whose nudge was sent away) is the browser's own list; it is never part of the merged export.
export const emptyAdditions = () => ({ v: 1, talks: [], versions: [], paragraphs: [], segments: [], gigs: [], segmentRatings: [], outlines: [], sources: [], dismissed: [] });
const hasExportAdditions = (additions) => KEYS.some((k) => additions[k].length > 0);
export const hasAdditions = (additions) => hasExportAdditions(additions) || additions.dismissed.length > 0;

/** Read what this browser saved. Bad data is reported and left where it is; it is never overwritten here. */
export function loadAdditions(storage) {
  try {
    const raw = storage.getItem(STORE_KEY);
    if (raw === null || raw === undefined) return { additions: emptyAdditions(), ignored: false };
    const parsed = JSON.parse(raw);
    const fine = parsed && typeof parsed === 'object' && parsed.v === 1 && REQUIRED_KEYS.every((k) => Array.isArray(parsed[k])) && (parsed.outlines === undefined || Array.isArray(parsed.outlines)) && (parsed.sources === undefined || Array.isArray(parsed.sources)) && (parsed.dismissed === undefined || (Array.isArray(parsed.dismissed) && parsed.dismissed.every((id) => typeof id === 'string')));
    if (!fine) return { additions: emptyAdditions(), ignored: true };
    return { additions: { v: 1, ...Object.fromEntries(KEYS.map((k) => [k, parsed[k] ?? []])), dismissed: parsed.dismissed ?? [] }, ignored: false };
  } catch {
    return { additions: emptyAdditions(), ignored: true };
  }
}

/** The sample speaker's export with this browser's additions added at the end of each list. */
export function mergeAdditions(fixture, additions) {
  return { ...fixture, ...Object.fromEntries(KEYS.map((k) => [k, [...fixture[k], ...additions[k]]])) };
}

export const errorsOf = (data) => validateExportFile(data).problems.filter((p) => p.severity === 'error').map((p) => `${p.path} ${p.code}`);

/** The data every screen draws: the merged export when it is valid, else the sample alone with a plain notice. */
export function loadMerged(fixture, storage) {
  const { additions, ignored } = loadAdditions(storage);
  if (ignored) return { data: fixture, added: false, notice: 'We could not read your saved talks, so we are showing the sample speaker.' };
  if (!hasExportAdditions(additions)) return { data: fixture, added: false, notice: null };
  const merged = mergeAdditions(fixture, additions);
  if (errorsOf(merged).length > 0) return { data: fixture, added: false, notice: 'We could not read your saved talks, so we are showing the sample speaker.' };
  return { data: merged, added: true, notice: null };
}

/** Validate the whole merged export with these additions, then write once. */
export function commit(storage, fixture, next) {
  const problems = errorsOf(mergeAdditions(fixture, next));
  if (problems.length > 0) return { ok: false, code: 'INVALID', problems };
  try {
    storage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    return { ok: false, code: 'STORAGE' };
  }
  return { ok: true };
}

/** Remove everything this browser saved. Returns false when the browser refuses. */
export function clearAdditions(storage) {
  clearCache(storage);
  try {
    storage.removeItem(STORE_KEY);
    return true;
  } catch {
    return false;
  }
}
