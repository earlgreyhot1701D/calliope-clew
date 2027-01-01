// Job: Guard the candidate list and the invite form: live segments only, the only-from filter, null ratings, the excerpt, and the form's checks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildCandidates, excerpt } from '../lib/candidates.js';
import { TIME_OPTIONS, checkInvite } from '../lib/invite-form.js';

const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const form = (over = {}) => ({ event: 'Library night', minutes: '15', audience: 'Volunteers', timeOfDay: 'Evening', notes: '', onlyTalkId: '', ...over });

test('only live segments are candidates: not retired, and in the latest version of their talk', () => {
  const { ok, candidates } = buildCandidates(dana);
  assert.equal(ok, true);
  const ids = candidates.map((c) => c.id);
  assert.deepEqual(ids, ['seg-001', 'seg-002', 'seg-003', 'seg-004', 'seg-005', 'seg-006', 'seg-007', 'seg-009', 'seg-101', 'seg-102', 'seg-103']);
  for (const gone of ['seg-008', 'seg-010', 'seg-011']) assert.equal(ids.includes(gone), false, `${gone} is retired or in an older version`);
});
test('a newer version hides the older version, and a retired segment stays hidden', () => {
  const data = JSON.parse(JSON.stringify(dana));
  data.versions.push({ id: 'ver-001-3', talkId: 'talk-001', number: 3, createdAt: '2027-01-02T00:00:00Z', sourceKind: 'draft', sourceText: 'x' });
  data.segments.push({ id: 'seg-new', versionId: 'ver-001-3', title: 'Fresh', paragraphIds: ['p'], text: 'Fresh words.', minutes: 2, retired: false });
  const ids = buildCandidates(data).candidates.map((c) => c.id);
  assert.deepEqual(ids.filter((id) => !id.startsWith('seg-1')), ['seg-new']);
  assert.equal(ids.includes('seg-101'), true);
});
test('only-from keeps one talk, and an unknown talk is a named failure', () => {
  const only = buildCandidates(dana, { onlyTalkId: 'talk-002' });
  assert.deepEqual(only.candidates.map((c) => c.id), ['seg-101', 'seg-102', 'seg-103']);
  assert.equal(only.candidates.every((c) => c.talkId === 'talk-002'), true);
  assert.deepEqual(buildCandidates(dana, { onlyTalkId: 'talk-404' }), { ok: false, code: 'UNKNOWN_ONLY_TALK' });
});
test('no talks, or a talk with no live segment, is NONE and never a crash', () => {
  const empty = { talks: [], versions: [], segments: [], segmentRatings: [] };
  assert.deepEqual(buildCandidates(empty), { ok: false, code: 'NONE' });
  const allRetired = JSON.parse(JSON.stringify(dana));
  allRetired.segments.forEach((s) => { s.retired = true; });
  assert.deepEqual(buildCandidates(allRetired), { ok: false, code: 'NONE' });
});
test('average skips null ratings, and gigs counts rows including null ones', () => {
  const byId = Object.fromEntries(buildCandidates(dana).candidates.map((c) => [c.id, c]));
  assert.equal(byId['seg-009'].average, null);
  assert.equal(byId['seg-009'].gigs, 1, 'used once, never rated: still given once');
  assert.equal(byId['seg-007'].average, null);
  assert.equal(byId['seg-007'].gigs, 0);
  const rated = dana.segmentRatings.filter((r) => r.segmentId === 'seg-001').map((r) => r.rating);
  assert.equal(byId['seg-001'].average, rated.reduce((a, b) => a + b, 0) / rated.length);
  assert.equal(byId['seg-001'].gigs, rated.length);
});
test('the excerpt is one line of at most 300 characters, cut at a word', () => {
  assert.equal(excerpt('  two\n\nlines   here '), 'two lines here');
  const long = 'word '.repeat(200);
  const cut = excerpt(long);
  assert.equal(Array.from(cut).length <= 300, true);
  assert.equal(cut.endsWith('word'), true);
  assert.equal(Array.from(excerpt('x'.repeat(500))).length, 300, 'one long word is cut where it is');
  assert.equal(Array.from(excerpt('\u{1F600}'.repeat(400))).length, 300);
});
test('the invite form accepts good values and leaves only-from out for "All my talks"', () => {
  const ok = checkInvite(form(), { talkIds: new Set(['talk-001']) });
  assert.deepEqual(ok.invite, { event: 'Library night', minutes: 15, audience: 'Volunteers', timeOfDay: 'Evening', notes: '' });
  const only = checkInvite(form({ onlyTalkId: 'talk-001' }), { talkIds: new Set(['talk-001']) });
  assert.equal(only.invite.onlyTalkId, 'talk-001');
  assert.deepEqual(TIME_OPTIONS, ['Morning', 'Afternoon', 'Evening', 'All day']);
});
test('the invite form names each error in plain words, and the limits are exact', () => {
  const bad = (over) => checkInvite(form(over), { talkIds: new Set(['talk-001']) });
  assert.equal(bad({ event: '  ' }).errors.event, 'Add the event.');
  assert.equal(bad({ event: 'x'.repeat(81) }).errors.event, 'Keep the event to 80 characters.');
  assert.equal(bad({ event: 'x'.repeat(80) }).ok, true);
  assert.equal(bad({ event: '\u{1F600}'.repeat(80) }).ok, true, '80 emoji count as 80');
  for (const minutes of ['4', '121', '', 'abc', '15.5', '-5', '1e2']) assert.match(bad({ minutes }).errors.minutes, /whole number from 5 to 120/, minutes);
  for (const minutes of ['5', '120']) assert.equal(bad({ minutes }).ok, true, minutes);
  assert.equal(bad({ audience: 'a'.repeat(61) }).ok, false);
  assert.equal(bad({ timeOfDay: 't'.repeat(31) }).ok, false);
  assert.equal(bad({ notes: 'n'.repeat(1000) }).ok, true);
  assert.equal(bad({ notes: 'n'.repeat(1001) }).ok, false);
  assert.equal(bad({ onlyTalkId: 'talk-404' }).errors.onlyTalkId, 'That talk is not in your memory.');
});
