// Job: Guard the Copy as script text: its order, the "To write" gaps, the fixed fallback line, blank parts left out, and the file name.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { downloadName, scriptText } from '../lib/script-text.js';

const invite = { event: 'Library volunteers night', audience: 'Library volunteers', timeOfDay: 'Evening' };
const row = (title, minutes, text, why) => ({ title, minutes, text, why });

test('the script runs: invite line, each segment with its full text and why, each gap as To write, then the total', () => {
  const text = scriptText({
    invite,
    rows: [row('The printer that ate my slides', 4, 'At 8:55 the printer ate my slides.\n\nAt nine I asked the room.', 'A light opening.'), row('Monday homework', 5, 'Watch once.', 'Leaves one action.')],
    gaps: ['Working with volunteers'],
    total: 9,
    minutes: 15,
  });
  assert.equal(
    text,
    [
      '# Library volunteers night',
      'Library volunteers · Evening · 15 min',
      '',
      '## 1. The printer that ate my slides (4 min)',
      'At 8:55 the printer ate my slides.',
      '',
      'At nine I asked the room.',
      '',
      'Why this one: A light opening.',
      '',
      '## 2. Monday homework (5 min)',
      'Watch once.',
      '',
      'Why this one: Leaves one action.',
      '',
      '## To write: Working with volunteers',
      '',
      'Total: 9 min of 15',
      '',
    ].join('\n'),
  );
});
test('the exact segment text is kept, including characters that look like markdown', () => {
  const tricky = 'Line with # hash, **stars**, <b>tags</b> and a $150,000 figure.';
  assert.equal(scriptText({ invite, rows: [row('T', 1, tricky, 'w')], gaps: [], total: 1, minutes: 5 }).includes(`\n${tricky}\n`), true);
});
test('a fallback outline carries the fixed line as its why, and several gaps each get a To write heading', () => {
  const text = scriptText({ invite, rows: [row('A', 3, 'Words.', 'Picked by rating. Fits the time.')], gaps: ['One', 'Two'], total: 3, minutes: 10 });
  assert.equal(text.includes('Why this one: Picked by rating. Fits the time.'), true);
  assert.equal(text.includes('## To write: One\n\n## To write: Two\n'), true);
});
test('blank audience and time of day are left out of the invite line, and an outline of only gaps still reads', () => {
  const text = scriptText({ invite: { event: 'Quiet night', audience: '', timeOfDay: '  ' }, rows: [], gaps: ['Quantum error correction'], total: 0, minutes: 20 });
  assert.equal(text, '# Quiet night\n20 min\n\n## To write: Quantum error correction\n\nTotal: 0 min of 20\n');
});
test('the download name is a safe slug from the event', () => {
  assert.equal(downloadName('Library volunteers night'), 'library-volunteers-night-outline.md');
  assert.equal(downloadName('  ../../Evil: name?*  '), 'evil-name-outline.md');
  assert.equal(downloadName('\u{1F600}\u00E9\u00E8'), 'outline-outline.md');
  assert.equal(downloadName(''), 'outline-outline.md');
  assert.equal(downloadName('x'.repeat(80)).length, 40 + '-outline.md'.length);
  assert.equal(downloadName('a'.repeat(39) + ' b'), `${'a'.repeat(39)}-outline.md`, 'no trailing hyphen after the cut');
});
