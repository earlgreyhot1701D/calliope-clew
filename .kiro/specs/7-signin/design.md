# Block 7 design: Sign-in, export and the safety limits
Implements `requirements.md` (approved Jan 1, with R5.3 and R5.4 amended the same day for Shara's ruling: the gig save is transactional too). Tier: **Full**. New server logic is plain JS with JSDoc so `node --test` imports it with no compile step; routes and screens are TS and TSX. Every code file starts with a one-line `Job:` comment. Facts about Gen 3 come from the Amplify skill references and the AWS pages read Jan 1; each one the build has not yet proved is listed in section 20.

## 1. Decisions made while designing (please read)
1. **Pages render from the session on the server** (Shara's ruling on suggestion 1). Every page becomes dynamic. Section 2 has the trade-off.
2. **A request with no session cookie costs nothing extra.** The server first calls `getSessionCookie` (it only reads the cookie). With no cookie, the page renders the demo from the fixture, with no network call at all, exactly as fast as today's static page plus one server render. Only a request that carries a session cookie calls the backend (`getUser`, then the loader).
3. **One mode, set on the server, read by every client component.** `Shell` (a server component) puts `{ mode: "demo" | "account", ownerName, backend: { url, key } }` into a small client context. Client components ask it before they touch `localStorage` or a save route. In account mode nothing reads or writes the demo store.
4. **The browser gets the backend URL and the publishable key as props from the server,** not inlined at build. The pages are dynamic, so the server reads `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` at request time and passes them to the context. This needs no change to `next.config.ts` (which is not on the allowlist). Both values are safe in a browser; nothing that grants `service_role` is passed.
5. **One server loader for every signed-in read:** the screens, Export and `/api/pick` all call `loadOwnExport(session)`. It queries as the speaker (their JWT through `webTokenProvider`), so row-level security decides the rows.
6. **Saves go through our own routes, then to Postgres as the speaker.** The route checks the origin, the body size and the contract (the server is the authority), maps text ids to uuids, then writes with the speaker's JWT. The talk save and the gig save each call one transactional function (caller's rights). Outline and source are one plain insert; gig delete is one plain delete.
7. **The guard counts every limit in one SQL statement inside one function,** `public.take_model_call`, runnable by `service_role` only. It is the only reason this block adds `@aws-sdk/credential-providers`.
8. **The client IP is not trusted from the leftmost `x-forwarded-for` entry.** The guard takes the entry the hosting layer appended (counted from the right), and the preview deploy proves which position that is (section 10). Until then the code reads a configurable position with a safe default.
9. **Demo keeps its ids and its code.** The demo store is split (R11) but behaves the same; every test from Blocks 4 to 6 keeps passing unchanged.
10. **Signed-in Build opens on the speaker's newest saved outline,** with its invite in the form. A speaker with no outline sees a starter invite (below) and no cards, with the existing "No outline yet" state. The starter invite (`lib/starter-invite.js`) is `{ event: "My next talk", minutes: 20, audience: "My audience", timeOfDay: "Morning", notes: "" }`, checked by `validateInvite` in a test. The sample invite is demo only.

## 2. The trade-off: dynamic pages
| | Static (today) | Dynamic (chosen) |
|---|---|---|
| Signed-in first paint | would show Dana, then swap (breaks R4.2) | the speaker's own data from the first byte |
| Demo first paint | prebuilt HTML from the CDN | one server render from the fixture, no network call (decision 2) |
| Cost | none per view | one compute run per page view on the Basic plan; unverified how close judging traffic comes to the plan's compute allowance (checked on the preview in R15) |
| Latency, signed in | n/a | one `/auth` call plus about 8 Data API reads per page, in parallel; measured on the preview |
| Caching | CDN | none (`no-store`), so a save shows on the next navigation |
| Build | `generateStaticParams` for segments | removed; segment pages render on request |
Rejected: a static shell with a client-side "Checking your talks..." for everyone (judges on the demo path would see a loading state on every page), and middleware that rewrites to a demo copy (two copies of every page).

## 3. File map
```
migrations/<ts>_save_talk_and_gig_functions.sql  save_talk_version(p jsonb), save_gig(p jsonb); caller's rights; granted to authenticated only
migrations/<ts>_take_model_call.sql              take_model_call(p_day, p_scopes, p_limits); granted to service_role only; prunes days older than 2
server/session.js        read the request's speaker: getSessionCookie, then createServerAuth getUser and getSession
server/speaker-client.js a Data API client that sends the speaker's JWT (webTokenProvider)
server/own-data.js       loadOwnExport(session): the speaker's rows as one validated ExportFile
server/id-map.js         map the app's text ids to new uuids (paragraphs, segments, paragraphIds, replaces)
server/save-talk.js      validate a proposal with the contract, map ids, call save_talk_version
server/save-memory.js    save an outline, a source; save_gig for a new or edited gig; delete a gig
server/guard.js          the limits, the scope keys, the fail-closed rule, the reason codes
server/guard-db.js       the one service_role client and the take_model_call call
server/client-ip.js      the client IP from the hosting layer's header
server/hash-key.js       HMAC-SHA-256 scope keys with USAGE_HASH_KEY, or the dev key on the local stack
server/call-cap.js       removed
app/api/save/talk/route.ts, outline/route.ts, gig/route.ts (POST new or edit, DELETE), source/route.ts
app/api/export/route.ts  GET: the signed-in speaker's ExportFile
app/api/pick/route.ts    (edit) server candidates when signed in; guard instead of liveCap
app/api/split/route.ts   (edit) guard instead of liveCap
app/signin/page.tsx      the sign-in page shell
app/*/page.tsx           (edit) dynamic; render demo or account data from the session
components/ModeProvider.tsx   the mode context (client)
components/SignInNote.tsx     the sticky-note form, sign-in and sign-up (client)
components/AccountLinks.tsx   the footer's Sign in / Sign out and the ribbon's "Signed in as" (client)
components/ExportButton.tsx   the footer's Export my data (client)
components/Shell.tsx          (edit) mode, ribbon, footer links
components/Ticket.tsx, MemoryBoard.tsx, LogGig.tsx (edit) Edit, Delete, "sample gig"
components/BuildScreen.tsx, OutlineStamps.tsx, AddTalkScreen.tsx, AddSource.tsx, SavedScreen.tsx, ReturnNudge.tsx (edit) ask the mode before storage or a save
lib/backend-browser.js   the one browser client: createClient(url, key, { auth: { sessionStore: 'cookie' } })
lib/save-client.js       one call per save: demo store, or POST to our route; same result shape
lib/export-file.js       build the demo export, name the file, download it
lib/starter-invite.js    the starter invite for a signed-in speaker with no outline
lib/demo/load.js, save-talk.js, save-memory.js, clock.js   the demo-store split (R11); lib/demo-store.js only re-exports
lib/ui/pick-copy.ts      (edit) the CAP, RATE and GUARD_DOWN sentences
scripts/check-boundary.mjs  the two-user check (R13), output to a file
scripts/drive-signin.mjs    screenshots and the signed-in browser flow (copy of drive-memory.mjs)
scripts/drive-a11y.mjs      the a11y pass (R12)
tests/                   see section 18
docs/PREDEPLOY.md        the 11 points
```

## 4. Sign-in: the browser client, the page, the session on the server (R2, R3)
- **Browser client** (`lib/backend-browser.js`): created once from the context's `{ url, key }` with `auth: { sessionStore: 'cookie' }`. On a deployed app (token mode) the SDK keeps the session in `__Host-<storageKey>.session` on our host, where `createServerAuth` finds it. On the local stack (cookie mode) the backend's own cookie on `localhost` does the same job; `sessionStore` is ignored there, so the same code runs in both.
- **The page** `/signin`: `Shell` with `current={null}`, then the locked mockup's sticky note (`paper note pin`, the same one the invite uses) holding `SignInNote`: Email, Password, and a "Sign in" `stamp`. "New here? Make an account" switches to sign-up (adds Name, stamp "Make my account"); "I have an account" switches back. Client checks (R2.3) run on submit; errors use the existing `.flag` style under each field; one live region announces the result.
- **Calls:** `auth.signIn.email({ email, password })` and `auth.signUp.email({ email, password, name })`. Error map (R2.4): `INVALID_EMAIL_OR_PASSWORD` "That email and password don't match."; `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` "An account already uses that email. Sign in instead."; `PASSWORD_TOO_SHORT` "Use at least 8 characters."; `over_request_rate_limit` "Too many tries. Wait a minute and try again."; `status === 0` "We can't reach the server. Check your connection."; anything else "That didn't work. Try again in a moment." The raw code is never shown or logged.
- **After success:** `router.replace('/')` then `router.refresh()`, so the server renders the speaker's Build.
- **Sign out:** `auth.signOut()`, then `router.replace('/')` and `router.refresh()`.
- **Server** (`server/session.js`): `speakerOf(cookies)` returns `null` when `getSessionCookie` finds nothing; otherwise `createServerAuth({ baseUrl, publishableKey, cookies }).getSession()`, and `null` unless `session.user.id` and `session.access_token` exist. It never reads a user id from a body or a header the browser sets. No proxy file writes cookies back: the browser client renews its own session, and the server only reads (a React Server Component cannot set cookies anyway).

## 5. How screens know the mode (R4.1, R4.2, R5.8)
Each page: `export const dynamic = "force-dynamic"`, `const speaker = await speakerOf(await cookies())`. Demo: today's `loadDemo()` and the same client swap from the demo store. Account: `loadOwnExport(speaker)` then `buildModel(ownExport, inviteFor(ownExport))` on the server (`inviteFor` gives the newest outline's invite, else the starter invite); the client components get `mode="account"` and skip every `localStorage` read (no `loadMerged`, no nudge dismissed list, no pick cache). A loader or contract failure renders `EmptyState kind="error"` with the sentence "We couldn't load your talks. Reload to try again." No partial data.
The nudge in account mode: `eventDate` and `outlineId` come from the database; the dismissed list stays in this browser (a per-browser preference, not speaker data), under a key that includes a hash of the user id so two speakers on one browser don't share it.

