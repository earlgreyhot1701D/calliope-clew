// Job: Guard the Memory's Date filter: options come from stored dates, the year shows only on a clash, and matching uses the stored date.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateOptions, matchesDate } from '../lib/memory-filter.js';
test('one option per stored date, newest first, labelled Mon D', () => {
  assert.deepEqual(dateOptions(['2026-11-12', '2026-12-05', '2026-11-12']), [
    { value: '2026-12-05', label: 'Dec 5' },
    { value: '2026-11-12', label: 'Nov 12' },
  ]);
});
test('two years on the same month and day each get the year', () => {
  assert.deepEqual(dateOptions(['2026-11-12', '2025-11-12', '2026-01-03']), [
    { value: '2026-11-12', label: 'Nov 12 2026' },
    { value: '2026-01-03', label: 'Jan 3' },
    { value: '2025-11-12', label: 'Nov 12 2025' },
  ]);
});
test('matching uses the stored date, not the label; empty means every date', () => {
  assert.equal(matchesDate('2026-11-12', ''), true);
  assert.equal(matchesDate('2026-11-12', '2026-11-12'), true);
  assert.equal(matchesDate('2025-11-12', '2026-11-12'), false);
  assert.equal(matchesDate('2026-11-12', 'Nov 12'), false);
});