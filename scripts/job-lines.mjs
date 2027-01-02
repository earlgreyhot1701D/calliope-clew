// Job: Find code files whose first line is not the right Job comment for their language.
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

/** Folders skipped at any depth. */
const SKIP_DIRS = new Set(['node_modules', '.next', '.amplify', '.git', '.secrets']);
/** Folders skipped only at the repo root (the locked mockup lives in design/). */
const SKIP_ROOT_DIRS = new Set(['design']);
/** Generated files that are exempt. */
const SKIP_FILES = new Set(['next-env.d.ts']);

/** Comment marker per extension. JSON and JSONC cannot hold comments and are not checked. */
const MARKER = {
  '.js': '//',
  '.mjs': '//',
  '.cjs': '//',
  '.jsx': '//',
  '.ts': '//',
  '.tsx': '//',
  '.sql': '--',
  '.yml': '#',
  '.yaml': '#',
  '.sh': '#',
};

/** Files with no extension that still need a Job line, by name. */
const MARKER_BY_NAME = { '.amplifyignore': '#' };
export function expectedMarker(file) {
  const name = file.split(/[\\/]/).pop();
  return MARKER_BY_NAME[name] ?? MARKER[extname(file)] ?? null;
}

function* walk(root, dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      if (dir === root && SKIP_ROOT_DIRS.has(entry.name)) continue;
      yield* walk(root, full);
    } else if (entry.isFile()) {
      yield full;
    }
  }
}

/** @returns {{ file: string, reason: string }[]} one entry per code file with a missing or wrong Job line */
export function findJobLineProblems(root) {
  const problems = [];
  for (const full of walk(root, root)) {
    const name = full.slice(full.lastIndexOf(sep) + 1);
    if (SKIP_FILES.has(name)) continue;
    const marker = expectedMarker(name);
    if (!marker) continue;
    const first = readFileSync(full, 'utf8').replace(/^\uFEFF/, '').split('\n', 1)[0].replace(/\r$/, '');
    const wanted = new RegExp(`^${marker.replace(/[/\\^$*+?.()|[\]{}-]/g, '\\$&')} Job: .{10,}$`);
    if (!wanted.test(first)) {
      problems.push({ file: relative(root, full).split(sep).join('/'), reason: `first line must be "${marker} Job: <one sentence>"` });
    }
  }
  return problems;
}
