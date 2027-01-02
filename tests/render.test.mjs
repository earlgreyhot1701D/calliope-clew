// Job: T-1: compile the screens with typescript, render them from the Dana fixture and the zero-talks case, and check what a speaker would see.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'node_modules', '.cache', 'calliope-render-test');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'package.json'), '{"type":"commonjs"}');

// Screens and helpers. lib/ui/demo.ts imports JSON, so the compile resolves JSON modules and copies them next to the output.
const sources = [
  ...readdirSync(join(root, 'components')).map((f) => join(root, 'components', f)),
  ...readdirSync(join(root, 'lib', 'ui')).map((f) => join(root, 'lib', 'ui', f)),
];
const program = ts.createProgram(sources, {
  allowJs: true,
  resolveJsonModule: true,
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.CommonJS,
  moduleResolution: ts.ModuleResolutionKind.Node10,
  target: ts.ScriptTarget.ES2020,
  outDir: out,
  rootDir: root,
  skipLibCheck: true,
  esModuleInterop: true,
});
const emitted = program.emit();
const syntax = emitted.diagnostics.concat(program.getSyntacticDiagnostics());
assert.equal(syntax.length, 0, 'the screens compile with no syntax errors');

const load = createRequire(join(out, 'loader.js'));
const React = load('react');
const { renderToStaticMarkup } = load('react-dom/server');
const { buildModel } = load(join(out, 'lib', 'ui', 'model.js'));
const screen = (name) => load(join(out, 'components', `${name}.js`)).default;
const html = (name, props) => renderToStaticMarkup(React.createElement(screen(name), props));

const read = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const invite = read('demo/sample-invite.json');
const built = buildModel(read('demo/dana-okafor.json'), invite);
assert.equal(built.ok, true, 'the Dana fixture builds a model');
const model = built.model;
const count = (text, part) => text.split(part).length - 1;

test('the shell shows the wordmark, the four nav labels, the demo ribbon and the footer tape', () => {
  const page = html('Shell', { current: 'memory', ownerName: model.ownerName, segmentsHref: model.segmentsHref, children: React.createElement('main') });
  for (const label of ['Calliope Clew', 'Build a talk', 'The Memory', 'Segments', 'Add a talk', 'Export my data', 'Sign in', 'About']) {
    assert.ok(page.includes(label), `shell has "${label}"`);
  }
  assert.ok(page.includes('Demo mode, sample speaker') && page.includes('Dana Okafor'));
  assert.ok(page.includes('href="https://clewlabs.org"') && page.includes('rel="noopener"'));
  assert.ok(page.includes('aria-current="page"'));
});

test('the Memory shows 7 stubs newest first, with tally marks and no "/5" text', () => {
  const page = html('MemoryScreen', { model });
  assert.equal(count(page, 'class="ticket"'), 7);
  const at = (venue) => page.indexOf(venue);
  assert.ok(at('Fresno Library') < at('Riverside Garden Club'), 'Fresno (Nov 12) before Riverside (Jul 18)');
  assert.ok(at('Riverside Garden Club') < at('Santa Barbara Library'), 'Riverside (Jul 18) before Santa Barbara (May 2)');
  assert.ok(page.includes('7 gigs · newest first'));
  assert.ok(page.includes('No. 01487') && page.includes('No. 01481'));
  assert.ok(page.includes('5 of 5') && page.includes('class="tally t5"'));
  assert.equal(page.includes('/5'), false);
  assert.ok(page.includes('Log a gig'));
});

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const dana = read('demo/dana-okafor.json');

test('a segment shows its exact stored words, its stats, tallies, sources and the pager', () => {
  const stored = dana.segments.find((s) => s.id === 'seg-002');
  const page = html('SegmentScreen', { model, id: 'seg-002' });
  for (const paragraph of stored.text.split('\n\n')) assert.ok(page.includes(escapeHtml(paragraph)), 'the stored paragraph is on the card');
  assert.ok(page.includes('Three questions before any new tool'));
  assert.ok(page.includes('6 min') && page.includes('2 talks'));
  assert.ok(page.includes('2 of 11'), 'pager counts live segments');
  assert.ok(page.includes('href="/segments/seg-001"') && page.includes('href="/segments/seg-003"'));
  assert.ok(page.includes('Used in these talks') && page.includes('Nov 12 · Fresno Library'));
  assert.ok(page.includes('Choosing tools with staff') && page.includes('checked Oct 2'));
  assert.ok(page.includes('Front · Text') && page.includes('Back · Usage'));
  assert.ok(page.includes('Try It Small First') && page.includes('Pollinator Gardens on a Budget'), 'picker is grouped by talk');
  assert.equal(page.includes('/5'), false);
  assert.equal(page.includes('Retired'), false);
});

