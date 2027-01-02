# Block 8 requirements: First-run fixes and ship
Tier: **Full** (the 11-point checklist applies, and this block deploys production). Disposition: promote. Sources: `docs/prd.md` v0.17 (G0 judge path, G7, G9, G13, the v0.17 changelog line with the Block 8 rulings), `docs/current-block.md`, `docs/PREDEPLOY.md`, `design/mock-to-build-map.md` (status line), `design/mockup-additions/start.html` with `Screens/Desktop_start.png` and `Mobile_start.png` (Shara approved Jan 1), `.kiro/steering/*`, `KIRO-NOTES.md` (S5 and Block 7), `prompts/08-block8-ship.md`. EARS style: WHEN / WHILE / IF ... THEN / WHERE; "the system" is Kiro working in this repo, "the app" is what a speaker uses.
Done line (from `docs/current-block.md`): the production URL is live and passes the judge path from a cold browser; PREDEPLOY points 4 and 10 are Verified and the 11-point box is ticked; keep-alive has run once green; the README is complete; lint, tests and build pass in CI; the reviewer agent says PASS.
Rulings from Shara (Jan 2) that this spec applies:
- The sample draft loads as a new talk titled "Small Pilots, Big Wins".
- Start here step 3 keeps the mock's words "Log how it went." and links to `/memory/log`.
- The phone ribbon keeps "Dana Okafor" (PRD over the mobile mock; the difference is listed with the screenshots).
- This approval is the production go-ahead, used only after the fixes and the CSP pass on the preview.
- The phone IP test comes right after the `.amplifyignore` deploy, at a moment the system names.
- `'unsafe-inline'` for scripts in the CSP is accepted and recorded as a limitation; preview first, all three drivers must pass under it.
- Keep-alive is `GET /api/health` through the server-only client, and the Action's failure email is the only alarm.
- The production deploy commit is tagged `v1.0-judging`.
- The IP limit stays at 20 an hour.
- Only the Build and Add mock pairs are re-shot, plus the new Block 8 shots.
- The `.amplifyignore` Job line is a `#` comment.

## Block rules (apply to every requirement)
- B-1. The system shall touch only the allowlist in `docs/current-block.md`. It shall change nothing under `design/`, no migration, and nothing in `docs/prd.md` or `docs/DECISIONS.md`. It shall add no package.
- B-2. The system shall never see, type, print or commit a secret, a password or a session token. Secrets reach the platform only by a pipe into `var set --secret`; test passwords are made in memory for one run.
- B-3. The system shall work on branch `block-8-ship`. WHEN CI is first needed THEN it shall push and open a draft pull request as two separate commands. It shall mark the PR ready only after CI is green on the PR head, the production URL passes R13, the screenshots exist and the reviewer agent says PASS. WHEN the PR is merged THEN it shall delete the branch.
- B-4. Every code file shall start with a one-line Job comment (`// Job:` in JS, TS and TSX, `# Job:` in YAML, `.amplifyignore` and shell). JSON, CSS, `.md`, `next-env.d.ts` and `design/` are exempt.
- B-5. WHEN a `CHECKLIST.md` item is verified THEN the system shall tick it in the same commit as the evidence, and shall not add, remove or reword items.
- B-6. WHEN something surprises the system, breaks, costs money or changes the plan THEN it shall add a dated bullet (Pacific date) to `docs/ARTICLE-NOTES.md` in the same commit.
- B-7. The system shall make at most 8 live model calls in this block, each logged in `docs/COSTS.md` as "Block 8 call n of 8". Tests use recorded replies or stubs.
- B-8. Every new guard and every new test file shall be shown failing once on purpose, then restored and shown passing.
- B-9. All user text is untrusted: React text only, no `innerHTML` or `dangerouslySetInnerHTML`, no `eval`. Logs hold ids, counts, codes and timings only.
- B-10. On screen, in the README and in copy, the system shall say "slide file (.pptx)", never a product name. "Segments" keeps its name.
- B-11. Each step shall be committed alone, after lint, tests, build and the Job-line check pass.
- B-12. Production is deployed only after R1 to R7 pass on the preview. The system shall say in its reply when it runs the production deploy.

## R1. Deploy hygiene: `.amplifyignore`
- R1.1. The repo root shall hold `.amplifyignore` with a `# Job:` line and the two paths `design/` and `screenshots/`, and nothing else.
- R1.2. WHEN the preview is deployed straight from the repo THEN the CLI shall report the files uploaded, the deployment shall succeed, and `/` shall answer 200. The recap gives the deployment id and the upload time.

## R2. PREDEPLOY point 4: the IP limit from two networks
- R2.1. Right after the R1 deploy, the system shall make one build from this machine, then tell Shara the exact moment to tap **Build it** once on the preview on her phone on mobile data (Wi-Fi off), and stop until she has.
- R2.2. The system shall then read `usage_counter` on the preview with every scope key masked, and the runtime log's `guard=` lines. Point 4 is Verified WHEN the two builds appear under two different IP day scopes.
- R2.3. IF both builds share one IP scope THEN the system shall read only the count of `x-forwarded-for` entries from a log line made for the check (never an address), set `CLIENT_IP_FROM_RIGHT` on the preview with `var set`, redeploy, and ask Shara for one more tap. The IP limit stays at 20 an hour.
- R2.4. Each build is a live call, logged.

