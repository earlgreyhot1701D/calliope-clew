# Block 7 requirements: Sign-in, export and the safety limits
Tier: **Full** (the 11-point pre-deploy checklist applies). Disposition: promote. Sources: `docs/prd.md` v0.16 (G2 MUST 11 to 14; G4; G7; G9 the 11-point table; G11 row 7), `docs/current-block.md`, `design/mock-to-build-map.md` (row "Sign in"), `.kiro/steering/*`, `KIRO-NOTES.md` (S2 and Blocks 4 to 6), `prompts/07-block7-signin.md`, the Amplify skill references and the AWS pages [Server-side rendering](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-server-side.html) and [Auth configuration](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-config.html) (read Jan 1 2027). EARS style: WHEN / WHILE / IF ... THEN / WHERE; "the system" is Kiro working in this repo, "the app" is what a speaker uses.
Done line (from `docs/current-block.md`): two test speakers each see only their own talks, gigs and outlines; demo mode is unchanged; export round-trips; the cap and rate limit trip on a local run; `docs/PREDEPLOY.md` has all 11 points with evidence; lint, tests and build pass in CI; the reviewer agent says PASS.
Rulings from Shara (Jan 1) that this spec applies: the sign-in page as the map describes it (sticky note and stamp, a small footer link); `@aws-sdk/credential-providers` 3.1193.0 pinned exactly, `adapter-nextjs` stays 1.1.0; `DAILY_MODEL_CAP` 200, per IP 20 an hour and 60 a day, per session 15 an hour; `USAGE_HASH_KEY` by option (b), never printed; a preview deploy near the end of the block with the Bedrock integration, never production; local test users as described in the pre-check; sample gigs read-only in demo with a "sample gig" label; the better-auth advisory accepted and recorded, rechecked at Block 8, no override; only the talk save and the gig save (gig plus its ratings) use transactional database functions, and outline and source are plain saves; if time runs short, the a11y script and gig Edit go first, never a security item; CSP goes to Block 8; demo import on first sign-in is shelved.

## Block rules (apply to every requirement)
- B-1. The system shall touch only the allowlist in `docs/current-block.md`. It shall change nothing under `design/`, no existing migration, and nothing in `docs/prd.md` or `docs/DECISIONS.md`. It shall change `contract/*.js` only where PRD G4 already names the change.
- B-2. The system shall not deploy to production. The one preview deploy (R15) waits until R1 to R14 are built and the local checks pass.
- B-3. The system shall never see, type, print or commit a secret, a password or a session token. Test passwords are generated in memory for one run and never written to a file, a log or the chat.
- B-4. The system shall work on branch `block-7-signin`. WHEN CI is first needed THEN it shall push and open a draft pull request as two separate commands. It shall mark the PR ready only after CI is green, `docs/PREDEPLOY.md` is filled, the screenshots exist and the reviewer agent says PASS. WHEN the PR is merged THEN it shall delete the branch.
- B-5. Every code file shall start with a one-line Job comment (`// Job:` in JS, TS and TSX, `-- Job:` in SQL, `# Job:` in YAML and shell). JSON and JSONC (including `amplify.jsonc`), CSS, `.md`, `next-env.d.ts` and `design/` are exempt.
- B-6. WHEN a `CHECKLIST.md` item is verified THEN the system shall tick its box in the same commit as the evidence, and shall not add, remove or reword items. "First live global. Nova call from the deployed app" is ticked only after a verified live call from the preview deploy.
- B-7. WHEN something surprises the system, breaks, costs money or changes the plan THEN it shall add a dated bullet (Pacific date) to `docs/ARTICLE-NOTES.md` in the same commit.
- B-8. The system shall make at most 10 live model calls in this block, each with Shara's standing OK for this block, each logged in `docs/COSTS.md` as "Block 7 call n of 10". Cap, limit and candidate tests use recorded replies or a stub.
- B-9. Every new guard and every new test file shall be shown failing once on purpose, then restored and shown passing.
- B-10. All user text (talk text, titles, notes, invites, names, citations) is untrusted data: React text only, no `innerHTML` or `dangerouslySetInnerHTML`, no `eval`. Logs hold ids, counts, reason codes and timings only.
- B-11. WHEN a step is built THEN the system shall commit it alone, after lint, tests, build and the Job-line check pass.