## 6. The own-data loader (R4.3)
`loadOwnExport({ user, token })`: one speaker client; eight `select`s in parallel (`talk`, `version`, `paragraph`, `segment`, `gig`, `segment_rating`, `source`, `outline`), each with an explicit column list and `order` by `created_at` then `id`; snake_case columns mapped to the contract's camelCase through `contract/fields.js` (`toSnake`, in reverse); `owner: { id: user.id, displayName: user.name || "Speaker" }`; `schemaVersion: 1`, `exportedAt` now. Then `validateExportFile`; errors return `{ ok: false, codes }` and are logged as codes and counts only. Dates come back as `YYYY-MM-DD` strings and timestamps as ISO strings; the mapper normalizes a timestamp to the contract's `...Z` form. A Data API error returns `{ ok: false, codes: ['LOAD_<table>'] }`.

## 7. Saves (R5)
`lib/save-client.js` gives each screen one function per save with the result shape the screens already use (`{ ok, code }`): in demo mode it calls the demo store; in account mode it POSTs JSON to our route and maps the route's code to the screen's existing sentence. The confirm dialogs change only their last line (R5.1).
Every save route: `checkOrigin`, `readLimited` (same caps as today), `speakerOf` (401 `NOT_SIGNED_IN` without a session), the contract check, then the write as the speaker. The answer is `{ ok: true, ids }` or `{ ok: false, code }`; no row text is echoed and the log line holds the route, the code, counts and ms.
- **Talk** (`/api/save/talk`): the body is today's `saveProposal` input (title, the combined paragraphs, the drafts, the backfilled gigs). The route builds the same rows the demo store builds (shared pure code moves into `lib/demo/save-talk.js` so both use it), validates the merged result against the speaker's export with `validateExportFile`, maps every text id to a uuid (`server/id-map.js`), sets `replacesSegmentId` from the speaker's previous version with `matchVersions`, and calls `rpc('save_talk_version', { p })`.
- **`save_talk_version(p jsonb) returns jsonb`**, `language plpgsql`, `security invoker`, `set search_path = ''`: inserts the talk when `p.talk` is present, then the version, paragraphs, segments, gigs and segment ratings from the JSON arrays with `insert ... select ... from jsonb_to_recordset(...)`, and returns `{ talkId, versionId }`. It runs in the request's one transaction, so any failed row (a check, a foreign key, a policy) rolls back everything. `owner_id` is never in the JSON; the column default `auth.uid()` fills it and the insert policies check it.
- **Gig** (`/api/save/gig` POST): a new gig, or an edit when `id` is given. The route checks the gig and its ratings with the contract against the speaker's export (the talk, the version and that every segment belongs to the gig's talk; `outlineId` must be one of the speaker's outlines), then calls `rpc('save_gig', { p })`: insert or update the gig, delete its existing ratings, insert the new ones, all in one transaction; returns the gig id. An edit of a gig that is not the speaker's updates 0 rows, and the function raises `GIG_NOT_FOUND`, which rolls back.
- **Gig delete** (`/api/save/gig` DELETE with `{ id }`): one `delete ... eq('id', id)` as the speaker, with `.select('id')`; 0 rows is `GIG_NOT_FOUND`. Ratings cascade.
- **Outline** and **source**: one `insert(...).select('id')` each, after the contract check (an outline's picks must name the speaker's own segments; a source's segment must be the speaker's).
- **Grants:** both functions `revoke execute ... from public, anon` and `grant execute ... to authenticated`. They add no table privilege; the tables' existing grants and owner-only policies apply because the functions run with the caller's rights.
- **After a save** the screen calls `router.refresh()`; the server renders the new data (R5.7).

