// Job: POST /api/pick: validate the invite and candidates (built on the server when signed in), pass the guard, ask Nova to pick and order, verify the reply, and answer with ids, reasons and gaps only.
import { converse } from "../../../server/nova.js";
import { loadOwnExport } from "../../../server/own-data.js";
import { accountPickInput } from "../../../server/pick-server.js";
import { backendEnv, speakerOf } from "../../../server/session.js";
import { speakerClient } from "../../../server/speaker-client.js";
import { checkPickRequest, PICK_LIMITS } from "../../../server/pick-request.js";
import { buildPickPrompt } from "../../../server/pick-prompt.js";
import { guardCall } from "../../../server/route-guard.js";
import { checkOrigin, readLimited } from "../../../server/split-request.js";
import { verifyPick } from "../../../server/verify-pick.js";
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
    console.info(`pick result=${reason} ms=${Date.now() - started}${extra}`);
    return reply({ source: "simple", reason });
  };
  // Refuse a cross-site request before reading anything.
  if (!checkOrigin(request.headers)) return reply({ error: "BAD_ORIGIN" }, 403);
  let rawBody: string | null;
  try {
    rawBody = await readLimited(request.body, PICK_LIMITS.bodyBytes);
  } catch {
    return reply({ error: "BAD_SHAPE" }, 400);
  }
  // Signed in: the candidates are built here from the speaker's own rows; signed out: the Block 5 path.
  const speaker = await speakerOf(request.headers);
  const backend = backendEnv();
  // Signed in, the guard runs inside accountPickInput before the speaker's rows are read.
  let decision: { ok: boolean; reason?: string } = { ok: true };
  const checked = speaker && backend
    ? await accountPickInput({
        method: request.method,
        headers: request.headers,
        rawBody,
        speaker,
        guard: async () => {
          const g = await guardCall(request, "pick", { speakerId: speaker.id });
          decision = g.decision;
          return g.decision;
        },
        load: () => loadOwnExport(speaker, speakerClient(backend, speaker.token)),
      })
    : checkPickRequest({ method: request.method, headers: request.headers, rawBody });
  if (!checked.ok && "guarded" in checked) return simple(checked.guarded.reason);
  if (!checked.ok) {
    console.info(`pick rejected=${checked.code}`);
    return reply({ error: checked.code }, checked.status);
  }
  if (!(speaker && backend)) {
    const guard = await guardCall(request, "pick");
    reply = replyWith(guard.setCookie);
    decision = guard.decision;
  }
  if (!decision.ok) return simple(decision.reason ?? "GUARD_DOWN");
  const prompt = buildPickPrompt(checked.invite, checked.candidates);
  const answer = await converse(prompt);
  if (!answer.ok) return simple(answer.code);
  const usage = ` n=${checked.candidates.length} in=${answer.usage.inputTokens} out=${answer.usage.outputTokens}`;
  const verdict = verifyPick(answer.text, checked.candidates, prompt.labels);
  if (!verdict.ok) return simple(verdict.reason, usage);
  const idOf = new Map(prompt.labels.map((label, i) => [label, checked.candidates[i].id]));
  const picks = verdict.picks.map((p) => ({ segmentId: idOf.get(p.label) as string, why: p.why }));
  console.info(`pick result=ok ms=${Date.now() - started}${usage} picks=${picks.length} gaps=${verdict.gaps.length} unknown=${verdict.dropped.unknown} dup=${verdict.dropped.duplicate} fence=${verdict.fenceStripped ? 1 : 0}`);
  return reply({ source: "model", picks, gaps: verdict.gaps, dropped: verdict.dropped, fenceStripped: verdict.fenceStripped, usage: answer.usage });
}
