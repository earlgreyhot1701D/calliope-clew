// Job: Guard the Log a gig form rules: blank and prefilled forms, stars and used marks, every limit, and what gets saved.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blankForm, checkGigForm, formFromOutline, liveSegmentsOf, otherTalkPicks, setStar, setTalk, setUsed } from '../lib/gig-form.js';
const seg = (id, versionId, retired = false) => ({ id, versionId, title: `Title ${id}`, paragraphIds: ['p'], text: 't', minutes: 3, retired });
const data = {
  talks: [{ id: 't1', title: 'One' }, { id: 't2', title: 'Two' }],
  versions: [{ id: 'v1a', talkId: 't1', number: 1 }, { id: 'v1b', talkId: 't1', number: 2 }, { id: 'v2a', talkId: 't2', number: 1 }],
  segments: [seg('old', 'v1a'), seg('a', 'v1b'), seg('b', 'v1b'), seg('gone', 'v1b', true), seg('c', 'v2a')],
  outlines: [{ id: 'o1', invite: { event: 'E'.repeat(70), minutes: 20, audience: 'Devs', timeOfDay: 'eve', notes: '' }, picks: [{ segmentId: 'c', why: 'w' }, { segmentId: 'b', why: 'w' }, { segmentId: 'a', why: 'w' }], gaps: [] }],
  gigs: [],
  segmentRatings: [],
};
const fill = (over = {}) => ({ ...blankForm(data), venue: 'Riverside', date: '2026-05-01', talkId: 't1', ...over });
test('a blank form starts on the first talk with nothing marked', () => {
  assert.deepEqual(blankForm(data), { venue: '', date: '', minutes: '', audience: '', note: '', rating: null, talkId: 't1', outlineId: null, used: {} });
  assert.deepEqual(liveSegmentsOf(data, 't1').map((s) => s.id), ['a', 'b']);
});
test('from an outline: venue cut to 60, audience, minutes, first pick picks the talk, picks marked in order', () => {
  const form = formFromOutline(data, 'o1');
  assert.equal(form.venue, 'E'.repeat(60));
  assert.equal(form.audience, 'Devs');
  assert.equal(form.minutes, '20');
  assert.equal(form.date, '');
  assert.equal(form.outlineId, 'o1');
  assert.equal(form.talkId, 't2');
  assert.deepEqual(Object.keys(form.used), ['c']);
  const other = setTalk(form, data, 't1');
  assert.deepEqual(Object.keys(other.used), ['b', 'a']);
  assert.deepEqual(otherTalkPicks(data, other), [{ segmentId: 'c', title: 'Title c' }]);
  assert.equal(formFromOutline(data, 'nope'), null);
  assert.deepEqual(Object.keys(setTalk(blankForm(data), data, 't2').used), []);
});
test('a star marks used; the same star clears the rating and keeps it used; Not used removes it', () => {
  let form = setStar(fill(), 'a', 4);
  assert.deepEqual(form.used.a, { used: true, rating: 4 });
  form = setStar(form, 'a', 4);
  assert.deepEqual(form.used.a, { used: true, rating: null });
  form = setStar(form, 'a', 2);
  assert.equal(form.used.a.rating, 2);
  form = setUsed(setUsed(form, 'b', true), 'a', false);
  assert.deepEqual(form.used, { b: { used: true, rating: null } });
});
test('every limit has its sentence, and nothing is saved while one stands', () => {
  const bad = (over) => checkGigForm(fill(over), data, '2026-12-31');
  assert.equal(bad({ venue: '  ' }).errors.venue, 'Add the venue.');
  assert.ok(bad({ venue: 'x'.repeat(61) }).errors.venue);
  assert.equal(bad({ date: '' }).errors.date, 'Add the date.');
  assert.equal(bad({ date: '2026-13-45' }).errors.date, 'That is not a real date.');
  assert.ok(bad({ minutes: '0' }).errors.minutes);
  assert.ok(bad({ minutes: '241' }).errors.minutes);
  assert.ok(bad({ minutes: '1.5' }).errors.minutes);
  assert.equal(bad({ minutes: '240' }).ok, true);
  assert.ok(bad({ audience: 'x'.repeat(61) }).errors.audience);
  assert.ok(bad({ note: 'x'.repeat(281) }).errors.note);
  assert.equal(bad({ note: 'x'.repeat(280) }).ok, true);
  assert.ok(bad({ rating: 6 }).errors.rating);
  assert.ok(bad({ talkId: 'none' }).errors.talk);
  const one = bad({ venue: '' });
  assert.equal(one.ok, false);
  assert.equal(one.gig, null);
});
test('a good form gives a gig with blanks as null, the note trimmed, and one rating per used live segment', () => {
  let form = fill({ note: '  fun  ', rating: 5 });
  form = setStar(setUsed(form, 'b', true), 'a', 3);
  form = { ...form, used: { ...form.used, gone: { used: true, rating: 5 }, c: { used: true, rating: 1 } } };
  const result = checkGigForm(form, data, '2026-12-31');
  assert.equal(result.ok, true);
  assert.deepEqual(result.gig, { talkId: 't1', versionId: 'v1b', venue: 'Riverside', date: '2026-05-01', minutes: null, audience: null, rating: 5, note: 'fun' });
  assert.deepEqual(result.ratings, [{ segmentId: 'a', rating: 3 }, { segmentId: 'b', rating: null }]);
  assert.equal(checkGigForm({ ...form, outlineId: 'o1' }, data, '2026-12-31').gig.outlineId, 'o1');
});
test('a future date gets a gentle line and still saves', () => {
  const result = checkGigForm(fill({ date: '2027-03-01' }), data, '2027-01-01');
  assert.equal(result.ok, true);
  assert.equal(result.futureNote, 'That date is in the future. You can log it after the gig.');
  assert.equal(checkGigForm(fill({ date: '2027-01-01' }), data, '2027-01-01').futureNote, null);
});