## 8. `/api/pick` when signed in (R6)
The route reads the session first. Signed in: the body may be `{ invite }` or `{ invite, candidates }`; only `invite` is read (checked with `validateInvite` and the Block 5 caps), the candidates are built from `loadOwnExport` with `buildCandidates(data, { onlyTalkId })`, and `NONE` or `UNKNOWN_ONLY_TALK` answers with no model call. Signed out: exactly the Block 5 path. The browser's `pick-client.js` sends only the invite in account mode. The pick cache stays demo only (it lives in `localStorage`).

## 9. Export (R7)
`ExportButton` in the footer (a `button` in the footer tape style). Demo: `mergeAdditions(fixture, loadAdditions(localStorage).additions)` with `exportedAt` now. Account: `GET /api/export` (same origin, session, `no-store`) returns the loader's file. Either way the browser runs `validateExportFile` before it makes the `Blob` and the download link named `calliope-clew-export-<todayIso()>.json`; on any error nothing downloads and a tag says "We couldn't build the export file, so nothing was downloaded." A blocked download says "Your browser blocked the download." The file never holds `usage_counter`, the dismissed list or auth data beyond `owner`.
Round trip (R7.5): a test helper turns an `ExportFile` back into demo additions (the rows that are not in the fixture) and loads them into a fresh fake storage; the test compares every list's count between the export and `loadMerged` of that storage. The signed-in round trip runs in `check-boundary.mjs` against the local stack (it exports A's data through `/api/export` and checks the counts against what A saved).

