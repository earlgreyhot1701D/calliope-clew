// Job: A Data API client that acts as one signed-in speaker, sending their own JWT, so row-level security decides every row it sees or writes.
import { createClient } from '@aws-amplifygen3/backend-client-js';

/**
 * Never service_role: the publishable key plus the speaker's JWT, so the owner-only policies apply.
 * @param {{url: string, key: string}} backend
 * @param {string} token the speaker's access token from their session
 */
export function speakerClient(backend, token) {
  return createClient(backend.url, backend.key, { webTokenProvider: () => token });
}
