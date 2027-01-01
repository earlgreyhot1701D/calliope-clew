# Block 3 tasks: static corkboard screens from the mockup

Tier: Working. Branch `block-3-screens`. Implements `design.md` for `requirements.md`. One task at a time. One commit per step, with its red run inside the step. **[Shara]** marks a task that needs her (none expected).

Rules for every task (B-1 to B-16): allowlist only; nothing under `design/`, `contract/`, `demo/`, `migrations/`; no model calls; no new dependency; a Job line on every code file; one long shell command at a time with results read from a file; dated bullet in `docs/ARTICLE-NOTES.md` when something surprises, breaks or changes the plan; CHECKLIST tick in the same commit as the verified work; every guard shown failing once. Each step ends with lint, the tests for touched files, and one commit; a full `npm test` and `npm run build` once before each push. Running log of commands and outputs goes in `KIRO-NOTES.md` (the reviewer has no shell).

Done so far: `a0c95d5` requirements, `8d1800b` Claude's checklist, `2fcb4e2` design, `3e9f0ef` Claude's live-segment rule.

---

## Step 1: Plumbing, CI, draft PR (R10)

- [x] T1.1 `.gitattributes`: add `* text=auto eol=lf` above `design/** -text`. Evidence: `git check-attr -a design/mock-to-build-map.md` still shows `text: unset`; `git status` after `git add --renormalize .` shows no change under `design/` (R10.1).
- [x] T1.2 `npm uninstall eslint-config-next`, keep exact pins; then `npm ci`, `npm ls`, lint, test, build. Evidence: exit codes, no `ERESOLVE` line, `package.json` has no `eslint-config-next` (R10.2).
- [x] T1.3 `.github/workflows/ci.yml`: add `npm run build` after lint, then `git diff --exit-code -- AGENTS.md`, then `npm test`. Push, open the draft PR. Evidence: green run id (R10.3, R10.4).
- [x] T1.4 **Red once:** throwaway commit adds `echo x >> AGENTS.md` before the guard step; CI fails at the guard; revert; green. Evidence: both run ids. ARTICLE-NOTES bullet. Commit step 1.

## Step 2: Assets, shell, CSS (R1, R6, R7)

- [x] T2.1 Cork result recorded (done in design). Copy the five fonts and three OFL files into `public/fonts/`; copy the 12 SVGs and `Cork.png` into `public/materials/`. Evidence: file list, and a hash check that each of the mock's 12 embedded SVGs equals its file in `Materials/` (R1.1, R1.2).
- [x] T2.2 Draw `one.svg`, `two.svg`, `three.svg` from the tally strokes. Evidence: an Edge screenshot of a throwaway page (not committed) showing 1 to 5 side by side (R6.2).
- [x] T2.3 Port the CSS into `app/globals.css` with a throwaway extractor. Evidence: a diff against the mock's `<style>` showing only the eight edits of design section 2 (R1.3).
- [x] T2.4 `app/layout.tsx`, `components/Shell.tsx`, `NavMenu.tsx`, `NotBuiltPanel.tsx`, `NotBuiltButton.tsx`, `app/not-found.tsx`, `components/EmptyState.tsx`, and a temporary Build page that shows only the shell. Evidence: `npm run build` exit 0, a screenshot of the shell at 390 and 1440 (R1.5 to R1.8, R7).
- [x] T2.5 `npm run lint`, Job-line check, commit step 2.

## Step 3: Model and helpers (R2, R6)

- [x] T3.1 `lib/ui/tally.ts`, `dates.ts` (no `Date`), `model.ts`, `demo.ts`. Evidence: a stdin node check of the model for Dana: 7 gigs newest first, 11 live segments, outline tallies 5, 5, 4, 4, 5, total 23, stub numbers 01487 to 01481 (R2, B-16).
- [x] T3.2 Live rule in the model: not retired and in the latest version of its talk (PRD G4). Evidence: the check lists `seg-008`, `seg-010`, `seg-011` as retired and reachable by id.
- [x] T3.3 Commit step 3.

## Step 4: The Memory screen and T-1 (R4, R12)

- [x] T4.1 `components/Tally.tsx`, `Ticket.tsx`, `MemoryBoard.tsx`, `MemoryScreen.tsx`, `app/memory/page.tsx`. Evidence: build exit 0; the page lists 7 tickets (R4).
- [x] T4.2 `tests/render.test.mjs` with the compile path and the Memory and Shell assertions. Evidence: green run.
- [x] T4.3 **Red once:** break the ticket count or a stub number, see the named failure, restore, green. Commit step 4.

