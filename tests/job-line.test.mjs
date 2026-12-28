// Job: T-4: every code file in the repo starts with the right Job comment, and the checker really catches a bad one.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { findJobLineProblems } from '../scripts/job-lines.mjs';

test('every code file in the repo starts with the right Job line', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  assert.deepEqual(findJobLineProblems(root), []);
});

test('the checker flags a missing or wrong Job line and respects the exemptions', () => {
  const dir = mkdtempSync(join(tmpdir(), 'job-lines-'));
  try {
    const write = (rel, text) => {
      mkdirSync(join(dir, rel, '..'), { recursive: true });
      writeFileSync(join(dir, rel), text);
    };
    write('good.js', '// Job: A file that has a proper one line job description.\nexport {};\n');
    write('crlf.ts', '// Job: A file with Windows line endings and a proper job.\r\nexport {};\r\n');
    write('bad-missing.js', 'export {};\n');
    write('bad-short.mjs', '// Job: short\n');
    write('bad-sql.sql', '// Job: SQL must use two dashes, not slashes.\nselect 1;\n');
    write('good.sql', '-- Job: SQL uses two dashes for its Job line comment.\nselect 1;\n');
    write('good.yml', '# Job: YAML uses a hash for its Job line comment text.\nname: x\n');
    write('bad-yml.yml', 'name: x\n');
    write('data.json', '{"no": "comments allowed"}\n');
    write('next-env.d.ts', '/// <reference types="next" />\n');
    write('node_modules/pkg/index.js', 'module.exports = 1;\n');
    write('design/mock.js', 'no job line here\n');
    write('nested/design/real.js', 'no job line, and this nested design folder is not exempt\n');

    const found = findJobLineProblems(dir).map((p) => p.file).sort();
    assert.deepEqual(found, ['bad-missing.js', 'bad-short.mjs', 'bad-sql.sql', 'bad-yml.yml', 'nested/design/real.js']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
