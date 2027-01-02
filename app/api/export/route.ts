// Job: GET /api/export: the signed-in speaker's own rows as one ExportFile, read as the speaker; nothing for anyone signed out.
import { exportOnly } from "../../../lib/export-file.js";
import { loadOwnExport } from "../../../server/own-data.js";
import { backendEnv, speakerOf } from "../../../server/session.js";
import { speakerClient } from "../../../server/speaker-client.js";
import { checkOrigin } from "../../../server/split-request.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const HEADERS = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  const started = Date.now();
  const answer = (body: unknown, status: number, code: string) => {
    console.info(`export result=${code} ms=${Date.now() - started}`);
    return Response.json(body, { status, headers: HEADERS });
  };
  if (!checkOrigin(request.headers)) return answer({ error: "BAD_ORIGIN" }, 403, "BAD_ORIGIN");
  const speaker = await speakerOf(request.headers);
  const backend = backendEnv();
  if (!speaker || !backend) return answer({ error: "NOT_SIGNED_IN" }, 401, "NOT_SIGNED_IN");
  const own = await loadOwnExport(speaker, speakerClient(backend, speaker.token));
  if (!own.ok) return answer({ error: "LOAD_FAILED" }, 503, "LOAD_FAILED");
  return answer(exportOnly(own.data), 200, "ok");
}
