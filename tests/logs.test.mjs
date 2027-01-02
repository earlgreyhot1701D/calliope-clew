// Job: Guard the logs: every console line in the routes and server code interpolates only ids, counts, codes and timings, never user text.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
const root = join(import.meta.dirname, '..');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = [...walk(join(root, 'app', 'api')), ...walk(join(root, 'server'))].filter((f) => /\.(ts|js)$/.test(f));
// What a log line may show: timings, counts, reason and result codes, and the guard's decision. Nothing a speaker typed.
const ALLOWED = [
  /^Date\.now\(\) - started$/,
  /^usage$/, /^extra$/, /^reason$/, /^route$/,
  /^checked\.(candidates|paragraphs)\.length$/,
  /^answer\.usage\.(inputTokens|outputTokens)$/,
  /^picks\.length$/, /^verdict\.gaps\.length$/, /^verdict\.dropped\.(unknown|duplicate)$/,
  /^verdict\.fenceStripped \? 1 : 0$/,
  /^checked\.code$/,
  /^decision\.ok \? 'allowed' : decision\.reason$/, /^decision\.ok \? '' : ` kind=\$\{decision\.kind\}`$/, /^decision\.kind$/,
  /^codes\.join\(','\)$/, /^code$/, /^counts$/, /^table$/, /^kind$/,
];
function interpolations(line) {
  const out = [];
  let i = line.indexOf('${');
  while (i >= 0) {
    let depth = 1;
    let j = i + 2;
    while (j < line.length && depth > 0) {
      if (line[j] === '{') depth++;
      if (line[j] === '}') depth--;
      j++;
    }
    out.push(line.slice(i + 2, j - 1).trim());
    i = line.indexOf('${', j);
  }
  return out;
}
test('there are route and server files to check', () => {
  assert.ok(files.some((f) => f.endsWith('route.ts')));
  assert.ok(files.some((f) => f.endsWith('guard.js')));
});
test('each console line interpolates only allowed values', () => {
  const bad = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const lines = text.split('\n');
    lines.forEach((line, n) => {
      const logs = line.includes('console.');
      const lineBuilder = /=> `\$\{route\} guard=/.test(line);
      if (!logs && !lineBuilder) return;
      if (logs && /console\.\w+\(\s*[^`'")\s]/.test(line) && !/console\.\w+\(guardLine\(/.test(line)) bad.push(`${file}:${n + 1} logs a value that is not a string literal`);
      for (const expr of interpolations(line)) if (!ALLOWED.some((re) => re.test(expr))) bad.push(`${file}:${n + 1} \${${expr}}`);
    });
  }
  assert.deepEqual(bad, []);
});