# Block 6 tasks
Order follows `design.md` section 14 (Shara approved the order: the contract fields first, then the fixture date). One commit per step. Each new guard is shown red once, restored, shown green (B-9). Tests for touched files while iterating; the full suite (`npm run lint`, `npm test`, `npm run build`, `npm run check:job-lines`) before each commit. Requirement ids in brackets. Done before these tasks: R1 (the gap fix and golden run 3, commits `280bcbd` and `a0ed08c`). Changes from Shara since the design: the nudge shows on The Memory only; `shortDate` moves into one JS file that the TS helper re-exports.
## Step 1: contract, fields, migrations, ugly cases [R2]
- [x] T1.1 `contract/gig.js`, `segment.js`, `outline.js` and `fields.js`: the three optional fields. Guard tests in `tests/`; red once.
- [x] T1.2 Two new migrations. Start Docker and `aws amplifygen3 local run` in the background; prove them (R2.4), the Postgres version, and `local db lint`.
- [x] T1.3 Ugly cases 19 to 22 with manifest entries; the manifest test learns the invalid `ExportFile` outcome. Red once.
## Step 2: the pure modules and their tests [R7, R8, R10, R11, R12, R4]
- [x] T2.1 `lib/short-date.js` (the named refactor: `lib/ui/dates.ts` re-exports it), `lib/memory-filter.js`, `lib/links.js`, `lib/history.js`, `lib/nudge.js`, `lib/swap.js`, `lib/gig-form.js`.
- [x] T2.2 `tests/memory-filter.test.mjs`, `links`, `history`, `nudge`, `swap`, `gig-form`. Red once each. (The gig-form save tests join step 3.)
## Step 3: the demo store and the model [R3, R9, R10]
- [ ] T3.1 `lib/demo-store.js`: `sources`, `dismissed`, `saveGig`, `saveSource`, `dismissNudge`, `todayIso`, `eventDate`, `saveProposal` sets `replacesSegmentId`. Tests in `tests/demo-store.test.mjs`. Red once.
- [ ] T3.2 `lib/candidates.js` and `lib/ui/model.ts` on `history` (used, average, earlier wording, source titles, `GigView.date`, `Model.outline.id`, date options). Existing tests stay green.
## Step 4: Log a gig, its entry points, the Save dialog's date [R4, R5, R6]
- [ ] T4.1 `components/TallyPick.tsx`, `LogGig.tsx`, `LogGigRows.tsx`, `app/memory/log/page.tsx`, CSS if needed.
- [ ] T4.2 The Memory tape and the no-gigs link; "How did it go?" on `OutlineStamps`; the event date in the Save dialog.
## Step 5: the nudge [R7]
- [ ] T5.1 `components/ReturnNudge.tsx` in the Memory branch of `SavedScreen`; `demo/dana-okafor.json` gets `eventDate` on `out-001`; the fixture tests and a nudge assertion.
## Step 6: sources [R8]
- [ ] T6.1 `components/AddSource.tsx`, `UsageCard.tsx` (titles, https links, "Earlier wording"), the refresh through `SegmentScreen` and `SavedScreen`.
## Step 7: Swap and the Date filter [R11, R12]
- [ ] T7.1 Swap in `OutlineCard` and `BuildScreen`.
- [ ] T7.2 The Memory Date filter on stored dates.
## Step 8: driver, screenshots, PR, close [R14, R15]
- [ ] T8.1 `scripts/drive-memory.mjs`; live checks; screenshots in `screenshots/block-6/`, each opened and compared.
- [ ] T8.2 Push, open the draft PR, CI green.
- [ ] T8.3 Keyboard and a11y pass; reviewer agent; checklist ticks; notes; costs; mark the PR ready.
