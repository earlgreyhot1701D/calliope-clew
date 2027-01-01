// Job: Guard the browser-only demo save: one validated write, nothing sent anywhere, bad or full storage handled, versions numbered by title.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { combine } from '../lib/ingest/combine.js';
import { readDraft } from '../lib/ingest/draft.js';
import { STORE_KEY, clearAdditions, emptyAdditions, loadAdditions, loadMerged, mergeAdditions, newId, saveOutline, saveProposal, versionFor } from '../lib/demo-store.js';
import { CACHE_KEY } from '../lib/pick-cache.js';
import { blankRow, checkRow, gigsFromRows, realDate } from '../lib/backfill.js';
import { byIdMap, draftsFromGroups } from '../lib/segments.js';

const fixture = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const fakeStorage = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  const log = [];
  return {
    log,
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => {
      log.push(['set', k]);
      data.set(k, v);
    },
    removeItem: (k) => {
      log.push(['remove', k]);
      data.delete(k);
    },
  };
};
const clock = () => new Date('2027-01-02T03:04:05.678Z');
let n = 0;
const random = () => `00000000${(n++).toString(16)}`.slice(-8);
const proposal = (versionId = 'ver-n00000001') => {
  const draft = readDraft('First paragraph here.\n\nSecond paragraph here.\n\nThird paragraph here.\n');
  const merged = combine({ draft: draft.paragraphs, deck: null, versionId });
  const drafts = draftsFromGroups(
    [{ title: 'Opening', paragraphIds: merged.paragraphs.slice(0, 2).map((p) => p.id) }, { title: 'Close', paragraphIds: [merged.paragraphs[2].id] }],
    merged.paragraphs,
  );
  return { versionId, sourceKind: merged.sourceKind, sourceText: merged.sourceText, paragraphs: merged.paragraphs, drafts };
};
const save = (storage, over = {}) => saveProposal({ storage, fixture, title: 'Try It Small First', clock, random, ...proposal(), ...over });

