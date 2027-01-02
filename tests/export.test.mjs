// Job: Guard Export my data: the file passes the contract, holds only ExportFile keys, and round-trips into a fresh demo store with every count the same.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { STORE_KEY, dismissNudge, loadMerged, saveGig, saveSource } from '../lib/demo-store.js';
import { KEYS } from '../lib/demo/load.js';
import { demoExport, exportName, exportText } from '../lib/export-file.js';

const fixture = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const fakeStorage = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
};
let n = 0;
const random = () => `0000000${(n++).toString(16)}`.slice(-8);
const clock = () => new Date('2027-01-02T07:30:00.500Z');
/** Test-only import: the rows of an export that the sample does not hold become demo additions in a fresh store. */
function importIntoFresh(file) {
  const additions = { v: 1, dismissed: [] };
  for (const key of KEYS) {
    const known = new Set(fixture[key].map((r) => JSON.stringify(r)));
    additions[key] = file[key].filter((r) => !known.has(JSON.stringify(r)));
  }
  return fakeStorage({ [STORE_KEY]: JSON.stringify(additions) });
}
function browserWithSaves() {
  const storage = fakeStorage();
  assert.equal(saveGig({ storage, fixture, gig: { talkId: 'talk-001', versionId: 'ver-001-2', venue: 'Harbor Hall', date: '2027-01-01', minutes: null, audience: null, rating: 4, note: '' }, ratings: [{ segmentId: 'seg-001', rating: 5 }], random }).ok, true);
  assert.equal(saveSource({ storage, fixture, segmentId: 'seg-002', title: 'Guide', citation: 'https://example.org/g', checkedOn: '2027-01-01', random }).ok, true);
  assert.equal(dismissNudge({ storage, fixture, outlineId: 'out-001' }).ok, true);
  return storage;
}

test('the demo export passes the contract and round-trips with every count the same', () => {
  const storage = browserWithSaves();
  const file = demoExport(fixture, storage, clock);
  const checked = exportText(file);
  assert.equal(checked.ok, true);
  const parsed = JSON.parse(checked.text);
  assert.equal(parsed.exportedAt, '2027-01-02T07:30:00Z');
  const back = loadMerged(fixture, importIntoFresh(parsed)).data;
  for (const key of KEYS) assert.equal(back[key].length, parsed[key].length, key);
  assert.equal(parsed.gigs.length, fixture.gigs.length + 1);
  assert.equal(parsed.sources.length, fixture.sources.length + 1);
});
test('the file holds only ExportFile keys: no dismissed list, no usage counters, no auth data', () => {
  const parsed = JSON.parse(exportText({ ...demoExport(fixture, browserWithSaves(), clock), dismissed: ['out-001'], usageCounter: [{ day: '2027-01-01' }], token: 'x' }).text);
  assert.deepEqual(Object.keys(parsed), ['schemaVersion', 'exportedAt', 'owner', ...KEYS]);
  assert.deepEqual(Object.keys(parsed.owner), ['id', 'displayName']);
  assert.equal(JSON.stringify(parsed).includes('usage'), false);
});
test('a file the contract refuses is not made, and the name carries the Pacific date', () => {
  const broken = { ...demoExport(fixture, fakeStorage(), clock), gigs: [{ id: 'g', talkId: 'nope', versionId: 'nope', venue: 'x', date: '2027-01-01', note: '' }] };
  assert.deepEqual(exportText(broken), { ok: false });
  assert.equal(exportName(() => new Date('2027-01-02T03:00:00Z')), 'calliope-clew-export-2027-01-01.json');
});
