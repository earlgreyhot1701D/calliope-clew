// Job: Guard What changed: the word diff, the size guard, matching segments across versions by title then 50% words, and Dana's two versions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { combine } from '../lib/ingest/combine.js';
import { readDraft } from '../lib/ingest/draft.js';
import { diffWords } from '../lib/diff.js';
import { matchVersions, overlap, whatChanged } from '../lib/version-match.js';

const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
const ops = (a, b) => diffWords(a, b).runs.map((r) => `${r.op}:${r.text}`);

test('the diff marks added, removed and kept words, and the same text is one kept run', () => {
  assert.deepEqual(ops('a b c', 'a b c'), ['keep:a b c']);
  assert.deepEqual(ops('I never brought slides again.', 'I still bring slides.'), ['keep:I', 'del:never brought slides again.', 'add:still bring slides.']);
  assert.deepEqual(ops('one two three', 'one three'), ['keep:one', 'del:two', 'keep:three']);
  assert.deepEqual(ops('one three', 'one two three four'), ['keep:one', 'add:two', 'keep:three', 'add:four']);
  assert.deepEqual(ops('', 'new words'), ['add:new words']);
  assert.deepEqual(ops('old words', ''), ['del:old words']);
});
test('removed words come before added words in a changed stretch, and the result never changes between runs', () => {
  const first = ops('start old middle end', 'start new middle end');
  assert.deepEqual(first, ['keep:start', 'del:old', 'add:new', 'keep:middle end']);
  for (let i = 0; i < 5; i++) assert.deepEqual(ops('start old middle end', 'start new middle end'), first);
});
test('paragraph breaks survive, and a moved word shows as removed and added', () => {
  const { runs } = diffWords('First line.\n\nSecond line.', 'First line.\n\nSecond line.\n\nThird line.');
  assert.deepEqual(runs.map((r) => r.op), ['keep', 'add']);
  assert.equal(runs[0].text, 'First line.\n\nSecond line.');
  assert.equal(runs[1].text, '\n\nThird line.');
  assert.deepEqual(ops('a b', 'b a').map((o) => o.split(':')[0]).sort(), ['add', 'del', 'keep']);
});
test('a text too long to compare word by word is shown as one removed run and one added run', () => {
  const big = (word) => Array.from({ length: 2100 }, (_, i) => `${word}${i}`).join(' ');
  const result = diffWords(big('a'), big('b'));
  assert.equal(result.coarse, true);
  assert.deepEqual(result.runs.map((r) => r.op), ['del', 'add']);
  assert.equal(diffWords('x y', 'x z').coarse, false);
});
test('matching: same title first, then at least half the words, each segment once', () => {
  const seg = (id, title, text) => ({ id, title, text });
  const older = [seg('o1', 'The Printer', 'one two three four'), seg('o2', 'Other', 'alpha beta gamma delta'), seg('o3', 'Gone', 'zzz yyy')];
  const newer = [seg('n1', '  the printer ', 'completely different words here'), seg('n2', 'Renamed', 'alpha beta gamma omega'), seg('n3', 'Fresh', 'brand new')];
  const { pairs, added, removed } = matchVersions(older, newer);
  assert.deepEqual(pairs.map((p) => [p.old.id, p.new.id, p.by]), [['o1', 'n1', 'title'], ['o2', 'n2', 'words']]);
  assert.deepEqual([added.map((s) => s.id), removed.map((s) => s.id)], [['n3'], ['o3']]);
});
test('the 50% line: 0.5 matches and 0.49 does not', () => {
  assert.equal(overlap('a b c d', 'a b x y'), 0.5);
  const hundred = (n) => Array.from({ length: 100 }, (_, i) => (i < n ? `w${i}` : `z${i}`)).join(' ');
  const at = (shared) => matchVersions([{ id: 'o', title: 'A', text: hundred(100) }], [{ id: 'n', title: 'B', text: hundred(shared) }]).pairs.length;
  assert.equal(at(50), 1);
  assert.equal(at(49), 0);
});
test('ties go to the earlier old segment, and one segment is never used twice', () => {
  const seg = (id, title, text) => ({ id, title, text });
  const { pairs, added } = matchVersions([seg('o1', 'A', 'a b c d'), seg('o2', 'B', 'a b c d')], [seg('n1', 'C', 'a b c d')]);
  assert.deepEqual(pairs.map((p) => [p.old.id, p.new.id]), [['o1', 'n1']]);
  assert.equal(added.length, 0);
});
test("Dana's version 1 to version 2 has no word-level pairs: two removed, nine added", () => {
  const result = whatChanged(dana, 'talk-001');
  assert.equal(result.status, 'ok');
  assert.deepEqual([result.fromNumber, result.toNumber], [1, 2]);
  assert.equal(result.pairs.length, 0);
  assert.deepEqual(result.removed.map((s) => s.id), ['seg-010', 'seg-011']);
  assert.equal(result.added.length, 9);
});
test('a one-version talk and an unknown talk are written states, not errors', () => {
  assert.equal(whatChanged(dana, 'talk-002').status, 'one-version');
  assert.equal(whatChanged(dana, 'nope').status, 'no-talk');
});
test('saving the sample draft as version 3 matches the printer segment and shows the added words', () => {
  const draft = readDraft(readFileSync(new URL('../demo/riverside-sample-draft.md', import.meta.url), 'utf8'));
  const merged = combine({ draft: draft.paragraphs, deck: null, versionId: 'ver-n3' });
  const v2 = dana.segments.filter((s) => s.versionId === 'ver-001-2' && !s.retired);
  const v2Paragraphs = dana.paragraphs.filter((p) => p.versionId === 'ver-001-2');
  const segments = v2.map((s, i) => {
    const first = v2Paragraphs.findIndex((p) => p.id === s.paragraphIds[0]);
    const last = v2Paragraphs.findIndex((p) => p.id === s.paragraphIds.at(-1));
    const end = i === v2.length - 1 ? merged.paragraphs.length - 1 : last;
    const ids = merged.paragraphs.slice(first, Math.min(end, 18) + 1 + (i === v2.length - 1 ? 1 : 0)).map((p) => p.id);
    return { id: `seg-n3-${i}`, versionId: 'ver-n3', title: i === 0 ? 'The printer story' : s.title, paragraphIds: ids, text: ids.map((id) => merged.paragraphs.find((p) => p.id === id).text).join('\n\n'), minutes: 1, retired: false };
  });
  const data = { ...dana, versions: [...dana.versions, { id: 'ver-n3', talkId: 'talk-001', number: 3, createdAt: '2027-01-02T00:00:00Z', sourceKind: 'draft', sourceText: 'x' }], segments: [...dana.segments, ...segments] };
  const result = whatChanged(data, 'talk-001');
  assert.deepEqual([result.fromNumber, result.toNumber], [2, 3]);
  const printer = result.pairs.find((p) => p.new.id === 'seg-n3-0');
  assert.equal(printer.old.id, 'seg-001');
  assert.equal(printer.by, 'words');
  assert.equal(printer.diff.runs.some((r) => r.op === 'add' && r.text.includes('and the room sets the order')), true);
  assert.equal(printer.summary.same, false);
  assert.equal(result.pairs.length > 3, true);
});
