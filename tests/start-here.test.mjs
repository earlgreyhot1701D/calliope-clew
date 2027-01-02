// Job: Guard the Start here note: it shows by default, the X keeps it hidden in this browser, How it works brings it back, and a refusing browser still shows it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { START_KEY, dismissStart, reopenStart, startShown } from '../lib/start-here.js';
const store = () => {
  const data = new Map();
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
};
const refusing = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } };
test('a first visit shows the note', () => {
  assert.equal(startShown(store(), ''), true);
});
test('the X keeps it hidden on later visits, and How it works (?start=1) brings it back for good', () => {
  const s = store();
  assert.equal(dismissStart(s), true);
  assert.equal(s.data.get(START_KEY), '1');
  assert.equal(startShown(s, ''), false);
  assert.equal(startShown(s, '?start=1'), true);
  reopenStart(s);
  assert.equal(startShown(s, ''), true);
});
test('a browser that refuses storage still shows the note and never throws', () => {
  assert.equal(startShown(refusing, ''), true);
  assert.equal(dismissStart(refusing), false);
  assert.doesNotThrow(() => reopenStart(refusing));
});