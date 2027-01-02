// Job: The one import point for the browser-only demo store; it only re-exports the four files under lib/demo/.
export { newId, randomHex, stamp, todayIso } from './demo/clock.js';
export { clearAdditions, emptyAdditions, hasAdditions, loadAdditions, loadMerged, mergeAdditions, STORE_KEY } from './demo/load.js';
export { buildTalkRows, saveProposal, versionFor } from './demo/save-talk.js';
export { deleteGig, dismissNudge, saveGig, saveOutline, saveSource, updateGig } from './demo/save-memory.js';
