// Job: Decide whether one model call may happen: the daily cap, the per-IP and per-session limits, counted in Postgres, failing closed.
import { hashKeyFor, scopeHash } from './hash-key.js';

export const DEFAULT_DAILY_CAP = 200;
export const LIMITS = Object.freeze({ ipDay: 60, ipHour: 20, sessionHour: 15 });
// take_model_call returns the 1-based index of the scope at its limit; the order of the scopes below fixes the meaning.
const TRIPPED = [null, { reason: 'CAP', kind: 'global' }, { reason: 'RATE', kind: 'ip_day' }, { reason: 'RATE', kind: 'ip_hour' }, { reason: 'RATE', kind: 'session_hour' }];

/** DAILY_MODEL_CAP from the environment, or 200 when it is missing or not a whole number of at least 1. */
export function dailyCap(env) {
  const raw = env.DAILY_MODEL_CAP;
  const n = Number(raw);
  if (raw !== undefined && Number.isInteger(n) && n >= 1) return n;
  if (raw !== undefined) console.info('guard cap default');
  return DEFAULT_DAILY_CAP;
}

/**
 * The scopes and limits for one call, in the fixed order. Keys are hashes; the raw IP and session never appear.
 * @param {{ip: string, session: string, now: Date, key: string, cap: number}} input
 */
export function scopesFor({ ip, session, now, key, cap }) {
  const day = now.toISOString().slice(0, 10);
  const hour = `h${String(now.getUTCHours()).padStart(2, '0')}`;
  const ipKey = scopeHash(key, 'ip', ip);
  const sessionKey = scopeHash(key, 'ses', session);
  return {
    day,
    scopes: ['global', `ip:${ipKey}:d`, `ip:${ipKey}:${hour}`, `ses:${sessionKey}:${hour}`],
    limits: [cap, LIMITS.ipDay, LIMITS.ipHour, LIMITS.sessionHour],
  };
}

/**
 * One model call, checked and counted. A refused call is not counted. Any failure, including a missing key when deployed,
 * refuses the call (fail closed).
 * @param {{ip: string, session: string, now?: Date, env?: Record<string, string | undefined>, take: (day: string, scopes: string[], limits: number[]) => Promise<number>}} input
 * @returns {Promise<{ok: true} | {ok: false, reason: 'CAP' | 'RATE' | 'GUARD_DOWN', kind: string}>}
 */
export async function takeModelCall({ ip, session, now = new Date(), env = process.env, take }) {
  const key = hashKeyFor(env);
  if (!key) return { ok: false, reason: 'GUARD_DOWN', kind: 'no_key' };
  const { day, scopes, limits } = scopesFor({ ip, session, now, key, cap: dailyCap(env) });
  let index;
  try {
    index = await take(day, scopes, limits);
  } catch {
    return { ok: false, reason: 'GUARD_DOWN', kind: 'store' };
  }
  if (index === 0) return { ok: true };
  return TRIPPED[index] ? { ok: false, ...TRIPPED[index] } : { ok: false, reason: 'GUARD_DOWN', kind: 'store' };
}

/** The log line for a guard decision: the decision and its kind only. */
export const guardLine = (route, decision) => `${route} guard=${decision.ok ? 'allowed' : decision.reason}${decision.ok ? '' : ` kind=${decision.kind}`}`;
