// Job: Check an incoming /api/split request on the server: same origin, JSON, body size and every caps, before any model call.
import { chars } from '../contract/limits.js';

export const SPLIT_LIMITS = Object.freeze({ bodyBytes: 512 * 1024, paragraphs: 2000, totalChars: 100000, idChars: 64 });

/** @returns {{ok: false, status: number, code: string}} */
const bad = (status, code) => ({ ok: false, status, code });

/** Same-origin only. No CORS headers are ever sent; a cross-site request is refused here. */
export function checkOrigin(headers) {
  const site = headers.get('sec-fetch-site');
  if (site) return site === 'same-origin' || site === 'none';
  const origin = headers.get('origin');
  const host = headers.get('host');
  if (origin) {
    try {
      return host !== null && new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return host !== null && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
}

/** Read a body stream as text, giving up as soon as it passes max bytes. Returns null when it is too big. */
export async function readLimited(stream, max) {
  if (!stream) return '';
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/**
 * Validate the method, headers and the parsed body. rawBody is the text, or null when it was over the size cap.
 * @param {{method: string, headers: Headers, rawBody: string | null}} input
 * @returns {{ok: true, paragraphs: Array<{id: string, text: string}>} | {ok: false, status: number, code: string}}
 */
export function checkRequest({ method, headers, rawBody }) {
  if (method !== 'POST') return bad(405, 'BAD_METHOD');
  if (!checkOrigin(headers)) return bad(403, 'BAD_ORIGIN');
  if (!(headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return bad(415, 'BAD_TYPE');
  if (rawBody === null || rawBody.length > SPLIT_LIMITS.bodyBytes) return bad(413, 'TOO_BIG');
  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return bad(400, 'BAD_SHAPE');
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some((k) => k !== 'paragraphs')) return bad(400, 'BAD_SHAPE');
  const list = body.paragraphs;
  if (!Array.isArray(list) || list.length === 0) return bad(400, 'BAD_SHAPE');
  if (list.length > SPLIT_LIMITS.paragraphs) return bad(400, 'TOO_MANY');
  const ids = new Set();
  let total = 0;
  for (const p of list) {
    if (p === null || typeof p !== 'object' || Array.isArray(p)) return bad(400, 'BAD_SHAPE');
    if (Object.keys(p).some((k) => k !== 'id' && k !== 'text') || typeof p.id !== 'string' || typeof p.text !== 'string') return bad(400, 'BAD_SHAPE');
    if (p.id.length === 0 || chars(p.id) > SPLIT_LIMITS.idChars || p.text.length === 0) return bad(400, 'BAD_SHAPE');
    if (ids.has(p.id)) return bad(400, 'DUPLICATE_ID');
    ids.add(p.id);
    total += chars(p.text);
    if (total > SPLIT_LIMITS.totalChars) return bad(400, 'TOO_LONG');
  }
  return { ok: true, paragraphs: list.map((p) => ({ id: p.id, text: p.text })) };
}
