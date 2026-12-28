// Job: Print docs/current-block.md for the SessionStart hook so every new session starts with the block scope.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../docs/current-block.md', import.meta.url));

try {
  process.stdout.write(readFileSync(file, 'utf8'));
} catch {
  process.stdout.write('docs/current-block.md could not be read. Open it before starting work.\n');
}
