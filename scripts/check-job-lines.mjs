// Job: Command line check for the Stop hook and CI: print code files missing a Job line and exit 1, or stay silent.
import { fileURLToPath } from 'node:url';
import { findJobLineProblems } from './job-lines.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const problems = findJobLineProblems(root);

if (problems.length > 0) {
  const lines = problems.map((p) => `  ${p.file}: ${p.reason}`);
  console.error(`Job line missing or wrong in ${problems.length} file(s):\n${lines.join('\n')}`);
  process.exit(1);
}
