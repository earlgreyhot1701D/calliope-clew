// Job: Build the Export my data file: the demo's sample plus this browser's saves, or a given account export; name it, and check it with the contract.
import { validateExportFile } from '../contract/index.js';
import { KEYS, loadAdditions, mergeAdditions } from './demo/load.js';
import { stamp, todayIso } from './demo/clock.js';

/** The demo export: the sample speaker with this browser's additions, never the dismissed list or any other key. */
export function demoExport(fixture, storage, clock = () => new Date()) {
  const { additions } = loadAdditions(storage);
  const merged = mergeAdditions(fixture, additions);
  const file = { schemaVersion: merged.schemaVersion, exportedAt: stamp(clock()), owner: merged.owner };
  for (const key of KEYS) file[key] = merged[key];
  return file;
}

/** Only the ExportFile's own keys go in the file, in the contract's order. */
export function exportOnly(data) {
  const file = { schemaVersion: data.schemaVersion, exportedAt: data.exportedAt, owner: { id: data.owner.id, displayName: data.owner.displayName } };
  for (const key of KEYS) file[key] = data[key];
  return file;
}

export const exportName = (clock = () => new Date()) => `calliope-clew-export-${todayIso(clock)}.json`;

/** @returns {{ok: true, text: string} | {ok: false}} the file's text only when the contract finds no error */
export function exportText(data) {
  const file = exportOnly(data);
  const errors = validateExportFile(file).problems.filter((p) => p.severity === 'error');
  return errors.length === 0 ? { ok: true, text: `${JSON.stringify(file, null, 2)}\n` } : { ok: false };
}
