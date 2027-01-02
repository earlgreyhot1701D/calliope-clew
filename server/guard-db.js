// Job: The one service_role client, used only for the usage_counter table (take_model_call and the keep-alive read); server-side only.
import { createClient } from '@aws-amplifygen3/backend-client-js';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';

let client = null;

// Created on first use, never at import, so the build and CI need no backend and no AWS credentials.
function admin() {
  if (!client) {
    const url = process.env.AMPLIFY_BACKEND_URL;
    if (!url) throw new Error('NO_BACKEND');
    client = createClient(url, { awsCredentialsProvider: fromNodeProviderChain() });
  }
  return client;
}

/**
 * Check and count every scope in one statement. Returns 0 when allowed, else the 1-based index of the scope at its limit.
 * Throws on any failure; the guard turns that into GUARD_DOWN.
 * @param {string} day @param {string[]} scopes @param {number[]} limits
 */
export async function takeFromDb(day, scopes, limits) {
  const { data, error } = await admin().rpc('take_model_call', { p_day: day, p_scopes: scopes, p_limits: limits });
  if (error) throw new Error('GUARD_RPC');
  if (!Number.isInteger(data)) throw new Error('GUARD_REPLY');
  return data;
}

/** The keep-alive read: one real query on usage_counter (at most one row), so the backend counts as used. Returns nothing. */
export async function readOneCounter() {
  const { error } = await admin().from('usage_counter').select('day').limit(1);
  if (error) throw new Error('HEALTH_READ');
}