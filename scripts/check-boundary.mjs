// Job: Prove on the local stack that speaker A's talks, outlines, gigs and sources are A's alone, through the app's routes and the Data API; result lines go to a file.
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createClient } from '@aws-amplifygen3/backend-client-js';
import { validateExportFile } from '../contract/index.js';
import { combine } from '../lib/ingest/combine.js';
import { readDraft } from '../lib/ingest/draft.js';
import { draftsFromGroups } from '../lib/segments.js';

const root = resolve(import.meta.dirname, '..');
const backend = process.env.AMPLIFY_BACKEND_URL ?? 'http://localhost:3001';
const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? 'hpk_v1.local';
const app = process.env.APP_URL ?? 'http://localhost:3000';
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(backend)) {
  console.error('check-boundary runs only against the local stack. The preview runs its own two-user check.');
  process.exit(1);
}
const outFile = join(root, 'node_modules', '.cache', 'calliope-boundary.txt');
mkdirSync(join(root, 'node_modules', '.cache'), { recursive: true });
// One throwaway password for this run, in memory only: never printed, logged or written.
const password = randomBytes(18).toString('base64url');
const lines = [];
const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  lines.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

/** Sign up and sign in one user: the backend's cookie for our app (local cookie mode) and an SDK client for the Data API. */
async function speaker(tag) {
  const email = `check-${tag}-${Date.now()}@example.com`;
  lines.push(`test user: ${email}`);
  const headers = { apikey: key, 'content-type': 'application/json', origin: app };
  const up = await fetch(`${backend}/auth/sign-up/email`, { method: 'POST', headers, body: JSON.stringify({ email, password, name: `Speaker ${tag.toUpperCase()}` }) });
  if (!up.ok) throw new Error(`sign-up ${tag} ${up.status}`);
  const cookie = up.headers.getSetCookie().map((c) => c.split(';')[0]).filter((c) => c.split('=')[1]).join('; ');
  const client = createClient(backend, key);
  const signIn = await client.auth.signIn.email({ email, password });
  if (signIn.error) throw new Error(`sign-in ${tag} ${signIn.error.code}`);
  const call = async (path, body, method = 'POST') => {
    const r = await fetch(`${app}${path}`, { method, headers: { cookie, origin: app, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  return { email, client, call, id: signIn.data?.session?.user?.id };
}
const count = async (client, table) => {
  const { data, error } = await client.from(table).select('*');
  return error ? `error ${error.code}` : data.length;
};

let a = null;
let b = null;
const made = {};
try {
  a = await speaker('a');
  b = await speaker('b');
  const versionId = 'ver-n0000b001';
  const draft = readDraft('# Opening\n\nA story about a printer.\n\nIt ate my slides.\n\n# Close\n\nAsk the room first.\n');
  const merged = combine({ draft: draft.paragraphs, deck: null, versionId });
  const drafts = draftsFromGroups([{ title: 'The printer', paragraphIds: merged.paragraphs.slice(0, 3).map((p) => p.id) }, { title: 'Ask first', paragraphIds: merged.paragraphs.slice(3).map((p) => p.id) }], merged.paragraphs);
  const talk = await a.call('/api/save/talk', { title: 'Boundary Talk', versionId, sourceKind: merged.sourceKind, sourceText: merged.sourceText, paragraphs: merged.paragraphs, drafts, gigs: [] });
  made.talkId = talk.body?.ids?.talkId;
  const segmentId = talk.body?.ids?.firstSegmentId;
  const outline = await a.call('/api/save/outline', { invite: { event: 'Boundary Meetup', minutes: 15, audience: 'Devs', timeOfDay: 'Evening', notes: '' }, rows: [{ segmentId, minutes: 1, why: 'Fits.' }], gaps: [] });
  made.outlineId = outline.body?.ids?.outlineId;
  const gig = await a.call('/api/save/gig', { gig: { talkId: made.talkId, versionId: talk.body?.ids?.versionId, venue: 'Boundary Hall', date: '2026-12-01', minutes: 15, audience: 'Devs', rating: 5, note: '', outlineId: made.outlineId }, ratings: [{ segmentId, rating: 5 }] });
  made.gigId = gig.body?.ids?.gigId;
  const source = await a.call('/api/save/source', { segmentId, title: 'Field guide', citation: 'https://example.org/guide', checkedOn: '2027-01-01' });
  check('A saves a talk, an outline, a gig and a source through the app', [talk, outline, gig, source].every((r) => r.status === 200), [talk, outline, gig, source].map((r) => r.status).join(','));

  const exportA = await a.call('/api/export', undefined, 'GET');
  const exportB = await b.call('/api/export', undefined, 'GET');
  const counts = (e) => ['talks', 'outlines', 'gigs', 'sources', 'segmentRatings'].map((k) => e.body?.[k]?.length ?? 'x').join('/');
  check("A's export holds 1 talk, 1 outline, 1 gig, 1 source, 1 rating", counts(exportA) === '1/1/1/1/1', counts(exportA));
  check("B's export holds none of them", counts(exportB) === '0/0/0/0/0', counts(exportB));
  const errors = validateExportFile(exportA.body).problems.filter((p) => p.severity === 'error').length;
  const again = JSON.parse(JSON.stringify(exportA.body));
  check("A's export passes the contract and round-trips with the same counts", errors === 0 && counts({ body: again }) === counts(exportA), `${errors} errors`);

  for (const table of ['talk', 'outline', 'gig', 'source', 'segment', 'paragraph']) {
    const own = await count(a.client, table);
    const other = await count(b.client, table);
    check(`Data API ${table}: A reads its rows, B reads 0`, Number(own) > 0 && other === 0, `A ${own}, B ${other}`);
  }
  const anon = createClient(backend, key);
  const anonRead = await anon.from('talk').select('id');
  check('with no session, the Data API gives no rows', !anonRead.data || anonRead.data.length === 0, anonRead.error ? anonRead.error.code : `${anonRead.data.length} rows`);
  const anonExport = await fetch(`${app}/api/export`);
  check('with no session, /api/export answers 401', anonExport.status === 401, String(anonExport.status));

  const bDelete = await b.call('/api/save/gig', { id: made.gigId }, 'DELETE');
  check("B's delete of A's gig through the app answers GIG_NOT_FOUND", bDelete.status === 404 && bDelete.body?.code === 'GIG_NOT_FOUND', `${bDelete.status} ${bDelete.body?.code}`);
  const bEdit = await b.call('/api/save/gig', { id: made.gigId, gig: { talkId: made.talkId, versionId: talk.body?.ids?.versionId, venue: 'Taken', date: '2026-12-01', note: '' }, ratings: [] });
  check("B's edit of A's gig through the app is refused", bEdit.status !== 200, `${bEdit.status} ${bEdit.body?.code}`);
  const bUpdate = await b.client.from('gig').update({ venue: 'Taken' }).eq('id', made.gigId).select('id');
  check("B's Data API update of A's gig changes 0 rows", !bUpdate.error && bUpdate.data.length === 0, bUpdate.error ? bUpdate.error.code : `${bUpdate.data.length} rows`);
  const bRemove = await b.client.from('gig').delete().eq('id', made.gigId).select('id');
  check("B's Data API delete of A's gig removes 0 rows", !bRemove.error && bRemove.data.length === 0, bRemove.error ? bRemove.error.code : `${bRemove.data.length} rows`);
  const bInsert = await b.client.from('gig').insert({ talk_id: made.talkId, version_id: talk.body?.ids?.versionId, venue: 'Sneaky', date: '2026-12-02', note: '' }).select('id');
  check("B's Data API insert naming A's talk is refused", Boolean(bInsert.error), bInsert.error ? bInsert.error.code : 'inserted');
  const bRpc = await b.client.rpc('save_gig', { p: { edit: true, gig: { id: made.gigId, talk_id: made.talkId, version_id: talk.body?.ids?.versionId, venue: 'Taken', date: '2026-12-01', note: '' }, ratings: [] } });
  check("B's direct save_gig edit of A's gig is refused", Boolean(bRpc.error), bRpc.error ? 'refused' : 'changed');
  const stillA = (await a.call('/api/export', undefined, 'GET')).body;
  check("A's gig is unchanged after all of B's tries", stillA?.gigs?.length === 1 && stillA.gigs[0].venue === 'Boundary Hall', stillA?.gigs?.[0]?.venue);
  const bGuard = await b.client.rpc('take_model_call', { p_day: '2020-01-01', p_scopes: ['global'], p_limits: [1] });
  check('a signed-in speaker cannot run take_model_call', Boolean(bGuard.error), bGuard.error ? bGuard.error.code : 'ran');
  const bCounter = await b.client.from('usage_counter').select('*');
  check('a signed-in speaker cannot read usage_counter', Boolean(bCounter.error) || bCounter.data.length === 0, bCounter.error ? bCounter.error.code : `${bCounter.data.length} rows`);
} catch (error) {
  check('the run finished', false, error.message);
} finally {
  // A's rows go by key, pass or fail: the outline, then the talk (its versions, paragraphs, segments, gigs, ratings and sources cascade).
  if (a && made.outlineId) await a.client.from('outline').delete().eq('id', made.outlineId);
  if (a && made.talkId) await a.client.from('talk').delete().eq('id', made.talkId);
  if (a) lines.push(`rows left for A: ${await count(a.client, 'talk')} talks, ${await count(a.client, 'outline')} outlines`);
}
const ok = results.length > 0 && results.every(Boolean);
lines.push(ok ? 'OK' : 'FAIL');
writeFileSync(outFile, `${lines.join('\n')}\n`);
console.log(`check-boundary: ${results.filter(Boolean).length} of ${results.length} passed; results in node_modules/.cache/calliope-boundary.txt`);
process.exitCode = ok ? 0 : 1;
