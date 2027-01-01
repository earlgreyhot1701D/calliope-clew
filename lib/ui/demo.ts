// Job: Load the two sample fixtures and build the model every page draws from.
import sampleInvite from "../../demo/sample-invite.json";
import dana from "../../demo/dana-okafor.json";
import { buildModel, type ModelResult } from "./model";

export function loadDemo(): ModelResult {
  try {
    return buildModel(dana, sampleInvite);
  } catch {
    return { ok: false, problems: ["load failed"] };
  }
}