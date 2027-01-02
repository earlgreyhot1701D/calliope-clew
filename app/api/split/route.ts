// Job: POST /api/split: validate the request, pass the guard, ask Nova to group paragraphs, verify the reply, and answer with ids and titles only.
import { converseSplit } from "../../../server/nova.js";
import { guardCall } from "../../../server/route-guard.js";
import { buildPrompt } from "../../../server/split-prompt.js";
import { SPLIT_LIMITS, checkOrigin, checkRequest, readLimited } from "../../../server/split-request.js";
import { verifySplit } from "../../../server/verify.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const HEADERS = { "Cache-Control": "no-store" };
// The demo session cookie, when one is new, travels only on this request's own response.
const replyWith = (cookie: string | null) => (body: unknown, status = 200) =>
  Response.json(body, { status, headers: cookie ? { ...HEADERS, "Set-Cookie": cookie } : HEADERS });
export async function POST(request: Request) {
  const started = Date.now();
  let reply = replyWith(null);
  const simple = (reason: string, extra = "") => {
    console.info(`split result=${reason} ms=${Date.now() - started}${extra}`);
    return reply({ source: "simple", reason });
  };
  // Refuse a cross-site request before reading anything.
  if (!checkOrigin(request.headers)) return reply({ error: "BAD_ORIGIN" }, 403);
  let rawBody: string | null;
  try {
    rawBody = await readLimited(request.body, SPLIT_LIMITS.bodyBytes);
  } catch {
    return reply({ error: "BAD_SHAPE" }, 400);
  }
  const checked = checkRequest({ method: request.method, headers: request.headers, rawBody });
  if (!checked.ok) {
    console.info(`split rejected=${checked.code}`);
    return reply({ error: checked.code }, checked.status);
  }
  const guard = await guardCall(request, "split");
  reply = replyWith(guard.setCookie);
  if (!guard.decision.ok) return simple(guard.decision.reason);
  const prompt = buildPrompt(checked.paragraphs);
  const answer = await converseSplit(prompt);
  if (!answer.ok) return simple(answer.code);
  const usage = ` n=${checked.paragraphs.length} in=${answer.usage.inputTokens} out=${answer.usage.outputTokens}`;
  const verdict = verifySplit(answer.text, prompt.labels);
  if (!verdict.ok) return simple(verdict.reason, usage);
  const idOf = new Map(prompt.labels.map((label, i) => [label, checked.paragraphs[i].id]));
  const groups = verdict.groups.map((g) => ({ title: g.title, paragraphIds: g.labels.map((label) => idOf.get(label) as string) }));
  console.info(`split result=ok ms=${Date.now() - started}${usage} fence=${verdict.fenceStripped ? 1 : 0}`);
  return reply({ source: "model", groups, usage: answer.usage, fenceStripped: verdict.fenceStripped });
}
