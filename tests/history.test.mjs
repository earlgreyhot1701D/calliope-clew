// Job: Guard tallies across versions: unchanged text carries ratings and gigs, changed text starts fresh, and odd chains stop quietly.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHistory } from '../lib/history.js';
const seg = (id, text, replacesSegmentId) => ({ id, versionId: 'v', title: `Title ${id}`, paragraphIds: ['p'], text, minutes: 3, retired: false, ...(replacesSegmentId ? { replacesSegmentId } : {}) });
const rate = (gigId, segmentId, rating) => ({ gigId, segmentId, rating });
test('unchanged text carries the older ratings and gigs', () => {
  const h = createHistory({ segments: [seg('s1', 'same'), seg('s2', 'same', 's1')], segmentRatings: [rate('g1', 's1', 5), rate('g2', 's2', 3)] });
  assert.deepEqual(h.ratingRows('s2').map((r) => r.rating), [3, 5]);
  assert.deepEqual(h.gigIds('s2').sort(), ['g1', 'g2']);
  assert.deepEqual(h.ratingRows('s1').map((r) => r.rating), [5]);
  assert.equal(h.earlier('s2'), null);
});
test('changed text starts fresh and exposes the earlier wording with its own numbers', () => {
  const h = createHistory({ segments: [seg('s1', 'old'), seg('s2', 'new', 's1')], segmentRatings: [rate('g1', 's1', 5), rate('g1b', 's1', null), rate('g2', 's2', 2)] });
  assert.deepEqual(h.ratingRows('s2').map((r) => r.rating), [2]);
  assert.deepEqual(h.earlier('s2'), { id: 's1', title: 'Title s1', ratings: [5], gigs: 2 });
});
test('a three-link chain with a change in the middle carries only up to the change', () => {
  const h = createHistory({
    segments: [seg('s1', 'first'), seg('s2', 'second', 's1'), seg('s3', 'second', 's2')],
    segmentRatings: [rate('g1', 's1', 1), rate('g2', 's2', 4), rate('g3', 's3', 5)],
  });
  assert.deepEqual(h.ratingRows('s3').map((r) => r.rating), [5, 4]);
  assert.deepEqual(h.earlier('s3'), { id: 's1', title: 'Title s1', ratings: [1], gigs: 1 });
});
test('a loop, a missing ancestor and a very long chain stop quietly', () => {
  const loop = createHistory({ segments: [seg('a', 'x', 'b'), seg('b', 'x', 'a')], segmentRatings: [rate('g1', 'a', 1), rate('g2', 'b', 2)] });
  assert.deepEqual(loop.ratingRows('a').map((r) => r.rating).sort(), [1, 2]);
  const gone = createHistory({ segments: [seg('a', 'x', 'nope')], segmentRatings: [rate('g1', 'a', 1)] });
  assert.deepEqual(gone.ratingRows('a').map((r) => r.rating), [1]);
  assert.equal(gone.earlier('a'), null);
  const long = Array.from({ length: 80 }, (_, i) => seg(`s${i}`, 'x', i > 0 ? `s${i - 1}` : undefined));
  const h = createHistory({ segments: long, segmentRatings: long.map((s, i) => rate(`g${i}`, s.id, 3)) });
  assert.equal(h.ratingRows('s79').length, 51);
  assert.deepEqual(createHistory({ segments: [], segmentRatings: [] }).ratingRows('ghost'), []);
});