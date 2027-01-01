// Job: The only file that talks to Bedrock: one Converse call to Nova 2 Lite with a timeout, mapped to plain error codes.
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';

export const MODEL_ID = 'global.amazon.nova-2-lite-v1:0';
const REGION = 'us-east-1';
const TIMEOUT_MS = 20000;

let client = null;
// Created on the first call, never at import, so the build and CI need no AWS credentials.
function getClient() {
  if (!client) client = new BedrockRuntimeClient({ region: REGION, maxAttempts: 1 });
  return client;
}

function codeFor(error) {
  const name = typeof error?.name === 'string' ? error.name : '';
  if (name === 'AbortError' || name === 'TimeoutError') return 'TIMEOUT';
  if (/Credential|ExpiredToken|UnrecognizedClient/i.test(name)) return 'NO_CREDENTIALS';
  if (name === 'AccessDeniedException') return 'DENIED';
  if (name === 'ThrottlingException' || name === 'ServiceQuotaExceededException') return 'THROTTLED';
  return 'MODEL_ERROR';
}

/**
 * One model call, no retry. Returns a code only on failure; the SDK's message is never passed on.
 * @param {{system: string, user: string, maxTokens: number}} prompt
 * @param {{send?: (command: unknown, options: {abortSignal: AbortSignal}) => Promise<any>, timeoutMs?: number}} [options]
 * @returns {Promise<{ok: true, text: string, usage: {inputTokens: number, outputTokens: number}} | {ok: false, code: string}>}
 */
export async function converse({ system, user, maxTokens }, { send, timeoutMs = TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const command = new ConverseCommand({
      modelId: MODEL_ID,
      system: [{ text: system }],
      messages: [{ role: 'user', content: [{ text: user }] }],
      inferenceConfig: { maxTokens, temperature: 0 },
    });
    const sender = send ?? ((c, o) => getClient().send(c, o));
    const reply = await sender(command, { abortSignal: controller.signal });
    const blocks = reply?.output?.message?.content;
    const text = Array.isArray(blocks) ? blocks.map((b) => (typeof b?.text === 'string' ? b.text : '')).join('') : '';
    if (!text) return { ok: false, code: 'NO_TEXT' };
    return {
      ok: true,
      text,
      usage: { inputTokens: Number(reply?.usage?.inputTokens) || 0, outputTokens: Number(reply?.usage?.outputTokens) || 0 },
    };
  } catch (error) {
    return { ok: false, code: codeFor(error) };
  } finally {
    clearTimeout(timer);
  }
}

// Block 4's name for the same call, kept so its route and tests do not change.
export const converseSplit = converse;
