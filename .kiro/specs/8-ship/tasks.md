# Block 8 tasks
Order follows `design.md` section 14 (approved Jan 2). One commit per step. Each new guard and test file is shown red once, restored, shown green. Tests for touched files while iterating; the full suite (`npm run lint`, `npm test`, `npm run build`, `npm run check:job-lines`) before each commit. Rulings since the design: `LICENSE` already exists (MIT, since 574b864), so the README links to it; the Start here `data-start` fallback only if the flash shows on the preview on a phone; keep-alive timing as designed.
## Step 1: deploy hygiene and the phone IP test [R1, R2]
- [x] T1.1 `.amplifyignore`; the Job-line check covers it.
- [x] T1.2 Preview deploy straight from the repo (deployment A); one build from this machine; **stop for Shara's tap**; read the masked `usage_counter`.
## Step 2: guard before read, CSP, health [R4, R5, R9.1]
- [x] T2.1 `server/pick-server.js` guard callback and the route; `tests/pick-server.test.mjs` edit. Red once.
- [x] T2.2 `lib/csp.js`, `next.config.ts` headers; `tests/csp.test.mjs`. Red once.
- [x] T2.3 `server/guard-db.js` `readOneCounter`, `app/api/health/route.ts`.
## Step 3: the four first-run fixes [R7]
- [x] T3.1 `lib/start-here.js`, `components/StartHere.tsx`, CSS, footer "How it works"; `tests/start-here.test.mjs`. Red once.
- [x] T3.2 `lib/sample-draft.js`, the Add control; `tests/sample-draft.test.mjs`. Red once.
- [x] T3.3 `Tally` label; the phone ribbon name; the sample-outline line; render tests.
## Step 4: drivers for the preview [R5.3, R6.2]
- [x] T4.1 `--url` mode and the CSP listener in `drive-memory`, `drive-a11y`, `drive-signin`; `drive-signin --csp` and `cold-signup`.
## Step 5: PR and the preview pass [R3, R5, R6]
- [x] T5.1 Push; draft PR; CI green on the head.
- [x] T5.2 Preview deploy B; the CSP header; all three drivers at 0 violations; the cold sign-up; the better-auth recheck; the rollback rehearsal (A, then C).
## Step 6: production [R8]
- [ ] T6.1 Bedrock on production, `USAGE_HASH_KEY`, the production deploy, the checks, the `v1.0-judging` tag.
## Step 7: keep-alive [R9]
- [ ] T7.1 The clean test on production; `.github/workflows/keep-alive.yml`; one run by hand after the merge.
## Step 8: README, reality check, close [R10 to R13]
- [ ] T8.1 README; `docs/PREDEPLOY.md` complete; the 11-point box.
- [ ] T8.2 `scripts/drive-ship.mjs` on production, 0 CSP violations; screenshots at 390 and 1440, each opened and compared.
- [ ] T8.3 Reviewer agent; checklist ticks; notes; costs; PR ready.
