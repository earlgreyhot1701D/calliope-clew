// Job: Load the two sample fixtures and build the model every page draws from, with or without this browser's saved talks.
import sampleInvite from "../../demo/sample-invite.json";
import dana from "../../demo/dana-okafor.json";
import { loadMerged, versionFor } from "../demo-store.js";
import { buildModel, type ModelResult } from "./model";
export function loadDemo(): ModelResult {
  try {
    return buildModel(dana, sampleInvite);
  } catch {
    return { ok: false, problems: ["load failed"] };
  }
}
/** The sample speaker's data with whatever this browser saved on top, and a plain notice when saved data was unreadable. */
export function loadSaved(storage: Storage): { result: ModelResult; added: boolean; notice: string | null } {
  try {
    const merged = loadMerged(dana, storage);
    const result = buildModel(merged.data, sampleInvite);
    return result.ok ? { result, added: merged.added, notice: merged.notice } : { result: loadDemo(), added: false, notice: merged.notice };
  } catch {
    return { result: loadDemo(), added: false, notice: null };
  }
}
export const sampleData = dana;
export { versionFor };
export const sampleInviteData = sampleInvite;
