// Job: For a signed-in speaker, turn a /api/pick request into the invite plus candidates built on the server from their own rows; anything the browser sends as candidates is ignored.
import { createProblems, validateInvite } from '../contract/index.js';
import { chars } from '../contract/limits.js';
import { buildCandidates } from '../lib/candidates.js';
import { PICK_LIMITS } from './pick-request.js';
import { checkOrigin } from './split-request.js';

const SEND_KEYS = ['id', 'title', 'minutes', 'text', 'talkId', 'average', 'gigs'];
const bad = (status, code) => ({ ok: false, status, code });
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * The usage guard runs after the shape and session checks and before the speaker's rows are read, so a refused call reads nothing.
 * @param {{method: string, headers: Headers, rawBody: string | null, speaker: {id: string}, guard: () => Promise<{ok: boolean, reason?: string}>, load: () => Promise<{ok: boolean, data?: any}>}} input
 * @returns {Promise<{ok: true, invite: any, candidates: any[]} | {ok: false, status: number, code: string} | {ok: false, guarded: {ok: false, reason: string}}>}
 */
export async function accountPickInput({ method, headers, rawBody, speaker, guard, load }) {
  if (method !== 'POST') return bad(405, 'BAD_METHOD');
  if (!checkOrigin(headers)) return bad(403, 'BAD_ORIGIN');
  if (!(headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return bad(415, 'BAD_TYPE');
  if (rawBody === null || rawBody.length > PICK_LIMITS.bodyBytes) return bad(413, 'TOO_BIG');
  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return bad(400, 'BAD_SHAPE');
  }
  if (!plain(body) || !plain(body.invite)) return bad(400, 'BAD_SHAPE');
  if (!speaker) return bad(401, 'NOT_SIGNED_IN');
  const decision = await guard();
  if (!decision.ok) return { ok: false, guarded: decision };
  const own = await load();
  if (!own.ok) return bad(503, 'LOAD_FAILED');
  const problems = createProblems();
  validateInvite(body.invite, problems, 'invite', { talkIds: new Set(own.data.talks.map((t) => t.id)) });
  const errors = problems.errors();
  if (errors.some((e) => e.code === 'UNKNOWN_ONLY_TALK')) return bad(400, 'UNKNOWN_ONLY_TALK');
  if (errors.length > 0) return bad(400, 'BAD_INVITE');
  // The candidates come from the speaker's own live segments, never from the request.
  const found = buildCandidates(own.data, { onlyTalkId: body.invite.onlyTalkId });
  if (!found.ok) return bad(400, found.code);
  if (found.candidates.length > PICK_LIMITS.candidates) return bad(400, 'TOO_MANY');
  const total = found.candidates.reduce((sum, c) => sum + chars(c.text), 0);
  if (total > PICK_LIMITS.totalText) return bad(400, 'TOO_LONG');
  const candidates = found.candidates.map((c) => Object.fromEntries(SEND_KEYS.map((k) => [k, c[k]])));
  return { ok: true, invite: body.invite, candidates };
}
