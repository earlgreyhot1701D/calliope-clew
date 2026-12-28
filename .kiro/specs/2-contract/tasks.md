# Block 2 tasks: data contract, fixtures, migrations, hooks, CI

Tier: Working. Branch `block-2-contract`. Implements `design.md` (steps 1 to 12) for `requirements.md`. Run one task at a time, never "run all". Each task lists its files, the evidence it must leave, and the requirement ids it covers. **[Shara]** marks a task that needs you.

Rules for every task (from B-1 to B-14): allowlist only, nothing under `design/`, no model calls, no new dependency beyond the approved pins and `typescript-eslint`, a Job line on every code file, one long shell command at a time with results read from a file, a dated bullet in `docs/ARTICLE-NOTES.md` when something surprises, breaks, costs money or changes the plan, and the CHECKLIST.md tick in the same commit as the verified work. Every guard is shown failing once, then restored and passing. Each step ends with `npm test` and `npm run lint` once they exist, and one commit.

Task grouping note: G10 says one file per task. Tasks below name one file each wherever the file is substantial and group at most three small, tightly related files in one task (for example the three smallest validators). Shara can ask me to split any group.

Done so far on the branch: `a911c8f` (spikes deleted, Docker box ticked), `b86ca08` (requirements), `a3faa1a` and `8ad4aa9` (Claude's PRD v0.8 and v0.10), `b05f7d7` (design v1).

---

## Step 1: Scaffold and pins (R1, R2)

- [x] T1.1 In `%TEMP%`, run `create-next-app` then `aws amplifygen3 local init --type fullstack --app calliope-clew`. Copy into the repo only `next.config.ts`, `tsconfig.json`, `next-env.d.ts`, `amplify.jsonc`, `migrations/` (empty), `app/layout.tsx`, `app/page.tsx`. Merge the scaffold's `.gitignore` lines into the existing `.gitignore`. Do not copy its `AGENTS.md`, `README.md`, css, favicon, images or `eslint.config.mjs`. Rewrite `app/page.tsx` to one plain `<p>` (R1.2 to R1.5). Files: `next.config.ts`, `tsconfig.json`, `amplify.jsonc`, `.gitignore`, `app/layout.tsx`, `app/page.tsx` (a Job line on both `app` files and `next.config.ts`). Evidence: `git status` file list, `amplify.jsonc` content (no secrets), temp folder deleted.
- [x] T1.2 Write `package.json` with the exact pins from design section 2 plus `typescript-eslint` 8.75.0, `"type": "module"`, and scripts `dev`, `build`, `start`, `lint`, `test`, `check:job-lines`. Run `npm install` once to create `package-lock.json`. Files: `package.json`, `package-lock.json`. Evidence: `grep` for `^` or `~` in `package.json` returns nothing; versions and dates recorded in `KIRO-NOTES.md`; `typescript-eslint` release date confirmed at least 14 days old (R2.1 to R2.4).
- [x] T1.3 From a clean clone of the branch run `npm ci`, `npm ls`, then `npm run build`. Evidence: exit codes 0, `npm ls` shows no missing or invalid packages, `next build` output (R1.6, R2.5). IF `"type": "module"` breaks the build THEN switch the contract files to `.mjs` and record it. Tick **"App scaffold at the repo root"**. Add an ARTICLE-NOTES bullet on anything that surprised. Commit.

## Step 2: Contract modules (R3)

- [x] T2.1 `contract/limits.js`: every cap in the design table, as named constants, plus a `chars(str)` helper that counts code points (`Array.from`). Evidence: a one-line node check that `chars("🎤".repeat(60))` is 60 and `.length` is 120.
- [x] T2.2 `contract/fields.js`: for each shape its table name and stored field names, and the database-only column list. Evidence: a node check that every G4 field (including `onlyTalkId` marked as "inside invite json, not a column") is present.
- [x] T2.3 `contract/problems.js` (collector with `error` and `warning`, `ok()` helper) and `contract/types.js` (JSDoc typedefs only). Evidence: node check that a collector with only warnings is `ok`.
- [x] T2.4 `contract/talk.js`, `contract/version.js`, `contract/paragraph.js`. Evidence: each rejects a non-object, a missing field, an extra field, a title over 60 code points, a bad `sourceKind` and a bad `origin`, and never throws (checked with a quick node loop of bad inputs).
- [x] T2.5 `contract/segment.js` and `contract/source.js`. Evidence: rejects `minutes` 0, empty `paragraphIds`, a bad `checkedOn`, a citation over 280.
- [x] T2.6 `contract/gig.js` and `contract/segment-rating.js` (rating 1 to 5 or null, ruling 1). Evidence: rating null passes, rating 0 and 6 fail, gig minutes 241 fails.
- [x] T2.7 `contract/invite.js` with `onlyTalkId` and the `ctx` argument: `UNKNOWN_ONLY_TALK` (error), `OUTLINE_TALK_REMOVED` (warning when `ctx.saved`), `MISSING_CONTEXT`. Evidence: node checks for minutes 4 and 121 failing, notes over 1,000 failing, a 10-emoji event passing, and the three `onlyTalkId` outcomes (R3.8).
- [x] T2.8 `contract/outline.js` and `contract/usage-counter.js`. Evidence: 4 gaps fail, a 61-character topic fails, `why` over 120 fails, negative count fails.
- [x] T2.9 `contract/refs.js`: foreign keys, paragraph contiguity and uniqueness, `segment.text` equals paragraphs joined by a blank line, gig version belongs to gig talk, rating gig and segment share a talk, duplicate ids, `totalMinutes` check only when every pick resolves, dangling pick allowed (R3.4). Evidence: node checks on tiny in-memory exports for each rule, written to a file.
- [x] T2.10 `contract/export-file.js` and `contract/index.js`: `validateExportFile` with `schemaVersion` 1 current, 0 recognized with `OLDER_SCHEMA`, above 1 or non-number an error, `usageCounters` key an error, `owner` required for version 1. Evidence: empty export passes, version 2 fails, version 0 gives a warning (R3.5, R3.6). Commit step 2.

## Step 3: Normal fixture (R5)

- [x] T3.1 `demo/dana-okafor.json`, part 1: owner, `talk-001`, versions `ver-001-1` and `ver-001-2`, paragraphs and the nine segments of design section 5 with `text` equal to the joined paragraphs, minutes as listed, `seg-008` retired. Evidence: JSON parses.
- [x] T3.2 `demo/dana-okafor.json`, part 2: the six gigs copied from the mockup, segment ratings per the design table (including the null rating on `seg-009`), four `example.org` sources, and `out-001` with five picks, the gap "Giving feedback" and total 23. Evidence: no real names or URLs other than `example.org` (grep).
- [x] T3.3 `demo/sample-invite.json` (Riverside Library Staff Day, 25 minutes, New supervisors, 9 AM, no `onlyTalkId`). Evidence: passes `validateInvite`.
- [x] T3.4 Run the validators on the fixture and the extra checks of design section 5: zero errors and zero warnings, tallies 5, 5, 4, 4, 5, usage counts 4, 2, 2, 2, 2, outline total 23, no segment about giving feedback. Evidence: the output written to a file and quoted in `KIRO-NOTES.md` (R5.2 to R5.8).

## Step 4: T-1, fixtures test (R7.1, R7.6)

- [x] T4.1 `tests/fixtures.test.mjs` (T-1): validates `demo/dana-okafor.json`, `demo/sample-invite.json`, every `valid` or `valid-with-warnings` manifest case (skipped until the manifest exists in step 7, then included), plus the in-memory negative checks of R7.6 and the section 5 Dana checks. Evidence: green run, then **red once** (set one gig rating to 6, see the named failure), restore, green. Tick **"Normal fixture: sample speaker Dana Okafor"**. Commit step 4.

## Step 5: Migrations and local proof (R4)

Docker Desktop must be running. If port 5432 clashes with another project's container, stop that container myself, record which in `docs/ARTICLE-NOTES.md`, and do not restart it unasked.

- [x] T5.1 Create the five migration files with `aws amplifygen3 local migration create` (descriptions from design section 4) and record their names. Files: `migrations/*.sql`.
- [x] T5.2 Write file 1 (`talk`, `version`, `paragraph`) and file 2 (`segment`): columns, composite foreign keys with cascade, indexes, checks, RLS, four policies, grants, `-- Job:`. Evidence: `local migration apply` on a fresh stack succeeds for both files (R4.1 to R4.8).
- [x] T5.3 Write file 3 (`gig`, `segment_rating` with nullable rating) and file 4 (`source`, `outline` with no talk link). Evidence: apply succeeds (R4.13, R4.14).
- [x] T5.4 Write file 5 (`usage_counter`: RLS on, no policy, no grant). Evidence: apply succeeds (R4.7).
- [x] T5.5 On a fresh local stack run `local migration apply`, `local migration list` and `local db lint`. Evidence: all migrations applied, none pending, lint output `[]` (R4.9). Record the run in `KIRO-NOTES.md`.
- [x] T5.6 Isolation check, throwaway script run from stdin so no file is added to the repo: two users with a throwaway password generated in memory, a minimal chain of rows inserted as A, every table read as B (expect 0 rows), as an unsigned client (expect a permission error), and a cross-owner child insert (expect a failure). Results written to a file, test users deleted, no password stored. Evidence: the result table in `KIRO-NOTES.md` (R4.10).
- [x] T5.7 `usage_counter` admin path: with `createClient(url, { awsCredentialsProvider })` try an insert and a read. Evidence: verified or not, recorded. IF denied THEN report it and propose the smallest grant, and do not add it (R4.11).
- [x] T5.8 `local stop` (not destroy). Tick **"Data shapes and SQL migrations, owner-only access"** after T5.5 and T5.6 pass. ARTICLE-NOTES bullet. Commit step 5.

## Step 6: T-3, SQL matches shapes (R7.3, R7.7)

- [x] T6.1 `tests/sql-columns.test.mjs` (T-3): parse `create table` blocks, map columns to `fields.js`, check database-only columns, check every table has RLS enabled, and the SQL safety greps. Evidence: green run, then **red once** (rename a column in a migration, which is safe because nothing is deployed), restore, green. Commit step 6.

## Step 7: Ugly fixtures and manifest (R6)

- [x] T7.1 Cases 1 to 5 as small ExportFiles: `01-zero-talks.json`, `02-one-segment-talk.json`, `03-segment-at-12-gigs.json`, `04-gig-no-ratings.json`, `05-one-star-gig.json`. Evidence: each passes `validateExportFile`.
- [x] T7.2 Invite cases: `06a-invite-120-min.json`, `06b-invite-5-min.json`, `07-invite-no-fit.json`, and `14-invite-unknown-only-talk.json` (an `onlyTalkId` naming no talk in Dana's fixture). Evidence: 06a, 06b and 07 pass; 14 fails with exactly `UNKNOWN_ONLY_TALK` when validated against Dana's talks.
- [x] T7.3 `08-emoji-accents-long-word.json` (a title of exactly 60 code points with emoji, accents, a 55-letter word), `09-slide-numbers-only.json`, `10-injection-draft.md`. Evidence: 08 validates; 09 has only numeric boxes; 10 contains the exact injection line.
- [x] T7.4 `11-reply-unknown-id.json`, `12-reply-invalid-json.txt`, `13-export-schema-v0.json`, and `manifest.json` listing all 16 files with kind, purpose, outcome, warnings or errors, and `against` where needed. Evidence: 11 parses and its id is not in Dana's fixture; 12 fails `JSON.parse`; 13 gives `OLDER_SCHEMA`.
- [x] T7.5 `tests/ugly-manifest.test.mjs` (T-2): every file is in the manifest and the reverse, each outcome matches (`invalid` with exact error codes), each case's extra assertion holds. Evidence: green, then **red once** (rename one case file), restore, green. Re-run T-1 now that the manifest exists. Tick **"Ugly fixture: every edge case in PRD G4"**. Commit step 7.

## Step 8: Job-line check (R7.4, R9.3)

- [x] T8.1 `scripts/job-lines.mjs`: library that lists code files with a missing or wrong Job line, with the folder and file exemptions of design section 7, tolerant of CRLF. Evidence: lists no offenders on the current tree.
- [x] T8.2 `scripts/check-job-lines.mjs`: CLI, prints each offender to stderr and exits 1, exits 0 and prints nothing when clean. Evidence: both exit codes shown by a throwaway offender file.
- [x] T8.3 `tests/job-line.test.mjs` (T-4). Evidence: green, then **red once** (delete one Job line), restore, green. Commit step 8.

## Step 9: Lint (R8)

- [x] T9.1 `eslint.config.mjs` with the hand-listed correctness rules and the four `no-restricted-syntax` selectors; confirm `npm run lint` exits 0 on the tree. Fix only Block 2's own files. Evidence: lint output.
- [x] T9.2 Red once per banned construct: throwaway `tests/bad.tmp.mjs` and `app/bad.tmp.tsx` using `eval`, `new Function`, a string `setTimeout`, `innerHTML =`, `outerHTML =`, `insertAdjacentHTML`, `document.write` and `dangerouslySetInnerHTML`. Evidence: lint fails on each (counts recorded), files deleted, lint passes again, neither file committed (R8.3). Commit step 9.

## Step 10: Hooks (R9)

- [x] T10.1 `scripts/print-block.mjs` and `.kiro/hooks/block-scope.json` (`SessionStart`). Evidence: running the script prints `docs/current-block.md` and nothing else; hook JSON matches the documented format.
- [ ] T10.2 `.kiro/hooks/job-line-check.json` (`Stop`, `node scripts/check-job-lines.mjs`). Evidence: **red once** in this session: add a code file with no Job line, end the turn, see the hook keep me working with the file name, add the line, end the turn clean (R9.5).
- [ ] T10.3 **[Shara]** Open a fresh chat. My first reply must quote the block heading from the `SessionStart` hook output. Evidence: that reply, recorded in `KIRO-NOTES.md`. Add the ARTICLE-NOTES bullet on why `PostTaskExec` was not used. Tick **"Two Kiro hooks"** only after T10.3 passes. Commit step 10.

## Step 11: CI (R10)

- [ ] T11.1 `.github/workflows/ci.yml` exactly as in design section 9 (pinned SHAs, read-only permissions, Node 24.11.1, `npm ci`, lint, test). Evidence: `yaml` parses; `# Job:` first line.
- [ ] T11.2 Push the branch and watch the run with `gh run watch`. Evidence: run id and a green result.
- [ ] T11.3 **Red once:** push a throwaway commit that removes a Job line, see CI fail in `npm test`, revert it, see CI pass. Evidence: both run ids. Tick **"CI: lint plus the Job-line test"**. ARTICLE-NOTES bullet. Commit step 11.

## Step 12: Review, notes and PR (R11)

- [ ] T12.1 Run the reviewer agent against `requirements.md`, `design.md` and the PRD. Fix every blocker in a separate commit. Evidence: the reviewer's PASS.
- [ ] T12.2 Write the Block 2 section in `KIRO-NOTES.md`: pins used, red-once evidence for every guard, isolation result, `usage_counter` finding, hook finding, and the three checkpoint answers (passed, leftovers, toward the done line). Update `docs/COSTS.md` only if money was spent (none expected).
- [ ] T12.3 Open the pull request from `block-2-contract` with a summary and the evidence list. **[Shara]** reviews and merges.
- [ ] T12.4 After the merge: tick **"Block 2 PR merged"** in a small commit on `main`, delete the branch locally and on GitHub, and update `docs/current-block.md` only if Claude has not.

## Evidence index (where each requirement is proven)

| Requirement | Task |
|---|---|
| R1 scaffold | T1.1 to T1.3 |
| R2 pins | T1.2, T1.3 |
| R3 contract | T2.1 to T2.10 |
| R4 SQL and local proof | T5.1 to T5.8 |
| R5 normal fixture | T3.1 to T3.4, T4.1 |
| R6 ugly fixtures | T7.1 to T7.5 |
| R7 tests | T4.1, T6.1, T7.5, T8.3 |
| R8 lint | T9.1, T9.2 |
| R9 hooks | T8.2, T10.1 to T10.3 |
| R10 CI | T11.1 to T11.3 |
| R11 handoff | T12.1 to T12.4 |

## Notes

- Model calls: none planned (B-11).
- Steps 1 to 3 do not need Docker; step 5 does. Docker Desktop stays running until the block closes.
- Where a task says "evidence in `KIRO-NOTES.md`", the entry goes under a "Block 2" heading dated in Pacific time.

## Progress and deviations (Dec 27 2026, Pacific)

Done and committed through step 9 (`9aee9c3`), plus T10.1 (`scripts/print-block.mjs` and the `SessionStart` hook file). Deviations from the design, all recorded in `KIRO-NOTES.md`:
- `contract/check.js` was added (shared primitive checks). Migration 6 `index_segment_rating_gig` was added after `local db lint` flagged an unindexed foreign key (six migration files, not five). The ugly set is 15 case files plus `manifest.json` (not 16 case files). `next.config.ts` sets `agentRules: false` and `experimental.agentUpgrade: false` because `next dev` appended text to `AGENTS.md`. Lint gained string-timer selectors after the red-once run missed `setTimeout('...')`. `local db lint` always reports one intended warning (`no_api_grant` on `usage_counter`), so R4.9 now reads "no findings except the intended `usage_counter` warning" (Claude, reworded).

**Resume here (fresh chat needed):** hooks created mid-session only become active at the next session start, so T10.2 and T10.3 happen together in a new chat: (1) the first reply quotes the block heading printed by the `SessionStart` hook, (2) hook 2 red once: add a code file with no Job line, end the turn, show the `Stop` hook keeping the agent working with the file name, add the Job line (or delete the file), end the turn clean. Then tick "Two Kiro hooks", tick T10.2 and T10.3, commit, and continue with step 11 (CI) and step 12 (review, notes, PR).