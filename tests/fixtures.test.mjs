// Job: T-1: the Dana fixture and valid ugly cases validate, match the mockup numbers, and bad copies are rejected.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createProblems, validateExportFile, validateInvite } from '../contract/index.js';

const read = (rel) => JSON.parse(readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8'));
const dana = read('demo/dana-okafor.json');
const sampleInvite = read('demo/sample-invite.json');
const copy = () => structuredClone(dana);
const codes = (result, severity) => result.problems.filter((p) => p.severity === severity).map((p) => p.code);

let manifest = null;
try {
  manifest = read('contract/fixtures/ugly/manifest.json');
} catch {
  manifest = null;
}

test('the Dana export validates with no errors and no warnings', () => {
  const result = validateExportFile(dana);
  assert.deepEqual(result.problems, []);
  assert.equal(result.ok, true);
  assert.equal(result.schemaVersion, 1);
});

test('the sample invite validates and leaves onlyTalkId out', () => {
  const problems = createProblems();
  validateInvite(sampleInvite, problems);
  assert.deepEqual(problems.list, []);
  assert.equal('onlyTalkId' in sampleInvite, false);
});

test('Dana matches the mockup: tallies, usage counts, minutes, outline total', () => {
  const ids = ['seg-001', 'seg-002', 'seg-003', 'seg-004', 'seg-005'];
  const rated = (id) => dana.segmentRatings.filter((r) => r.segmentId === id && r.rating !== null).map((r) => r.rating);
  const average = (id) => rated(id).reduce((a, b) => a + b, 0) / rated(id).length;
  assert.deepEqual(ids.map((id) => Math.round(average(id))), [5, 5, 4, 4, 5]);
  assert.deepEqual(ids.map((id) => dana.segmentRatings.filter((r) => r.segmentId === id).length), [4, 2, 2, 2, 2]);
  const segment = (id) => dana.segments.find((s) => s.id === id);
  assert.deepEqual(ids.map((id) => segment(id).minutes), [4, 6, 5, 3, 5]);
  const outline = dana.outlines[0];
  assert.equal(outline.totalMinutes, 23);
  assert.equal(outline.picks.reduce((n, p) => n + segment(p.segmentId).minutes, 0), 23);
  assert.deepEqual(outline.gaps, [{ topic: 'Giving feedback' }]);
});

test('Dana keeps "giving feedback" an honest gap and uses only example.org links', () => {
  assert.equal(dana.segments.some((s) => /feedback/i.test(`${s.title} ${s.text}`)), false);
  const urls = JSON.stringify(dana).match(/https?:\/\/[^\s"')]+/g) ?? [];
  assert.ok(urls.length >= 3, 'at least three sources');
  assert.ok(urls.every((u) => u.startsWith('https://example.org')));
});

test('Dana has an unrelated second talk with its own version, segments and one gig', () => {
  assert.equal(dana.talks.length, 2);
  const versionIds = dana.versions.filter((v) => v.talkId === 'talk-002').map((v) => v.id);
  assert.equal(versionIds.length, 1);
  assert.ok(dana.segments.filter((s) => versionIds.includes(s.versionId)).length >= 3);
  assert.equal(dana.gigs.filter((g) => g.talkId === 'talk-002').length, 1);
});

test('bad copies are rejected with the expected error code', () => {
  const cases = [
    ['a gig rating of 6', (d) => { d.gigs[0].rating = 6; }, 'TOO_LARGE'],
    ['a segment rating of 6', (d) => { d.segmentRatings[0].rating = 6; }, 'TOO_LARGE'],
    ['a dangling paragraph id', (d) => { d.segments[0].paragraphIds[0] = 'par-nope'; }, 'UNKNOWN_REFERENCE'],
    ['a 61-character title', (d) => { d.talks[0].title = 'x'.repeat(61); }, 'TOO_LONG'],
    ['changed segment text', (d) => { d.segments[0].text += ' changed'; }, 'TEXT_NOT_JOINED'],
    ['schemaVersion 2', (d) => { d.schemaVersion = 2; }, 'UNSUPPORTED_SCHEMA_VERSION'],
    ['a usageCounters key', (d) => { d.usageCounters = []; }, 'NEVER_EXPORTED'],
    ['an unknown onlyTalkId on a live invite', null, 'UNKNOWN_ONLY_TALK'],
  ];
  for (const [name, mutate, code] of cases) {
    if (mutate === null) {
      const problems = createProblems();
      validateInvite({ ...sampleInvite, onlyTalkId: 'talk-999' }, problems, 'invite', { talkIds: new Set(dana.talks.map((t) => t.id)) });
      assert.deepEqual(problems.errors().map((p) => p.code), [code], name);
      continue;
    }
    const d = copy();
    mutate(d);
    const result = validateExportFile(d);
    assert.equal(result.ok, false, `${name} should fail`);
    assert.ok(codes(result, 'error').includes(code), `${name} should report ${code}, got ${codes(result, 'error')}`);
  }
});

test('saved outlines: a removed pick is not an error and an unknown onlyTalkId is only a warning', () => {
  const d = copy();
  d.outlines[0].picks.push({ segmentId: 'seg-gone', why: 'removed later' });
  d.outlines[0].invite.onlyTalkId = 'talk-deleted';
  const result = validateExportFile(d);
  assert.equal(result.ok, true);
  assert.deepEqual(codes(result, 'warning'), ['OUTLINE_TALK_REMOVED']);
});

test('valid ugly cases from the manifest validate with exactly their stated warnings', { skip: manifest === null }, () => {
  const talkIds = new Set(dana.talks.map((t) => t.id));
  for (const entry of manifest.filter((c) => c.outcome === 'valid' || c.outcome === 'valid-with-warnings')) {
    const data = read(`contract/fixtures/ugly/${entry.file}`);
    if (entry.kind === 'ExportFile') {
      const result = validateExportFile(data);
      assert.equal(result.ok, true, `${entry.file}: ${JSON.stringify(result.problems)}`);
      assert.deepEqual(codes(result, 'warning'), entry.warnings ?? [], entry.file);
    } else if (entry.kind === 'Invite') {
      const problems = createProblems();
      validateInvite(data, problems, 'invite', { talkIds });
      assert.deepEqual(problems.list, [], entry.file);
    }
  }
});
