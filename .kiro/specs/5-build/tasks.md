# Block 5 tasks
Order follows `design.md` section 15. One commit per step. Each new guard is shown red once, restored, shown green (B-9). Tests for touched files while iterating; the full suite (`npm run lint`, `npm test`, `npm run build`, `npm run check:job-lines`) before each commit. Requirement ids in brackets. Change from Shara (Jan 1): `EMPTY_REPLY` is not a fallback; it shows zero cards and a written line, and the reason code is counted in the golden record.
## Step 1: pure logic [R1, R2, R5, R8, R10]
- [ ] T1.1 `lib/candidates.js`, `lib/invite-form.js`, `lib/fit.js`, `lib/fallback-pick.js`, `lib/outline-rows.js`.
- [ ] T1.2 `tests/candidates.test.mjs`, `tests/fit.test.mjs`. Red once each.
## Step 2: the route [R3, R4, R14.5]
- [ ] T2.1 `server/verify-pick.js`, `server/pick-prompt.js`, `server/pick-request.js`; `server/nova.js` gets `converse()` and the `converseSplit` alias.
- [ ] T2.2 Ugly cases 16 to 18 with manifest entries and checks.
- [ ] T2.3 `tests/verify-pick.test.mjs`, `tests/pick-request.test.mjs`. Red once each.
- [ ] T2.4 `app/api/pick/route.ts`. `npm run build` with no AWS credentials. One live call to see the real reply (logged).
## Step 3: client, cache, saved outlines [R11, R18]
- [ ] T3.1 `lib/pick-cache.js`, `lib/pick-client.js`, `lib/ui/pick-copy.ts`.
- [ ] T3.2 `lib/demo-store.js`: `outlines`, `saveOutline`, the cache cleared by `clearAdditions`; tests in `tests/demo-store.test.mjs` and the cache tests in `tests/fit.test.mjs`.
## Step 4: the Build screen [R2, R5 to R10, R9]
- [ ] T4.1 `components/InviteEditor.tsx`, `components/OutlineCard.tsx`, `components/BuildScreen.tsx`, `app/page.tsx`, `lib/ui/demo.ts`, CSS.
- [ ] T4.2 `/` shows the saved sample; every state has written text; the tapes; reorder and remove; focus.
## Step 5: Save and Copy as script [R11, R12]
- [ ] T5.1 `lib/script-text.js`, `tests/script-text.test.mjs`; `components/OutlineStamps.tsx`.
## Step 6: the new demo talk [R13]
- [ ] T6.1 `demo/small-pilots-draft.md`, `demo/small-pilots.pptx`, script checks.
## Step 7: the golden set [R14]
- [ ] T7.1 `scripts/golden.mjs`. First run (6 live calls) recorded and logged; report the verified rate and the `why` failure rate.
## Step 8: driver, screenshots, PR, close [R16, R17]
- [ ] T8.1 `scripts/drive-build.mjs`; live checks; screenshots in `screenshots/block-5/`.
- [ ] T8.2 Push, open the draft PR, CI green.
- [ ] T8.3 A second golden run if run 1 is under 5 of 6.
- [ ] T8.4 Keyboard and a11y pass; reviewer agent; checklist ticks; notes; costs; mark the PR ready.
