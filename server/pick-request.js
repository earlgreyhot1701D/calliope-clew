// Job: Check an incoming /api/pick request on the server: origin, JSON, sizes, the invite, every candidate, and the only-from rules.
import { createProblems, validateInvite } from '../contract/index.js';
import { chars } from '../contract/limits.js';
import { checkOrigin } from './split-request.js';

export const PICK_LIMITS = Object.freeze({ bodyBytes: 512 * 1024, candidates: 150, totalText: 300000, id: 64, title: 60, text: 100000 });
const KEYS = ['id', 'title', 'minutes', 'text', 'talkId', 'average', 'gigs'];

/** @returns {{ok: false, status: number, code: string}} */
const bad = (status, code) => ({ ok: false, status, code });
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const exactly = (v, keys) => Object.keys(v).length === keys.length && keys.every((k) => k in v);
const whole = (n, min) => Number.isInteger(n) && n >= min;

/**
 * @param {{method: string, headers: Headers, rawBody: string | null}} input rawBody is null when the body passed the size cap
 * @returns {{ok: true, invite: any, candidates: any[]} | {ok: false, status: number, code: string}}
 */
export function checkPickRequest({ method, headers, rawBody }) {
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
  if (!plain(body) || !exactly(body, ['invite', 'candidates']) || !Array.isArray(body.candidates) || body.candidates.length === 0) return bad(400, 'BAD_SHAPE');
  if (body.candidates.length > PICK_LIMITS.candidates) return bad(400, 'TOO_MANY');
  const ids = new Set();
  let total = 0;
  for (const c of body.candidates) {
    if (!plain(c) || !exactly(c, KEYS)) return bad(400, 'BAD_SHAPE');
    if (typeof c.id !== 'string' || c.id === '' || chars(c.id) > PICK_LIMITS.id) return bad(400, 'BAD_SHAPE');
    if (typeof c.talkId !== 'string' || c.talkId === '' || chars(c.talkId) > PICK_LIMITS.id) return bad(400, 'BAD_SHAPE');
    if (typeof c.title !== 'string' || c.title === '' || chars(c.title) > PICK_LIMITS.title) return bad(400, 'BAD_SHAPE');
    if (typeof c.text !== 'string' || c.text === '' || chars(c.text) > PICK_LIMITS.text) return bad(400, 'BAD_SHAPE');
    if (!whole(c.minutes, 1) || !whole(c.gigs, 0)) return bad(400, 'BAD_SHAPE');
    if (c.average !== null && !(typeof c.average === 'number' && Number.isFinite(c.average) && c.average >= 1 && c.average <= 5)) return bad(400, 'BAD_SHAPE');
    if (ids.has(c.id)) return bad(400, 'DUPLICATE_ID');
    ids.add(c.id);
    total += chars(c.text);
    if (total > PICK_LIMITS.totalText) return bad(400, 'TOO_LONG');
  }
  const problems = createProblems();
  validateInvite(body.invite, problems, 'invite', { talkIds: new Set(body.candidates.map((c) => c.talkId)) });
  const errors = problems.errors();
  if (errors.some((e) => e.code === 'UNKNOWN_ONLY_TALK')) return bad(400, 'UNKNOWN_ONLY_TALK');
  if (errors.length > 0) return bad(400, 'BAD_INVITE');
  if ('onlyTalkId' in body.invite && body.candidates.some((c) => c.talkId !== body.invite.onlyTalkId)) return bad(400, 'OTHER_TALK');
  return { ok: true, invite: body.invite, candidates: body.candidates };
}
