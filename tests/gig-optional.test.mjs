// Job: Guard PRD v0.12: a gig may leave minutes, audience and rating empty, and the limits still hold when they are given.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createProblems, validateExportFile, validateGig } from '../contract/index.js';
const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const base = { id: 'g1', talkId: 'talk-001', versionId: 'ver-001-2', venue: 'Riverside', date: '2026-05-01', note: '' };
const codes = (gig) => {
  const problems = createProblems();
  validateGig(gig, problems);
  return problems.errors().map((p) => `${p.path} ${p.code}`);
};
test('a gig with minutes, audience and rating absent or null is valid', () => {
  assert.deepEqual(codes(base), []);
  assert.deepEqual(codes({ ...base, minutes: null, audience: null, rating: null }), []);
});
test('the limits still hold when the optional fields are given', () => {
  assert.deepEqual(codes({ ...base, rating: 6 }), ['gig.rating TOO_LARGE']);
  assert.deepEqual(codes({ ...base, minutes: 0 }), ['gig.minutes TOO_SMALL']);
  assert.deepEqual(codes({ ...base, audience: '' }).length, 1);
});
test('the other fields are still required', () => {
  assert.deepEqual(codes({ ...base, venue: undefined, date: undefined }).length > 0, true);
  const { note, ...noNote } = base;
  assert.ok(codes(noNote).includes('gig.note MISSING_FIELD'));
});
test('an export with a backfilled gig that has null fields validates', () => {
  const gig = { ...base, minutes: null, audience: null, rating: null, id: 'gig-backfill-1' };
  const result = validateExportFile({ ...dana, gigs: [...dana.gigs, gig] });
  assert.deepEqual(result.problems.filter((p) => p.severity === 'error'), []);
});