## R1. Packages and the advisory
- R1.1. The system shall add `@aws-sdk/credential-providers` at exactly `3.1193.0` to `package.json` and its lockfile, and add no other package. `adapter-nextjs` stays at `1.1.0`.
- R1.2. The system shall record in `docs/PREDEPLOY.md` the `npm audit` result at the start and end of the block: 4 high, all GHSA-q747-mqgr-4gh7 in `better-auth` 1.7.7 pinned by `@aws-amplifygen3/auth-js` 1.0.0; fixed upstream in 1.7.16; no fix available through `auth-js`; the affected code is the phone-number plugin, which this app does not enable, and the auth server is Amplify's managed Better Auth. Status: accepted, recheck at Block 8. No `overrides` entry.

## R2. The sign-in page and the footer (MUST 12, map row "Sign in")
- R2.1. The app shall have a `/signin` page built from the locked mockup's materials: a sticky note holding the form, a stamp button, the shell (wordmark, nav tape, footer tape). No new visual element is introduced.
- R2.2. The form shall have Email and Password fields with labels, and a "Sign in" stamp. A "New here? Make an account" link shall switch the note to sign-up, which adds a Name field (1 to 60 characters) and a "Make my account" stamp, and a link back.
- R2.3. The app shall check the fields on the client (email has an `@`, password at least 8 characters, name 1 to 60) and show each problem in plain words under its field. The backend checks again.
- R2.4. WHEN the backend answers with an error THEN the note shall show a plain sentence, and never the raw code: wrong email or password; an account already uses that email; password too short; too many tries, wait a minute (`over_request_rate_limit`); the app can't reach the server (status 0); anything else: "That didn't work. Try again in a moment."
- R2.5. WHEN sign-in or sign-up succeeds THEN the app shall open Build a talk with the speaker's own data.
- R2.6. The footer "Sign in" shall be a link to `/signin` in the footer's style. WHILE a speaker is signed in THEN the footer shall show "Sign out" in its place, and the demo ribbon shall read "Signed in as <name>" instead of "Demo mode, sample speaker".
- R2.7. WHEN the speaker presses "Sign out" THEN the session ends, the browser client signs out, and the app returns to demo mode on Build a talk.
- R2.8. The browser client shall be created once, with the backend URL and publishable key inlined at build, and with `auth: { sessionStore: 'cookie' }` so server code can read the session on a deployed app (token mode). Only the publishable key reaches the browser.
- R2.9. Password reset and email verification stay at the managed defaults (links last 1 hour). A reset page is not built in this block; `docs/PREDEPLOY.md` point 5 records the default and where it is set.

## R3. Who is signed in, on the server
- R3.1. Server code shall read the signed-in user only through `createServerAuth(...).getUser()` or `getSession()` on the request's cookies, never from a value the browser sends in the body or a header it controls.
- R3.2. WHEN no live session exists THEN server code shall treat the request as demo mode.
- R3.3. WHEN server code acts for a signed-in speaker THEN it shall query the Data API as that speaker, sending the speaker's own JWT, so row-level security in Postgres decides which rows exist. No query for speaker data shall use `service_role`.
- R3.4. The only `service_role` client is the usage guard's (R8). It lives in one server file, is never imported by a client component, and is never built from a `NEXT_PUBLIC_` value.

## R4. Signed-in reads (MUST 12, G7)
- R4.1. WHILE a speaker is signed in THEN every screen (Build, Add, The Memory, Log a gig, Segments, What changed) shall show only that speaker's rows, loaded from Postgres, and never the sample speaker.
- R4.2. WHILE a speaker is signed in THEN no screen shall show the sample speaker's data, even for a moment before the speaker's own data arrives. While it loads, the screen shows a written "Checking your talks..." state.
- R4.3. One server loader shall read the speaker's talks, versions, paragraphs, segments, gigs, segment ratings, sources and outlines and return them as one `ExportFile` (schemaVersion 1, owner `{ id, displayName }` from the user's id and name), validated by `validateExportFile`. The screens, Export (R7) and `/api/pick` (R6) use this loader.
- R4.4. WHEN the loader's result fails the contract THEN the screen shall show a written error state, log only the problem codes and counts, and show no partial data.
- R4.5. WHEN a signed-in speaker has no talks THEN the screens shall show their existing written empty states (for example "No talks yet." with the Add a talk link).

