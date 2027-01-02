// Job: Guard the signed-in pick: the guard runs before any read, the browser's candidates are ignored, and the model sees only the speaker's own live segments.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildCandidates } from '../lib/candidates.js';
import { buildPickPrompt } from '../server/pick-prompt.js';
import { accountPickInput } from '../server/pick-server.js';
import { verifyPick } from '../server/verify-pick.js';

const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const headers = new Headers({ 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' });
const invite = { event: 'Library volunteers night', minutes: 15, audience: 'Library volunteers', timeOfDay: 'Evening', notes: '' };
const forged = [{ id: 'seg-of-another-speaker', title: 'Not yours', minutes: 3, text: 'Someone else wrote this.', talkId: 'talk-x', average: 5, gigs: 9 }];
const speaker = { id: dana.owner.id };
const input = (body, over = {}) => accountPickInput({ method: 'POST', headers, rawBody: JSON.stringify(body), speaker, guard: async () => ({ ok: true }), load: async () => ({ ok: true, data: dana }), ...over });
const live = buildCandidates(dana).candidates.map((c) => c.id);

test('candidates sent by the browser are ignored; the server builds them from the speaker\'s rows', async () => {
  const out = await input({ invite, candidates: forged });
  assert.equal(out.ok, true);
  assert.deepEqual(out.candidates.map((c) => c.id), live);
  assert.equal(out.candidates.some((c) => c.id === 'seg-of-another-speaker'), false);
  assert.deepEqual(Object.keys(out.candidates[0]).sort(), ['average', 'gigs', 'id', 'minutes', 'talkId', 'text', 'title']);
});
test('the prompt and a recorded reply naming a forged id still end with only the speaker\'s segments', async () => {
  const out = await input({ invite, candidates: forged });
  const prompt = buildPickPrompt(out.invite, out.candidates);
  assert.equal(prompt.user.includes('Someone else wrote this.'), false);
  const reply = JSON.stringify({ picks: [{ id: 'seg-of-another-speaker', why: 'Fits.' }, { id: prompt.labels[0], why: 'It fits this room well.' }], gaps: [] });
  const verdict = verifyPick(reply, out.candidates, prompt.labels);
  if (verdict.ok) assert.ok(verdict.picks.every((p) => prompt.labels.includes(p.label)));
});
test('only-from and the invite are checked against the speaker\'s own talks', async () => {
  const only = await input({ invite: { ...invite, onlyTalkId: 'talk-002' } });
  assert.equal(only.ok, true);
  assert.ok(only.candidates.every((c) => c.talkId === 'talk-002'));
  assert.equal((await input({ invite: { ...invite, onlyTalkId: 'talk-not-mine' } })).code, 'UNKNOWN_ONLY_TALK');
  assert.equal((await input({ invite: { ...invite, minutes: 0 } })).code, 'BAD_INVITE');
});
test('no session, a failed load, no live segments, and a cross-site request make no candidates', async () => {
  assert.equal((await input({ invite }, { speaker: null })).code, 'NOT_SIGNED_IN');
  assert.equal((await input({ invite }, { load: async () => ({ ok: false }) })).code, 'LOAD_FAILED');
  const empty = { ...dana, talks: [], versions: [], paragraphs: [], segments: [], gigs: [], segmentRatings: [], sources: [], outlines: [] };
  assert.equal((await input({ invite }, { load: async () => ({ ok: true, data: empty }) })).code, 'NONE');
  assert.equal((await input({ invite }, { headers: new Headers({ 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' }) })).code, 'BAD_ORIGIN');
});
test('the guard runs before the speaker\'s rows are read, and a refused call reads nothing', async () => {
  let loads = 0;
  const load = async () => (loads++, { ok: true, data: dana });
  const refused = await input({ invite }, { guard: async () => ({ ok: false, reason: 'RATE', kind: 'session_hour' }), load });
  assert.deepEqual(refused, { ok: false, guarded: { ok: false, reason: 'RATE', kind: 'session_hour' } });
  assert.equal(loads, 0);
  const order = [];
  await input({ invite }, { guard: async () => (order.push('guard'), { ok: true }), load: async () => (order.push('load'), { ok: true, data: dana }) });
  assert.deepEqual(order, ['guard', 'load']);
  let guarded = 0;
  assert.equal((await input({ invite }, { speaker: null, guard: async () => (guarded++, { ok: true }) })).code, 'NOT_SIGNED_IN');
  assert.equal(guarded, 0);
});