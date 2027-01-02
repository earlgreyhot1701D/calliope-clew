// Job: The one browser client for sign-in, created from the URL and publishable key the server passed down, with the session kept in a cookie the server can read.
import { createClient } from '@aws-amplifygen3/backend-client-js';

let client = null;
let madeFor = '';

/**
 * sessionStore 'cookie' keeps a deployed app's token-mode session in __Host-<storageKey>.session on our own host,
 * where createServerAuth finds it. On the local stack (cookie mode) the SDK ignores it and uses the backend's cookie.
 * @param {{url: string, key: string}} backend
 */
export function backendClient(backend) {
  if (!client || madeFor !== backend.url) {
    client = createClient(backend.url, backend.key, { auth: { sessionStore: 'cookie' } });
    madeFor = backend.url;
  }
  return client;
}