## 10. The guard (R8, R9)
- **Scopes and limits per model call** (`server/guard.js`): `global` with `DAILY_MODEL_CAP` (env, default 200; a non-integer or a value under 1 falls back to 200 and logs `guard cap default`); `ip:<k>:d` 60; `ip:<k>:h<HH>` 20; `ses:<k>:h<HH>` 15. `<k>` is the first 32 hex characters of `HMAC-SHA-256(key, "ip:" + ip)` or `(key, "ses:" + id)`; `HH` is the UTC hour; the day is the UTC date. Scope strings stay under 128 characters.
- **The session:** signed in, the user id. Demo: the `cc_sid` cookie (16 random bytes, base64url), set by the route on its response when missing (`HttpOnly; SameSite=Lax; Path=/api; Max-Age=86400`, `Secure` when the request is https). A missing or malformed cookie gets a new one; clearing cookies only resets the per-session count, and the IP limits still hold.
- **The client IP** (`server/client-ip.js`): `x-forwarded-for` split on commas, trimmed, and the entry at `CLIENT_IP_FROM_RIGHT` (env, default 1 = the last entry, the one the nearest proxy appended). An empty or missing header becomes `unknown`, which still counts under one shared key. The preview deploy checks it by sending a request with a forged leftmost entry and logging only the entry count and whether the chosen entry equals the forged one (never an IP); if the platform appends more than one hop, the position is set with `var set` and recorded.
- **The function** `take_model_call(p_day date, p_scopes text[], p_limits int[]) returns int`, `language plpgsql`, `security invoker`, `set search_path = ''`: inserts any missing `(p_day, scope)` rows with count 0 (`on conflict do nothing`), locks the rows `for update` in scope order (so two requests cannot deadlock), returns the 1-based index of the first scope at or over its limit, or else adds 1 to every row and returns 0. It also deletes rows older than `p_day - 2` (the primary key starts with `day`, so this is an index range). Grants: `revoke execute ... from public, anon, authenticated`; `grant execute ... to service_role`. The table keeps no grant and no policy.
- **The client** (`server/guard-db.js`): `createClient(AMPLIFY_BACKEND_URL, { awsCredentialsProvider: fromNodeProviderChain() })`, created on first use, never at import (so the build and CI need no AWS credentials), and imported only by `server/guard.js`. On the local stack the SDK signs with placeholder credentials and never calls the provider.
- **Results:** 0 is `allowed`; 1 `CAP` (kind `global`); 2 `RATE` (`ip_day`); 3 `RATE` (`ip_hour`); 4 `RATE` (`session_hour`). Any thrown error, an `error` from the client, or a missing `USAGE_HASH_KEY` when `AMPLIFY_ENVIRONMENT_NAME` is set is `GUARD_DOWN`. A call that the guard refuses is not counted.
- **Key** (`server/hash-key.js`): `USAGE_HASH_KEY` when set; on the local stack (no `AMPLIFY_ENVIRONMENT_NAME`) the fixed string `local-dev-only`, with one log line `guard dev key`. R9's command, run once before the preview deploy, with nothing printed: `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))" | aws amplifygen3 var set USAGE_HASH_KEY --secret --env preview`.
- **Logs:** `pick guard=allowed|CAP|RATE|GUARD_DOWN kind=<kind>` as its own line, then the model result line as today.
- **Screens** (`lib/ui/pick-copy.ts`): `CAP` "Today's model allowance is used up, so these were picked by rating. It comes back tomorrow."; `RATE` "That's a lot of builds in the last hour, so these were picked by rating. Try again in a few minutes."; `GUARD_DOWN` "The model is resting right now, so these were picked by rating." Add a talk uses the same three with "split by slide and heading" in place of "picked by rating".