## R5. Signed-in saves (MUST 14, G7)
- R5.1. WHILE a speaker is signed in THEN Add a talk, Save this outline, Log a gig (and gig Edit and Delete, R10) and Add a source shall save to Postgres, after the same confirm dialog as demo mode. The demo line in each dialog ("Demo mode: saves stay in this browser only.") shall read "Saves to your account." when signed in.
- R5.2. Each save shall go through a same-origin server route that checks the origin, the body size and the fields with the contract before anything is written. The server is the authority; the client checks are for speed.
- R5.3. Saving a talk (the talk if new, the version, its paragraphs, its segments with `replacesSegmentId`, and any backfilled gigs and their ratings) shall happen in one database transaction through one new Postgres function that runs with the caller's rights (not `SECURITY DEFINER`), so row-level security applies to every row. Saving a gig with its segment ratings (new or edited, R10) shall do the same through a second such function (Shara, Jan 1: close the orphan-gig gap). WHEN any row fails THEN nothing is saved and the screen says so.
- R5.4. Saving an outline or a source, and deleting a gig (one statement; its ratings cascade), shall use plain Data API writes as the speaker.
- R5.5. Rows saved for a signed-in speaker shall use uuids for every id the database holds. The route shall map the app's text ids (for example `par-<version>-00`) to new uuids, including each segment's `paragraphIds`, before writing. Demo mode keeps its readable ids.
- R5.6. `owner_id` shall never come from the request. The database default `auth.uid()` and the owner-only policies set and check it.
- R5.7. WHEN a save succeeds THEN the screen shall say "Saved to your account." and show the new data on the next screen without a reload. WHEN it fails THEN the screen shall say which save failed in plain words and that nothing was saved.
- R5.8. WHILE signed out THEN every save shall stay in the browser exactly as in Blocks 4 to 6, and shall make no call to the database or to a save route.

## R6. `/api/pick` builds candidates on the server when signed in
- R6.1. WHEN a signed-in speaker builds a talk THEN the browser shall send only the invite, and `/api/pick` shall build the candidates on the server from the speaker's rows (R4.3) with the existing `buildCandidates`, including `onlyTalkId` and carried history.
- R6.2. WHEN a signed-in request also carries candidates THEN the route shall ignore them. The model shall see only the speaker's own live segments.
- R6.3. WHILE signed out THEN `/api/pick` shall keep the Block 5 path (candidates from the browser, checked by `checkPickRequest`).
- R6.4. WHEN the signed-in speaker has no live segments THEN the route shall answer `NONE` with no model call, and the screen shows its existing "Add a talk first" line.

## R7. Export my data (MUST 13)
- R7.1. The footer "Export my data" shall be a real button on every screen. It shall download one JSON file named `calliope-clew-export-<YYYY-MM-DD>.json` (Pacific date).
- R7.2. WHILE signed out THEN the file shall be the sample speaker merged with this browser's additions. WHILE signed in THEN it shall be the loader's `ExportFile` (R4.3). It never contains `usage_counter` rows, the dismissed-nudge list or any auth data beyond the owner's id and display name.
- R7.3. Before the download starts, the file shall pass `validateExportFile` with no errors. WHEN it does not THEN nothing is downloaded and the screen says so.
- R7.4. WHEN the download is blocked or fails THEN the screen shall say so in plain words.
- R7.5. A round-trip test shall export, validate with the contract, import into a fresh demo store with a test-only helper, and compare the count of every list. It runs for demo data, and for signed-in data on the local stack.

## R8. Rate limits and the daily cap (G9 point 4)
- R8.1. A new `server/guard.js` shall replace `server/call-cap.js` on both `/api/split` and `/api/pick`. The in-process counter is removed.
- R8.2. Before every model call, the guard shall check and count, in one atomic database statement, all of these limits, and allow the call only if every one is under its limit:
  - all model calls today (UTC): `DAILY_MODEL_CAP`, read from the environment, default 200;
  - per IP: 20 in the current hour and 60 today;
  - per session: 15 in the current hour. The session is the signed-in user, or in demo mode a random `cc_sid` cookie (HTTP-only, `SameSite=Lax`, `Secure` on https) that the route sets when it is missing.
