// Job: Guard the signed-in save routes: cross-site, oversized, signed-out and invalid saves write nothing, and a talk's text ids become uuids in order.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { combine } from '../lib/ingest/combine.js';
import { readDraft } from '../lib/ingest/draft.js';
import { draftsFromGroups } from '../lib/segments.js';
import { handleSave } from '../server/save-route.js';

const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const speaker = { id: dana.owner.id, name: 'Dana Okafor', token: 't' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Stub dependencies that record every write; nothing reaches a database. */
function deps({ signedIn = true, rpcAnswer = { data: { talkId: 'T', versionId: 'V' }, error: null }, removeAnswer = { data: [{ id: 'x' }], error: null } } = {}) {
  const writes = [];
  const chain = (table) => ({
    insert: (row) => ({ select: async () => (writes.push(['insert', table, row]), { data: [{ id: row.id }], error: null }) }),
    delete: () => ({ eq: (_c, id) => ({ select: async () => (writes.push(['delete', table, id]), removeAnswer) }) }),
  });
  const client = { rpc: async (name, args) => (writes.push(['rpc', name, args]), rpcAnswer), from: chain };
  return {
    writes,
    calls: { speaker: 0 },
    speakerOf: async () => (signedIn ? speaker : null),
    clientFor: () => client,
    loadCurrent: async () => ({ ok: true, data: dana }),
  };
}
const request = (method, body, headers = {}) =>
  new Request('http://localhost:3000/api/save/x', { method, headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const read = async (response) => ({ status: response.status, body: await response.json() });
const proposal = () => {
  const versionId = 'ver-n00000042';
  const draft = readDraft('First paragraph here.\n\nSecond paragraph here.\n\nThird paragraph here.\n');
  const merged = combine({ draft: draft.paragraphs, deck: null, versionId });
  const drafts = draftsFromGroups([{ title: 'Opening', paragraphIds: merged.paragraphs.slice(0, 2).map((p) => p.id) }, { title: 'Close', paragraphIds: [merged.paragraphs[2].id] }], merged.paragraphs);
  return { title: 'A Brand New Talk', versionId, sourceKind: merged.sourceKind, sourceText: merged.sourceText, paragraphs: merged.paragraphs, drafts, gigs: [] };
};

test('a cross-site request is refused before the session is even read', async () => {
  const d = deps();
  let asked = 0;
  d.speakerOf = async () => (asked++, speaker);
  const out = await read(await handleSave(request('POST', proposal(), { 'sec-fetch-site': 'cross-site' }), 'talk', d));
  assert.deepEqual([out.status, out.body.code, asked, d.writes.length], [403, 'BAD_ORIGIN', 0, 0]);
});
test('an oversized body, a wrong method, and no session write nothing', async () => {
  const d = deps();
  assert.equal((await read(await handleSave(request('POST', 'x'.repeat(70 * 1024)), 'outline', d))).body.code, 'TOO_BIG');
  assert.equal((await read(await handleSave(request('POST', { id: 'g' }), 'gig-delete', d))).body.code, 'BAD_METHOD');
  const out = await read(await handleSave(request('POST', proposal()), 'talk', deps({ signedIn: false })));
  assert.deepEqual([out.status, out.body.code], [401, 'NOT_SIGNED_IN']);
  assert.equal(d.writes.length, 0);
});
test('a talk is checked with the contract, then every text id becomes a uuid and paragraphIds keep their order', async () => {
  const d = deps();
  const out = await read(await handleSave(request('POST', proposal()), 'talk', d));
  assert.equal(out.status, 200);
  const [kind, name, { p }] = d.writes[0];
  assert.deepEqual([kind, name], ['rpc', 'save_talk_version']);
  assert.match(p.talk.id, UUID);
  assert.match(p.version.id, UUID);
  assert.equal(p.version.talk_id, p.talk.id);
  assert.ok(p.paragraphs.every((x) => UUID.test(x.id) && x.version_id === p.version.id));
  assert.deepEqual(p.segments[0].paragraph_ids, [p.paragraphs[0].id, p.paragraphs[1].id]);
  assert.deepEqual(p.segments[1].paragraph_ids, [p.paragraphs[2].id]);
  assert.equal(JSON.stringify(p).includes('ver-n00000042'), false);
  assert.equal(JSON.stringify(p).includes('owner'), false);
  assert.equal(out.body.ids.firstSegmentId, p.segments[0].id);
});
test('a talk that fails the contract writes nothing', async () => {
  const d = deps();
  const bad = { ...proposal(), drafts: proposal().drafts.map((x) => ({ ...x, minutes: 0 })) };
  const out = await read(await handleSave(request('POST', bad), 'talk', d));
  assert.deepEqual([out.status, out.body.code, d.writes.length], [422, 'INVALID', 0]);
});
test('an outline naming a segment the speaker does not own, or a gig with a foreign outline or segment, writes nothing', async () => {
  const d = deps();
  const invite = { event: 'Meetup', minutes: 20, audience: 'Devs', timeOfDay: 'Evening', notes: '' };
  assert.equal((await read(await handleSave(request('POST', { invite, rows: [{ segmentId: 'seg-not-mine', minutes: 3, why: 'x' }], gaps: [] }), 'outline', d))).body.code, 'UNKNOWN_SEGMENT');
  const gig = { talkId: 'talk-001', versionId: 'ver-001-2', venue: 'Hall', date: '2027-01-02', note: '' };
  assert.equal((await read(await handleSave(request('POST', { gig: { ...gig, outlineId: 'out-not-mine' }, ratings: [] }), 'gig', d))).body.code, 'UNKNOWN_OUTLINE');
  const other = dana.segments.find((s) => s.versionId === 'ver-002-1').id;
  assert.equal((await read(await handleSave(request('POST', { gig, ratings: [{ segmentId: other, rating: 3 }] }), 'gig', d))).body.code, 'INVALID');
  assert.equal((await read(await handleSave(request('POST', { id: 'gig-not-mine', gig, ratings: [] }), 'gig', d))).body.code, 'GIG_NOT_FOUND');
  assert.equal(d.writes.length, 0);
});
test('a good gig goes to save_gig in one call; deleting a gig that is not visible answers GIG_NOT_FOUND', async () => {
  const d = deps({ rpcAnswer: { data: { gigId: 'x' }, error: null } });
  const gig = { talkId: 'talk-001', versionId: 'ver-001-2', venue: 'Hall', date: '2027-01-02', minutes: 20, audience: null, rating: 4, note: '' };
  const out = await read(await handleSave(request('POST', { gig, ratings: [{ segmentId: 'seg-001', rating: 5 }] }), 'gig', d));
  assert.equal(out.status, 200);
  assert.equal(d.writes.length, 1);
  assert.equal(d.writes[0][1], 'save_gig');
  assert.equal(d.writes[0][2].p.edit, false);
  assert.deepEqual(d.writes[0][2].p.ratings, [{ segment_id: 'seg-001', rating: 5 }]);
  const gone = await read(await handleSave(request('DELETE', { id: 'gig-001' }), 'gig-delete', deps({ removeAnswer: { data: [], error: null } })));
  assert.deepEqual([gone.status, gone.body.code], [404, 'GIG_NOT_FOUND']);
});
