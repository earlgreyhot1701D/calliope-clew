// Job: Guard Block 6: gig.outlineId, segment.replacesSegmentId and outline.eventDate are optional, and keep their limits when given.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createProblems, validateGig, validateOutline, validateSegment } from '../contract/index.js';
const run = (fn, value) => {
  const problems = createProblems();
  fn(value, problems);
  return problems.errors().map((p) => `${p.path} ${p.code}`);
};
const gig = { id: 'g1', talkId: 't1', versionId: 'v1', venue: 'Riverside', date: '2026-05-01', note: '' };
const segment = { id: 's1', versionId: 'v1', title: 'Opening', paragraphIds: ['p1'], text: 'Hello.', minutes: 3, retired: false };
const outline = {
  id: 'o1',
  invite: { event: 'Meetup', minutes: 20, audience: 'Devs', timeOfDay: 'evening', notes: '' },
  picks: [],
  gaps: [],
  totalMinutes: 0,
  createdAt: '2026-12-01T00:00:00Z',
};
test('each new field may be absent or null', () => {
  assert.deepEqual(run(validateGig, gig), []);
  assert.deepEqual(run(validateGig, { ...gig, outlineId: null }), []);
  assert.deepEqual(run(validateSegment, segment), []);
  assert.deepEqual(run(validateSegment, { ...segment, replacesSegmentId: null }), []);
  assert.deepEqual(run(validateOutline, outline), []);
  assert.deepEqual(run(validateOutline, { ...outline, eventDate: null }), []);
});
test('each new field is accepted when well formed', () => {
  assert.deepEqual(run(validateGig, { ...gig, outlineId: 'out-001' }), []);
  assert.deepEqual(run(validateSegment, { ...segment, replacesSegmentId: 's0' }), []);
  assert.deepEqual(run(validateOutline, { ...outline, eventDate: '2026-12-05' }), []);
});
test('each new field keeps its limit when given', () => {
  assert.deepEqual(run(validateGig, { ...gig, outlineId: 'x'.repeat(65) }).length, 1);
  assert.deepEqual(run(validateGig, { ...gig, outlineId: 7 }).length, 1);
  assert.deepEqual(run(validateSegment, { ...segment, replacesSegmentId: '' }).length, 1);
  assert.deepEqual(run(validateOutline, { ...outline, eventDate: '2026-13-45' }), ['outline.eventDate BAD_DATE']);
  assert.deepEqual(run(validateOutline, { ...outline, eventDate: 5 }), ['outline.eventDate NOT_STRING']);
});