- R8.3. The counts shall live in the Postgres `usage_counter` table (PRD G4), never in memory. Hour windows are part of the scope key, because the table holds a day. Scope keys for an IP or a session shall be keyed hashes (HMAC-SHA-256 with `USAGE_HASH_KEY`), never the raw IP, user id or cookie value.
- R8.4. The guard shall reach `usage_counter` only through one new Postgres function that no `anon` or `authenticated` caller may run, called by the server-only `service_role` client (R3.4).
- R8.5. WHEN any limit is reached THEN the route shall make no model call and answer the existing `simple` reply with reason `CAP` (daily cap) or `RATE` (an IP or session limit). Build then shows "picked by rating" with the sentence "Today's model allowance is used up, so these were picked by rating. It comes back tomorrow." or "That's a lot of builds in the last hour, so these were picked by rating. Try again in a few minutes." Add a talk falls back to one segment per slide or heading with the matching sentence. No decision is asked of the speaker.
- R8.6. WHEN the guard cannot reach or update `usage_counter` THEN it shall fail closed: no model call, reason `GUARD_DOWN`, and the fallback with the sentence "The model is resting right now, so these were picked by rating."
- R8.7. IF `USAGE_HASH_KEY` is missing on a deployed environment THEN the guard shall fail closed (`GUARD_DOWN`). On the local stack it shall use a fixed development key and log "guard dev key" once.
- R8.8. The route shall log the guard's decision (`allowed`, `CAP`, `RATE`, `GUARD_DOWN`) and which kind of limit tripped (`global`, `ip_hour`, `ip_day`, `session_hour`), separately from the model result, and never a key, a hash or an IP.
- R8.9. The client IP shall come from the header that Amplify hosting sets for the connecting client. The design names it, and the preview deploy (R15) verifies it. A value the client can forge shall not be the only key.

## R9. `USAGE_HASH_KEY` (option b)
- R9.1. The system shall generate a random 32-byte value in memory and pipe it straight into `aws amplifygen3 var set USAGE_HASH_KEY --secret` for the preview environment, so the value is never printed, written to a file, logged or shown in the chat.
- R9.2. The recap shall state the command's shape and its exit code only.

## R10. Gig Edit and Delete (polish)
- R10.1. Each gig stub that the speaker may change shall show "Edit" and "Delete" in the stub's existing link style, with 44px targets.
- R10.2. "Edit" shall open Log a gig filled from that gig and its segment ratings (`/memory/log?gig=<id>`). Save shows the confirm dialog and replaces the gig and its ratings.
- R10.3. "Delete" shall open a confirm dialog ("Delete the gig at <venue> on <date>? Its segment ratings go too."). The gig and its ratings are removed only on the second press. Cancel and Escape change nothing.
- R10.4. In demo mode only gigs this browser added can be edited or deleted. The sample speaker's gigs show a small "sample gig" label and no Edit or Delete.
- R10.5. WHILE signed in THEN Edit and Delete act on the speaker's own rows through the save routes (R5.2), as the speaker.
- R10.6. After an edit or delete, The Memory, the segment back cards and the candidates for the next build shall show the change.

## R11. The demo-store split (the one named refactor)
- R11.1. `lib/demo-store.js` shall be split into files of about 200 lines or fewer with one job each: loading and merging, saving a talk, saving the Memory items (gig, source, dismissed nudge, gig edit and delete), and the clock and ids (the only file that reads the clock or makes ids).
- R11.2. `lib/demo-store.js` shall remain as a file that only re-exports, so no importer changes. Behaviour shall not change, and the existing demo-store tests shall pass unchanged.
- R11.3. No other code is refactored.

## R12. The a11y pass on Build, Add and Segments (polish)
- R12.1. A driver script shall check, on Build, Add and Segments at 390px and 1440px: the tab order follows the reading order; every focused control shows a visible ring of at least 3px; every control is at least 44px; every input and select has a label; native controls (the file input, selects, date inputs) show a ring.
- R12.2. It shall measure the contrast of the dimmed Log a gig rows (opacity blended over the paper colour) and report the ratio. WHEN it is under 4.5:1 THEN the system shall raise the opacity until it passes and say so.
- R12.3. Each failure found shall be fixed with the smallest CSS or markup change, listed in the recap.

