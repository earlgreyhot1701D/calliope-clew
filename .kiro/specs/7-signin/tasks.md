# Block 7 tasks
Order follows `design.md` section 19 (approved Jan 1). One commit per step. Each new guard and test file is shown red once, restored, shown green (B-9). Tests for touched files while iterating; the full suite (`npm run lint`, `npm test`, `npm run build`, `npm run check:job-lines`) before each commit. Requirement ids in brackets. Rulings since the design: no `PICK_STUB` in production code, so B's signed-in pick runs once on the preview with one live call; leave the preview open and say so in `docs/PREDEPLOY.md`; IF the Bedrock integration refuses `--arn` with the `global.` profile THEN stop and ask before the wider fallback.
## Step 1: package, demo-store split, migrations [R1, R11]
- [x] T1.1 `@aws-sdk/credential-providers` 3.1193.0 pinned exactly; `npm audit` numbers recorded.
- [x] T1.2 Split `lib/demo-store.js` into `lib/demo/{clock,load,save-talk,save-memory}.js`; `lib/demo-store.js` only re-exports; old tests unchanged and green.
- [x] T1.3 Two new migrations (`save_talk_version`, `save_gig`; `take_model_call`), applied and proved on the local stack; `tests/sql-columns.test.mjs` checks the functions and their grants. Red once.
## Step 2: the guard [R8, R9]
- [x] T2.1 `server/guard.js`, `guard-db.js`, `client-ip.js`, `hash-key.js`; both routes on the guard; `server/call-cap.js` removed; the reason sentences.
- [x] T2.2 `tests/guard.test.mjs`, `client-ip.test.mjs`, `logs.test.mjs`. Red once each. A local run trips `RATE` and `CAP` against the real table.
## Step 3: sign-in [R2, R3]
- [x] T3.1 `lib/backend-browser.js`, `components/ModeProvider.tsx`, `SignInNote.tsx`, `AccountLinks.tsx`, `server/session.js`, `app/signin/page.tsx`; `Shell` footer and ribbon.
## Step 4: signed-in reads [R4]
- [x] T4.1 `server/speaker-client.js`, `server/own-data.js`, `lib/starter-invite.js`; dynamic pages in account mode; `tests/own-data.test.mjs`. Red once.
## Step 5: signed-in saves [R5]
- [x] T5.1 `server/id-map.js`, `save-talk.js`, `save-memory.js`, the four save routes, `lib/save-client.js`; account-mode dialogs; `tests/save-routes.test.mjs`. Red once.
## Step 6: server pick candidates [R6]
- [x] T6.1 `/api/pick` builds candidates from the loader when signed in; `pick-client.js` sends only the invite; `tests/pick-server.test.mjs`. Red once.
## Step 7: export [R7]
- [x] T7.1 `components/ExportButton.tsx`, `lib/export-file.js`, `/api/export`; `tests/export.test.mjs` (demo round trip). Red once.
## Step 8: gig Edit and Delete [R10]
- [x] T8.1 `Ticket` actions, "sample gig", `formFromGig`, demo `updateGig`/`deleteGig`, account routes; `tests/gig-edit.test.mjs`. Red once.
## Step 9: the two-user check and local evidence [R13, R14]
- [x] T9.1 `scripts/check-boundary.mjs` on the local stack, output to a file; test users deleted; the signed-in round trip; `docs/PREDEPLOY.md` filled for every local point.
## Step 10: the a11y pass [R12]
- [x] T10.1 `scripts/drive-a11y.mjs` on Build, Add and Segments; the measured contrast; fixes.
## Step 11: PR, preview, close [R15, R16, R17]
- [x] T11.1 Push; open the draft PR; CI green.
- [x] T11.2 Preview deploy: build, deploy, Bedrock `--arn` (stop and ask if refused), `USAGE_HASH_KEY`, deploy again; the deployed checks, including B's pick once live; the live pick; `docs/COSTS.md`.
- [ ] T11.3 `scripts/drive-signin.mjs` screenshots at 390 and 1440, each opened and compared; `docs/PREDEPLOY.md` complete; reviewer agent; checklist ticks; notes; PR ready.
