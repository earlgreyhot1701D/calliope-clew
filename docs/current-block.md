# Current block

**Block 2: data contract, fixtures, migrations, hooks, CI.** Tier: **Working**. Prompt: `prompts/02-block2-contract.md`.

Scope (PRD G4 and G11 row 2): the app scaffold at the repo root (from the Amplify skill, no deploy), the shapes in `contract/`, the normal and ugly fixtures, the SQL migrations, the two Kiro hooks, and CI (correctness lint + the `// Job:` line test). Block 1's `spikes/` folder is deleted in the first commit.

File allowlist: `.kiro/specs/2-contract/**`, `contract/**`, `demo/**`, `migrations/**`, `amplify.jsonc`, the scaffold files the Amplify skill generates at the root (list them in the pre-check), `package.json` and its lockfile, the ESLint config, `scripts/**`, `tests/**`, `.kiro/hooks/**`, `.github/workflows/**`, `spikes/**` (delete only), `KIRO-NOTES.md`, `CHECKLIST.md` (tick boxes only), `docs/COSTS.md`, `docs/current-block.md`, git metadata.

Must not appear in the diff: screens or components (Block 3), routes that call Nova (Blocks 4 and 5), any change under `design/`, deploys, tests beyond fixture validation and the Job-line test.

Pinning starts now: exact versions, newest release at least two weeks old, no new dependency without Shara's OK.

Test budget: fixture validation (both fixtures load and match the shapes) and the Job-line test, each proved red once.

Done when: both fixtures validate, migrations apply locally, CI is green on a pushed branch, the hooks fire, and the reviewer agent says PASS.