## R3. PREDEPLOY point 10: one rollback rehearsed on the preview
- R3.1. WHEN the preview has two succeeded deployments THEN the system shall run `aws amplifygen3 rollback --env preview`, show from `env get` that the earlier deployment is active and that `/` answers 200, then deploy forward again and show the newer one active.
- R3.2. `docs/PREDEPLOY.md` shall record both deployment ids and that a rollback does not undo the database (migrations stay additive). Point 10 is then Verified.

## R4. The usage guard runs before the signed-in read
- R4.1. WHEN a signed-in speaker posts to `/api/pick` THEN the route shall check the origin, the size, the body shape and the session, then run the guard, and only after the guard allows the call load the speaker's rows and build the candidates.
- R4.2. WHEN the guard refuses THEN the route shall answer the existing `simple` reply with its reason and make no read of the speaker's rows.
- R4.3. A refused signed-in request is still not counted (Block 7 rule), and the demo path is unchanged.

## R5. The Content-Security-Policy header
- R5.1. Every response shall carry one `Content-Security-Policy` header set in `next.config.ts`: `default-src 'self'`; `script-src 'self' 'unsafe-inline'`; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob:`; `font-src 'self' data:`; `connect-src 'self'` plus the build's `AMPLIFY_BACKEND_URL`; `frame-ancestors 'none'`; `base-uri 'self'`; `form-action 'self'`; `object-src 'none'`. The two settings `agentRules: false` and `experimental.agentUpgrade: false` stay.
- R5.2. WHEN the build has no `AMPLIFY_BACKEND_URL` THEN `connect-src` shall be `'self'` alone.
- R5.3. The system shall show the header on the preview with a request that prints only the header, and run `drive-memory`, `drive-a11y` and `drive-signin` against the preview with CSP violations counted from the browser console. All three shall pass with 0 violations before production.
- R5.4. `'unsafe-inline'` for scripts shall be recorded under Limitations in the README and in `docs/PREDEPLOY.md` (nonces would need `proxy.ts`).

## R6. The better-auth recheck and the cold sign-up
- R6.1. The system shall run `npm audit` and `npm view @aws-amplifygen3/auth-js version`, and record the result in `docs/PREDEPLOY.md`. Unless a fixed `auth-js` exists, the advisory stays accepted with no override.
- R6.2. The system shall make one account through the real "Make an account" form on the preview with a new test email and a password made in memory. It passes WHEN the ribbon then reads "Signed in as <name>" and no "Check your email" line shows. The test user and its rows are deleted after, pass or fail.

## R7. The four first-run fixes (PRD v0.17, `start.html`)
- R7.1. **Start here.** On Build a talk, a "Start here" note shall show first in `main` on phone and desktop, duplicating `start.html` like for like:
  - the sticky note with a pin, the heading "Start here", and an X button (44px, labelled "Dismiss Start here");
  - three steps: "Add a talk." linking to `/add`, "Build a talk." linking to `/`, and "Log how it went." linking to `/memory/log`, each with the mock's sentence;
  - in demo mode only, the line "You're looking at Dana, a sample speaker. Try anything. What you save stays in this browser."
- R7.2. WHEN the speaker presses the X THEN the note shall hide and stay hidden in this browser on later visits. WHEN the speaker follows the footer's new "How it works" link THEN Build a talk shall open with the note showing again, and the stored dismissal cleared. The footer link sits between "Export my data" and the Sign in or Sign out link, in the footer's style. Storage that refuses shows the note and never breaks the page.
- R7.3. **Try the sample draft.** Add a talk shall offer a "Try the sample draft" control on the paste card. WHEN pressed THEN the paste box shall fill with the text of `demo/small-pilots-draft.md` and the title with "Small Pilots, Big Wins" (a new talk, version 1), and make no network call. The model is called only when the speaker presses Propose segments, as today.
- R7.4. **Tally labels.** Every tally drawn by `Tally` (Build cards, Memory stubs, the segment back card, and so also Swap options) shall show a small visible text label "n of 5" beside the marks, in the stub's small-text style. The tally art is unchanged. Screen readers hear the rating once. Log a gig's rating buttons (`TallyPick`, from the approved `gig.html`) keep their look; each already carries its "n of 5" name.
- R7.5. **Phone ribbon and the sample line.** In demo mode the ribbon on a phone shall show "Dana Okafor" under "Demo mode, sample speaker". WHILE Build shows the saved sample outline in demo mode THEN a tag-tape line above the cards shall read "Sample outline for Dana. Press Build it to make your own."; it is gone once the speaker builds.
- R7.6. Every fix works with the keyboard, keeps 44px targets and visible 3px focus rings, and never shows a blank screen.

## R8. The production deploy
- R8.1. WHEN R1 to R7 pass on the preview THEN the system shall, in this order: run `npm run build` and `aws amplifygen3 app list`; connect the existing `nova` Bedrock integration to `production` with the same `--arn` for `global.amazon.nova-2-lite-v1:0`; pipe a new random value into `aws amplifygen3 var set USAGE_HASH_KEY --secret --env production` and show `var list` with the value masked; then run `aws amplifygen3 deploy -e production`.
- R8.2. IF the integration refuses the `global.` profile for production THEN the system shall stop and ask before any wider fallback.
- R8.3. Right after, the system shall show: `/` answers 200 and the backend is READY; `env get -e production` auth settings; `db lint --env production` with only the known warning; the budget alerts re-read and unchanged; one live build from the production app with `guard=allowed` in the log and the global scope at 1.
- R8.4. The commit deployed to production shall be tagged `v1.0-judging` and the tag pushed. The production URL comes from the CLI's own output.

## R9. Keep-alive
- R9.1. `GET /api/health` shall make one real database read through the server-only client (`usage_counter`, one row at most), answer `{ "ok": true }` with 200, or `{ "ok": false }` with 503, return no data, make no model call, and log only its result and timing.
- R9.2. **Clean test first,** on production: at least 15 minutes with no requests; read `LastUsedAt` from `app get`; one `GET /api/health`; read `LastUsedAt` again after about 20 minutes. It passes WHEN `LastUsedAt` moves to the ping's time and nothing else ran in between. The result is recorded, including its caveats (the value lags).
- R9.3. `.github/workflows/keep-alive.yml` shall run on a schedule about every 3 days and on demand, `curl --fail` the production `/api/health`, use no secrets, and fail on anything but 200 so GitHub emails Shara. The CI workflow is unchanged.
- R9.4. The Action shall run once by hand and pass, and the run id is recorded.

## R10. README
- R10.1. The README shall hold, in order:
  - what it is;
  - How to use it: add a talk (slide file (.pptx) or a draft), log a gig, build a talk for an invite including what happens when nothing fits, The Memory, one segment, export;
  - the judge path from PRD G0;
  - the production URL;
  - how it was built: Kiro with specs per block, steering, hooks, the Amplify skill, CI, the reviewer agent;
  - what it costs to run, measured from `docs/COSTS.md` with the per-call range, the total so far and the daily cap;
  - limitations: the "why" tie to the invite is asked of the model but cannot be checked by code; the model runs in any region via the `global.` profile; demo saves stay in the browser; no password reset page; the IP limit is per network; the CSP allows inline scripts; the better-auth advisory is accepted;
  - license: MIT.
- R10.2. It says "slide file (.pptx)", never a product name, and has no em dashes.

## R11. `docs/PREDEPLOY.md` complete
- R11.1. Points 4 and 10 become Verified with their evidence (R2, R3). Points 1, 3, 5, 7 and 9 gain the production evidence from R8.3. The CSP and the better-auth recheck are added under Notes.
- R11.2. WHEN all 11 points are Verified THEN the "11-point pre-deploy checklist" box is ticked in `CHECKLIST.md`.

## R12. Tests (budget from `docs/current-block.md`)
- R12.1. Tests:
  - Start here: shows by default, the X hides it and keeps it hidden, How it works reopens it;
  - Try the sample draft: fills the box and the title with no network call;
  - tally labels render beside the marks, the art unchanged;
  - guard before read: a refused signed-in call reads nothing;
  - the CSP header is present, with the backend in `connect-src`.
- R12.2. Each new test file is shown red once. Keep-alive is proven by its clean test and one Action run, not a unit test.

## R13. The cold-browser reality check on production
- R13.1. A driver shall walk PRD G0's judge path on the production URL from a fresh browser profile, step by step:
  1. Start here shows, its X hides it, and How it works brings it back.
  2. The sample outline shows its line; one live **Build it** answers with cards and a pencil sum; Copy as script shows its note.
  3. An edited invite builds again (with the reply faked).
  4. The Memory shows seven stubs with "n of 5" labels.
  5. One segment shows its text, its gigs and its sources.
  6. Try the sample draft fills the box, and one live Propose segments answers.
  7. Export my data downloads a file.
- R13.2. Screenshots, JPEG, in `screenshots/block-8/`: the Start here note paired with `start.html` at 390 and 1440, re-shot Build and Add pairs at 390 and 1440, and production shots of the judge path. Each image is opened and its differences from the mock listed, including the phone ribbon's "Dana Okafor" (R7.5).
- R13.3. CHECKLIST Phase 8 boxes are ticked only with their evidence: the production URL, keep-alive, the README, the cold-browser check. "Ship by Mon Jan 11" is ticked when production passes R13 on or before Jan 11.

## Out of scope (stated so nobody builds it)
New features beyond the list above; a new package; a new table or migration; a nonce-based CSP or `proxy.ts`; raising the IP or session limits; a password reset page; a Bedrock alarm; the demo video and the article (after this block); any change under `design/`, to `docs/prd.md` or to an existing migration; renaming "Segments".
