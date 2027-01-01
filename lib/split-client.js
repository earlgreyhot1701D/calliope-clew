// Job: The browser side of /api/split: check the caps, ask once with a timeout, and fall back to the simple split on any failure.
import { draftsFromGroups, fallbackDrafts } from './segments.js';

const LIMITS = { paragraphs: 2000, chars: 100000 };
const TIMEOUT_MS = 25000;

/**
 * Ask the route to group paragraphs. Never throws.
 * @param {Array<{id: string, text: string}>} paragraphs
 * @param {{fetchFn?: typeof fetch, timeoutMs?: number}} [options]
 * @returns {Promise<{source: 'model', groups: Array<{title: string, paragraphIds: string[]}>, usage?: object} | {source: 'simple', reason: string}>}
 */
export async function requestSplit(paragraphs, { fetchFn = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  if (paragraphs.length < 2) return { source: 'simple', reason: 'TOO_SHORT' };
  if (paragraphs.length > LIMITS.paragraphs) return { source: 'simple', reason: 'TOO_MANY' };
  if (paragraphs.reduce((sum, p) => sum + Array.from(p.text).length, 0) > LIMITS.chars) return { source: 'simple', reason: 'TOO_LONG' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn('/api/split', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ paragraphs: paragraphs.map((p) => ({ id: p.id, text: p.text })) }),
      signal: controller.signal,
    });
    const body = await response.json();
    if (body?.source === 'model' && Array.isArray(body.groups)) return { source: 'model', groups: body.groups, usage: body.usage };
    if (body?.source === 'simple' && typeof body.reason === 'string') return { source: 'simple', reason: body.reason };
    if (typeof body?.error === 'string') return { source: 'simple', reason: body.error };
    return { source: 'simple', reason: 'BAD_RESPONSE' };
  } catch (error) {
    return { source: 'simple', reason: error?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK' };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The drafts to show: the model's groups when they check out against the stored paragraphs, else one per slide or heading.
 * @param {Array<{id: string, text: string, origin: string, kind: string}>} paragraphs
 * @param {{fetchFn?: typeof fetch, timeoutMs?: number}} [options]
 * @returns {Promise<{drafts: import('./segments.js').Draft[], source: 'model' | 'simple', reason?: string, usage?: object}>}
 */
export async function proposeSegments(paragraphs, options) {
  const answer = await requestSplit(paragraphs, options);
  if (answer.source === 'model') {
    const drafts = draftsFromGroups(answer.groups, paragraphs);
    if (drafts) return { drafts, source: 'model', usage: answer.usage };
    return { drafts: fallbackDrafts(paragraphs), source: 'simple', reason: 'BAD_GROUPS' };
  }
  return { drafts: fallbackDrafts(paragraphs), source: 'simple', reason: answer.reason };
}