## 11. Migrations (new files only)
Two files made with `aws amplifygen3 local migration create`, applied by `local run` in the background, checked as in Blocks 4 and 6: `migration list` none pending; `pg_proc` shows each function with `prosecdef = false`; `has_function_privilege` for `anon`, `authenticated` and `service_role` matches section 7 and 10; `local db lint` shows only the known `usage_counter` warning (or names anything new, which is fixed before the commit).

## 12. Gig Edit and Delete (R10)
`Ticket` takes an optional `actions` prop. `MemoryBoard` passes, per gig: account mode, Edit and Delete for every gig; demo mode, Edit and Delete only when the gig id is in this browser's additions, else the label "sample gig" in the stub's small text. Edit links to `/memory/log?gig=<id>`; `LogGig` fills the form from the gig and its ratings (`lib/gig-form.js` gains `formFromGig`) and saves through `save-client` as an edit. Delete opens `ConfirmDialog` ("Delete the gig at <venue> on <date>? Its segment ratings go too."; confirm "Delete"). Demo: `updateGig` and `deleteGig` in `lib/demo/save-memory.js` refuse a sample id (`SAMPLE_GIG`). After either, the board, back cards and the next build's candidates read the changed data.

## 13. The demo-store split (R11)
| File | Job | From today's `lib/demo-store.js` |
|---|---|---|
| `lib/demo/clock.js` | the clock and ids | `randomHex`, `newId`, `stamp`, `todayIso` |
| `lib/demo/load.js` | the key, load, merge, validate | `STORE_KEY`, `emptyAdditions`, `hasAdditions`, `loadAdditions`, `mergeAdditions`, `loadMerged`, `errorsOf`, `commit`, `clearAdditions` |
| `lib/demo/save-talk.js` | a talk and its rows | `versionFor`, `saveProposal`, the row builder the route shares |
| `lib/demo/save-memory.js` | the Memory items | `saveOutline`, `saveGig`, `updateGig`, `deleteGig`, `saveSource`, `dismissNudge` |
`lib/demo-store.js` becomes `export * from` the four files, with its own Job line. The move is shown by `git diff --stat` and the unchanged `tests/demo-store.test.mjs` passing before any new function is added.

