// Job: For any page, decide from the request's session whether it shows the demo or the signed-in speaker's own data, and build its model.
import { cookies } from "next/headers";
import { loadDemo } from "../lib/ui/demo";
import { buildModel, type ModelResult } from "../lib/ui/model";
import { inviteFor } from "../lib/starter-invite.js";
import { loadOwnExport } from "../server/own-data.js";
import { backendEnv, speakerOf } from "../server/session.js";
import { speakerClient } from "../server/speaker-client.js";
export type Account = { id: string; name: string; data: any } | null;
export type PageData = { account: Account; result: ModelResult };
export async function pageData(): Promise<PageData> {
  const speaker = await speakerOf(await cookies());
  const backend = backendEnv();
  // No session cookie: the demo, from the fixture, with no network call.
  if (!speaker || !backend) return { account: null, result: loadDemo() };
  const own = await loadOwnExport(speaker, speakerClient(backend, speaker.token));
  if (!own.ok) return { account: { id: speaker.id, name: speaker.name, data: null }, result: { ok: false, problems: own.codes } };
  try {
    return { account: { id: speaker.id, name: speaker.name, data: own.data }, result: buildModel(own.data, inviteFor(own.data)) };
  } catch {
    return { account: { id: speaker.id, name: speaker.name, data: null }, result: { ok: false, problems: ["MODEL_FAILED"] } };
  }
}
