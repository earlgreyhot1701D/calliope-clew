// Job: Guard the M1 verifier: every failure path, the one counted fence strip, and the injection reply, against recorded replies.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { verifySplit } from '../server/verify.js';

const dir = new URL('./fixtures/split/', import.meta.url);
const handMade = JSON.parse(readFileSync(new URL('hand-made.json', dir), 'utf8'));

test('every recorded reply gets exactly its stated verdict', () => {
  for (const [name, c] of Object.entries(handMade.cases)) {
    const result = verifySplit(c.text, handMade.labels);
    if (c.expect === 'ok') {
      assert.equal(result.ok, true, name);
      assert.equal(result.fenceStripped, c.fenceStripped, name);
    } else {
      assert.deepEqual({ name, ...result }, { name, ok: false, reason: c.expect });
    }
  }
});
test('a good reply keeps the groups, the order and trimmed titles, and nothing else', () => {
  const result = verifySplit('{"groups":[{"title":"  Opening  ","ids":["p1","p2"]},{"title":"End","ids":["p3"]}]}', ['p1', 'p2', 'p3']);
  assert.deepEqual(result, { ok: true, groups: [{ title: 'Opening', labels: ['p1', 'p2'] }, { title: 'End', labels: ['p3'] }], fenceStripped: false });
});
test('a title of exactly 60 characters passes, and 60 emoji count as 60', () => {
  const ok = (title) => verifySplit(JSON.stringify({ groups: [{ title, ids: ['p1'] }] }), ['p1']).ok;
  assert.equal(ok('x'.repeat(60)), true);
  assert.equal(ok('\u{1F600}'.repeat(60)), true);
  assert.equal(ok('x'.repeat(61)), false);
});
test('the verifier never throws, whatever it is given', () => {
  const labels = ['p1', 'p2'];
  for (const input of [undefined, null, 5, {}, [], 'x', '{}', '[]', '{"groups":null}', '{"groups":[null]}', '{"groups":[{"title":1,"ids":["p1"]}]}', 'a'.repeat(1_100_000)]) {
    assert.equal(verifySplit(input, labels).ok, false);
  }
  for (const badLabels of [undefined, null, [], 'p1']) assert.equal(verifySplit('{"groups":[]}', badLabels).ok, false);
});
test('the injection reply cannot put invented text anywhere: it fails, and a valid reply carries only ids and titles', () => {
  const bad = verifySplit(handMade.cases.injection.text, handMade.labels);
  assert.deepEqual(bad, { ok: false, reason: 'UNKNOWN_ID' });
  const sneaky = verifySplit(JSON.stringify({ groups: [{ title: 'A', ids: ['p1'], text: 'a brand new story' }] }), ['p1']);
  assert.deepEqual(sneaky, { ok: false, reason: 'BAD_SHAPE' });
});
test('real recorded replies from the live route verify against their own labels', () => {
  for (const file of readdirSync(dir).filter((f) => f.startsWith('live-'))) {
    const live = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    const result = verifySplit(live.text, live.labels);
    assert.equal(result.ok, live.expect === 'ok', file);
  }
});
test('PRD v0.13: one group for 6 or more paragraphs fails, and five paragraphs in one group is still fine', () => {
  const one = (n) => verifySplit(JSON.stringify({ groups: [{ title: 'All', ids: Array.from({ length: n }, (_, i) => `p${i + 1}`) }] }), Array.from({ length: n }, (_, i) => `p${i + 1}`));
  assert.equal(one(5).ok, true);
  assert.deepEqual(one(6), { ok: false, reason: 'ONE_GROUP' });
  assert.deepEqual(one(40), { ok: false, reason: 'ONE_GROUP' });
  const two = verifySplit('{"groups":[{"title":"A","ids":["p1","p2","p3"]},{"title":"B","ids":["p4","p5","p6"]}]}', ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
  assert.equal(two.ok, true);
  assert.deepEqual(verifySplit('{"groups":[{"title":"All","ids":["p1","p2"]}]}', ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']), { ok: false, reason: 'SKIPPED_ID' }, 'a skipped id still wins over the one-group rule');
});