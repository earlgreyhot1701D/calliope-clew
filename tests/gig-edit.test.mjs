// Job: Guard gig Edit and Delete: an edit replaces the gig and its ratings in one write, a delete removes both, and sample gigs never change.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkGigForm, formFromGig, formSegments } from '../lib/gig-form.js';
import { STORE_KEY, deleteGig, loadMerged, saveGig, updateGig } from '../lib/demo-store.js';

const fixture = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const fakeStorage = () => {
  const data = new Map();
  const log = [];
  return { log, data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => (log.push(k), data.set(k, v)), removeItem: (k) => data.delete(k) };
};
let n = 0;
const random = () => `0000000${(n++).toString(16)}`.slice(-8);
const gig = (over = {}) => ({ talkId: 'talk-001', versionId: 'ver-001-2', venue: 'Harbor Hall', date: '2027-01-01', minutes: 20, audience: null, rating: 4, note: '', ...over });
const withOne = () => {
  const storage = fakeStorage();
  const saved = saveGig({ storage, fixture, gig: gig(), ratings: [{ segmentId: 'seg-001', rating: 5 }, { segmentId: 'seg-002', rating: null }], random });
  assert.equal(saved.ok, true);
  storage.log.length = 0;
  return { storage, id: saved.gigId };
};

test('an edit replaces the gig and all its ratings in one write', () => {
  const { storage, id } = withOne();
  const result = updateGig({ storage, fixture, id, gig: gig({ venue: 'Harbor Hall, upstairs', rating: 2 }), ratings: [{ segmentId: 'seg-003', rating: 3 }] });
  assert.deepEqual(result, { ok: true, gigId: id });
  assert.deepEqual(storage.log, [STORE_KEY]);
  const data = loadMerged(fixture, storage).data;
  const edited = data.gigs.find((g) => g.id === id);
  assert.deepEqual([edited.venue, edited.rating], ['Harbor Hall, upstairs', 2]);
  assert.deepEqual(data.segmentRatings.filter((r) => r.gigId === id).map((r) => [r.segmentId, r.rating]), [['seg-003', 3]]);
});
test('a delete removes the gig and its ratings, once', () => {
  const { storage, id } = withOne();
  assert.deepEqual(deleteGig({ storage, fixture, id }), { ok: true, gigId: id });
  const data = loadMerged(fixture, storage).data;
  assert.equal(data.gigs.some((g) => g.id === id), false);
  assert.equal(data.segmentRatings.some((r) => r.gigId === id), false);
  assert.equal(deleteGig({ storage, fixture, id }).code, 'GIG_NOT_FOUND');
});
test('sample gigs are refused for edit and delete, and nothing is written', () => {
  const storage = fakeStorage();
  assert.equal(updateGig({ storage, fixture, id: 'gig-001', gig: gig(), ratings: [] }).code, 'SAMPLE_GIG');
  assert.equal(deleteGig({ storage, fixture, id: 'gig-001' }).code, 'SAMPLE_GIG');
  assert.deepEqual(storage.log, []);
});
test('the edit form is filled from the gig, keeps its version, and a save changes nothing it did not show', () => {
  const form = formFromGig(fixture, 'gig-001');
  const original = fixture.gigs.find((g) => g.id === 'gig-001');
  assert.equal(form.venue, original.venue);
  assert.equal(form.date, original.date);
  assert.equal(form.versionId, original.versionId);
  const ratings = fixture.segmentRatings.filter((r) => r.gigId === 'gig-001');
  assert.deepEqual(Object.keys(form.used).sort(), ratings.map((r) => r.segmentId).sort());
  const shown = new Set(formSegments(fixture, form).map((s) => s.id));
  assert.ok(ratings.every((r) => shown.has(r.segmentId)), 'every rated segment is on the form');
  const checked = checkGigForm(form, fixture, '2027-01-02');
  assert.equal(checked.ok, true);
  assert.equal(checked.gig.versionId, original.versionId);
  assert.deepEqual(checked.ratings.map((r) => [r.segmentId, r.rating]).sort(), ratings.map((r) => [r.segmentId, r.rating]).sort());
  assert.equal(formFromGig(fixture, 'gig-nope'), null);
});
