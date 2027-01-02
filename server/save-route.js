// Job: Run one signed-in save request: same origin, size cap, a live session, the speaker's current data, then the save as the speaker.
import { loadOwnExport } from './own-data.js';
import { deleteGigForSpeaker, saveGigForSpeaker, saveOutlineForSpeaker, saveSourceForSpeaker } from './save-memory.js';
import { saveTalkForSpeaker } from './save-talk.js';
import { backendEnv, speakerOf } from './session.js';
import { speakerClient } from './speaker-client.js';
import { checkOrigin, readLimited } from './split-request.js';

const LIMITS = { talk: 2 * 1024 * 1024, outline: 64 * 1024, gig: 64 * 1024, 'gig-delete': 4 * 1024, source: 16 * 1024 };
const METHODS = { talk: 'POST', outline: 'POST', gig: 'POST', 'gig-delete': 'DELETE', source: 'POST' };
const STATUS = { NOT_SIGNED_IN: 401, BAD_ORIGIN: 403, BAD_METHOD: 405, TOO_BIG: 413, BAD_SHAPE: 400, NO_OUTLINE: 400, BAD_TITLE: 400, NO_SEGMENTS: 400, ALREADY_SAVED: 409, INVALID: 422, UNKNOWN_SEGMENT: 422, UNKNOWN_OUTLINE: 422, GIG_NOT_FOUND: 404, LOAD_FAILED: 503, SAVE_FAILED: 500 };

/** The real dependencies; tests pass their own. */
export const realDeps = {
  speakerOf: (request) => speakerOf(request.headers),
  clientFor: (speaker) => speakerClient(backendEnv(), speaker.token),
  loadCurrent: (speaker, client) => loadOwnExport(speaker, client),
};

/**
 * @param {Request} request
 * @param {'talk' | 'outline' | 'gig' | 'gig-delete' | 'source'} kind
 * @returns {Promise<Response>}
 */
export async function handleSave(request, kind, deps = realDeps) {
  const started = Date.now();
  const answer = (body) => {
    const code = body.ok ? 'ok' : body.code;
    console.info(`save kind=${kind} result=${code} ms=${Date.now() - started}`);
    return Response.json(body, { status: body.ok ? 200 : STATUS[body.code] ?? 400, headers: { 'Cache-Control': 'no-store' } });
  };
  if (!checkOrigin(request.headers)) return answer({ ok: false, code: 'BAD_ORIGIN' });
  if (request.method !== METHODS[kind]) return answer({ ok: false, code: 'BAD_METHOD' });
  let raw;
  try {
    raw = await readLimited(request.body, LIMITS[kind]);
  } catch {
    return answer({ ok: false, code: 'BAD_SHAPE' });
  }
  if (raw === null) return answer({ ok: false, code: 'TOO_BIG' });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return answer({ ok: false, code: 'BAD_SHAPE' });
  }
  const speaker = await deps.speakerOf(request);
  if (!speaker) return answer({ ok: false, code: 'NOT_SIGNED_IN' });
  const client = deps.clientFor(speaker);
  const loaded = await deps.loadCurrent(speaker, client);
  if (!loaded.ok) return answer({ ok: false, code: 'LOAD_FAILED' });
  const current = loaded.data;
  const rpc = (name, args) => client.rpc(name, args);
  const insert = (table, row) => client.from(table).insert(row).select('id');
  const remove = (table, id) => client.from(table).delete().eq('id', id).select('id');
  try {
    if (kind === 'talk') return answer(await saveTalkForSpeaker({ current, speakerId: speaker.id, body, rpc }));
    if (kind === 'outline') return answer(await saveOutlineForSpeaker({ current, body, insert }));
    if (kind === 'gig') return answer(await saveGigForSpeaker({ current, body, rpc }));
    if (kind === 'gig-delete') return answer(await deleteGigForSpeaker({ body, remove }));
    return answer(await saveSourceForSpeaker({ current, body, insert }));
  } catch {
    return answer({ ok: false, code: 'SAVE_FAILED' });
  }
}
