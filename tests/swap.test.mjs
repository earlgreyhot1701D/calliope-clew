// Job: Guard Swap: the options fit the time left, skip the outline's own segments, and come rated first, then New.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SWAP_WHY, swapOptions, swapRow } from '../lib/swap.js';
const cand = (id, minutes, average, gigs = 1) => ({ id, title: `T ${id}`, minutes, average, gigs });
const rows = [
  { segmentId: 'a', title: 'T a', minutes: 5, average: 4, why: 'x' },
  { segmentId: 'b', title: 'T b', minutes: 10, average: null, why: 'y' },
];
const candidates = [cand('a', 5, 4), cand('b', 10, null), cand('c', 3, null), cand('d', 15, 5), cand('e', 6, 2), cand('f', 20, 5)];
test('options skip the outline, fit the time left once the row leaves, and list rated before New', () => {
  // equal averages keep export order. 30 minutes, 15 used; swapping row 0 (5 min) leaves 20 minutes
  const ids = swapOptions({ candidates, rows, index: 0, minutes: 30 }).map((c) => c.id);
  assert.deepEqual(ids, ['d', 'f', 'e', 'c']);
  // swapping row 1 (10 min) leaves 25
  assert.deepEqual(swapOptions({ candidates, rows, index: 1, minutes: 30 }).map((c) => c.id), ['d', 'f', 'e', 'c']);
  // a tight talk: 16 minutes, swapping row 0 leaves 11
  assert.deepEqual(swapOptions({ candidates, rows, index: 0, minutes: 16 }).map((c) => c.id), ['e', 'c']);
});
test('nothing fits gives an empty list, and a bad index gives an empty list', () => {
  assert.deepEqual(swapOptions({ candidates, rows, index: 0, minutes: 15 }).map((c) => c.id), ['c']);
  assert.deepEqual(swapOptions({ candidates: [cand('z', 99, null)], rows, index: 0, minutes: 15 }), []);
  assert.deepEqual(swapOptions({ candidates, rows, index: 9, minutes: 30 }), []);
});
test('the swapped row carries the fixed why and the others stay', () => {
  const next = swapRow(rows, 1, cand('c', 3, null));
  assert.deepEqual(next[1], { segmentId: 'c', title: 'T c', minutes: 3, average: null, why: SWAP_WHY });
  assert.equal(SWAP_WHY, 'Swapped in by you.');
  assert.equal(next[0], rows[0]);
  assert.equal(rows[1].segmentId, 'b');
  assert.equal(swapRow(rows, 5, cand('c', 3, null)), rows);
});