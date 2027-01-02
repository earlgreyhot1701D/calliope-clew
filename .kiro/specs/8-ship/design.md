# Block 8 design: First-run fixes and ship
Implements `requirements.md` (approved Jan 2, with Shara's additions: the keep-alive clean test runs on production, and the production reality check counts console CSP violations). Tier: **Full**. New logic is plain JS with JSDoc so `node --test` imports it with no compile step; screens are TSX. Every code file starts with a one-line `Job:` comment. Facts not yet proved by a run are listed in section 15.

## 1. Decisions made while designing (please read)
1. **The sample draft is embedded, not read from disk at request time.** `lib/sample-draft.js` exports the text of `demo/small-pilots-draft.md` as a string, and a test fails if the two ever differ by a byte. A runtime `fs` read of `demo/` might not be packaged into Amplify's compute bundle (unverified), and a `public/` copy would be a network fetch, which R7.3 rules out. `demo/` itself is not on the allowlist and stays as it is.
2. **Start here renders on the server and hides after mount** when this browser dismissed it. A first visit (every judge) sees it at once with no layout shift. A returning speaker who dismissed it may see it for one frame. The other way round, hidden until mount, would shift Build's layout for every first visit.
3. **The guard moves into the signed-in pick path through one callback.** `accountPickInput` gains a `guard` argument. It runs after the shape and session checks and before `load`, so the route keeps one shape for both modes and `server/pick-server.js` stays the only place that builds signed-in candidates.
4. **The CSP value is built by a pure function** in `lib/csp.js`, which `next.config.ts` calls from `headers()`. The test checks the function and that `next.config.ts` uses it; `next.config.ts` changes only by that import and the `headers()` entry.
5. **The three drivers gain a `--url=<preview>` mode** instead of three new drivers. With `--url`, a driver starts no local server and opens the given https address. `drive-memory` already fakes `/api/pick`. `drive-signin` gains `--csp`, which fakes `/api/pick` too and skips the forged-IP picks, so the CSP pass on the preview costs **no live call**.
6. **Every driver counts CSP violations** with a `securitypolicyviolation` listener added through `Page.addScriptToEvaluateOnNewDocument` (the listener is injected by the browser's debugger, so the CSP does not block it). A run fails if any page reports one.
7. **The keep-alive reads through the guard's own server-only client.** `server/guard-db.js` gains `readOneCounter()`, so `service_role` stays in one file (R3.4 of Block 7). The route returns only `{ ok }`.
8. **The visible tally label is `aria-hidden`** and the existing hidden "n of 5" stays, so a screen reader hears it once and the tally art does not change.

## 2. File map
```
.amplifyignore                      # Job line, design/, screenshots/
next.config.ts                      (edit) headers(): the CSP from lib/csp.js; agentRules and agentUpgrade kept
lib/csp.js                          build the CSP string from the backend URL (or none)
lib/sample-draft.js                 SAMPLE_DRAFT (the text of demo/small-pilots-draft.md) and SAMPLE_TITLE "Small Pilots, Big Wins"
lib/start-here.js                   the Start here rule: show unless dismissed; ?start=1 reopens; storage that refuses shows it
components/StartHere.tsx            the note from start.html (client)
components/BuildScreen.tsx          (edit) StartHere first in main; the sample-outline line in demo mode
components/Shell.tsx                (edit) footer "How it works" link; the owner name in its own span for the phone ribbon
components/AddRail.tsx              (edit) the "Try the sample draft" control on the paste card
components/AddTalkScreen.tsx        (edit) its handler: fill title and draft, no request
components/Tally.tsx                (edit) the visible "n of 5" label
app/globals.css                     (edit) .start rules copied from start.html; .tally-label; the phone ribbon name
server/pick-server.js               (edit) the guard callback before load
app/api/pick/route.ts               (edit) signed in: guard inside accountPickInput; demo: unchanged
server/guard-db.js                  (edit) readOneCounter()
app/api/health/route.ts             GET: one read, { ok } only
.github/workflows/keep-alive.yml    schedule and on demand, curl --fail /api/health
scripts/drive-memory.mjs, drive-a11y.mjs, drive-signin.mjs   (edit) --url mode and the CSP listener; drive-signin --csp and the cold sign-up
scripts/drive-ship.mjs              the judge path on production (a copy of drive-signin's remote head)
tests/start-here.test.mjs, sample-draft.test.mjs, csp.test.mjs
tests/pick-server.test.mjs, render.test.mjs   (edit) guard before read; tally label, Start here and the footer link render
README.md, docs/PREDEPLOY.md, CHECKLIST.md, docs/COSTS.md, KIRO-NOTES.md, docs/ARTICLE-NOTES.md
```

## 3. `.amplifyignore` and the proof (R1)
```
# Job: Keep what the app never reads out of deploy uploads (a full-repo upload failed at 83.5 MB, Block 7).
design/
screenshots/
```
The proof is `aws amplifygen3 deploy --env preview` from the repo root, with its output saved to a file. It passes on "Files uploaded", a succeeded deployment, and `/` answering 200. The Job-line check treats `.amplifyignore` like a shell file (`# Job:`); if the script does not look at it, it is added to the script's list.

## 4. The phone IP test (R2)
1. Right after the R1 deploy succeeds, I make one demo build on the preview from this machine (live call 1).
2. My reply then says, in one line: **"Now: on your phone, Wi-Fi off, open <preview URL>, tap Build it once, and tell me when the cards show."** I stop there.
3. After you answer, I read `usage_counter` on the preview with every key masked (as in Block 7), and the runtime log's `guard=` lines.
4. **Pass:** two `ip:<hash>:d` rows with 1 each. **Fail:** one row with 2. In that case I add a temporary log line with the `x-forwarded-for` entry count only, redeploy, ask for one more tap, set `CLIENT_IP_FROM_RIGHT` from the count with `var set --env preview`, and remove the log line before production.
Your tap is live call 2.

## 5. The rollback rehearsal (R3)
After the step 4 fixes deploy to the preview (deployment B, after the R1 deployment A):
1. `aws amplifygen3 rollback --env preview`.
2. `env get --env preview` shows A active; `/` answers 200; the page lacks the Start here note, which proves it is A's build.
3. `aws amplifygen3 deploy --env preview` again (deployment C) shows the note.
Both ids go in PREDEPLOY point 10, with the line that a rollback leaves the database as it is.

## 6. Guard before the signed-in read (R4)
`accountPickInput({ method, headers, rawBody, speaker, guard, load })`: the method, origin, type, size, JSON and `invite` shape checks, then the session check, then `const decision = await guard()`. IF `!decision.ok` THEN it returns `{ ok: false, guarded: decision }` without calling `load`. Otherwise it loads and builds the candidates as today. The route passes `guard: () => guardCall(request, "pick", { speakerId: speaker.id })` and answers `simple(decision.reason)` for a guarded result. The demo path keeps `checkPickRequest` then `guardCall`.
Test: a stub guard that refuses, and a stub `load` that counts its calls; the count is 0 and the answer carries the guard's reason. A stub guard that allows gives one `load` call.

## 7. The CSP (R5)
`lib/csp.js` `cspHeader(backendUrl)`:
```
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'[ <origin of backendUrl>];
frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'
```
- The backend part is the URL's origin only (`new URL(url).origin`). A missing or unparseable URL gives `'self'` alone.
- `next.config.ts` adds `async headers() { return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: cspHeader(process.env.AMPLIFY_BACKEND_URL) }] }] }`. The value is fixed when the app builds. Amplify sets `AMPLIFY_BACKEND_URL` for the build (skill, backend-page-with-login step 4), and `local run` sets the local one.
- **Check on the preview:** one request that prints only the `content-security-policy` header. Then `drive-memory --url=<preview>`, `drive-a11y --url=<preview>` and `drive-signin --url=<preview> --csp`, each with 0 violations.
- Test: `cspHeader` with and without a URL (a path in the URL is dropped), each directive present, and `next.config.ts` calls `cspHeader(process.env.AMPLIFY_BACKEND_URL)`.

## 8. better-auth and the cold sign-up (R6)
`npm audit --json` counts and `npm view @aws-amplifygen3/auth-js version`, recorded in PREDEPLOY Notes. The cold sign-up is a new `drive-signin` scenario, `cold-signup`:
- It opens `/signin` on a fresh profile, presses "New here? Make an account", and fills Name, Email (`check-cold-<time>@example.com`) and a password made in memory.
- It presses "Make my account" and waits for "Signed in as Cold Check".
- It fails on "Check your email" or a timeout.
- It deletes the user with `backend user delete --env preview` afterwards (the system runs that command).

## 9. The first-run fixes (R7)
**Start here** (`components/StartHere.tsx`, `lib/start-here.js`). Markup copied from `start.html`:
```
<div class="paper note pin start" role="region" aria-label="Start here">
  <button class="x" aria-label="Dismiss Start here">✕</button>
  <h2>Start here</h2>
  <ol><li><a href="/add">Add a talk.</a> Drop a deck or paste a draft. Your stories stay word for word.</li>
      <li><a href="/">Build a talk.</a> Fill in the invite. Calliope picks from your own stories and flags the gaps.</li>
      <li><a href="/memory/log">Log how it went.</a> Rate each story, so the next build gets smarter.</li></ol>
  <small>You're looking at Dana, a sample speaker. Try anything. What you save stays in this browser.</small>  (demo mode only)
</div>
```
- **The rule** (`lib/start-here.js`): `startShown(storage, search)` is true when `search` has `start=1` or the key `calliope-clew-start-dismissed` is not `"1"`; a storage that throws counts as shown. `dismissStart(storage)` writes `"1"` and returns false when the browser refuses. `reopenStart(storage)` removes the key.
- **Reopening:** on mount, with `?start=1`, the note calls `reopenStart` and removes `start` from the address with `history.replaceState`. The X calls `dismissStart`, hides the note, and moves focus to the invite's first field.
- **Placement:** first in Build's `main`, after the hidden `h1`.
- **CSS:** the `.start` rules are copied from `start.html` (max width 760, centred, a rotation of -0.8 degrees, the X at top right at 44px, step links in Caveat red, the small line in Kalam). On phones it is full width, per the mock.
- **Footer:** `Shell` adds `<a href="/?start=1">How it works</a>` between Export my data and Sign in or Sign out.

**Try the sample draft.** `AddRail` adds a `button.linkish` "Try the sample draft" under the paste box, with the same label as the mock's links. `AddTalkScreen` handles it: `setTitle(SAMPLE_TITLE)`, `setDraftText(SAMPLE_DRAFT)`, which runs the same parse as pasting, a live-region line "Sample draft loaded: Small Pilots, Big Wins.", and focus on the Propose button. No request.

**Tally label.** `Tally` returns `<span className="tally tN"><span className="sr">N of 5</span></span><span className="tally-label" aria-hidden="true">N of 5</span>`. The `.tally-label` CSS is `font:600 14px system-ui; color:#5b4a35; margin-left:4px; vertical-align:middle`, the same size as the stub's small line. "New" stays as it is.

**Phone ribbon and the sample line.**
- **Ribbon:** `Shell` puts the owner name in `<span className="ribbon-name">`. Under 980px, today's rule (`#demo{font-size:0}`, `#demo:before{content:'Demo mode, sample speaker'}`) stays, and one added rule `#demo .ribbon-name{display:block;font:700 16px Caveat}` shows the name under it. Account mode is unaffected (it has its own ribbon).
- **Sample line:** `BuildScreen`, in demo mode, while `shown.source === "saved"`, draws `<div className="tag" role="status">Sample outline for Dana. Press Build it to make your own.</div>` under the "Your outline" tape. It goes away with the first build, because the source changes.

## 10. Production (R8)
In order, each command's output saved to a file and only its result lines quoted:
1. `npm run build`; `aws amplifygen3 app list`.
2. `aws amplifygen3 integration connect bedrock --name nova --app calliope-clew --env production` (the integration already pins the `global.` profile's ARN; the skill's `connect` adds an environment to an existing integration). IF it refuses THEN stop and ask.
3. `node -e "<32 random bytes, base64url>" | aws amplifygen3 var set USAGE_HASH_KEY --secret --env production`, then `var list --env production` shows `******`.
4. **The production deploy:** `aws amplifygen3 deploy -e production`. My reply says when it runs, and that Shara's approval of this plan is the go-ahead.
5. **Checks:**
   - `/` answers 200 and `app get` shows the backend READY;
   - `env get -e production` shows the applied auth config;
   - `db lint --env production --fail-on error` shows only the known warning;
   - `describe-notifications-for-budget` on `CalliopeClew-monthly` still shows the four alerts;
   - one live demo build on production (live call 3), then `logs get -e production` shows `pick guard=allowed`, and the masked `usage_counter` read shows the global scope at 1.
6. `git tag -a v1.0-judging -m "Production deploy <deployment id>" <commit>` and `git push origin v1.0-judging`. The tag is on the branch commit deployed; the merge commit comes later.

## 11. Keep-alive (R9)
- **Route:** `app/api/health/route.ts`: `GET` only, `dynamic = "force-dynamic"`, `Cache-Control: no-store`. `await readOneCounter()` does `admin().from('usage_counter').select('day').limit(1)`. It answers 200 `{ ok: true }` on success, or 503 `{ ok: false }` on an error or a throw, and logs `health result=ok|down ms=<n>`. No origin check: it is a public read-only probe that returns nothing.
- **Clean test, on production** (Shara's ruling):
  1. Confirm that nothing has run against production for at least 15 minutes (the last request time in `logs get -e production`).
  2. Read `LastUsedAt` with `app get --output json`.
  3. Send one `GET /api/health`.
  4. Read `LastUsedAt` at 10, 20 and 30 minutes.
  It passes when it moves to within a few minutes of the ping, with no other request in the log between. It is recorded with the lag caveat from S5.
- **Action:** `.github/workflows/keep-alive.yml`:
```
# Job: Keep the production backend awake: one real database read every 3 days, failing loudly if it does not answer.
name: keep-alive
on:
  schedule: [{ cron: "17 15 */3 * *" }]
  workflow_dispatch: {}
permissions: {}
jobs:
  ping:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - run: curl --fail --silent --show-error --max-time 30 https://<production host>/api/health
```
  - The production host is the public `Visit:` URL, not a secret.
  - A failed run emails the repo owner; the fix is `aws amplifygen3 backend resume --app calliope-clew`, written in the README's limitations.
  - One `gh workflow run keep-alive.yml` after the merge, with the green run's id recorded. A scheduled workflow only runs from the default branch, so the Action goes live on merge.

## 12. README (R10)
Sections in the order of R10.1. Measured cost comes from `docs/COSTS.md`: the per-call range of deployed picks (Block 7: $0.000259 to $0.000513 at the ledger price), the ledger total to date, and the daily cap of 200 (at most about $0.10 a day at measured sizes). Plus the Basic plan at $0 so far, with the date of the Cost Explorer check. The judge path is copied from PRD G0, steps 1 to 7, with the production URL. Limitations as in R10.1, plus the keep-alive resume step. License: MIT, with a `LICENSE` file only if Shara wants one (it is not on the allowlist; the README states the license).

## 13. The cold-browser reality check (R13)
`scripts/drive-ship.mjs --url=<production>`, a fresh Edge profile:
1. Start here shows; X hides it; a reload keeps it hidden; How it works brings it back.
2. The sample outline line shows; **Build it** live (call 4) gives cards with why lines and a pencil sum; Copy as script shows its note (the clipboard may be refused headless; the note's text is checked either way).
3. An edited invite builds again with the reply faked.
4. The Memory shows 7 stubs, each with an "n of 5" label.
5. `/segments/seg-001` Back shows its gigs and sources.
6. Add: Try the sample draft fills the box (0 requests); Propose segments live (call 5) gives segments.
7. Export my data downloads `calliope-clew-export-<date>.json`, and the file passes the contract.
Throughout: 0 CSP violations, no page error. Screenshot pairs with `pairs()`:
- `start` against `start.html` at 390 and 1440;
- `build` against the locked mockup `#build`, and `add` against `add.html`, each at 390 and 1440;
- single production shots of The Memory and the segment.
Each is opened, with its differences from the mock listed, including the phone ribbon's "Dana Okafor".
**Live calls, at most 8:** phone test 2 (this machine, then Shara), production smoke 1, reality check 2. That leaves 3 for one R2 retry (2) and one reality-check retry (1). The CSP pass on the preview uses none (decision 5).

## 14. Build order (tasks.md will follow this)
1. `.amplifyignore`; preview deploy from the repo (deployment A); the phone IP test. **Stop for Shara's tap.**
2. Guard before read, `lib/csp.js` with `next.config.ts`, the tests.
3. The four first-run fixes and their tests.
4. Driver `--url` and the CSP listener; `drive-signin --csp` and `cold-signup`.
5. Push, draft PR, CI. Preview deploy (B); the CSP pass with all three drivers; the cold sign-up; the better-auth recheck; the rollback rehearsal (A, then C).
6. Production (section 10) and the tag.
7. `/api/health` is built in step 2's commit group so it ships with production; the clean test on production; the Action merged, then run by hand.
8. README and PREDEPLOY complete; the reality check with screenshots; checklist ticks; notes; reviewer; PR ready.

## 15. Unverified until built
- `.amplifyignore` alone makes the upload finish.
- Which `x-forwarded-for` position holds a phone's address on mobile data.
- Whether Next 16 on Amplify needs any source the CSP above blocks (for example a `blob:` worker or an inline event handler); the preview drivers show it.
- `integration connect` adding production to the existing `nova` integration with no new `--arn`.
- Whether the health read moves `LastUsedAt` (S5 left it unproven).
- Whether `history.replaceState` and the one-frame hide of a dismissed note look clean on a slow phone.