## 14. The a11y pass (R12)
`scripts/drive-a11y.mjs` (the `mem-tab` checks from Block 6, generalized): for `/`, `/add` and `/segments/seg-001`, at 390 and 1440, Tab through `main` 60 times and record label, outline style and width, and size; check reading order against a list per page (Build: the invite fields, Build it, then each card's controls in card order; Add: title, the file input, the paste box, Propose; Segments: the segment select, Front, Back, the pager); every focused control has a solid outline of 3px or more; every control at least 44px; every `input`, `select` and `textarea` has a label. Contrast: on `/memory/log`, the dimmed row's text colour blended at its computed opacity over the paper colour under it, WCAG ratio printed; under 4.5 raises the opacity in `app/globals.css`.

## 15. The two-user check (R13)
`scripts/check-boundary.mjs` runs against the local stack with `local run` in the background. It generates a password in memory (`crypto.randomBytes`), never prints it, and writes every result line to `node_modules/.cache/calliope-boundary.txt`. For A and B: sign up through `/auth/sign-up/email`, sign in through `/auth/sign-in/email`, and keep the backend's session cookie (local cookie mode) to send to our app on `localhost:3000`. A saves a talk, an outline, a gig and a source through our save routes. Then: A's `/api/export` has 1 talk, 1 outline, 1 gig, 1 source; B's has 0 of each; the same counts through the Data API as each user; no session reads 0; B's `DELETE /api/save/gig` of A's gig answers `GIG_NOT_FOUND` and A still has it; B's direct Data API insert into `gig` naming A's talk id answers `WRITE_CONFLICT`; B's signed-in pick is not run locally (Shara, Jan 1: no test switch in production code); it runs once on the preview with one live call (section 17). It deletes A's rows by key, and the system then deletes both users with `aws amplifygen3 local backend user delete --email <email> --yes`. The preview runs the Data API half with its own two users (section 17).

## 16. `docs/PREDEPLOY.md` (R14)
A table of the 11 G9 points: # | item | status | evidence (command or test, commit, date, result line). Under it: the better-auth advisory (R1.2) with the `npm audit` numbers at the start and end of the block, and the open items (CSP in Block 8, the Bedrock alarm STUB).

## 17. The preview deploy (R15), once R1 to R14 pass locally
1. `npm run build`; `aws amplifygen3 app list` (run `aws login` if credentials have expired; Shara clicks once).
2. `aws amplifygen3 deploy` (preview by default). It creates the app `calliope-clew` and its backend on the first run; the backend's first database can keep the deployment `Queued` for up to an hour, so it starts as soon as the local checks pass.
3. `aws amplifygen3 integration connect bedrock --name nova --app calliope-clew --env preview --arn arn:aws:bedrock:us-east-1:<account>:inference-profile/global.amazon.nova-2-lite-v1:0`, with `<account>` from `app get`. Preview only. The ARN pins the one profile the app uses; the profile's access covers the models it routes to.
4. R9's `var set` for `USAGE_HASH_KEY`, then `aws amplifygen3 deploy` again so the integration and the secret take effect.
5. Checks, each recorded in `docs/PREDEPLOY.md`: the two-user Data API check with two preview test users (deleted after, named in the recap), plus B's signed-in pick once, a live call, checking that none of A's segment ids reach the model; a signed-in Build in headless Edge (`drive-signin.mjs --url <Visit URL>`) that shows the speaker's own outline, proving the session reached the server; the guard's `usage_counter` write (the route's `guard=allowed` log line, read with `aws amplifygen3 logs get`); the client IP probe (section 10); one live pick from the deployed app with `source=model` and a verified reply, logged in `docs/COSTS.md`. Only then is "First live global. Nova call from the deployed app" ticked.
6. A failed check means reading the deployment's logs before changing code (skill rule 7).
The preview stays up for Block 8. Its URL is public, so anyone with the link can call `/api/pick`; the guard's limits keep the cost bounded there. Shara chose to leave it open (Jan 1); `docs/PREDEPLOY.md` says so. IF the integration refuses `--arn` with the `global.` profile THEN the system stops and asks before connecting without `--arn`.

## 18. Tests (budget from `docs/current-block.md`), each new file shown red once
| File | Guards | Red run |
|---|---|---|
| `tests/guard.test.mjs` | each limit trips at its number (stubbed `take_model_call`); the index-to-reason map; a refused call is not counted; `GUARD_DOWN` on a thrown error, an `error`, and a missing key when deployed; scope keys hold no raw IP or id and stay under 128 | map index 4 to `allowed` |
| `tests/client-ip.test.mjs` | the entry from the right; a forged leftmost entry is ignored; empty and missing headers | take the leftmost |
| `tests/save-routes.test.mjs` | each route refuses a cross-site origin, an oversized body, no session, and a contract error before any write (stubbed writer); the talk route maps every text id to a uuid and keeps `paragraphIds` in order; the gig route refuses a segment of another talk and an outline that is not the speaker's | skip the contract check |
| `tests/pick-server.test.mjs` | signed in, the candidates the browser sent are ignored and the model sees only the loader's live segments (recorded reply, stubbed loader); signed out, the Block 5 path | use the body's candidates |
| `tests/export.test.mjs` | the demo round trip, every count; a file that fails the contract downloads nothing; no `usage_counter`, dismissed list or auth data | drop `sources` from the export |
| `tests/own-data.test.mjs` | the loader maps snake_case rows to a valid `ExportFile` (recorded rows); a Data API error becomes `LOAD_<table>`; a contract failure gives no data | skip one table's mapping |
| `tests/gig-edit.test.mjs` | demo edit replaces the gig and its ratings in one write; delete removes both; a sample gig is refused; `formFromGig` fills the form | allow a sample id |
| `tests/logs.test.mjs` | the route log lines (pick, split, save, guard) hold no talk text, note, invite text, email or IP, across the ugly cases | log the invite event |
| `tests/sql-columns.test.mjs` (edit) | the three functions exist, none is `security definer`, and their grants are as sections 7 and 10 | grant one to `anon` |
| `tests/demo-store.test.mjs`, `tests/render.test.mjs` (edit) | unchanged demo behaviour; the sign-in page and the account footer render | none new |
Local-stack evidence that CI cannot run (Docker): `check-boundary.mjs`, a local guard run that trips `RATE` at 16 calls in one session with the model stubbed, and the signed-in round trip; their result lines go into `docs/PREDEPLOY.md`.
Screenshots (R16.2): `scripts/drive-signin.mjs` shoots the sign-in page (sign in and make an account) and the signed-in Build with the speaker's own outline, at 390 and 1440, each paired with the locked mockup's `#build` (the sticky note and stamp it reuses). The signed-in shots use a local test user and are taken before it is deleted.

## 19. Build order (tasks.md will follow this)
1. The package (R1), the demo-store split with the old tests green (R11), the two migrations and their local proof (section 11), `sql-columns` updates.
2. The guard, its database function client, the client IP, the hash key, and both routes on the guard; `guard`, `client-ip` and `logs` tests; a local `RATE` and `CAP` trip.
3. Sign-in: the browser client, `ModeProvider`, `SignInNote`, the footer and ribbon, `server/session.js`; the sign-in page.
4. The loader and dynamic pages in account mode (R4); `own-data` tests.
5. The save routes and `save-client` (R5); `save-routes` tests; the account-mode dialogs.
6. `/api/pick` server candidates (R6); `pick-server` tests.
7. Export (R7); `export` tests.
8. Gig Edit and Delete (R10); `gig-edit` tests.
9. The two-user check (R13) and the local evidence; `docs/PREDEPLOY.md` (R14) filled for everything local.
10. The a11y pass (R12).
11. Push, draft PR, CI. Then the preview deploy and its checks (R15), screenshots (R16), `PREDEPLOY.md` completed, reviewer agent, checklist ticks, notes, PR ready.
Steps 10 and then the Edit half of step 8 are the first to drop if time runs short (Shara, Jan 1). No security item drops.

## 20. Unverified until built
- `createServerAuth(...).getSession()` in server code returns `access_token` (the types show it on the session; the server path is not yet run).
- `service_role` has `execute` on a function granted to it, and the function can write `usage_counter` with no table grant (S2 showed the client writes the table directly on the local stack; the function path is new). Deployed: the `scoped` role's `amplifygen3:Connect` grants `service_role` from our route (the skill says yes; R15 proves it).
- The cookie session reaching our server on the deployed app (token mode) and on the local stack (cookie mode, backend on port 3001, app on 3000: cookies are per host, not per port).
- Which `x-forwarded-for` position holds the client on Amplify hosting.
- The Bedrock integration with `--arn` of a global inference profile from the app's role (the skill covers system-defined profiles; a `global.` one is not named).
- Page latency and compute use of dynamic pages on the Basic plan.
