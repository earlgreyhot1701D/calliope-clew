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

// Screens and helpers only; lib/ui/demo.ts imports JSON and is used by pages, not by this test.
const sources = [
  ...readdirSync(join(root, 'components')).map((f) => join(root, 'components', f)),
  ...readdirSync(join(root, 'lib', 'ui')).filter((f) => f !== 'demo.ts').map((f) => join(root, 'lib', 'ui', f)),
];
const program = ts.createProgram(sources, {
  allowJs: true,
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