test('a save validates the whole merged export, then writes one key once', () => {
  const storage = fakeStorage();
  const result = save(storage);
  assert.equal(result.ok, true);
  assert.deepEqual(storage.log, [['set', STORE_KEY]]);
  const stored = JSON.parse(storage.data.get(STORE_KEY));
  assert.equal(stored.v, 1);
  assert.equal(stored.talks.length, 0, 'the existing talk is reused');
  assert.deepEqual(stored.versions.map((v) => [v.talkId, v.number, v.createdAt, v.sourceKind]), [['talk-001', 3, '2027-01-02T03:04:05Z', 'draft']]);
  assert.deepEqual(stored.segments.map((s) => [s.title, s.text, s.retired]), [
    ['Opening', 'First paragraph here.\n\nSecond paragraph here.', false],
    ['Close', 'Third paragraph here.', false],
  ]);
  assert.equal(stored.paragraphs.every((p) => !('kind' in p)), true);
  assert.equal(stored.segments.every((s) => s.id.length <= 64), true);
});
test('the same title in any case makes the next version, and a new title makes a new talk at version 1', () => {
  assert.equal(versionFor(fixture, '  try it SMALL first ').number, 3);
  assert.equal(versionFor(fixture, 'A Brand New Talk').number, 1);
  const storage = fakeStorage();
  const result = save(storage, { title: 'A Brand New Talk' });
  assert.equal(result.ok, true);
  const stored = JSON.parse(storage.data.get(STORE_KEY));
  assert.equal(stored.talks.length, 1);
  assert.deepEqual([stored.talks[0].title, stored.talks[0].ownerId, stored.versions[0].number], ['A Brand New Talk', 'speaker-dana', 1]);
  assert.equal(result.talkId, stored.talks[0].id);
});
test('saving makes no network call at all', () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => {
    calls += 1;
    throw new Error('the demo save must not call fetch');
  };
  try {
    assert.equal(save(fakeStorage()).ok, true);
  } finally {
    globalThis.fetch = original;
  }
  assert.equal(calls, 0);
});
test('a full or refusing storage fails with STORAGE and saves nothing', () => {
  const storage = fakeStorage();
  storage.setItem = () => {
    throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
  };
  assert.deepEqual(save(storage), { ok: false, code: 'STORAGE' });
  assert.equal(storage.data.size, 0);
});
test('unreadable stored data is ignored on load, kept untouched, and blocks a save until cleared', () => {
  for (const raw of ['{not json', '{"v":2}', '[]', '{"v":1,"talks":"x"}']) {
    const storage = fakeStorage({ [STORE_KEY]: raw });
    assert.equal(loadAdditions(storage).ignored, true, raw);
    const merged = loadMerged(fixture, storage);
    assert.equal(merged.data, fixture);
    assert.match(merged.notice, /could not read your saved talks/);
    assert.deepEqual(save(storage), { ok: false, code: 'UNREADABLE' });
    assert.equal(storage.data.get(STORE_KEY), raw, 'the raw value is left alone');
  }
  const storage = fakeStorage({ [STORE_KEY]: '{not json' });
  assert.equal(clearAdditions(storage), true);
  assert.equal(save(storage).ok, true);
});
test('stored additions that no longer validate fall back to the sample with a notice', () => {
  const bad = { ...emptyAdditions(), gigs: [{ id: 'g', talkId: 'nope', versionId: 'nope', venue: 'x', date: '2027-01-01', note: '' }] };
  const merged = loadMerged(fixture, fakeStorage({ [STORE_KEY]: JSON.stringify(bad) }));
  assert.equal(merged.data, fixture);
  assert.equal(merged.added, false);
  assert.ok(merged.notice);
});
test('a save that would break the contract is refused and writes nothing', () => {
  const storage = fakeStorage();
  const result = save(storage, { drafts: proposal().drafts.map((d, i) => (i === 0 ? { ...d, minutes: 0 } : d)) });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'INVALID');
  assert.equal(storage.log.length, 0);
  assert.deepEqual(save(storage, { title: '   ' }), { ok: false, code: 'BAD_TITLE' });
  assert.deepEqual(save(storage, { title: 'x'.repeat(61) }), { ok: false, code: 'BAD_TITLE' });
  assert.deepEqual(save(storage, { drafts: [] }), { ok: false, code: 'NO_SEGMENTS' });
});
test('saving the same version twice is refused, so a double press cannot duplicate it', () => {
  const storage = fakeStorage();
  assert.equal(save(storage).ok, true);
  assert.deepEqual(save(storage), { ok: false, code: 'ALREADY_SAVED' });
});
test('backfilled gigs attach to the new version, keep blanks as null, and their segment ratings may be null', () => {
  const storage = fakeStorage();
  const p = proposal();
  const gigs = [
    { venue: 'Riverside Library', date: '2026-11-05', used: [{ key: p.drafts[0].key, rating: null }] },
    { venue: 'County Fair', date: '2026-12-01', minutes: 20, audience: 'Volunteers', rating: 4, note: 'Warm room', used: [{ key: p.drafts[1].key, rating: 5 }, { key: 'not-a-segment', rating: 3 }] },
  ];
  const result = save(storage, { gigs });
  assert.equal(result.ok, true);
  const stored = JSON.parse(storage.data.get(STORE_KEY));
  assert.deepEqual(stored.gigs.map((g) => [g.venue, g.versionId, g.minutes, g.audience, g.rating, g.note]), [
    ['Riverside Library', 'ver-n00000001', null, null, null, ''],
    ['County Fair', 'ver-n00000001', 20, 'Volunteers', 4, 'Warm room'],
  ]);
  assert.deepEqual(stored.segmentRatings.map((r) => [r.segmentId, r.rating]), [[stored.segments[0].id, null], [stored.segments[1].id, 5]]);
  const merged = mergeAdditions(fixture, stored);
  assert.equal(merged.gigs.length, fixture.gigs.length + 2);
  assert.equal(merged.segments.length, fixture.segments.length + 2);
  const bad = save(fakeStorage(), { gigs: [{ venue: 'x', date: '2026-13-45', used: [] }] });
  assert.equal(bad.code, 'INVALID');
});
test('new ids carry an n and cannot collide with the sample', () => {
  const id = newId('talk', random);
  assert.match(id, /^talk-n[0-9a-f]{8}$/);
  const all = new Set([...fixture.talks, ...fixture.versions, ...fixture.segments, ...fixture.gigs].map((r) => r.id));
  assert.equal(all.has(id), false);
  assert.equal(byIdMap([]).size, 0);
});
test('backfill rows: venue and date are needed, everything else may stay blank, blank rows are skipped', () => {
  const row = (patch) => ({ ...blankRow('r1'), ...patch });
  assert.equal(checkRow(row({})).blank, true);
  assert.deepEqual(checkRow(row({ venue: 'Library' })).errors, { date: 'Add the date.' });
  assert.deepEqual(checkRow(row({ date: '2026-05-01' })).errors, { venue: 'Add the venue.' });
  assert.deepEqual(checkRow(row({ venue: 'Library', date: '2026-02-30' })).errors, { date: 'That is not a real date.' });
  assert.equal(realDate('2024-02-29'), true);
  assert.equal(realDate('2026-02-29'), false);
  assert.equal(Object.keys(checkRow(row({ venue: 'v', date: '2026-05-01', minutes: '241', audience: 'a'.repeat(61), note: 'n'.repeat(281) })).errors).join(), 'minutes,audience,note');
  const fine = checkRow(row({ venue: ' Library ', date: '2026-05-01' }));
  assert.deepEqual(fine.gig, { venue: 'Library', date: '2026-05-01', minutes: null, audience: null, rating: null, note: '', used: [] });
  const many = gigsFromRows([row({ key: 'a' }), row({ key: 'b', venue: 'x', date: '2026-05-01', rating: 3, used: { s1: { marked: true, rating: null }, s2: { marked: false, rating: 4 } } })]);
  assert.equal(many.ok, true);
  assert.deepEqual(many.gigs.map((g) => [g.venue, g.rating, g.used]), [['x', 3, [{ key: 's1', rating: null }]]]);
  assert.deepEqual(Object.keys(gigsFromRows([row({ key: 'c', venue: 'x' })]).errors), ['c']);
});
const outlineInput = (over = {}) => ({
  invite: { event: 'Library night', minutes: 15, audience: 'Volunteers', timeOfDay: 'Evening', notes: '' },
  rows: [{ segmentId: 'seg-001', minutes: 4, why: 'Opens warmly.' }, { segmentId: 'seg-002', minutes: 6, why: 'Practical checklist.' }],
  gaps: ['Giving feedback'],
  clock,
  random,
  ...over,
});
test('saving an outline validates the whole export, writes once, sums the minutes in code, and sends nothing', () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => {
    calls += 1;
    throw new Error('the outline save must not call fetch');
  };
  const storage = fakeStorage();
  let result;
  try {
    result = saveOutline({ storage, fixture, ...outlineInput() });
  } finally {
    globalThis.fetch = original;
  }
  assert.equal(result.ok, true);
  assert.equal(calls, 0);
  assert.deepEqual(storage.log, [['set', STORE_KEY]]);
  const stored = JSON.parse(storage.data.get(STORE_KEY));
  assert.deepEqual(stored.outlines.map((o) => [o.totalMinutes, o.createdAt, o.picks.length, o.gaps]), [[10, '2027-01-02T03:04:05Z', 2, [{ topic: 'Giving feedback' }]]]);
  assert.match(stored.outlines[0].id, /^out-n[0-9a-f]{8}$/);
});
test('an outline that names a segment that does not exist, or nothing at all, is refused and writes nothing', () => {
  const storage = fakeStorage();
  const missing = saveOutline({ storage, fixture, ...outlineInput({ rows: [{ segmentId: 'seg-nope', minutes: 3, why: 'x' }] }) });
  assert.deepEqual([missing.ok, missing.code], [false, 'INVALID']);
  assert.deepEqual(saveOutline({ storage, fixture, ...outlineInput({ rows: [], gaps: [] }) }), { ok: false, code: 'NO_OUTLINE' });
  assert.equal(storage.log.length, 0);
  const tooLong = saveOutline({ storage, fixture, ...outlineInput({ rows: [{ segmentId: 'seg-001', minutes: 4, why: 'w'.repeat(121) }] }) });
  assert.equal(tooLong.code, 'INVALID');
});
test('an outline with zero picks and a gap saves, as an invite that fits nothing should', () => {
  const storage = fakeStorage();
  assert.equal(saveOutline({ storage, fixture, ...outlineInput({ rows: [], gaps: ['Quantum error correction'] }) }).ok, true);
  assert.equal(JSON.parse(storage.data.get(STORE_KEY)).outlines[0].totalMinutes, 0);
});
test('data saved by Block 4 (no outlines list) still loads, and an outline save adds to it', () => {
  const old = { v: 1, talks: [], versions: [], paragraphs: [], segments: [], gigs: [], segmentRatings: [] };
  const storage = fakeStorage({ [STORE_KEY]: JSON.stringify(old) });
  assert.equal(loadAdditions(storage).ignored, false);
  assert.deepEqual(loadAdditions(storage).additions.outlines, []);
  assert.equal(saveOutline({ storage, fixture, ...outlineInput() }).ok, true);
  assert.equal(JSON.parse(storage.data.get(STORE_KEY)).outlines.length, 1);
  const bad = fakeStorage({ [STORE_KEY]: JSON.stringify({ ...old, outlines: 'x' }) });
  assert.equal(loadAdditions(bad).ignored, true);
  assert.deepEqual(saveOutline({ storage: bad, fixture, ...outlineInput() }), { ok: false, code: 'UNREADABLE' });
});
test('clearing what was added also clears the kept pick reply', () => {
  const storage = fakeStorage({ [STORE_KEY]: JSON.stringify(emptyAdditions()), [CACHE_KEY]: '{"signature":"x"}' });
  assert.equal(clearAdditions(storage), true);
  assert.equal(storage.data.size, 0);
});
test('a full storage fails an outline save with STORAGE and keeps nothing half written', () => {
  const storage = fakeStorage();
  storage.setItem = () => {
    throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
  };
  assert.deepEqual(saveOutline({ storage, fixture, ...outlineInput() }), { ok: false, code: 'STORAGE' });
  assert.equal(storage.data.size, 0);
});