## R13. The auth boundary (G9 point 1)
- R13.1. A script shall sign up two new test users on the local stack, A and B, with a password generated in memory for this run. A shall save a talk, an outline, a gig and a source through the app's own save routes.
- R13.2. The script shall check, through the Data API and through the app's routes:
  - A reads 1 talk, 1 outline, 1 gig and 1 source, and B reads 0 of each;
  - a request with no session reads 0 rows;
  - B cannot update or delete A's gig (0 rows changed);
  - B cannot insert a row with A's ids (`WRITE_CONFLICT`);
  - B's signed-in pick uses none of A's segments (run once on the preview with one live call, R15; Shara, Jan 1).
- R13.3. Its output shall be written to a file, because the shell drops output while a password variable is set, and only the file's result lines shall appear in `docs/PREDEPLOY.md`.
- R13.4. The script shall delete its test rows by key, and the system shall delete both test users by email afterwards, pass or fail, and name them in the recap.

## R14. `docs/PREDEPLOY.md` (G9, the 11 points)
- R14.1. The file shall list the 11 points of PRD G9 in order. Each is marked Verified, Failed or N/A, with its evidence: the command, test or file, the commit, the date, and the result line.
- R14.2. Point 5 (password reset expiry) shall cite the managed default and the `amplify.jsonc` `backend.auth` setting, and the preview's `env get` output after R15.
- R14.3. Point 9 (alarms) shall cite `aws budgets describe-notifications-for-budget` output (four alerts) and state that the Bedrock alarm is a STUB.
- R14.4. The advisory from R1.2 and the open items (CSP in Block 8) shall be listed under the table.

## R15. The preview deploy, near the end of the block
- R15.1. WHEN R1 to R14 are built and pass locally THEN the system shall deploy once to the `preview` environment with `aws amplifygen3 deploy`, with the Bedrock integration the app's server role needs for `global.amazon.nova-2-lite-v1:0`, and never to production.
- R15.2. Before deploying, the system shall run `npm run build`, check `aws amplifygen3 app list`, and set `USAGE_HASH_KEY` (R9) on the preview environment.
- R15.3. On the preview, the system shall verify and record:
  - the two-user boundary script (R13) against the preview backend, with its test users deleted afterwards;
  - a signed-in speaker's session reaches server code (R3);
  - the guard writes `usage_counter` as `service_role` from deployed code;
  - the client IP header (R8.9);
  - one live pick from the deployed app that answers `source=model` and verifies. Only then is "First live global. Nova call from the deployed app" ticked.
- R15.4. WHEN a deployed check fails THEN the system shall read the deployment's logs before changing code, and record what it found.
- R15.5. The preview stays up for Block 8 unless Shara says otherwise. The recap names the app, the environment and the URL from the CLI's own output.

## R16. Tests and screenshots (test budget from `docs/current-block.md`)
- R16.1. Tests: the auth boundary (R13); the daily cap tripping and a rate limit tripping (guard tests with a stubbed database, plus one local run against the real table); fail closed; the export round trip (R7.5); signed-in pick candidates come from the server (R6.2, with a recorded reply); gig edit and delete (R10); the save routes refuse a bad field and a cross-site origin; the logs hold no talk, note or invite text. Each new test file shown red once.
- R16.2. Screenshots, JPEG, in `screenshots/block-7/`: the sign-in page and one signed-in screen (Build a talk with the speaker's own outline), each at 390px and 1440px, side by side with the locked mockup screen whose materials they reuse. Each image is opened and its differences listed in the recap.

## R17. Close
- R17.1. The recap shall name the PASS or FAIL of the block, any spike leftovers, and whether the block moves toward the done line.
- R17.2. `CHECKLIST.md` Phase 7 boxes are ticked only with their evidence: demo mode, sign-in, export, rate limits and cap, the 11 points, and "Block 7 PR merged" after the merge.

## Out of scope (stated so nobody builds it)
A production deploy; a CSP header (Block 8); importing demo data on first sign-in (shelved); password reset and email verification pages; social sign-in, magic links, passkeys and two-factor; account deletion; sharing between speakers; any change to the model prompts; npm `overrides`; edits to existing migrations, `design/`, `docs/prd.md` or `docs/DECISIONS.md`.
