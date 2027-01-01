// Job: Guard the fit and the fallback: trim from the end, never pad, the rated-then-New order, and moving or removing a row.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildCandidates } from '../lib/candidates.js';
import { FALLBACK_WHY, fallbackPicks } from '../lib/fallback-pick.js';
import { fitToMinutes, totalOf } from '../lib/fit.js';
import { moveRow, removeRow, rowsFrom } from '../lib/outline-rows.js';

const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const row = (id, minutes) => ({ segmentId: id, minutes });
const c = (id, minutes, average, gigs = 0) => ({ id, title: id, minutes, average, gigs });

test('trim drops picks from the end until the total fits, and counts them', () => {
  const picks = [row('a', 4), row('b', 6), row('c', 5), row('d', 3)];
  assert.deepEqual(fitToMinutes(picks, 18), { kept: picks, trimmed: 0 });
  assert.deepEqual(fitToMinutes(picks, 17).kept.map((r) => r.segmentId), ['a', 'b', 'c']);
  assert.deepEqual(fitToMinutes(picks, 17).trimmed, 1);
  assert.deepEqual(fitToMinutes(picks, 10).kept.map((r) => r.segmentId), ['a', 'b']);
  assert.equal(fitToMinutes(picks, 10).trimmed, 2);
});
test('trim never pads, never reorders, and never changes the input', () => {
  const picks = [row('a', 4), row('b', 6)];
  const copy = JSON.stringify(picks);
  assert.deepEqual(fitToMinutes(picks, 120).kept, picks, 'a 120 minute slot with 10 minutes of picks stays 10 minutes');
  assert.equal(totalOf(fitToMinutes(picks, 120).kept), 10);
  fitToMinutes(picks, 5);
  assert.equal(JSON.stringify(picks), copy);
});
test('when even the first pick is too long, everything is trimmed and the outline is empty', () => {
  assert.deepEqual(fitToMinutes([row('a', 9), row('b', 1)], 5), { kept: [], trimmed: 2 });
  assert.deepEqual(fitToMinutes([], 5), { kept: [], trimmed: 0 });
  assert.equal(totalOf([]), 0);
});
test('a middle pick that is too long takes the later picks with it, because trimming is from the end', () => {
  const kept = fitToMinutes([row('a', 2), row('b', 9), row('c', 1)], 10).kept;
  assert.deepEqual(kept.map((r) => r.segmentId), ['a']);
});
test('the fallback picks rated segments by average, then gigs, then export order, then unrated ones', () => {
  const list = [c('u1', 2, null), c('low', 2, 3, 5), c('high-few', 2, 5, 1), c('high-many', 2, 5, 4), c('u2', 2, null), c('tie-a', 2, 4, 2), c('tie-b', 2, 4, 2)];
  const picks = fallbackPicks(list, 100);
  assert.deepEqual(picks.map((p) => p.segmentId), ['high-many', 'high-few', 'tie-a', 'tie-b', 'low', 'u1', 'u2']);
  assert.equal(picks.every((p) => p.why === FALLBACK_WHY), true);
  assert.equal(FALLBACK_WHY, 'Picked by rating. Fits the time.');
});
test('the fallback skips a segment that does not fit and keeps going', () => {
  const list = [c('big', 8, 5, 3), c('mid', 5, 4, 3), c('small', 3, 3, 3), c('new', 2, null)];
  assert.deepEqual(fallbackPicks(list, 10).map((p) => p.segmentId), ['big', 'new'], 'big 8, then mid 5 and small 3 do not fit in the 2 left, new 2 does');
  assert.deepEqual(fallbackPicks(list, 5).map((p) => p.segmentId), ['mid']);
  assert.deepEqual(fallbackPicks(list, 1), []);
  assert.deepEqual(fallbackPicks([], 10), []);
});
test('day one: with no ratings at all the fallback still picks, in export order', () => {
  const list = [c('a', 3, null), c('b', 3, null), c('c', 3, null)];
  assert.deepEqual(fallbackPicks(list, 7).map((p) => p.segmentId), ['a', 'b']);
});
test("on Dana's fixture the fallback fits the slot, keeps rated before New, and only uses live candidates", () => {
  const { candidates } = buildCandidates(dana);
  const picks = fallbackPicks(candidates, 15);
  const rows = rowsFrom(candidates, picks);
  assert.equal(totalOf(rows) <= 15, true);
  const firstNew = rows.findIndex((r) => r.average === null);
  if (firstNew >= 0) assert.equal(rows.slice(firstNew).every((r) => r.average === null), true, 'every New row comes after every rated row');
  assert.equal(rows.every((r) => candidates.some((x) => x.id === r.segmentId)), true);
});
test('rows join picks to candidates, drop unknown picks and repeats, and keep the stored minutes', () => {
  const candidates = [c('a', 4, 5, 1), c('b', 6, null)];
  const rows = rowsFrom(candidates, [{ segmentId: 'b', why: 'x' }, { segmentId: 'zzz', why: 'y' }, { segmentId: 'a', why: 'z' }, { segmentId: 'b', why: 'again' }]);
  assert.deepEqual(rows.map((r) => [r.segmentId, r.minutes, r.why]), [['b', 6, 'x'], ['a', 4, 'z']]);
});
test('move and remove change the order only, never the minutes, and ignore out-of-range moves', () => {
  const rows = [row('a', 4), row('b', 6), row('c', 5)];
  assert.deepEqual(moveRow(rows, 1, -1).map((r) => r.segmentId), ['b', 'a', 'c']);
  assert.deepEqual(moveRow(rows, 1, 1).map((r) => r.segmentId), ['a', 'c', 'b']);
  assert.equal(moveRow(rows, 0, -1), rows);
  assert.equal(moveRow(rows, 2, 1), rows);
  assert.deepEqual(removeRow(rows, 1).map((r) => r.segmentId), ['a', 'c']);
  assert.equal(totalOf(moveRow(rows, 0, 1)), totalOf(rows));
  assert.equal(totalOf(removeRow(rows, 1)), 9);
});
