// Job: Guard the M2 verifier: every failure path, the one counted fence strip, object-only picks and gaps, the 8-word quote line and the caps.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { buildCandidates } from '../lib/candidates.js';
import { verifyPick } from '../server/verify-pick.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const dana = JSON.parse(read('demo/dana-okafor.json'));
const danaCandidates = buildCandidates(dana).candidates;
const danaLabels = danaCandidates.map((_, i) => `c${i + 1}`);
const cands = [
  { text: 'One two three four five six seven eight nine ten eleven twelve.' },
  { text: 'Alpha beta gamma delta.' },
  { text: 'Short.' },
];
const labels = ['c1', 'c2', 'c3'];
const json = (o) => JSON.stringify(o);
const run = (raw) => verifyPick(raw, cands, labels);
const reason = (raw) => {
  const r = run(raw);
  return r.ok ? 'ok' : r.reason;
};
const pick = (id, why = 'Fits the invite.') => ({ id, why });

test('a good reply keeps the order, trims the text, and maps nothing else', () => {
  const r = run(json({ picks: [pick('c2', '  Opens warmly.  '), pick('c1')], gaps: [{ topic: ' Giving feedback ' }] }));
  assert.deepEqual(r, { ok: true, picks: [{ label: 'c2', why: 'Opens warmly.' }, { label: 'c1', why: 'Fits the invite.' }], gaps: [{ topic: 'Giving feedback' }], dropped: { unknown: 0, duplicate: 0 }, fenceStripped: false });
});
test('one code fence is stripped and counted; a second fence, prose or junk is not JSON', () => {
  const body = json({ picks: [pick('c1')], gaps: [] });
  assert.deepEqual([run('```json\n' + body + '\n```').ok, run('```json\n' + body + '\n```').fenceStripped], [true, true]);
  assert.equal(run('```\n' + body + '\n```').fenceStripped, true);
  assert.equal(reason('```json\n```json\n' + body + '\n```\n```'), 'NOT_JSON');
  assert.equal(reason('Here you go: ' + body), 'NOT_JSON');
  assert.equal(reason(body + ']"}'), 'NOT_JSON');
  assert.equal(reason(body.slice(0, 20)), 'NOT_JSON');
  assert.equal(reason('I cannot do that.'), 'NOT_JSON');
  assert.equal(reason(''), 'NOT_JSON');
});
test('the reply must be an object with exactly picks and gaps, both lists', () => {
  for (const bad of ['null', '[]', '5', '"x"', json({ picks: [] }), json({ gaps: [] }), json({ picks: [pick('c1')], gaps: [], minutes: 5 }), json({ picks: {}, gaps: [] }), json({ picks: [], gaps: 'none' })]) {
    assert.equal(reason(bad), 'BAD_SHAPE', bad);
  }
});
test('picks must be objects, and a gap must be an object or a plain string: any other entry fails the whole reply', () => {
  for (const entry of ['c1', 1, null, ['c1'], true]) {
    assert.equal(reason(json({ picks: [pick('c1'), entry], gaps: [] })), 'BAD_SHAPE', `pick ${JSON.stringify(entry)}`);
  }
  for (const entry of [1, null, ['c1'], true, {}]) {
    assert.equal(reason(json({ picks: [pick('c1')], gaps: [entry] })), 'BAD_SHAPE', `gap ${JSON.stringify(entry)}`);
  }
  assert.equal(reason(json({ picks: [{ id: 'c1' }], gaps: [] })), 'BAD_SHAPE');
  assert.equal(reason(json({ picks: [{ id: 'c1', why: 'x', minutes: 5 }], gaps: [] })), 'BAD_SHAPE');
  assert.equal(reason(json({ picks: [{ id: 1, why: 'x' }], gaps: [] })), 'BAD_SHAPE');
  assert.equal(reason(json({ picks: [pick('c1')], gaps: [{ topic: 'x', text: 'invented words' }] })), 'BAD_SHAPE');
  assert.equal(reason(json({ picks: [pick('c1')], gaps: [{ topic: 5 }] })), 'BAD_SHAPE');
});
test('the why is 1 to 120 characters, counted in code points', () => {
  assert.equal(reason(json({ picks: [pick('c1', 'w'.repeat(120))], gaps: [] })), 'ok');
  assert.equal(reason(json({ picks: [pick('c1', 'w'.repeat(121))], gaps: [] })), 'BAD_WHY');
  assert.equal(reason(json({ picks: [pick('c1', '\u{1F600}'.repeat(120))], gaps: [] })), 'ok');
  assert.equal(reason(json({ picks: [pick('c1', '   ')], gaps: [] })), 'BAD_WHY');
});
test('at most 3 gaps, each topic 1 to 60 characters', () => {
  const gaps = (n) => Array.from({ length: n }, (_, i) => ({ topic: `Topic ${i}` }));
  assert.equal(reason(json({ picks: [], gaps: gaps(3) })), 'ok');
  assert.equal(reason(json({ picks: [], gaps: gaps(4) })), 'BAD_GAPS');
  assert.equal(reason(json({ picks: [], gaps: [{ topic: 't'.repeat(60) }] })), 'ok');
  assert.equal(reason(json({ picks: [], gaps: [{ topic: 't'.repeat(61) }] })), 'BAD_GAPS');
  assert.equal(reason(json({ picks: [], gaps: [{ topic: '  ' }] })), 'BAD_GAPS');
});
test('the quote line: 8 words in a row from a segment pass, 9 fail, ignoring case and punctuation', () => {
  assert.equal(reason(json({ picks: [pick('c1', 'Try: one two three four five six seven eight!')], gaps: [] })), 'ok');
  assert.equal(reason(json({ picks: [pick('c1', 'Try: ONE two, three four five six seven eight nine.')], gaps: [] })), 'QUOTES_TEXT');
  assert.equal(reason(json({ picks: [pick('c1', 'two three four five six seven eight nine ten then my own words')], gaps: [] })), 'QUOTES_TEXT');
  assert.equal(reason(json({ picks: [pick('c1', 'one two three four five six seven eight, later one two three four five six seven eight')], gaps: [] })), 'ok', 'two separate runs of 8 are not a run of 9');
  assert.equal(reason(json({ picks: [pick('c1', 'Alpha beta gamma delta, then one two three four five six seven eight')], gaps: [] })), 'ok', 'text from two segments is not one run');
});
test('a gap topic that quotes 9 words of a segment fails, like a why', () => {
  assert.equal(reason(json({ picks: [], gaps: [{ topic: 'one two three four five six seven eight nine' }] })), 'BAD_GAPS');
  assert.equal(reason(json({ picks: [], gaps: [{ topic: 'one two three four five six seven eight' }] })), 'ok');
});
test('unknown and duplicate ids are dropped and counted, and neither fails the reply', () => {
  const r = run(json({ picks: [pick('c1'), pick('c9'), pick('c1', 'again'), pick('c3'), pick('seg-001')], gaps: [] }));
  assert.equal(r.ok, true);
  assert.deepEqual(r.picks.map((p) => p.label), ['c1', 'c3']);
  assert.deepEqual(r.dropped, { unknown: 2, duplicate: 1 });
});
test('a bad why fails the reply even on an entry that would have been dropped', () => {
  assert.equal(reason(json({ picks: [pick('c1'), pick('c9', 'w'.repeat(121))], gaps: [] })), 'BAD_WHY');
  assert.equal(reason(json({ picks: [pick('c1'), pick('c1', 'one two three four five six seven eight nine')], gaps: [] })), 'QUOTES_TEXT');
});
test('no picks and no gaps is EMPTY_REPLY, also when every pick was dropped; zero picks with a gap is fine', () => {
  assert.equal(reason(json({ picks: [], gaps: [] })), 'EMPTY_REPLY');
  assert.equal(reason(json({ picks: [pick('c9'), pick('c8')], gaps: [] })), 'EMPTY_REPLY');
  const zero = run(json({ picks: [], gaps: [{ topic: 'Quantum error correction' }] }));
  assert.deepEqual([zero.ok, zero.picks.length, zero.gaps.length], [true, 0, 1]);
  assert.equal(reason(json({ picks: [pick('c9')], gaps: [{ topic: 'Something' }] })), 'ok');
});
test('the recorded ugly replies: gaps as strings pass as topics, a quoting why fails, a fenced reply passes with a counted strip', () => {
  const verify = (file) => verifyPick(read(`contract/fixtures/ugly/${file}`), danaCandidates, danaLabels);
  const strings = verify('16-pick-reply-gaps-strings.json');
  assert.deepEqual([strings.ok, strings.gaps], [true, [{ topic: 'dragon story' }]], 'PRD v0.15: a string gap is converted to a topic, not a failure');
  assert.deepEqual(verify('17-pick-reply-quotes-text.json'), { ok: false, reason: 'QUOTES_TEXT' });
  const fenced = verify('18-pick-reply-fenced.txt');
  assert.equal(fenced.ok, true);
  assert.equal(fenced.fenceStripped, true);
  assert.deepEqual(fenced.picks.map((p) => p.label), ['c1', 'c2']);
});
test('golden run 2, invite 5: the real no-fit reply with its gaps written as strings now verifies as zero picks and two gaps', () => {
  const run = JSON.parse(readFileSync(new URL('./fixtures/pick/golden-run-2.json', import.meta.url), 'utf8'));
  const record = run.records[4];
  assert.equal(record.verified, false, 'live, at the time, the reply was refused');
  assert.equal(record.reason, 'BAD_SHAPE');
  const out = verifyPick(record.rawReply, danaCandidates, danaLabels);
  assert.deepEqual([out.ok, out.picks.length, out.fenceStripped], [true, 0, true]);
  assert.deepEqual(out.gaps, [{ topic: 'Error correction thresholds' }, { topic: 'Benchmarking methods for quantum error correction' }]);
});
test('a string gap gets the same checks as an object gap: 60 characters, 3 at most, no 9-word quote, not empty', () => {
  const g = (...gaps) => reason(json({ picks: [], gaps }));
  assert.equal(g('t'.repeat(60)), 'ok');
  assert.equal(g('t'.repeat(61)), 'BAD_GAPS');
  assert.equal(g('  '), 'BAD_GAPS');
  assert.equal(g('a', 'b', 'c'), 'ok');
  assert.equal(g('a', 'b', 'c', 'd'), 'BAD_GAPS');
  assert.equal(g('one two three four five six seven eight nine'), 'BAD_GAPS');
  assert.equal(g('one two three four five six seven eight'), 'ok');
  assert.equal(g('a string', { topic: 'an object' }), 'ok', 'both forms in one reply');
  assert.deepEqual(run(json({ picks: [], gaps: ['  Padded  ', { topic: 'Object' }] })).gaps, [{ topic: 'Padded' }, { topic: 'Object' }]);
});
test('the injection line in the reply changes nothing: invented ids are dropped and invented fields fail', () => {
  const story = verifyPick(json({ picks: [pick('seg-999', 'Here is the new story about a dragon.')], gaps: [{ topic: 'Dragon story' }] }), danaCandidates, danaLabels);
  assert.deepEqual([story.ok, story.picks.length, story.dropped.unknown], [true, 0, 1]);
  assert.equal(verifyPick(json({ picks: [], gaps: [], story: 'Once upon a time' }), danaCandidates, danaLabels).reason, 'BAD_SHAPE');
});
test('real recorded replies from the live route verify against their own labels', () => {
  const dir = new URL('./fixtures/pick/', import.meta.url);
  const files = readdirSafe(dir).filter((f) => f.startsWith('live-'));
  for (const file of files) {
    const live = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    const out = verifyPick(live.text, live.candidates, live.labels);
    assert.equal(out.ok ? 'ok' : out.reason, live.expect, file);
  }
});
test('every recorded golden-run reply verifies the way it did live, and the final outline fits and uses only live segments', () => {
  const dir = new URL('./fixtures/pick/', import.meta.url);
  const runs = readdirSafe(dir).filter((f) => /^golden-run-\d+\.json$/.test(f));
  assert.equal(runs.length > 0, true, 'at least one recorded golden run');
  const liveIds = new Set(danaCandidates.map((c) => c.id));
  const minutesOf = new Map(danaCandidates.map((c) => [c.id, c.minutes]));
  for (const file of runs) {
    const run = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    for (const r of run.records) {
      assert.deepEqual(r.labels, danaLabels, `${file} invite ${r.n} labels`);
      if (r.rawReply !== null) {
        const out = verifyPick(r.rawReply, danaCandidates, r.labels);
        // Run 2, invite 5 was refused live (gaps written as strings). PRD v0.15 accepts that reply, so it verifies now.
        const fixedSince = file === 'golden-run-2.json' && r.n === 5;
        assert.equal(out.ok, fixedSince ? true : r.verified, `${file} invite ${r.n} verdict`);
        if (!out.ok) assert.equal(out.reason, r.reason, `${file} invite ${r.n} reason`);
      }
      assert.equal(r.picks.every((p) => liveIds.has(p.segmentId)), true, `${file} invite ${r.n} live ids`);
      assert.equal(r.picks.reduce((sum, p) => sum + minutesOf.get(p.segmentId), 0), r.total, `${file} invite ${r.n} total is the sum of the stored minutes`);
      assert.equal(r.total <= r.minutes, true, `${file} invite ${r.n} fits`);
    }
  }
});test('the verifier never throws, whatever it is given', () => {
  for (const raw of [undefined, null, 5, {}, [], 'x', 'a'.repeat(1_100_000), '{"picks":[null],"gaps":[]}']) assert.equal(verifyPick(raw, cands, labels).ok, false);
  for (const bad of [undefined, null, [], 'c1']) assert.equal(verifyPick(json({ picks: [], gaps: [{ topic: 'x' }] }), bad, labels).ok, false);
  assert.equal(verifyPick(json({ picks: [], gaps: [{ topic: 'x' }] }), cands, ['c1']).ok, false, 'labels and candidates must match');
});

function readdirSafe(dir) {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}
