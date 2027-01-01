# Block 4 tasks
Order follows `design.md` section 15. One commit per step. Each new guard is shown red once, restored, shown green (B-12). Tests for touched files while iterating; full suite (`npm run lint`, `npm test`, `npm run build`, `npm run check:job-lines`) before each commit. Requirement ids in brackets.
## Step 1: Gig contract, null-safe screens, .gitattributes [R2]
- [ ] T1.1 `contract/gig.js`: `minutes`, `audience`, `rating` not required, null allowed, ranges kept. `tests/gig-optional.test.mjs`. Red once.
- [ ] T1.2 `lib/ui/model.ts`, `components/Ticket.tsx`, `components/MemoryBoard.tsx`: null minutes and audience. Render test still passes.
- [ ] T1.3 `.gitattributes`: add `*.pptx binary`.
## Step 2: Readers and sample files [R1, R11]
- [ ] T2.1 `lib/ingest/zip.js`, `pptx.js`, `draft.js`, `combine.js`.
- [ ] T2.2 `scripts/make-sample-pptx.mjs`; `demo/riverside-sample.pptx`, `demo/riverside-sample-draft.md`, `contract/fixtures/ugly/15-binary-numbers-only.pptx` and its manifest entry and check.
- [ ] T2.3 `demo/dana-okafor.json`: one source on `seg-001`.
- [ ] T2.4 `tests/ingest.test.mjs`. Red once. Fixture and manifest tests green.
## Step 3: Server pieces and the route [R3 to R6]
- [ ] T3.1 `server/verify.js`, `server/split-prompt.js`, `server/split-request.js`, `server/call-cap.js`, recorded replies in `tests/fixtures/split/`.
- [ ] T3.2 `tests/split-verify.test.mjs`, `tests/split-request.test.mjs` (fallback tests join in step 4). Red once each.
- [ ] T3.3 Add `@aws-sdk/client-bedrock-runtime` 3.1193.0 exact; `server/nova.js`; `app/api/split/route.ts`. Build with no AWS credentials in the environment.
- [ ] T3.4 First live split on the sample (one call), logged in `docs/COSTS.md`; save the reply as a recorded fixture.
## Step 4: Segments and fallback [R5]
- [ ] T4.1 `lib/segments.js`, `lib/split-client.js`. Tests join `tests/split-verify.test.mjs`.
## Step 5: Demo store and the saved-data gate [R8]
- [ ] T5.1 `lib/demo-store.js`, `tests/demo-store.test.mjs`. Red once.
- [ ] T5.2 `components/SavedScreen.tsx`; edit `app/page.tsx`, `app/memory/page.tsx`, `app/segments/[id]/page.tsx`.
## Step 6: Add a talk screen [R7, R10, R11.4]
- [ ] T6.1 CSS rules from the mockup additions in `app/globals.css`; nav order and links; `NavCurrent` gains `add`.
- [ ] T6.2 `app/add/page.tsx`, `AddTalkScreen`, `AddRail`, `ProposedRow`, `ConfirmDialog`, `BackfillRows`.
## Step 7: What changed [R9]
- [ ] T7.1 `lib/diff.js`, `lib/version-match.js`, `tests/diff.test.mjs`. Red once.
- [ ] T7.2 `app/changes/[talkId]/page.tsx`, `components/WhatChanged.tsx`, the segment link.
## Step 8: Pull request, live checks, screenshots, close [R12]
- [ ] T8.1 Push, open the draft PR, CI green.
- [ ] T8.2 `scripts/drive-browser.mjs`: live checks against the running app; screenshots in `screenshots/block-4/` at 390px and 1440px next to the mockups.
- [ ] T8.3 Keyboard and a11y pass; every screen state seen.
- [ ] T8.4 Tick `CHECKLIST.md`, notes, costs, reviewer agent PASS, mark the PR ready.
