// Job: GET /api/health: one real database read so the backend stays awake; answers only whether it worked.
import { readOneCounter } from "../../../server/guard-db.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const started = Date.now();
  let ok = true;
  try {
    await readOneCounter();
  } catch {
    ok = false;
  }
  const code = ok ? "ok" : "down";
  console.info(`health result=${code} ms=${Date.now() - started}`);
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}