// Job: POST /api/split: validate the request, ask Nova to group paragraphs, verify the reply, and answer with ids and titles only.
import { liveCap } from "../../../server/call-cap.js";
import { converseSplit } from "../../../server/nova.js";
import { buildPrompt } from "../../../server/split-prompt.js";
import { SPLIT_LIMITS, checkOrigin, checkRequest, readLimited } from "../../../server/split-request.js";
import { verifySplit } from "../../../server/verify.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS });
const simple = (reason: string, started: number, extra = "") => {
  console.info(`split result=${reason} ms=${Date.now() - started}${extra}`);
  return reply({ source: "simple", reason });
};

export async function POST(request: Request) {
  const started = Date.now();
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
  if (!liveCap.tryTake()) return simple("CAP", started);
  const prompt = buildPrompt(checked.paragraphs);
  const answer = await converseSplit(prompt);
  if (!answer.ok) return simple(answer.code, started);
  const usage = ` n=${checked.paragraphs.length} in=${answer.usage.inputTokens} out=${answer.usage.outputTokens}`;
  const verdict = verifySplit(answer.text, prompt.labels);
  if (!verdict.ok) return simple(verdict.reason, started, usage);
  const idOf = new Map(prompt.labels.map((label, i) => [label, checked.paragraphs[i].id]));
  const groups = verdict.groups.map((g) => ({ title: g.title, paragraphIds: g.labels.map((label) => idOf.get(label) as string) }));
  console.info(`split result=ok ms=${Date.now() - started}${usage} fence=${verdict.fenceStripped ? 1 : 0}`);
  return reply({ source: "model", groups, usage: answer.usage, fenceStripped: verdict.fenceStripped });
}
