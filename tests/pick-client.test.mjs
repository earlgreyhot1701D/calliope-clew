// Job: Guard the browser side of the pick: one call, the fallback for every failure, the empty answer, trimming, and reusing the last verified reply.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildCandidates } from '../lib/candidates.js';
import { CACHE_KEY, clearCache, readCache, signatureOf, writeCache } from '../lib/pick-cache.js';
import { buildOutline } from '../lib/pick-client.js';

const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const { candidates } = buildCandidates(dana);
const invite = (o = {}) => ({ event: 'Library night', minutes: 15, audience: 'Volunteers', timeOfDay: 'Evening', notes: '', ...o });
const memory = () => {
  const data = new Map();
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
};
const answer = (body) => async () => ({ json: async () => body });
const model = (picks, gaps = []) => ({ source: 'model', picks, gaps, usage: { inputTokens: 1, outputTokens: 1 } });
const pick = (segmentId, why = 'Fits the invite.') => ({ segmentId, why });
const counting = (body) => {
  const f = async () => { f.calls += 1; return { json: async () => body }; };
  f.calls = 0;
  return f;
};

test('a verified reply becomes rows in the model order with the stored minutes, summed in code', async () => {
  const built = await buildOutline({ invite: invite(), candidates, fetchFn: answer(model([pick('seg-003'), pick('seg-001')], [{ topic: 'Giving feedback' }])) });
  assert.equal(built.source, 'model');
  assert.deepEqual(built.rows.map((r) => [r.segmentId, r.minutes]), [['seg-003', 5], ['seg-001', 4]]);
  assert.equal(built.total, 9);
  assert.deepEqual(built.gaps, ['Giving feedback']);
  assert.equal(built.trimmed, 0);
});
test('picks that do not fit are trimmed from the end and counted, never padded', async () => {
  const built = await buildOutline({ invite: invite({ minutes: 9 }), candidates, fetchFn: answer(model([pick('seg-001'), pick('seg-002'), pick('seg-003')])) });
  assert.deepEqual(built.rows.map((r) => r.segmentId), ['seg-001']);
  assert.deepEqual([built.total, built.trimmed], [4, 2]);
  const big = await buildOutline({ invite: invite({ minutes: 120 }), candidates, fetchFn: answer(model([pick('seg-001')])) });
  assert.equal(big.total, 4, 'a 120 minute slot stays 4 minutes');
});
test('a pick for a segment that is not a candidate is dropped, and a reply with nothing left is a fallback', async () => {
  const some = await buildOutline({ invite: invite(), candidates, fetchFn: answer(model([pick('seg-404'), pick('seg-001')])) });
  assert.deepEqual(some.rows.map((r) => r.segmentId), ['seg-001']);
  const none = await buildOutline({ invite: invite(), candidates, fetchFn: answer(model([pick('seg-404')])) });
  assert.deepEqual([none.source, none.reason], ['fallback', 'BAD_RESPONSE']);
});
test('zero picks with a gap is a real answer: zero cards and the gap, not the fallback', async () => {
  const built = await buildOutline({ invite: invite(), candidates, fetchFn: answer(model([], [{ topic: 'Quantum error correction' }])) });
  assert.deepEqual([built.source, built.rows.length, built.gaps], ['model', 0, ['Quantum error correction']]);
});
test('EMPTY_REPLY is not a fallback: zero cards, the reason kept, nothing cached', async () => {
  const storage = memory();
  const built = await buildOutline({ invite: invite(), candidates, storage, fetchFn: answer({ source: 'simple', reason: 'EMPTY_REPLY' }) });
  assert.deepEqual([built.source, built.reason, built.rows.length, built.gaps.length], ['empty', 'EMPTY_REPLY', 0, 0]);
  assert.equal(storage.data.size, 0);
});
test('every other failure is the rating fallback with its reason: rated first, then New, and it fits', async () => {
  const failures = [
    [answer({ source: 'simple', reason: 'NOT_JSON' }), 'NOT_JSON'],
    [answer({ source: 'simple', reason: 'CAP' }), 'CAP'],
    [answer({ error: 'BAD_ORIGIN' }), 'BAD_ORIGIN'],
    [answer({ nonsense: true }), 'BAD_RESPONSE'],
    [async () => { throw new TypeError('network down'); }, 'NETWORK'],
    [async () => ({ json: async () => { throw new SyntaxError('html'); } }), 'NETWORK'],
  ];
  for (const [fetchFn, reason] of failures) {
    const built = await buildOutline({ invite: invite(), candidates, fetchFn });
    assert.deepEqual([built.source, built.reason], ['fallback', reason], reason);
    assert.equal(built.total <= 15, true);
    assert.equal(built.rows.every((r) => r.why === 'Picked by rating. Fits the time.'), true);
    const firstNew = built.rows.findIndex((r) => r.average === null);
    if (firstNew >= 0) assert.equal(built.rows.slice(firstNew).every((r) => r.average === null), true);
  }
  const slow = await buildOutline({ invite: invite(), candidates, timeoutMs: 20, fetchFn: (_u, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error('x'), { name: 'AbortError' })))) });
  assert.deepEqual([slow.source, slow.reason], ['fallback', 'TIMEOUT']);
});
test('the request carries exactly the fields the server expects, with no talk title', async () => {
  let sent;
  await buildOutline({ invite: invite(), candidates, fetchFn: async (_u, init) => { sent = JSON.parse(init.body); return { json: async () => model([pick('seg-001')]) }; } });
  assert.deepEqual(Object.keys(sent), ['invite', 'candidates']);
  assert.deepEqual(Object.keys(sent.candidates[0]), ['id', 'title', 'minutes', 'text', 'talkId', 'average', 'gigs']);
  assert.equal(sent.candidates.length, candidates.length);
});
test('no candidates means no call and a plain "none" answer', async () => {
  const f = counting({});
  const built = await buildOutline({ invite: invite(), candidates: [], fetchFn: f });
  assert.deepEqual([built.source, f.calls], ['none', 0]);
});
test('a repeat press with the same invite and segments reuses the last verified reply with no call', async () => {
  const storage = memory();
  const f = counting(model([pick('seg-002'), pick('seg-001')], [{ topic: 'Giving feedback' }]));
  const first = await buildOutline({ invite: invite(), candidates, fetchFn: f, storage });
  const second = await buildOutline({ invite: invite(), candidates, fetchFn: f, storage });
  assert.deepEqual([first.source, second.source, f.calls], ['model', 'reused', 1]);
  assert.deepEqual(second.rows, first.rows);
  assert.deepEqual(second.gaps, first.gaps);
});
test('a changed invite, a changed segment, or a changed rating makes a new call', async () => {
  const storage = memory();
  const f = counting(model([pick('seg-001')]));
  await buildOutline({ invite: invite(), candidates, fetchFn: f, storage });
  await buildOutline({ invite: invite({ minutes: 20 }), candidates, fetchFn: f, storage });
  await buildOutline({ invite: invite({ minutes: 20, notes: 'now with notes' }), candidates, fetchFn: f, storage });
  const retitled = candidates.map((c, i) => (i === 0 ? { ...c, title: 'Renamed' } : c));
  await buildOutline({ invite: invite({ minutes: 20, notes: 'now with notes' }), candidates: retitled, fetchFn: f, storage });
  const rerated = retitled.map((c, i) => (i === 1 ? { ...c, average: 1 } : c));
  await buildOutline({ invite: invite({ minutes: 20, notes: 'now with notes' }), candidates: rerated, fetchFn: f, storage });
  assert.equal(f.calls, 5);
  const only = buildCandidates(dana, { onlyTalkId: 'talk-002' }).candidates;
  assert.notEqual(signatureOf(invite({ onlyTalkId: 'talk-002' }), only), signatureOf(invite(), only));
});
test('an edited segment text changes the signature, so a kept reply checked against the old text is not reused', async () => {
  const edited = candidates.map((c, i) => (i === 0 ? { ...c, text: `${c.text} More words.` } : c));
  assert.notEqual(signatureOf(invite(), candidates), signatureOf(invite(), edited));
  assert.equal(signatureOf(invite(), candidates), signatureOf(invite(), candidates.map((c) => ({ ...c }))));
  const storage = memory();
  const f = counting(model([pick('seg-001')]));
  await buildOutline({ invite: invite(), candidates, fetchFn: f, storage });
  await buildOutline({ invite: invite(), candidates: edited, fetchFn: f, storage });
  assert.equal(f.calls, 2);
});test('a fallback is never kept, so "try again" after one calls the model', async () => {
  const storage = memory();
  const f = counting({ source: 'simple', reason: 'NOT_JSON' });
  await buildOutline({ invite: invite(), candidates, fetchFn: f, storage });
  assert.equal(storage.data.has(CACHE_KEY), false);
  const next = counting(model([pick('seg-001')]));
  const again = await buildOutline({ invite: invite(), candidates, fetchFn: next, storage });
  assert.deepEqual([again.source, next.calls], ['model', 1]);
});
test('a kept reply whose segment is gone is a miss, and unreadable or full storage is never an error', async () => {
  const storage = memory();
  writeCache(storage, { signature: signatureOf(invite(), candidates), reply: { source: 'model', picks: [pick('seg-gone')], gaps: [] } });
  const f = counting(model([pick('seg-001')]));
  assert.equal((await buildOutline({ invite: invite(), candidates, fetchFn: f, storage })).source, 'model');
  storage.data.set(CACHE_KEY, '{not json');
  assert.equal(readCache(storage), null);
  assert.equal((await buildOutline({ invite: invite(), candidates, fetchFn: counting(model([pick('seg-001')])), storage })).source, 'model');
  const full = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('no'); } };
  assert.equal((await buildOutline({ invite: invite(), candidates, fetchFn: counting(model([pick('seg-001')])), storage: full })).source, 'model');
  assert.equal(clearCache(full), false);
});
