// Job: Turn an IP or a session into a keyed hash for a usage scope, with USAGE_HASH_KEY, or a fixed dev key on the local stack only.
import { createHmac } from 'node:crypto';

const DEV_KEY = 'local-dev-only';
let warned = false;

/**
 * The key for scope hashes. Deployed (AMPLIFY_ENVIRONMENT_NAME is set) it must be USAGE_HASH_KEY, or there is no key.
 * @param {Record<string, string | undefined>} env
 * @returns {string | null}
 */
export function hashKeyFor(env) {
  if (env.USAGE_HASH_KEY) return env.USAGE_HASH_KEY;
  if (env.AMPLIFY_ENVIRONMENT_NAME) return null;
  if (!warned) {
    warned = true;
    console.info('guard dev key');
  }
  return DEV_KEY;
}

/** The first 32 hex characters of HMAC-SHA-256(key, "<label>:<value>"). The raw value never leaves this function. */
export function scopeHash(key, label, value) {
  return createHmac('sha256', key).update(`${label}:${value}`).digest('hex').slice(0, 32);
}
