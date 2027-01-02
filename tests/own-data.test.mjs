// Job: Guard the signed-in loader: database rows become a valid ExportFile in screen order, every page is read, and failures give no data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TABLE_SHAPES, toSnake, validateExportFile } from '../contract/index.js';
import { loadOwnExport } from '../server/own-data.js';

const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const LISTS = { talks: 'Talk', versions: 'Version', paragraphs: 'Paragraph', segments: 'Segment', gigs: 'Gig', segmentRatings: 'SegmentRating', sources: 'Source', outlines: 'Outline' };
const speaker = { id: dana.owner.id, name: dana.owner.displayName };
const clock = () => new Date('2027-01-02T10:00:00.456Z');
/** The rows the database would hold: snake_case, timestamps with fractions and an offset, in a scrambled order. */
function tablesFrom(data) {
  const tables = {};
  for (const [key, shape] of Object.entries(LISTS)) {
    const { table, fields } = TABLE_SHAPES[shape];
    tables[table] = data[key]
      .map((row) => Object.fromEntries(fields.map((f) => [toSnake(f), f === 'createdAt' ? row[f].replace('Z', '.123456+00:00') : row[f] ?? null])))
      .reverse();
  }
  return tables;
}
/** A stand-in for the speaker client: from().select().order().range(), with the 1,000-row page the Data API enforces. */
function fakeClient(tables, { fail = null } = {}) {
  const reads = [];
  return {
    reads,
    from(table) {
      const q = {
        select: () => q,
        order: () => q,
        range: async (from, to) => {
          reads.push([table, from, to]);
          if (table === fail) return { data: null, error: { code: 'x' } };
          return { data: (tables[table] ?? []).slice(from, Math.min(to + 1, from + 1000)), error: null };
        },
      };
      return q;
    },
  };
}
test("Dana's rows come back as a valid export, in the fixture's order", async () => {
  const result = await loadOwnExport(speaker, fakeClient(tablesFrom(dana)), clock);
  assert.equal(result.ok, true);
  assert.deepEqual(validateExportFile(result.data).problems.filter((p) => p.severity === 'error'), []);
  assert.deepEqual(result.data.owner, { id: 'speaker-dana', displayName: 'Dana Okafor' });
  assert.equal(result.data.exportedAt, '2027-01-02T10:00:00Z');
  for (const key of ['talks', 'versions', 'paragraphs', 'segments', 'outlines']) {
    assert.deepEqual(result.data[key].map((r) => r.id), dana[key].map((r) => r.id), `${key} order`);
  }
  assert.equal(result.data.talks[0].createdAt, dana.talks[0].createdAt);
  assert.equal(result.data.gigs.length, dana.gigs.length);
  assert.equal(result.data.segmentRatings.length, dana.segmentRatings.length);
});
test('a table over 1,000 rows is read page by page', async () => {
  const talks = Array.from({ length: 1500 }, (_, i) => ({ id: `t${String(i).padStart(4, '0')}`, ownerId: 'u1', title: `Talk ${i}`, createdAt: '2027-01-01T00:00:00Z' }));
  const empty = { talks, versions: [], paragraphs: [], segments: [], gigs: [], segmentRatings: [], sources: [], outlines: [] };
  const client = fakeClient(tablesFrom(empty));
  const result = await loadOwnExport({ id: 'u1', name: 'Riley' }, client, clock);
  assert.equal(result.ok, true);
  assert.equal(result.data.talks.length, 1500);
  assert.deepEqual(client.reads.filter(([t]) => t === 'talk').map(([, from, to]) => [from, to]), [[0, 999], [1000, 1999]]);
});
test('a failed read or an export the contract refuses gives codes and no data', async () => {
  const failed = await loadOwnExport(speaker, fakeClient(tablesFrom(dana), { fail: 'segment' }), clock);
  assert.deepEqual(failed, { ok: false, codes: ['LOAD_segment'] });
  const tables = tablesFrom(dana);
  tables.segment_rating.push({ gig_id: 'gig-nope', segment_id: 'seg-001', rating: 3 });
  const invalid = await loadOwnExport(speaker, fakeClient(tables), clock);
  assert.equal(invalid.ok, false);
  assert.equal('data' in invalid, false);
  assert.ok(invalid.codes.length > 0);
});