## Step 5: Screenshot script and Memory pairs (R11)

- [ ] T5.1 `scripts/screenshots.mjs` (Edge over DevTools, no package). Evidence: it exits 1 with a message when Edge is missing (run with `EDGE_PATH` set to a wrong path) and writes images when present (R11.5).
- [ ] T5.2 Produce `memory-390.png` and `memory-1440.png`; look at both next to the committed mock PNGs; fix real differences in CSS or markup, list the known ones in `RESULTS.md`. Commit step 5.

## Step 6: The Segment screen (R5)

- [ ] T6.1 `components/SegmentCard.tsx`, `UsageCard.tsx`, `SegmentViewer.tsx`, `SegmentScreen.tsx`, `app/segments/page.tsx`, `app/segments/[id]/page.tsx`. Evidence: build lists every segment id as a static route; an unknown id gives the not-found page (R5.7).
- [ ] T6.2 Extend T-1 (exact text, retired tag, pager "1 of 11"). Evidence: green; **red once** (change the stored text assertion source, or drop a paragraph in the component), restore, green.
- [ ] T6.3 Produce `segment-390`, `segment-1440`, `segment-back-390`; compare and fix. Commit step 6.

## Step 7: The Build screen (R3)

- [ ] T7.1 `InviteNote.tsx`, `MinutesCard.tsx`, `GapCard.tsx`, `OutlineCard.tsx`, `PencilSum.tsx`, `BuildScreen.tsx`, and the real `app/page.tsx`. Evidence: build exit 0; five cards; sum 23 min (R3).
- [ ] T7.2 Extend T-1 (five cards, "23 min", gap text, tallies 5, 5, 4, 4, 5, no `/5`). Evidence: green; **red once** (make `PencilSum` print the wrong total), restore, green.
- [ ] T7.3 Produce `build-390` and `build-1440`; compare; confirm the stray period is gone at 390 (R9.5). Commit step 7.

## Step 8: Empty, error and accessibility checks (R8, R9)

- [ ] T8.1 Extend T-1 with the zero-talks case (ugly case 01) for all three screens, and the model error state. Evidence: green; **red once** (blank out one empty sentence), restore, green.
- [ ] T8.2 Contrast: measure the red pencil text on cream and the 14px stub line; put the ratios in `screenshots/block-3/RESULTS.md`. Report any miss; do not restyle.
- [ ] T8.3 Keyboard and a11y check on the running app through Edge (tab order, focus ring, dialog Escape and focus return, hamburger `aria-expanded`), recorded. Commit step 8.

## Step 9: README, notes, ticks (R10.5, R13)

- [ ] T9.1 README: two relative links in the Status line, nothing else.
- [ ] T9.2 `KIRO-NOTES.md` "Block 3" section and `RESULTS.md` (known differences, Edge version, cork verdict, contrast). Tick the four Phase 3 screen and screenshot boxes only where the images show it.
- [ ] T9.3 Final: `npm ci`, lint, test, build, Job-line check, diff scope check (no changes under `design/` from this block, `contract/`, `demo/`, `migrations/`), `git status` for `AGENTS.md`. Write the output to `KIRO-NOTES.md`. Commit step 9.

## Step 10: Review and PR (R13.5, R13.6)

- [ ] T10.1 Run the reviewer agent with the outputs from step 9 (it has no shell); fix every blocker in its own commit.
- [ ] T10.2 Mark the PR ready with the summary and evidence list. Stop. **[Shara]** reviews and merges.
- [ ] T10.3 After the merge: tick "Block 3 PR merged", delete the branch locally and on GitHub.

## Evidence index

| Requirement | Task |
|---|---|
| R1 shell, assets, cork | T2.1 to T2.4 |
| R2 routes and data | T3.1 to T3.2 |
| R3 Build | T7.1 to T7.3 |
| R4 Memory | T4.1 to T5.2 |
| R5 Segment | T6.1 to T6.3 |
| R6 tally | T2.2, T3.1, T4.1 |
| R7 panel | T2.4 |
| R8 empty states | T8.1 |
| R9 security and a11y | T2.3, T7.3, T8.2, T8.3 |
| R10 carry-over | T1.1 to T1.4, T9.1 |
| R11 screenshots | T5.1 to T7.3 |
| R12 test | T4.2 to T8.1 |
| R13 handoff | T9.2 to T10.3 |