test('a retired segment still opens, says it is retired and has no pager; an unknown id draws nothing', () => {
  const page = html('SegmentScreen', { model, id: 'seg-008' });
  assert.ok(page.includes('Why the first pilot was cancelled') && page.includes('Retired'));
  assert.equal(page.includes('class="pager"'), false);
  assert.equal(html('SegmentScreen', { model, id: 'seg-999' }), '');
});

test('Build shows five outline rows, the sum, the minutes card, the gap and the stamps, with tally marks and no "/5"', () => {
  const page = html('BuildScreen', { model });
  assert.equal(count(page, 'class="paper row"'), 5);
  assert.ok(page.indexOf('The printer that ate my slides') < page.indexOf('Monday morning homework'));
  assert.ok(page.includes('4 + 6 + 5 + 3 + 5') && page.includes('<u>23 min</u>'));
  assert.ok(page.includes('23 of 25 min') && page.includes('2 min remaining') && page.includes('width:92%'));
  assert.ok(page.includes('Nothing on giving feedback yet.') && page.includes('Gap: '));
  const marks = [...page.matchAll(/class="tally t(\d)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(marks, [5, 5, 4, 4, 5], 'tally marks follow the segment averages');
  assert.equal(count(page, 'Why this one'), 5);
  assert.ok(page.includes('The invite') && page.includes('value="Riverside Library Staff Day"') && page.includes('value="New supervisors"') && page.includes('value="25"') && page.includes('<option value="9 AM"') && page.includes('Anything else'), 'the invite note is a form filled from the sample');
  for (const label of ['Build it', 'Save this outline', 'Copy as script', 'or download .md', 'Add a segment']) assert.ok(page.includes(label), label);
  assert.ok(page.includes('<b class="num">1.</b>'), 'the number and its period stay in one element');
  assert.equal(page.includes('/5'), false);
});

const zero = buildModel(read('contract/fixtures/ugly/01-zero-talks.json'), invite);

test('with zero talks every screen writes an empty state and none is blank', () => {
  assert.equal(zero.ok, true);
  const build = html('BuildScreen', { model: zero.model });
  assert.ok(build.includes('No talks yet.') && build.includes('Add a talk and your outline will build here.'));
  const memory = html('MemoryScreen', { model: zero.model });
  assert.ok(memory.includes('No gigs yet.') && memory.includes('Log your first one.'));
  const segments = html('EmptyState', { kind: 'no-segments' });
  assert.ok(segments.includes('No segments yet.'));
  assert.equal(zero.model.segmentsHref, '/segments');
  for (const page of [build, memory, segments]) assert.ok(page.replace(/<[^>]*>/g, '').trim().length > 20, 'the page has visible words');
  assert.equal(html('SegmentScreen', { model: zero.model, id: 'seg-001' }), '', 'a segment id that is not there draws nothing, and the page calls notFound');
});

test('a speaker with talks but no saved outline for the invite, a failed read and a missing page each write a message', () => {
  const other = buildModel(dana, { ...invite, event: 'A different day' });
  assert.equal(other.ok, true);
  assert.ok(html('BuildScreen', { model: other.model }).includes('No outline yet.'));
  const broken = buildModel({}, invite);
  assert.equal(broken.ok, false);
  assert.ok(html('EmptyState', { kind: 'error' }).includes('could not be read'));
  assert.ok(html('EmptyState', { kind: 'not-found' }).includes('not on the board'));
});
test('Log a gig draws the blank form from the mockup, with tally buttons and a pressed-free rating', () => {
  const page = html('LogGig', {});
  for (const text of ['Log a gig', 'Venue', 'Date', 'Minutes', 'Audience', 'Talk and version', 'How did it land?', 'One line you want to remember', 'Each segment (optional)', 'Pin it to the memory', 'Logged gigs pin to the string in The Memory, newest first.', 'Try It Small First (version 2)']) {
    assert.ok(page.includes(text), `Log a gig has "${text}"`);
  }
  assert.equal(count(page, 'aria-pressed="true"'), 0);
  assert.ok(page.includes('aria-label="5 of 5"') && page.includes('aria-label="Rating for the whole gig"'));
  assert.ok(!page.includes('/5'));
});
test('the Memory links to Log a gig instead of the not-built panel', () => {
  const page = html('MemoryScreen', { model });
  assert.ok(page.includes('href="/memory/log"'));
});
test('the back card shows a source title, links only https, and shows the earlier wording', () => {
  const dana = read('demo/dana-okafor.json');
  const target = dana.segments.find((s) => s.id === 'seg-001');
  const other = dana.segments.find((s) => s.id === 'seg-002');
  const newer = { ...other, id: 'seg-n-new', replacesSegmentId: 'seg-001', title: 'The printer, again' };
  const data = {
    ...dana,
    segments: [...dana.segments, newer],
    sources: [...dana.sources, { id: 'src-x', segmentId: 'seg-n-new', title: 'Field guide', citation: 'See https://example.org/a and http://example.org/b.', checkedOn: '2026-12-01' }],
  };
  const result = buildModel(data, invite);
  assert.equal(result.ok, true);
  const segment = result.model.segments['seg-n-new'];
  assert.ok(segment.earlier && segment.earlier.title === target.title);
  const page = html('UsageCard', { segment, onChanged: () => {} });
  assert.ok(page.includes('<strong>Field guide</strong>'));
  assert.equal(count(page, 'href="https://example.org/a"'), 1);
  assert.equal(count(page, 'http://example.org/b'), 1);
  assert.equal(count(page, 'href="http://'), 0);
  assert.ok(page.includes('rel="noopener noreferrer"'));
  assert.ok(page.includes('Earlier wording:'));
  assert.ok(page.includes('Add a source'));
});
test('the Date filter options carry the stored date, and the year shows only when two years share a day', () => {
  const page = html('MemoryScreen', { model });
  for (const g of model.gigs) assert.ok(page.includes(`value="${g.date}"`), `option for ${g.date}`);
  const gig = (id, date) => ({ ...model.gigs[0], id, date, dateText: date });
  const { dateOptions } = load(join(out, 'lib', 'memory-filter.js'));
  const twoYears = { ...model, gigs: [gig('a', '2026-11-12'), gig('b', '2025-11-12')], dateOptions: dateOptions(['2026-11-12', '2025-11-12']) };
  const clash = html('MemoryScreen', { model: twoYears });
  assert.ok(clash.includes('>Nov 12 2026<') && clash.includes('>Nov 12 2025<'));
});
test('an outline card shows a Swap button that starts closed, and none without the swap control', () => {
  const row = { segmentId: 'seg-001', title: 'The printer', minutes: 5, why: 'Why.', mark: 4 };
  const base = { index: 0, count: 2, onUp() {}, onDown() {}, onRemove() {} };
  const withSwap = html('OutlineCard', { row, number: 1, controls: { ...base, onSwap() {}, swapOptions: [] } });
  assert.ok(withSwap.includes('>Swap<') && withSwap.includes('aria-expanded="false"'));
  assert.ok(!html('OutlineCard', { row, number: 1, controls: base }).includes('>Swap<'));
});
test('the sign-in note has labelled fields and the stamp, and the footer links to it in demo mode', () => {
  const note = html('SignInNote', {});
  for (const text of ['Sign in', 'Email', 'Password', 'New here? Make an account']) assert.ok(note.includes(text), `note has "${text}"`);
  assert.ok(note.includes('class="paper note pin"') && note.includes('class="stamp"'));
  const shell = html('Shell', { current: null, children: React.createElement('main') });
  assert.ok(shell.includes('href="/signin"') && shell.includes('Demo mode, sample speaker'));
  const account = html('Shell', { current: null, account: { name: 'Riley' }, children: React.createElement('main') });
  assert.ok(account.includes('Signed in as Riley') && account.includes('Sign out'));
  assert.equal(account.includes('Demo mode, sample speaker'), false);
  assert.equal(account.includes('href="/signin"'), false);
});
test('in the demo, sample gigs carry the "sample gig" label and no Edit or Delete', () => {
  const page = html('MemoryScreen', { model });
  assert.equal(count(page, 'sample gig'), model.gigs.length);
  assert.equal(page.includes('>Edit<'), false);
  assert.equal(page.includes('Delete<span'), false);
});
test('Block 8: Build opens with the Start here note, the sample line, and "n of 5" labels; the footer has How it works', () => {
  const page = html('BuildScreen', { model });
  for (const text of ['Start here', 'Add a talk.', 'Build a talk.', 'Log how it went.', "You're looking at Dana, a sample speaker."]) assert.ok(page.includes(text.replace("'", '&#x27;')) || page.includes(text), `has "${text}"`);
  assert.ok(page.includes('href="/memory/log"') && page.includes('aria-label="Dismiss Start here"'));
  assert.ok(page.includes('Sample outline for Dana. Press Build it to make your own.'));
  const marks = model.outline.picks.filter((p) => p.mark !== null).length;
  assert.equal(count(page, 'class="tally-label" aria-hidden="true"'), marks);
  const shell = html('Shell', { current: 'build', ownerName: 'Dana Okafor', children: React.createElement('main') });
  assert.ok(shell.includes('href="/?start=1"') && shell.includes('How it works'));
  assert.ok(shell.includes('<span class="ribbon-name">Dana Okafor</span>'));
});
test('Block 8: the Memory stubs carry an "n of 5" label beside each tally', () => {
  const page = html('MemoryScreen', { model });
  assert.equal(count(page, 'class="tally-label"'), model.gigs.filter((g) => g.mark !== null).length);
  assert.ok(page.includes('>5<!-- --> of 5<') || page.includes('>5 of 5<'));
});