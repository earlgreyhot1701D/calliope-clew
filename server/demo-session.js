// Job: The demo visitor's session for the rate limit: read the random cc_sid cookie, or make one and the Set-Cookie line for it.
import { randomBytes } from 'node:crypto';

const NAME = 'cc_sid';
const SHAPE = /^[A-Za-z0-9_-]{22}$/;

/**
 * @param {string | null} cookieHeader the request's Cookie header
 * @param {boolean} https whether the request came over https
 * @returns {{id: string, setCookie: string | null}}
 */
export function demoSession(cookieHeader, https) {
  for (const part of (cookieHeader ?? '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === NAME && SHAPE.test(rest.join('='))) return { id: rest.join('='), setCookie: null };
  }
  const id = randomBytes(16).toString('base64url');
  return { id, setCookie: `${NAME}=${id}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=86400${https ? '; Secure' : ''}` };
}
