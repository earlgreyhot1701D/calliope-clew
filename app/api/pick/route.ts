// Job: POST /api/pick: validate the invite and candidates, ask Nova to pick and order, verify the reply, and answer with ids, reasons and gaps only.
import { liveCap } from "../../../server/call-cap.js";
import { converse } from "../../../server/nova.js";
import { checkPickRequest, PICK_LIMITS } from "../../../server/pick-request.js";
import { buildPickPrompt } from "../../../server/pick-prompt.js";
import { checkOrigin, readLimited } from "../../../server/split-request.js";
import { verifyPick } from "../../../server/verify-pick.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS });
const simple = (reason: string, started: number, extra = "") => {
  console.info(`pick result=${reason} ms=${Date.now() - started}${extra}`);
  return reply({ source: "simple", reason });
};

export async function POST(request: Request) {
  const started = Date.now();
  // Refuse a cross-site request before reading anything.
  if (!checkOrigin(request.headers)) return reply({ error: "BAD_ORIGIN" }, 403);
  let rawBody: string | null;
  try {
    rawBody = await readLimited(request.body, PICK_LIMITS.bodyBytes);
  } catch {
    return reply({ error: "BAD_SHAPE" }, 400);
  }
  const checked = checkPickRequest({ method: request.method, headers: request.headers, rawBody });
  if (!checked.ok) {
    console.info(`pick rejected=${checked.code}`);
    return reply({ error: checked.code }, checked.status);
  }
  if (!liveCap.tryTake()) return simple("CAP", started);
  const prompt = buildPickPrompt(checked.invite, checked.candidates);
  const answer = await converse(prompt);
  if (!answer.ok) return simple(answer.code, started);
  const usage = ` n=${checked.candidates.length} in=${answer.usage.inputTokens} out=${answer.usage.outputTokens}`;
  const verdict = verifyPick(answer.text, checked.candidates, prompt.labels);
  if (!verdict.ok) return simple(verdict.reason, started, usage);
  const idOf = new Map(prompt.labels.map((label, i) => [label, checked.candidates[i].id]));
  const picks = verdict.picks.map((p) => ({ segmentId: idOf.get(p.label) as string, why: p.why }));
  console.info(`pick result=ok ms=${Date.now() - started}${usage} picks=${picks.length} gaps=${verdict.gaps.length} unknown=${verdict.dropped.unknown} dup=${verdict.dropped.duplicate} fence=${verdict.fenceStripped ? 1 : 0}`);
  return reply({ source: "model", picks, gaps: verdict.gaps, dropped: verdict.dropped, fenceStripped: verdict.fenceStripped, usage: answer.usage });
}
