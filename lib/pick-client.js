// Job: The browser side of /api/pick: reuse the last verified reply, or ask once with a timeout, and fall back to the rating pick on any failure.
import { fallbackPicks } from './fallback-pick.js';
import { fitToMinutes, totalOf } from './fit.js';
import { rowsFrom } from './outline-rows.js';
import { readCache, signatureOf, writeCache } from './pick-cache.js';

const TIMEOUT_MS = 25000;
const SEND_KEYS = ['id', 'title', 'minutes', 'text', 'talkId', 'average', 'gigs'];

/**
 * @typedef {{segmentId: string, title: string, minutes: number, average: number | null, why: string}} Row
 * @typedef {{source: 'model' | 'reused' | 'fallback' | 'empty' | 'none', rows: Row[], gaps: string[], total: number, trimmed: number, reason?: string, usage?: object}} Built
 */

/** @returns {Built} */
function finish(source, candidates, invite, picks, gaps, extra = {}) {
  const { kept, trimmed } = fitToMinutes(rowsFrom(candidates, picks), invite.minutes);
  return { source, rows: kept, gaps, total: totalOf(kept), trimmed, ...extra };
}

/**
 * Build an outline. Never throws: every failure becomes the fallback (or the "empty" answer) with a reason code.
 * @param {{invite: any, candidates: any[], fetchFn?: typeof fetch, storage?: Storage | null, timeoutMs?: number, account?: boolean}} input
 * Signed in (account), only the invite is sent: the server builds the candidates from the speaker's own rows.
 * @returns {Promise<Built>}
 */
export async function buildOutline({ invite, candidates, fetchFn = globalThis.fetch, storage = null, timeoutMs = TIMEOUT_MS, account = false }) {
  if (candidates.length === 0) return { source: 'none', rows: [], gaps: [], total: 0, trimmed: 0 };
  const signature = signatureOf(invite, candidates);
  const kept = storage ? readCache(storage) : null;
  if (kept && kept.signature === signature) {
    const mapped = rowsFrom(candidates, kept.reply.picks);
    if (mapped.length === kept.reply.picks.length && (mapped.length > 0 || kept.reply.gaps.length > 0)) {
      return finish('reused', candidates, invite, kept.reply.picks, kept.reply.gaps.map((g) => g.topic));
    }
  }
  const fallback = (reason) => finish('fallback', candidates, invite, fallbackPicks(candidates, invite.minutes), [], { reason });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn('/api/pick', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(account ? { invite } : { invite, candidates: candidates.map((c) => Object.fromEntries(SEND_KEYS.map((k) => [k, c[k]]))) }),
      signal: controller.signal,
    });
    const body = await response.json();
    if (body?.source === 'model' && Array.isArray(body.picks) && Array.isArray(body.gaps)) {
      const picks = body.picks.filter((p) => p && typeof p.segmentId === 'string' && typeof p.why === 'string');
      const gaps = body.gaps.filter((g) => g && typeof g.topic === 'string');
      const mapped = rowsFrom(candidates, picks);
      if (mapped.length === 0 && gaps.length === 0) return fallback('BAD_RESPONSE');
      if (storage) writeCache(storage, { signature, reply: { source: 'model', picks, gaps } });
      return finish('model', candidates, invite, picks, gaps.map((g) => g.topic), { usage: body.usage });
    }
    if (body?.source === 'simple' && body.reason === 'EMPTY_REPLY') return { source: 'empty', rows: [], gaps: [], total: 0, trimmed: 0, reason: 'EMPTY_REPLY' };
    if (body?.source === 'simple' && typeof body.reason === 'string') return fallback(body.reason);
    if (typeof body?.error === 'string') return fallback(body.error);
    return fallback('BAD_RESPONSE');
  } catch (error) {
    return fallback(error?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK');
  } finally {
    clearTimeout(timer);
  }
}
