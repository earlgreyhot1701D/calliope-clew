// Job: Find the signed-in speaker of a request from its session cookie only, or null for demo mode; never from anything in a body.
import { createServerAuth, getSessionCookie } from '@aws-amplifygen3/auth-js/server';

/** The backend URL and publishable key from the server's environment, or null when this copy has no backend. */
export function backendEnv(env = process.env) {
  const url = env.AMPLIFY_BACKEND_URL;
  const key = env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

/**
 * A request with no session cookie costs no network call. With one, the backend says whose session it is.
 * @param {any} cookies the request's cookies: Next's cookies(), a Headers, a Request or a Cookie header string
 * @param {{env?: Record<string, string | undefined>, makeAuth?: typeof createServerAuth}} [options]
 * @returns {Promise<{id: string, name: string, token: string} | null>}
 */
export async function speakerOf(cookies, { env = process.env, makeAuth = createServerAuth } = {}) {
  const backend = backendEnv(env);
  if (!backend) return null;
  const baseUrl = `${backend.url}/auth`;
  try {
    if (!getSessionCookie(cookies, { baseUrl })) return null;
    const { data, error } = await makeAuth({ baseUrl, publishableKey: backend.key, cookies }).getSession();
    const session = data?.session;
    if (error || !session?.user?.id || !session.access_token) return null;
    const name = typeof session.user.name === 'string' && session.user.name.trim() !== '' ? session.user.name.trim() : 'Speaker';
    return { id: session.user.id, name, token: session.access_token };
  } catch {
    return null;
  }
}
