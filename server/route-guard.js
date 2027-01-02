// Job: Run the guard for one model route request: find the IP and session, check and count the call, and log the decision alone.
import { clientIp } from './client-ip.js';
import { demoSession } from './demo-session.js';
import { guardLine, takeModelCall } from './guard.js';
import { takeFromDb } from './guard-db.js';

/**
 * @param {Request} request
 * @param {'pick' | 'split'} route
 * @param {{speakerId?: string | null, take?: typeof takeFromDb, env?: Record<string, string | undefined>}} [options]
 * @returns {Promise<{decision: {ok: true} | {ok: false, reason: string, kind: string}, setCookie: string | null}>}
 */
export async function guardCall(request, route, { speakerId = null, take = takeFromDb, env = process.env } = {}) {
  const https = new URL(request.url).protocol === 'https:';
  const demo = speakerId ? null : demoSession(request.headers.get('cookie'), https);
  const session = speakerId ? `user:${speakerId}` : `demo:${demo.id}`;
  const decision = await takeModelCall({ ip: clientIp(request.headers, env), session, env, take });
  console.info(guardLine(route, decision));
  return { decision, setCookie: demo ? demo.setCookie : null };
}
