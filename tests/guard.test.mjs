// Job: Guard the usage limits: each limit trips at its number, a refused call is not counted, and any failure refuses the call.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_DAILY_CAP, LIMITS, dailyCap, guardLine, scopesFor, takeModelCall } from '../server/guard.js';
import { demoSession } from '../server/demo-session.js';
import { scopeHash } from '../server/hash-key.js';

/** A stand-in for take_model_call with the same rule: all scopes under their limits, or the first one at its limit. */
function memoryStore() {
  const counts = new Map();
  let calls = 0;
  const take = async (day, scopes, limits) => {
    calls += 1;
    const keyOf = (s) => `${day}|${s}`;
    const at = scopes.findIndex((s, i) => (counts.get(keyOf(s)) ?? 0) >= limits[i]);
    if (at >= 0) return at + 1;
    for (const s of new Set(scopes)) counts.set(keyOf(s), (counts.get(keyOf(s)) ?? 0) + 1);
    return 0;
  };
  return { take, counts, calls: () => calls };
}
const env = { USAGE_HASH_KEY: 'test-key' };
const at = (iso) => new Date(iso);
const run = (store, over = {}) => takeModelCall({ ip: '198.51.100.7', session: 'demo:s1', now: at('2027-01-05T14:10:00Z'), env, take: store.take, ...over });

test('the numbers are the ones Shara set', () => {
  assert.deepEqual({ ...LIMITS }, { ipDay: 60, ipHour: 20, sessionHour: 15 });
  assert.equal(DEFAULT_DAILY_CAP, 200);
  assert.equal(dailyCap({}), 200);
  assert.equal(dailyCap({ DAILY_MODEL_CAP: '35' }), 35);
  assert.equal(dailyCap({ DAILY_MODEL_CAP: '0' }), 200);
  assert.equal(dailyCap({ DAILY_MODEL_CAP: 'lots' }), 200);
});
test('the session limit trips on the 16th call in an hour, and a refused call is not counted', async () => {
  const store = memoryStore();
  for (let i = 0; i < 15; i++) assert.deepEqual(await run(store), { ok: true });
  assert.deepEqual(await run(store), { ok: false, reason: 'RATE', kind: 'session_hour' });
  const global = [...store.counts].find(([k]) => k.endsWith('|global'))[1];
  assert.equal(global, 15);
  assert.deepEqual(await run(store, { now: at('2027-01-05T15:00:00Z') }), { ok: true });
});
test('the IP hour limit trips at 21 across sessions, and the IP day limit at 61', async () => {
  const store = memoryStore();
  for (let i = 0; i < 20; i++) assert.equal((await run(store, { session: `demo:${i}` })).ok, true);
  assert.deepEqual(await run(store, { session: 'demo:new' }), { ok: false, reason: 'RATE', kind: 'ip_hour' });
  const day = memoryStore();
  for (let h = 0; h < 3; h++) for (let i = 0; i < 20; i++) assert.equal((await run(day, { session: `demo:${h}-${i}`, now: at(`2027-01-05T0${h}:30:00Z`) })).ok, true);
  assert.deepEqual(await run(day, { session: 'demo:x', now: at('2027-01-05T05:00:00Z') }), { ok: false, reason: 'RATE', kind: 'ip_day' });
});
test('the daily cap trips across IPs and sessions, and resets the next UTC day', async () => {
  const store = memoryStore();
  const capEnv = { ...env, DAILY_MODEL_CAP: '3' };
  for (let i = 0; i < 3; i++) assert.equal((await run(store, { env: capEnv, ip: `203.0.113.${i}`, session: `demo:${i}` })).ok, true);
  assert.deepEqual(await run(store, { env: capEnv, ip: '203.0.113.99', session: 'demo:99' }), { ok: false, reason: 'CAP', kind: 'global' });
  assert.deepEqual(await run(store, { env: capEnv, ip: '203.0.113.99', session: 'demo:99', now: at('2027-01-06T00:00:01Z') }), { ok: true });
});
test('it fails closed: a thrown store, an odd reply, and no key when deployed', async () => {
  assert.deepEqual(await run(memoryStore(), { take: async () => { throw new Error('down'); } }), { ok: false, reason: 'GUARD_DOWN', kind: 'store' });
  assert.deepEqual(await run(memoryStore(), { take: async () => 9 }), { ok: false, reason: 'GUARD_DOWN', kind: 'store' });
  const store = memoryStore();
  assert.deepEqual(await run(store, { env: { AMPLIFY_ENVIRONMENT_NAME: 'preview' } }), { ok: false, reason: 'GUARD_DOWN', kind: 'no_key' });
  assert.equal(store.calls(), 0);
  assert.deepEqual(await run(memoryStore(), { env: {} }), { ok: true });
});
test('scope keys hold no raw IP or session, stay short, and differ by key', () => {
  const s = scopesFor({ ip: '198.51.100.7', session: 'user:abc', now: at('2027-01-05T14:10:00Z'), key: 'k', cap: 200 });
  assert.equal(s.day, '2027-01-05');
  assert.deepEqual(s.limits, [200, 60, 20, 15]);
  assert.equal(s.scopes[0], 'global');
  assert.match(s.scopes[2], /^ip:[0-9a-f]{32}:h14$/);
  for (const scope of s.scopes) {
    assert.ok(scope.length <= 128);
    assert.equal(scope.includes('198.51'), false);
    assert.equal(scope.includes('abc'), false);
  }
  assert.notEqual(scopeHash('k1', 'ip', '1.2.3.4'), scopeHash('k2', 'ip', '1.2.3.4'));
});
test('the log line says the decision and its kind only', () => {
  assert.equal(guardLine('pick', { ok: true }), 'pick guard=allowed');
  assert.equal(guardLine('split', { ok: false, reason: 'RATE', kind: 'ip_hour' }), 'split guard=RATE kind=ip_hour');
});
test('the demo session cookie is random, HTTP-only, and kept when well formed', () => {
  const made = demoSession(null, true);
  assert.match(made.id, /^[A-Za-z0-9_-]{22}$/);
  assert.match(made.setCookie, /^cc_sid=[A-Za-z0-9_-]{22}; HttpOnly; SameSite=Lax; Path=\/api; Max-Age=86400; Secure$/);
  assert.equal(demoSession(null, false).setCookie.includes('Secure'), false);
  assert.deepEqual(demoSession(`a=1; cc_sid=${made.id}`, true), { id: made.id, setCookie: null });
  assert.notEqual(demoSession('cc_sid=short', true).id, 'short');
});