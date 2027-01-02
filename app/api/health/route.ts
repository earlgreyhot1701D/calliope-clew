// Job: GET /api/health: one real database read so the backend stays awake; answers only whether it worked.
import { readOneCounter } from "../../../server/guard-db.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// TEMPORARY (Block 8 point 4): which address headers arrive, as counts and 0/1 flags only. Removed before production.
const PROBE = ["x-real-ip", "cloudfront-viewer-address", "true-client-ip", "forwarded", "x-amzn-remote-ip", "x-client-ip"];
function probe(headers: Headers): string {
  const xff = (headers.get("x-forwarded-for") ?? "").split(",").filter((e) => e.trim()).length;
  return [`xff=${xff}`, ...PROBE.map((name, i) => `h${i}=${headers.has(name) ? 1 : 0}`)].join(" ");
}
export async function GET(request: Request) {
  const started = Date.now();
  let ok = true;
  try {
    await readOneCounter();
  } catch {
    ok = false;
  }
  const code = ok ? "ok" : "down";
  const counts = probe(request.headers);
  console.info(`health result=${code} ms=${Date.now() - started} ${counts}`);
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
