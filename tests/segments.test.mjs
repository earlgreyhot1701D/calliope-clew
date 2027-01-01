// Job: Guard segment building: text comes only from stored paragraphs, the deterministic fallback, edits, labels, and the client's fall-back path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { combine } from '../lib/ingest/combine.js';
import { readDraft } from '../lib/ingest/draft.js';
import { readPptx, slidesToParagraphs } from '../lib/ingest/pptx.js';
import { byIdMap, cutTitle, draftsFromGroups, estimateMinutes, fallbackDrafts, mergeNext, renameDraft, setMinutes, sourceLabel, splitAt, textOf } from '../lib/segments.js';
import { proposeSegments, requestSplit } from '../lib/split-client.js';
import { verifySplit } from '../server/verify.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url));
const para = (id, text, origin = 'draft', kind = 'text', index = 0) => ({ id, text, origin, kind, index });
const sample = async () => {
  const draft = readDraft(read('demo/riverside-sample-draft.md').toString('utf8'));
  const deck = await readPptx(new Uint8Array(read('demo/riverside-sample.pptx')));
  return combine({ draft: draft.paragraphs, deck: slidesToParagraphs(deck.slides), versionId: 'ver-ntest' });
};
const reply = (body) => async () => ({ json: async () => body });

test('minutes are words over 130, rounded up, at least 1', () => {
  assert.equal(estimateMinutes(''), 1);
  assert.equal(estimateMinutes('word '.repeat(130)), 1);
  assert.equal(estimateMinutes('word '.repeat(131)), 2);
  assert.equal(estimateMinutes('word '.repeat(260)), 2);
});
test('the fallback makes one segment per slide and per heading, and draft paragraphs before a heading stay together', () => {
  const paragraphs = [
    para('a', 'Intro one'), para('b', 'Intro two'),
    para('c', 'Heading A', 'draft', 'heading'), para('d', 'Under A'),
    para('e', 'Heading A', 'draft', 'heading'), para('f', 'Under the repeat'),
    para('g', 'Slide one title', 'slide:1'), para('h', 'Slide one body', 'slide:1'),
    para('i', 'Slide two title', 'slide:2'),
  ];
  const drafts = fallbackDrafts(paragraphs);
  assert.deepEqual(drafts.map((d) => [d.title, d.paragraphIds]), [
    ['Intro one', ['a', 'b']],
    ['Heading A', ['c', 'd']],
    ['Heading A', ['e', 'f']],
    ['Slide one title', ['g', 'h']],
    ['Slide two title', ['i']],
  ]);
  assert.equal(new Set(drafts.map((d) => d.key)).size, drafts.length);
  assert.equal(fallbackDrafts([para('x', 'Only')]).length, 1);
});
test('titles are the speaker\'s own words, one line, at most 60 characters, cut at a word', () => {
  assert.equal(cutTitle('  two\nlines  here '), 'two lines here');
  const long = 'word '.repeat(30);
  assert.equal(cutTitle(long).length <= 60, true);
  assert.equal(cutTitle(long).endsWith('word'), true);
  assert.equal(Array.from(cutTitle('x'.repeat(100))).length, 60);
  assert.equal(Array.from(cutTitle('\u{1F600}'.repeat(100))).length, 60);
});
test('segment text is joined from stored paragraphs, whatever the model titled the group', () => {
  const paragraphs = [para('a', 'First words'), para('b', 'Second words'), para('c', 'Third words')];
  const groups = [{ title: 'Invented story about a dragon that the speaker never wrote', paragraphIds: ['a', 'b'] }, { title: 'End', paragraphIds: ['c'] }];
  const drafts = draftsFromGroups(groups, paragraphs);
  const byId = byIdMap(paragraphs);
  assert.deepEqual(drafts.map((d) => textOf(d, byId)), ['First words\n\nSecond words', 'Third words']);
  assert.equal(drafts[0].title.includes('dragon'), true, 'a title is a suggestion the speaker edits');
  assert.equal(textOf(drafts[0], byId).includes('dragon'), false);
});
test('groups that do not cover every paragraph once, in order, are refused', () => {
  const paragraphs = [para('a', 'A'), para('b', 'B'), para('c', 'C')];
  const g = (...ids) => ({ title: 'T', paragraphIds: ids });
  for (const bad of [[g('a', 'b')], [g('a'), g('c')], [g('b', 'a'), g('c')], [g('a', 'b', 'c'), g('c')], [g('a', 'x', 'c')], [], null, [{ title: '', paragraphIds: ['a', 'b', 'c'] }]]) {
    assert.equal(draftsFromGroups(bad, paragraphs), null);
  }
  assert.equal(draftsFromGroups([g('a', 'b', 'c')], paragraphs).length, 1);
});
test('source labels read like the mockup', () => {
  const p = (origin, index) => ({ origin, index });
  assert.equal(sourceLabel([p('draft', 0), p('draft', 1), p('draft', 2)]), 'Draft paragraphs 1 to 3');
  assert.equal(sourceLabel([p('slide:3', 20), p('slide:4', 21), p('draft', 3)]), 'Slides 3 to 4 + draft paragraph 4');
  assert.equal(sourceLabel([p('slide:9', 30), p('draft', 7)]), 'Slide 9 + draft paragraph 8');
  assert.equal(sourceLabel([p('slide:2', 5), p('slide:2', 6), p('slide:5', 7)]), 'Slides 2, 5');
  assert.equal(sourceLabel([p('draft', 0), p('draft', 2)]), 'Draft paragraphs 1, 3');
});
test('rename, minutes, merge and split edit the proposal and keep it word for word', () => {
  const paragraphs = [para('a', 'one two'), para('b', 'three four'), para('c', 'five')];
  const byId = byIdMap(paragraphs);
  let drafts = draftsFromGroups([{ title: 'X', paragraphIds: ['a', 'b'] }, { title: 'Y', paragraphIds: ['c'] }], paragraphs);
  assert.deepEqual(renameDraft(drafts, 0, '   '), { ok: false, code: 'BAD_TITLE' });
  assert.deepEqual(renameDraft(drafts, 0, 'y'.repeat(61)), { ok: false, code: 'BAD_TITLE' });
  assert.equal(renameDraft(drafts, 0, ' Renamed ').drafts[0].title, 'Renamed');
  assert.deepEqual(setMinutes(drafts, 0, 0), { ok: false, code: 'BAD_MINUTES' });
  assert.deepEqual(setMinutes(drafts, 0, 1.5), { ok: false, code: 'BAD_MINUTES' });
  drafts = setMinutes(drafts, 0, 7).drafts;
  assert.equal(drafts[0].minutes, 7);
  assert.equal(drafts[0].edited, true);
  const merged = mergeNext(drafts, 0, byId);
  assert.deepEqual(merged.drafts.map((d) => d.paragraphIds), [['a', 'b', 'c']]);
  assert.equal(merged.drafts[0].title, 'X');
  assert.equal(merged.drafts[0].minutes, 1, 'minutes are worked out again after a merge');
  assert.equal(merged.drafts[0].edited, false);
  assert.deepEqual(mergeNext(merged.drafts, 0, byId), { ok: false, code: 'NO_NEXT' });
  const split = splitAt(merged.drafts, 0, 2, byId);
  assert.deepEqual(split.drafts.map((d) => [d.title, d.paragraphIds]), [['X', ['a', 'b']], ['five', ['c']]]);
  assert.deepEqual(splitAt(split.drafts, 1, 1, byId), { ok: false, code: 'NO_SPLIT' });
  assert.deepEqual(splitAt(merged.drafts, 0, 3, byId), { ok: false, code: 'NO_SPLIT' });
  assert.equal(split.drafts.map((d) => textOf(d, byId)).join('\n\n'), 'one two\n\nthree four\n\nfive');
});
test('a real recorded reply from the model turns into segments that cover the sample word for word', async () => {
  const merged = await sample();
  const live = JSON.parse(read('tests/fixtures/split/live-01.json').toString('utf8'));
  assert.deepEqual(live.labels, merged.paragraphs.map((_, i) => `p${i + 1}`));
  const verdict = verifySplit(live.text, live.labels);
  assert.equal(verdict.ok, true);
  const idOf = new Map(live.labels.map((label, i) => [label, merged.paragraphs[i].id]));
  const groups = verdict.groups.map((g) => ({ title: g.title, paragraphIds: g.labels.map((l) => idOf.get(l)) }));
  const drafts = draftsFromGroups(groups, merged.paragraphs);
  assert.equal(drafts.length > 1, true);
  const byId = byIdMap(merged.paragraphs);
  assert.equal(drafts.map((d) => textOf(d, byId)).join('\n\n'), merged.sourceText);
});
test('the client falls back, and says why, when the route or the reply fails', async () => {
  const paragraphs = [para('a', 'Head', 'draft', 'heading'), para('b', 'Body'), para('c', 'Head two', 'draft', 'heading'), para('d', 'More')];
  const good = await proposeSegments(paragraphs, { fetchFn: reply({ source: 'model', groups: [{ title: 'All of it', paragraphIds: ['a', 'b', 'c', 'd'] }], usage: { inputTokens: 1, outputTokens: 1 } }) });
  assert.deepEqual([good.source, good.drafts.length], ['model', 1]);
  const simple = async (fetchFn) => proposeSegments(paragraphs, { fetchFn });
  const cases = [
    [reply({ source: 'simple', reason: 'NOT_JSON' }), 'NOT_JSON'],
    [reply({ error: 'BAD_ORIGIN' }), 'BAD_ORIGIN'],
    [reply({ nonsense: true }), 'BAD_RESPONSE'],
    [reply({ source: 'model', groups: [{ title: 'Short', paragraphIds: ['a', 'b'] }] }), 'BAD_GROUPS'],
    [async () => { throw new TypeError('network down'); }, 'NETWORK'],
    [async () => ({ json: async () => { throw new SyntaxError('html'); } }), 'NETWORK'],
  ];
  for (const [fetchFn, reason] of cases) {
    const result = await simple(fetchFn);
    assert.deepEqual([result.source, result.reason, result.drafts.length], ['simple', reason, 2], reason);
  }
  const slow = await requestSplit(paragraphs, { timeoutMs: 20, fetchFn: (_url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error('x'), { name: 'AbortError' })))) });
  assert.deepEqual(slow, { source: 'simple', reason: 'TIMEOUT' });
});
test('the client never calls the route for one paragraph, or for more than the caps', async () => {
  let calls = 0;
  const fetchFn = async () => { calls += 1; return { json: async () => ({}) }; };
  assert.equal((await requestSplit([para('a', 'Only one')], { fetchFn })).reason, 'TOO_SHORT');
  assert.equal((await requestSplit(Array.from({ length: 2001 }, (_, i) => para(`p${i}`, 'x')), { fetchFn })).reason, 'TOO_MANY');
  assert.equal((await requestSplit([para('a', 'x'.repeat(60000)), para('b', 'y'.repeat(40001))], { fetchFn })).reason, 'TOO_LONG');
  assert.equal(calls, 0);
});
