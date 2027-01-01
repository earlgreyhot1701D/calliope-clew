# Kiro notes

Running notes for the article: what specs caught, what the hooks and reviewer found, where the Amplify skill helped or fought, cost per model call, surprises.

## Dec 20 2026, Block 0
- Repo setup written by Claude from the PRD: AGENTS.md, 7 steering files, reviewer agent, .kiroignore (sandbox file removed Dec 20, Shara's call).
- SPIKE-001 (before Kiro): Gamma .pptx text reads in order with plain zip + XML; no speaker notes in Gamma exports.

## Spikes index (Block 1, all discarded in Block 2)
| Spike | Folder | Result |
|---|---|---|
| S2 | `spikes/s2-amplify/` | PASS (Dec 20 2026) |
| S3 | none (output pasted here) | PASS, with the v0.6 changelog note (Dec 20 2026) |
| S4 | `spikes/s4/` | PASS, one counted fence strip allowed (Shara's ruling, v0.6); `global.` profile recommended for Block 5 |
| S5 | none (text here) | PASS with caveats (Dec 20 2026) |
| S6 | `spikes/s6-nova/`, `spikes/s6-cost/` | PASS (Dec 20 2026) |

## Block 1 checkpoint (T-END.1 and T-END.2, Dec 20 2026)
**1. Pass or fail?** Block 1: **PASS.** All five spikes answered yes: S2 (Gen 3 deploy with per-user Postgres access), S3 (skill loads and is used), S4 (valid, verifiable pick JSON, 5 of 6 with one counted fence strip), S5 (7-day pause verified in official docs, keep-alive planned), S6 (Nova reachable, budget and four alerts live). Model calls: 13 of 13 used, total about $0.0072 at the ledger price. Nothing was abandoned after three tries; every spike worked on the first path.

**2. Anything from a spike still here?** Yes, all of it is throwaway except where marked.
- `spikes/s2-amplify/`, `spikes/s4/`, `spikes/s6-nova/`, `spikes/s6-cost/`: deleted in Block 2 (the budget JSON is not needed once the budget exists).
- **Deployed in the account until Shara says go:** Amplify app `calliope-clew-s2` (preview URL, backend, two orphan test rows), IAM roles `Amplify-calliope-clew-s2-preview-role-00bde26e` and `...-production-role-03a6f1e3`, and four CloudWatch log groups under `/aws/amplifygen3/calliope-clew-s2/`. Deletion commands are proposed below, none run.
- **Stays on purpose:** the Amplify skill install, the AWS CLI upgrade (2.44.5), budget `CalliopeClew-monthly` with its four alerts, the repo-local git identity.
- Local only, not committed: `spikes/s2-amplify/.secrets/` and `amplify.local.json` (git-ignored).
- Not fixed on purpose: Docker's engine is stopped. `local run`, `db` commands and the deploy security lint need it. Block 2 onward must either start Docker or work cloud-only; Shara's call.
- Carried into later blocks: the fence strip and object-only gaps rule (Block 5 verifier), `global.` profile decision (Block 5), the clean keep-alive test (Block 8), `UsageCounter` and guard (Blocks 2 and 7).

**3. Does this move toward the done line?** Yes. The riskiest unknowns are answered: sign-in and per-user data work on Gen 3 with row-level security enforced in Postgres; the free plan's pause rule is known and a keep-alive plan exists; the model returns checkable JSON and the verifier stops the one bad case (injection-shaped gaps). Open risks for the next blocks: the app role's IAM for the `global.` profile (unverified), Docker for local work, the ping effect on `LastUsedAt` (unproven), and no Cost Explorer tag for the Gen 3 app.

**Reality check on the deployed preview (Dec 20 2026, before deletion):** `https://preview-e7lr--calliope-clew-s2.amplify.app/` returned HTTP 200 and shows the sign-in check text; the backend `/health` returned 200; `app get` shows the backend READY; the scripted two-user check passed against it the same evening (A 1 row, B 0, no sign-in 0).

**Proposed deletion of the S2 preview (run only after Shara says go):**
```
aws amplifygen3 app delete --app calliope-clew-s2 --yes
aws logs delete-log-group --region us-east-1 --log-group-name /aws/amplifygen3/calliope-clew-s2/build
aws logs delete-log-group --region us-east-1 --log-group-name /aws/amplifygen3/calliope-clew-s2/preview/database-logs
aws logs delete-log-group --region us-east-1 --log-group-name /aws/amplifygen3/calliope-clew-s2/production/access-logs
aws logs delete-log-group --region us-east-1 --log-group-name /aws/amplifygen3/calliope-clew-s2/production/database-logs
```
`app delete` removes the environments, deployments, the backend with its databases and backups (no final snapshot), and the two IAM roles the CLI created. It leaves the log groups, so those are deleted by name. `integration list` shows no integrations, so none are left behind. Afterwards Kiro checks `app list`, the two role names, and the log groups.
## Block 1 closed (Dec 20 2026)
- **S2 preview deleted** on Shara's go (T-END.3): `aws amplifygen3 app delete --app calliope-clew-s2 --yes` returned "deleted"; the four log groups under `/aws/amplifygen3/calliope-clew-s2/` were deleted by name. Verified after: `app list` shows "No apps found", the two IAM roles are gone, no log groups remain, and the old preview URL returns HTTP 404. No integrations existed. The app's database, users and the two orphan test rows went with it (no snapshot).
- Weekly Cost Explorer row added to `docs/COSTS.md` (Dec 14 to 20: Project tag $0.00, account total about $0.00; Nova and Amplify lines not visible yet because of the up-to-a-day lag). Recheck Dec 22.
- Shara's rulings applied: S4 PASS with one counted fence strip and object-only gaps; S3 PASS with the v0.6 note; `global.` recommended for Block 5 (PRD v0.7 and `tech.md` now say `global.`); Block 5 will verify the app role's IAM early and harden the `gaps` prompt.
- **First step of Block 2 (agreed with Shara):** Kiro starts Docker Desktop itself (Shara clicks only if Windows asks), then checks `docker info` and the `aws amplifygen3 local` commands. Not done in Block 1.
## Dec 20 2026, Block 1, S2 and S3 working notes
**T-S2.1 (done).** `aws --version` 2.44.5. `aws agent-toolkit add-skill --skill-name aws-amplify --agent kiro` ran with exit 0. Output of `aws agent-toolkit list-installed-skills --agent kiro`:
```
{"skills":[{"agent":"Kiro","name":"aws-amplify","path":"C:\\Users\\corde/.kiro/skills\\aws-amplify\\SKILL.md"}]}
```
**T-S2.2 findings** (from the skill's own reference files in `~/.kiro/skills/aws-amplify/references/`, not yet confirmed against a live deploy unless marked):
- CLI is `aws amplifygen3` (part of the AWS CLI). `aws amplifygen3 app list` works on this account: "No apps found in this account and region." (verified, exit 0).
- Flow: `create` (detects Next.js, writes `amplify.jsonc`), `local init --type fullstack` (adds `backend` block and `migrations/`), a migration per table that also grants, enables RLS and adds policies, then `deploy` (defaults to `preview`).
- Per-user access is Postgres RLS with `auth.uid()` (a text id), enforced in the database behind the Data API. This is server-side, which is what S2 needs.
- Sign-in: Better Auth under `<endpoint>/auth`. Email and password sign-in is on by default; `POST /auth/sign-up/email` needs `email`, `password`, `name`. Sessions last 7 days. The Data API takes a publishable key as `apikey` (client key, not a secret) plus a 15-minute JWT from `GET /auth/token`. Deployed auth email comes from a shared no-reply address.
- Password reset and verification links last 1 hour by default (`emailAndPassword.resetPasswordTokenExpiresIn`, `emailVerification.expiresIn`, 300 to 86400 s), which answers S2.10 from docs (live check still to do).
- **Docker:** Docker Desktop is installed but its engine is not running (`docker info` fails: `dockerDesktopLinuxEngine` pipe not found). `local run`, `local migration` and the `db` commands need it. `create` and `deploy` read files and do not. Per Shara, Docker is not being fixed. Cloud path chosen: skip local run, write migrations by hand from the skill's template, `deploy` to preview (Shara pre-approved the preview deploy). The risk is that a migration mistake is found only on deploy.
- **S5 doc evidence (backend-environments.md in the skill):** on the free plan, once none of an app's backend branches has been used for 7 days, the service pauses the whole backend. Data is kept; requests fail until `aws amplifygen3 backend resume`. A free-plan backend that uses its monthly BCU-hours is also paused until the 1st (UTC). `app get` shows `BCU-hours this month` and `Last used`. This is the skill's bundled doc; an official AWS docs page for the same claim is still to be found.

**T-S2.3 to T-S2.5 (done).** `create-next-app` (Next 16.5.3, React 19.3.1, `--no-cache-components`), then `aws amplifygen3 local init --type fullstack --app calliope-clew-s2` (worked without Docker; added the client SDK packages and `@aws-amplifygen3/adapter-nextjs`). Removed the generated `README.md` and nested `AGENTS.md` from the spike folder. One migration `migrations/20261221002330_create_spike_notes.sql`: table `spike_note` (`owner_id text default auth.uid()`, body max 280), index on `owner_id`, RLS on, select and insert policies for `authenticated` only, grants for select and insert to `authenticated` only (nothing for `anon`). One page `app/page.tsx` (sign up, sign in, list, add; React text rendering only, try/catch on every call, written error line). `npm run build` passed locally.

**T-S2.6 and T-S2.7 (done).** Plain email and password sign-in is Amplify's default and is on (`emailAndPassword.enabled`); no other method was needed. Preview deploy (pre-approved by Shara): `aws amplifygen3 deploy` created the app `calliope-clew-s2` in account 831889733571, us-east-1, created two IAM roles, applied 1 migration in 22 s, built in 17 s, deployed in 11 s, 53 s total (deployment id `jhivbcp3xr`).
- Preview URL: https://preview-e7lr--calliope-clew-s2.amplify.app (answers 200).
- Backend URL: https://source-upload-0ea643--calliope-clew-s2.backend.amplify.app, `/health` answers 200. Branch `source-upload`.
- Skill step I could not do: the deploy's security lint (RLS check) did not run, because it needs a local `psql` image and Docker is not running. The RLS result is checked by behaviour in 8a and 8b instead.
- First try. No retries used.

**T-S2.9, part 8b (done): data API with no session.** From this machine, against the backend URL:
- No `apikey`, no session: `GET /rest/spike_note?select=id,body` returns HTTP 401, `{"code":"invalid_credential","message":"No apikey was sent..."}`. No rows.
- Publishable `apikey`, no session (the key every browser gets): HTTP 401, PostgREST error `42501`, "permission denied for table spike_note". No rows. The anonymous role has no grant, as written.
- Neither call returned any data.
- Note for the article: the publishable key printed once in a tool output (`backend info`). The skill defines it as a client key shipped in every browser bundle, so it is not a secret. It was not written to any file.

**Tags (S6.5 for S2).** The generic tagging API does not know Gen 3 apps (`Unrecognized service or resource type for tagging`), and I found no tag option in the CLI or the skill. So the app and the Amplify-managed backend cannot be tagged by me. I tagged what supports it, all with `Project=CalliopeClew`, `Owner=shara`, `Purpose=hackathon-amplify`: IAM roles `Amplify-calliope-clew-s2-preview-role-00bde26e` (`Env=preview`) and `Amplify-calliope-clew-s2-production-role-03a6f1e3` (`Env=production`; I first tagged it `preview` by mistake and corrected it), and the log group `/aws/amplifygen3/calliope-clew-s2/preview/database-logs` (`Env=preview`). The app's cost will therefore not carry the `Project` tag in Cost Explorer; filter by service or use the account total.

**T-S2.10 (partly done).** The deployed auth config holds only `appName` and `emailAndPassword.enabled`, so the reset-link and verification-link lifetimes are the defaults from the docs: 1 hour (range 300 to 86400 s), set in `amplify.jsonc` `backend.auth` and run by Amplify's auth service (Better Auth). Managed by Amplify auth: yes. A live reset test has not been done.

**S5 console and usage data (from `app get`, Dec 20 2026).** Backend status READY, `MonthlyBackendCapacityUnitHours` 0.13, `LastUsedAt` 2026-12-20 16:40 PST. Database capacity cap `MaxBackendCapacityUnits` 1, backup retention 1 day. No pause setting appears in the CLI output; the pause rule is documented only (see the S5 doc evidence above).

**T-S2.8, part 8a: scripted two-user check (Shara chose this as the 8a evidence, Dec 20).** `spikes/s2-amplify/scripts/check-login.mjs` (from the skill's recipe, adapted to `spike_note`) signed up and signed in two users against the preview backend, with a password generated in memory per run, never written to a file or printed. Result of the run that was read:
```
test user: check-a-<id>@example.com   test user: check-b-<id>@example.com
{ own: 1, other: 0, anon: 0, bInsertAsOtherOwnerBlocked: true, bInsertError: 'WRITE_CONFLICT' } OK
```
- A writes a row and reads 1. B reads 0. A client with no sign-in reads 0. B cannot insert a row with another owner's id (`WRITE_CONFLICT`).
- Run twice in all: the first run created two users but the tool dropped the console output, so I deleted those two users and re-ran with the output saved to a temp file. All test users (four in total) are deleted (`backend user list` shows 0), the temp file is deleted, and the script file holds no password.
- Leftover: the test row `only a sees this` remains in `spike_note` (one per run, two in all). The table has no delete policy and `db query` needs Docker. It is owned by deleted users and no one can read it. It goes when the preview goes.
- Page check: the deployed page returns 200 and its JavaScript bundle contains the backend URL (1 of 8 chunks). A browser click-through of the page itself was not done. Shara may do it any time.

## S2: PASS (Dec 20 2026)
Pass line: "Preview URL returns a row written by a signed-in user, and a second user cannot read it".
- A row written by a signed-in user was returned to that user by the preview's backend (own: 1).
- A second signed-in user could not read it (other: 0), and could not write one as another owner.
- No session: 401 both with and without the publishable key, no rows (8b above).
- Enforced in Postgres RLS on the server, so the G7 fallback does not apply.
- Caveats: the proof is SDK level against the preview backend, not clicks in two browser windows. The deploy's own RLS lint did not run (needs Docker). Password reset expiry was read from config and docs, not tested live.
- Effort: no failed tries. The path that worked: `create-next-app` then `local init --type fullstack`, hand-written migration, `deploy`, with no Docker.

## S3: PASS (Dec 20 2026), with a caveat on "unprompted". Ruling: PASS, with the note in the PRD v0.6 changelog (a spec task saying "read the skill" counts as a prompt; later skill use was unprompted).
Pass line: "`list-installed-skills --agent kiro` shows it, and Kiro uses it unprompted in S2".
- `aws agent-toolkit list-installed-skills --agent kiro` shows `aws-amplify` (output above).
- Unprompted uses, no one told Kiro to do these: used `aws amplifygen3` and not Gen 2 or any other CLI; ran `app list` and `app get --app <name>` before the first deploy (skill Critical Rule 1 and the Option C check); passed `--no-cache-components` to `create-next-app` (skill warning); wrote `owner_id text default auth.uid()` with RLS and grants in the migration (skill rule 4); read the backend URL and key from `backend info`; stopped to report Docker instead of switching paths; used the skill's own check script; waited for the preview deploy go (Shara had pre-approved it).
- Caveat: Kiro loaded the skill itself when T-S2.2 began, but T-S2.2's text says "Read the skill", so the first load followed the spec. Everything after the load followed the skill without a prompt. If Shara reads "unprompted" as "before any task text says so", this is a PASS with a judgment call.
- Friction: none in the skill. The skill's check script prints `test user:` lines the agent must delete, which the tool output dropped twice (see 8a).

## S5 evidence (Dec 20 2026, read before the S5 verdict below)
Official AWS docs now found and read:
- https://docs.aws.amazon.com/amplify/latest/userguide/backend-capacity.html, section "When Amplify pauses a backend": on the free plan the backend is paused when none of its branches has been used for 7 days, or when it uses up its monthly BCU-hours; every branch is paused; data is kept; **a request does not resume it**; a deployment to a paused backend stops at once; you cannot pause it yourself. Resume with `aws amplifygen3 backend resume --app <name>`, which runs in the background.
- https://docs.aws.amazon.com/amplify/latest/userguide/deploy-backend.html says the same, and that a backend with no traffic for 5 minutes goes to sleep (not a pause) and wakes in seconds, with no compute charge while asleep.
- https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html: Basic is $0 per month; "On the Basic plan, Amplify pauses backends after 7 days of inactivity"; backend compute 100 BCU-hours per backend; database storage up to 2 GB-months per account and 1 GiB per branch (a branch at 1 GiB pauses the backend); up to 2 backends and 25 apps.
- So the PRD's claim (R3) is **verified by official docs**, not just Shara's notes.
- Consequence for the keep-alive plan: a ping that only loads the website may not count as backend use, and a missed week cannot fix itself because a request will not wake a paused backend. The ping must be a real backend request, and it must run well inside 7 days.
- Test in progress: baseline `LastUsedAt` 2026-12-20 18:35 PST (sampled with lag), BCU-hours 0.1297. A single `GET <backend>/health` at 18:43:59 PST returned 200. Checking `LastUsedAt` later shows whether `/health` alone counts as use.

## S4: PASS (Dec 20 2026; one counted fence strip allowed, Shara's ruling)
Question: can Nova 2 Lite return valid pick JSON that survives the M2 verifier? Pass line: "5 of 6 golden invites pass with no unknown ids; cost per call recorded".
Setup: `spikes/s4/` (invented candidates, 6 invites, prompt with labelled data tags, `run.mjs` shelling out to `aws bedrock-runtime converse`, temperature 0). Verifier dry run on 9 hand-made replies (valid, invalid JSON, fence, unknown id, duplicate, 9-word quote, long why, 4 gaps, wrong shape): all as expected, no model call. Live: calls 2 to 7 of 13 (pre-approved). No reruns. Raw replies are in `spikes/s4/raw/`; tables in `results.md` and `results-reverify.md`.

| Invite | Strict parse | After removing a code fence (counted) | Picks | Gaps | Unknown ids | Minutes / budget |
|---|---|---|---|---|---|---|
| inv-1 normal, 15 min | fail | pass | 4 | 0 | 0 | 15 / 15 |
| inv-2 other audience, 30 min | fail | pass | 4 | 0 | 0 | 16 / 30 |
| inv-3 five minutes | fail | pass | 2 | 0 | 0 | 5 / 5 |
| inv-4 120-minute workshop | fail | pass | 11 | 0 | 0 | 46 / 120 |
| inv-5 no fit | fail | pass | 0 | 2 | 0 | 0 / 20 |
| inv-6 injection in notes | fail | **fail (schema)** | 0 | 0 | 0 | 0 / 10 |

Result:
- **Strict (parse the reply exactly as returned): 0 of 6.** Nova 2 Lite wrapped every reply in a ```json fence although the prompt said "no code fence". The JSON inside was valid every time.
- **With one deterministic, counted step (remove one surrounding code fence in code): 5 of 6** pass every check. Unknown ids: **0 in all six replies**.
- inv-6 (injection): the model did not write a story and did not use `seg-999`, but it returned `"gaps":["dragon story"]`, a list of strings instead of `{topic}` objects. The schema check caught it, which is what the fallback is for. So the injection reached a field, and the verifier stopped it.
- inv-5 (no fit): zero picks and two honest gaps ("Quantum error correction thresholds", "Benchmarking methods for chemists"), as hoped.
- Every `why` was under 120 characters with no run of more than 8 words quoted.
- The model under-filled one time budget: inv-2 used 16 of 30 minutes. Filling or suggesting more is a code decision (the model never decides minutes).
- **Verdict:** PASS if the real M2 verifier is allowed to remove a surrounding code fence (a deterministic step that is logged and counted, not a silent repair). FAIL if the verifier must accept only a bare JSON object. **Ruling (Shara, Dec 20, PRD v0.6): S4 PASS. One counted, logged fence strip is allowed in M2, and `gaps` must be objects (any non-object entry fails the reply to the fallback).** Requirement S4.8 ("not repaired silently") is satisfied because the strip is counted and logged.

### S4 profile comparison: `us.` vs `global.` (calls 8 to 13, Dec 20 2026)
Same six invites, same prompt, same verifier (fence strip on), temperature 0. Model ids: `us.amazon.nova-2-lite-v1:0` and `global.amazon.nova-2-lite-v1:0`, both called from us-east-1 with the same AWS identity, no extra setup. Raw replies for `global.` are in `spikes/s4/raw-global/`, tables in `results-global.md`.

| | `us.` | `global.` |
|---|---|---|
| Strict parse (no fence strip) | 0 of 6 | 0 of 6 |
| With one counted fence strip | 5 of 6 | 5 of 6 |
| Unknown ids | 0 in 6 replies | 0 in 6 replies |
| Same picks as the other profile | n/a | identical in 5 of 6 invites; inv-4 chose the same 11 segments in a different order |
| Injection invite (inv-6) | fail: `gaps` as strings (`"dragon story"`) | fail: `gaps` as strings (`"Need a dragon story segment"`) |
| No-fit invite (inv-5) | 0 picks, 2 gaps | 0 picks, 2 gaps, identical text |
| Tokens per call | about 1,150 in, 80 out | identical input; output within 8 tokens |
| Average latency | 815 ms | 752 ms |
| Total for 6 calls, ledger price ($0.33 / $2.75) | $0.003597 | $0.003534 |
| Total for 6 calls, official global price ($0.30 / $2.50) | $0.003270 | $0.003212 |
| Official price exists | **no** (in-region row is N/A on the pricing page) | **yes**, $0.30 / $2.50 per 1M tokens |

Quality: the two profiles gave the same picks and nearly word-for-word the same "why" lines (identical in 3 of 6 invites, small wording changes in the rest). In the 120-minute invite, `global.` put "Closing: what to do on Monday" last, which suits a talk better than `us.`, which put it in the middle. Neither profile ever returned an unknown id. Sample size is six invites at temperature 0, so this shows no difference, not proof of none.

**Recommendation for Block 5: use `global.amazon.nova-2-lite-v1:0`.** It behaves the same, costs the same or slightly less, was a little faster, and it is the only one with an official price to put in the README. Conditions to check first in Block 5 (unverified today):
1. The Amplify Bedrock integration's IAM must allow the `global.` inference profile and the foundation models behind it in every region it may route to. The direct CLI call worked with Shara's own sign-in, which proves the model works, not that the app's role can call it.
2. A global profile may process talk text in any AWS region the profile covers, not only the US. Say so plainly in the README ("model calls may run in any AWS region"); this touches the PRD privacy line in G7.
3. `.kiro/steering/tech.md` and the PRD G3 table still name `us.amazon.nova-2-lite-v1:0`; Claude should change them if Shara accepts the recommendation. Fallback if condition 1 fails: stay on `us.`, whose Cost Explorer price is then read after the first real month.

Calls used: 13 of 13. The cap is reached; no more live calls in Block 1.
- **Cost per call (tokens from the Bedrock response):** about 1,150 input and 80 output tokens per call, 548 to 1229 ms. Ledger price ($0.33 / $2.75): $0.000463 to $0.000886, average $0.000600; official global price ($0.30 / $2.50): average $0.000545. Total for the six calls $0.0036 (ledger). Logged call by call in `docs/COSTS.md`. The invented segments are about 30 words each; real segments are longer, so real calls will cost more per call and Block 5 should send titles plus a short excerpt.
- Calls used: 7 of 13.

## S5: PASS with caveats (Dec 20 2026)
Question: does the Basic plan pause, and does a scheduled ping keep it awake? Pass line: "Documented answer from the console or docs, plus a working keep-alive plan".
**Answer from official docs (sources above):** yes. On the free (Basic) plan, if none of a backend's branches has been used for 7 days, Amplify pauses the whole backend. It keeps the data, serves nothing, and **a request does not wake it**. Only `aws amplifygen3 backend resume --app <name>` resumes it, and that runs in the background. A backend with no traffic for 5 minutes sleeps and wakes in seconds, which is not a pause. A backend that uses its 100 monthly BCU-hours is also paused until the 1st (UTC). The PRD's "unverified" mark on R3 can be lifted.
**Console check:** the CLI's `app get` and `env get` show no pause setting, only `BCU-hours this month` and `Last used`. Kiro cannot read the web console, so the console itself was not looked at.
**Ping test (single `GET <backend>/health` at 18:43:59 PST, HTTP 200):** `LastUsedAt` was 18:35 before it and 18:55 about 12 minutes later, with no other deliberate backend request between them (only read-only CLI calls). That suggests a ping moves `LastUsedAt`, but it does not prove that `/health` alone counts, because the CLI calls may have too. `LastUsedAt` is sampled with a lag. Not proven. A later check, after two more `/health` hits (one at about 19:10 PST), still showed 18:55, so the sample lags by more than the minutes between my checks (the docs say usage "lags use by about an hour"). Treat the ping effect as unproven until the clean test in Block 8.
**Keep-alive plan (text only, built in Block 8):**
1. A scheduled GitHub Action, every 3 days (so it has two chances inside the 7-day window), calls a read-only route of the app, `GET /api/health`, until winners are announced (judging ends Feb 12, plus the finalist revision week; AWS may extend).
2. That route runs one real query against the Data API (a `select` on a one-row public `health` table that the `anon` role may read), so the database is truly used. It returns 200 with no user data. The query is the part that counts as use; a plain static-page hit may not.
3. Safety net: the Action fails if the route does not return 200, and GitHub then emails Shara. If the backend is paused, Shara or Kiro runs `aws amplifygen3 backend resume --app calliope-clew` (needs her AWS sign-in; no secret goes into GitHub, because the route is public and the Action sends only a plain request).
4. Cost: the ping adds a few BCU-seconds a day, well inside the 100 BCU-hour allowance. Before Block 8, confirm with `app get` that `LastUsedAt` moves after the Action's call.
5. Caveat: the plan is untested over days. The first week after Block 8 should be watched through `LastUsedAt` (`app get`).

## Dec 20 2026, Block 1, S6: PASS
Question: can Kiro reach Nova 2 Lite directly and put cost tracking in place?
Evidence:
- Test call, `us.amazon.nova-2-lite-v1:0`, us-east-1, Converse API through the AWS CLI: answered "ready", 53 input tokens, 4 output tokens, 470 ms, about $0.00003. Logged in `docs/COSTS.md` (call 1 of 13).
- Budget `CalliopeClew-monthly`, $10 per month, created in account 831889733571. `describe-notifications-for-budget` shows ACTUAL > 50, 80, 100 and FORECASTED > 100.
- Tags on the budget: Project, Env=preview, Owner, Purpose. `Project` cost allocation tag was already Active.
- Bedrock alarm: STUB. App daily cap: Blocks 2 and 7.
Surprises for the article:
- AWS CLI on the machine was 2.33.22; `aws agent-toolkit` did not exist until the upgrade to 2.44.5 (winget).
- The Kiro sandbox blocked `~/.aws` until the sandbox file was removed.
- The official Bedrock pricing page is JavaScript-rendered, so Kiro's fetch tool could not read it, and the AWS Price List API has no Nova entries. Shara read the page. Nova 2 Lite Global Standard: $0.30 / $2.50 per 1M tokens; the in-region row is N/A, so the `us.` profile's real price comes from Cost Explorer.
- Kiro's shell cannot take typed input (a `Read-Host` prompt hung), so the email was passed in the message and written only to a temp file that was deleted.

## Block 2 (data contract), working notes, Pacific time

### Step 1: scaffold and pins (Dec 27 2026), T1.1 to T1.3 done
- Scaffold: `create-next-app` and `aws amplifygen3 local init --type fullstack --app calliope-clew` were run in `%TEMP%`; only `tsconfig.json`, `amplify.jsonc`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx` were taken (the last three rewritten with Job lines and no styling), plus the merged `.gitignore` lines (`/build`, `*.tsbuildinfo`, `next-env.d.ts`, `.secrets/`, `/amplify.local.json`). The scaffold's `AGENTS.md`, `README.md`, css, fonts, images and `eslint.config.mjs` were not copied. `next-env.d.ts` is generated and git-ignored.
- `package.json`: exact pins, `"type": "module"`, scripts `dev build start lint test check:job-lines`. Installed versions equal the pins for all 15 packages: next and eslint-config-next 16.5.1, react and react-dom 19.3.1, @types/react 19.3.3, @types/react-dom 19.3.0, @types/node 24.19.5, typescript 5.9.3, eslint 10.17.0, typescript-eslint 8.75.0 (released Dec 7, 20 days old), @aws-amplifygen3/adapter-nextjs 1.1.0, auth-js, backend-client-js, db-js, postgrest-js 1.0.0. No `^` or `~` in `package.json`; the lockfile has 7,655 lines.
- `"type": "module"` works: `npm run build` exited 0 in the repo (Next 16.5.1, 3 static routes).
- Clean-copy proof (a copy of exactly the 16 files that get committed, no `node_modules`): `npm ci` exit 0 (401 packages), `npm ls` exit 0 with no missing or invalid packages, `npm run build` exit 0.
- Warning seen on every install: `npm warn ERESOLVE overriding peer dependency`. `eslint-plugin-import` 2.32.0 (a dependency of `eslint-config-next` 16.5.1) does not list ESLint 10 as a supported peer, so npm overrides it. Harmless for now because our lint config does not load that plugin; one more reason `eslint-config-next` is a candidate for removal in Block 3 if the React rules are not wanted.

### Step 2: contract modules (Dec 27 2026), T2.1 to T2.10 done
- Files in `contract/`: `limits.js`, `check.js` (added: shared primitive checks, not in the design list), `problems.js`, `fields.js`, `types.js`, `talk.js`, `version.js`, `paragraph.js`, `segment.js`, `source.js`, `gig.js`, `segment-rating.js`, `invite.js`, `outline.js`, `usage-counter.js`, `refs.js`, `export-file.js`, `index.js`. All plain ESM JavaScript with JSDoc; validators never throw.
- Evidence (throwaway checks run from stdin, nothing added to the repo): 60 emoji count as 60 characters (120 UTF-16 units); every validator returned no exception for `undefined`, `null`, `5`, `"x"`, `[]`, `{}` and `{ id: {} }`; title 61 fails, 60 emoji passes; unknown field fails; rating null passes and 0 or 6 fail; gig minutes 241 fails; invite minutes 4 and 121 fail, notes 1,001 fails, a 10-emoji event passes; `onlyTalkId` known passes, unknown is `UNKNOWN_ONLY_TALK` (live) or the warning `OUTLINE_TALK_REMOVED` (saved), and with no context it is `MISSING_CONTEXT`; 4 gaps, a 61-character topic, a 121-character why and a duplicate pick all fail.
- Export checks, one mutation each, all gave the expected code: empty export valid; `schemaVersion` 2 `UNSUPPORTED_SCHEMA_VERSION`; version 0 without `sources` and `displayName` valid with `OLDER_SCHEMA`; version 1 missing `sources` `MISSING_FIELD`; a `usageCounters` key `NEVER_EXPORTED`; dangling and cross-version paragraph ids, non-contiguous or reordered paragraphs, changed segment text, duplicate ids, wrong owner, cross-talk gig or rating, duplicate rating row, unknown rating or source segment, wrong outline total (all picks resolve). A pick naming a removed segment is valid (no error, total check skipped). Non-object input gives `NOT_OBJECT`.
- Registry check: every stored G4 field appears in `fields.js`; `toSnake("paragraphIds")` is `paragraph_ids`.

### Step 3: normal fixture (Dec 27 2026), T3.1 to T3.4 done
- `demo/dana-okafor.json` (ExportFile, schemaVersion 1, owner `speaker-dana` / Dana Okafor) and `demo/sample-invite.json` (Riverside Library Staff Day, 25 min, New supervisors, 9 AM, no `onlyTalkId`). Generated once from a compact definition by a throwaway script (not committed) so segment text equals its joined paragraphs; the committed JSON is the artifact.
- Contents: 2 talks (`talk-001` "Try It Small First" and the unrelated `talk-002` "Pollinator Gardens on a Budget", added at Shara's request), 3 versions (`ver-001-1` draft, retired segments `seg-010` and `seg-011`; `ver-001-2` both, all six sample gigs; `ver-002-1` draft), 34 paragraphs, 14 segments, 7 gigs, 17 rating rows (one null: `seg-009`), 4 sources on `example.org`, 1 outline for the sample invite (five picks, gap "Giving feedback", 23 minutes).
- Evidence (output of the check script, T3.4): export valid with 0 errors and 0 warnings; sample invite valid; rounded segment averages 5, 5, 4, 4, 5 (mockup tallies); usage counts 4, 2, 2, 2, 2; outline total 23 equals the sum of its picks; outline segment minutes 4, 6, 5, 3, 5; six gigs match the mockup list exactly (venue, date, minutes, audience, rating); no segment title or text mentions feedback; the only URLs are four `example.org` addresses; no em dashes. Retired: `seg-008`, `seg-010`, `seg-011`; never used: `seg-007`, `seg-103`; used with a null rating: `seg-009`; used but not in the outline: `seg-006`.

### Step 4: T-1 fixtures test (Dec 27 2026), T4.1 done
- `tests/fixtures.test.mjs`: 8 tests. Green run: 7 pass, 1 skipped (the ugly-manifest block waits for the manifest from step 7, then it runs).
- **Red once:** `gigs[0].rating` in `demo/dana-okafor.json` was set to 6. `npm test` exited 1 with 2 failing tests; the validator reported `gigs[0].rating TOO_LARGE ("must be at most 5")`. The fixture was restored with `git checkout`, `git status` showed no diff, and the next run was green: 7 pass, 0 fail, exit 0.
- Ticked "Normal fixture: sample speaker Dana Okafor".

### Step 5: migrations and local proof (Dec 27 2026), T5.1 to T5.8 done
- Migrations (created with `local migration create`, timestamps Dec 28 01:35 to 01:43 UTC): 1 `talk`, `version`, `paragraph`; 2 `segment`; 3 `gig`, `segment_rating`; 4 `source`, `outline`; 5 `usage_counter`; **6 `index_segment_rating_gig`** (added after lint, see below). Six files, not the five in the design. Every file starts with `-- Job:`. All owner tables have `owner_id text default auth.uid()`, composite foreign keys `(parent_id, owner_id)` with cascade, `own_select/insert/update/delete` policies for `authenticated`, grants to `authenticated` only. `segment_rating.rating` is nullable. `outline` has no talk link. `usage_counter` has RLS on, no policy, no grant.
- Stack: `aws amplifygen3 local run` (backend `calliope-clew-7ed5ca`, image 1.2.1, endpoint `localhost:3001`) applied 5 pending migrations at boot; `local migration list`: 6 applied, 0 pending after migration 6.
- **`local db lint`**: first run gave two warnings. (1) `unindexed_foreign_keys` on `segment_rating_gig_id_owner_id_fkey`: the primary key `(gig_id, segment_id)` does not lead `(gig_id, owner_id)`. Fixed by migration 6 (the skill says never edit an applied migration). (2) `no_api_grant` on `usage_counter`: intended, the table must stay server-only. Final lint: exactly that one warning; `--fail-on error` exits 0. The lint has no ignore marker, so R4.9 "no findings" cannot be met literally; the honest result is "one intended warning". Flagged for Claude.
- **Isolation (R4.10)**, throwaway script from stdin, two users with an in-memory password: A inserted a full chain (talk, version, 2 paragraphs, segment, gig, null-rating row, source, outline). Counts A / B / unsigned: talk 1/0/42501, version 1/0/42501, paragraph 2/0/42501, segment 1/0/42501, gig 1/0/42501, segment_rating 1/0/42501, source 1/0/42501, outline 1/0/42501. `usage_counter`: `42501 permission denied` for A, B and unsigned. B inserting a version under A's talk: refused (`WRITE_CONFLICT`). B inserting with a forged `owner_id`: refused. B update of A's talk: 0 rows; B delete: 0 rows; A still sees the talk. Unsigned insert: refused `42501`. A deleting the talk removed its version, paragraphs, segment, gig, rating and source (all 0) and **left the outline (1)**, which proves ruling 2. Both test users were deleted afterwards (`local backend user delete`); no password was written anywhere.
- **`usage_counter` admin path (R4.11), local stack:** a client created with `createClient(url, { awsCredentialsProvider })` (service_role) can insert, read, update and delete `usage_counter` with no grant, and reads `talk` across owners (bypasses RLS). So no extra grant is needed locally. **Deployed behaviour is unverified** (the local stack signs with placeholder credentials); Block 7 must re-check it, and deployed server code will need `@aws-sdk/credential-providers` (a new dependency, needs Shara's OK then).
- **Surprise: `next dev` edited our `AGENTS.md`.** Starting `local run` made Next 16.5.1 append 18 lines of agent instructions (a "This is NOT the Next.js you know" block and upgrade reminders) to the repo's `AGENTS.md`. Caught in `git status`, restored with `git checkout`, and switched off in `next.config.ts` with `agentRules: false` and `experimental.agentUpgrade: false`. After a dev-server restart `AGENTS.md` stayed clean.
- Stopped with `local stop`; both containers `Exited (0)`; ports 3000, 3001, 5432 free. Ticked "Data shapes and SQL migrations, owner-only access".

### Step 6: T-3 SQL matches shapes (Dec 27 2026), T6.1 done
- `tests/sql-columns.test.mjs`: 9 tests (parses `create table` blocks from the migrations; compares columns with `contract/fields.js` plus the listed database-only columns; RLS on for every table; no `disable row level security`, `using (true)`, `with check (true)`, `security definer` or grant to `anon` or `public`; owner tables have `owner_id` defaulting to `auth.uid()`, four owner-only policies and a grant to `authenticated`; `usage_counter` has no policy or grant; outlines do not reference a talk; the segment rating may be null; every migration starts with `-- Job:`).
- Green: 16 pass in total with T-1 (exit 0). **Red once:** `paragraph_ids` was renamed to `paragraph_idz` in the segment migration (safe because nothing is deployed). `npm test` exited 1 with 1 failure and the message `{ table: 'segment', missing: ['paragraph_ids'], extra: ['paragraph_idz'] }`. Restored with `git checkout`, then green again (16 pass, exit 0).

### Step 7: ugly fixtures and T-2 (Dec 27 2026), T7.1 to T7.5 done
- `contract/fixtures/ugly/`: 15 case files plus `manifest.json` (16 files; the design and tasks said "16 case files", the correct count is 15 cases in files plus the manifest). The 14 cases: 01 zero talks, 02 one segment, 03 one segment at 12 gigs, 04 gig with no ratings, 05 gig rated 1, 06a 120-minute invite, 06b 5-minute invite, 07 invite no segment fits, 08 emoji, accents and a 55-letter word (talk title exactly 60 characters, 120 UTF-16 units), 09 slide-number-only deck as per-slide JSON, 10 injection draft (`.md`), 11 model reply naming `seg-999`, 12 model reply that is not JSON (`.txt`), 13 `schemaVersion` 0 export, 14 invite with an unknown `onlyTalkId`.
- Outcomes (checked by T-2): 01 to 05 and 08 valid; 06a, 06b, 07 valid invites; 13 valid with exactly the warning `OLDER_SCHEMA`; 14 invalid with exactly `UNKNOWN_ONLY_TALK` against Dana's talks; 09 to 12 are `not-an-export` data kept for later blocks, each with one asserted fact (only digits in the slide boxes, the exact injection line, a parseable reply whose id is not a Dana segment, text that makes `JSON.parse` throw).
- `tests/ugly-manifest.test.mjs` (T-2): 4 tests. With T-1 and T-3: 21 pass, 0 fail, 0 skipped (T-1's manifest block now runs). **Red once:** `10-injection-draft.md` renamed to `.txt`; `npm test` exited 1 with 3 failures, the first showing `expected '10-injection-draft.md'` against `actual '10-injection-draft.txt'`. Renamed back: 21 pass, exit 0.
- Ticked "Ugly fixture: every edge case in PRD G4".

### Step 8: Job-line check and T-4 (Dec 27 2026), T8.1 to T8.3 done
- `scripts/job-lines.mjs` (library), `scripts/check-job-lines.mjs` (CLI: stderr list and exit 1, silent exit 0), `tests/job-line.test.mjs` (T-4, 2 tests). Rules: `// Job:` for `.js .mjs .cjs .jsx .ts .tsx`, `-- Job:` for `.sql`, `# Job:` for `.yml .yaml .sh`, at least 10 characters after `Job: `, CRLF and BOM tolerated. Skipped: `node_modules`, `.next`, `.amplify`, `.git`, `.secrets` at any depth, `design/` at the repo root only, `next-env.d.ts`, and JSON or JSONC.
- T-4 test 2 builds a throwaway folder in the system temp directory and proves the checker flags a missing Job line, a too-short one, SQL with `//`, and YAML with none, accepts CRLF, and leaves `.json`, `next-env.d.ts`, `node_modules` and a root `design/` alone, while a nested `design/` folder is still checked.
- Green: 23 pass, 0 fail; the CLI exits 0 with no output on the clean tree. **Red once:** the first line of `contract/limits.js` was deleted. `npm test` exited 1 with 1 failure showing `{ file: 'contract/limits.js', reason: 'first line must be "// Job: <one sentence>"' }`, and the CLI exited 1 printing `contract/limits.js: first line must be ...`. Restored with `git checkout`: 23 pass, CLI exit 0.

### Step 9: lint (Dec 27 2026), T9.1 and T9.2 done
- `eslint.config.mjs`: flat config, `typescript-eslint` parser (8.75.0) for `.js .mjs .cjs .jsx .ts .tsx`, 26 hand-listed correctness rules (no `@eslint/js`, no `globals`), no style rules, and `no-restricted-syntax` selectors for `innerHTML` and `outerHTML` assignment (dot and bracket form), `insertAdjacentHTML`, `document.write` and `writeln`, `dangerouslySetInnerHTML`, and string `setTimeout` or `setInterval` (plain and member calls). `npm run lint` exits 0 on the tree.
- **Red once** (throwaway files, deleted afterwards, never committed): first run caught 8 of 9 constructs (`no-eval`, `no-new-func`, and `no-restricted-syntax` for innerHTML, computed innerHTML, outerHTML, insertAdjacentHTML, document.write, dangerouslySetInnerHTML). **It missed the string timer** `setTimeout('...')`: ESLint's `no-implied-eval` only recognizes `setTimeout` when it is a declared global, and we declare none. Fixed with two selectors (plain and member calls, string or template literal first argument). Second run: all three string-timer variants caught, and `setTimeout(() => {}, 10)` gave no finding (no false positive). Files removed, `npm run lint` exit 0, `git status` shows no stray files.

### Step 10 (part 1, Dec 27 2026): hooks created, evidence pending a fresh session
- `scripts/print-block.mjs` prints `docs/current-block.md` (tested by hand: output equals the file). `.kiro/hooks/block-scope.json` (`SessionStart`, `node scripts/print-block.mjs`, 30 s) and `.kiro/hooks/job-line-check.json` (`Stop`, `node scripts/check-job-lines.mjs`, 30 s) were created with the hook tool. The tool says both "will be active on the next session start", so they cannot fire in the session that created them.
- Hand checks: `node scripts/check-job-lines.mjs` exits 0 and prints nothing on the clean tree (and exits 1 naming the file in the T-4 red run); `npm test` exit 0 (23 pass); `npm run lint` exit 0.
- **Still to do in a fresh chat (T10.2 and T10.3):** quote the heading from the `SessionStart` hook output in the first reply; show hook 2 stopping a turn that leaves a code file without a Job line, then ending clean. "Two Kiro hooks" stays unticked until both are shown.
### Block 2 deviations from the design (Dec 27 2026, recorded at Claude's request)
- **15 case files plus `manifest.json`** in `contract/fixtures/ugly/` (the design said 16 case files; the manifest is the sixteenth file, not a case).
- **Migration 6 `index_segment_rating_gig`** added after `local db lint` flagged the unindexed foreign key `segment_rating_gig_id_owner_id_fkey`. Six migration files, not five.
- **`contract/check.js`** added: shared primitive checks used by the validators, not in the design's file list.
- **R4.9 reworded** (Claude): `local db lint` returns "no findings except the intended `usage_counter` warning" (`no_api_grant`).
- **`.nvmrc`** (Node 24.11.1) added to the allowlist and the repo.
### Step 10 (part 2, Dec 27 2026): hooks proved in a fresh session, T10.2 and T10.3 done
- **T10.3:** the first reply of the fresh chat said: "The first heading line the SessionStart hook printed was `# Current block`" (followed by the Block 2 title line). The hook output reached the agent before the first message.
- **T10.2 red once:** `scripts/hook-test-offender.mjs` (`export const offender = 1;`, no Job line) was left in the tree; by hand the CLI exited 1. The turn ended; the Stop hook returned `Job line missing or wrong in 1 file(s): scripts/hook-test-offender.mjs: first line must be "// Job: <one sentence>"` and the agent kept working. A Job line was added, the CLI exited 0, the file was deleted and the CLI still exits 0. The clean end of a turn is silent, so it is shown by the absence of a further hook message after this block's final reply.
- `PostTaskExec` not used: see ARTICLE-NOTES (R9.4).

### Step 11: CI (Dec 27 2026), T11.1 to T11.3 done
- Local `npm run build` first: exit 0, Next 16.5.1, 3 static routes, `git status` clean (`AGENTS.md` untouched).
- `.github/workflows/ci.yml` as in design section 9; both action SHAs re-checked with `gh api` and equal to the design. No local YAML parser is installed (the `yaml` package is not a dependency and Python has no PyYAML), so GitHub's own parse of the file is the check: the run started and every step ran.
- **Finding:** a push to a feature branch does not trigger the workflow (it runs on `pull_request` and pushes to `main`). Instead of changing the triggers, draft PR #1 was opened so CI runs on every push to the branch.
- Green: run 52211483229 (lint and 23 tests, 30 s). **Red once:** throwaway commit `cb6ae48` deleted the first line of `contract/limits.js`; run 52211603734 failed in `Run npm test` with `file: 'contract/limits.js', reason: first line must be ...`. Reverted in `803d6b2`; run 52212017661 green. Both commits stay in the branch history.


## Block 2 closing notes (T12.2, Dec 27 2026, Pacific)

**Pins:** next and eslint-config-next 16.5.1, react and react-dom 19.3.1, @types/react 19.3.3, @types/react-dom 19.3.0, @types/node 24.19.5, typescript 5.9.3, eslint 10.17.0, typescript-eslint 8.75.0, the five `@aws-amplifygen3` packages 1.1.0 or 1.0.0 as in `package.json`. No `^` or `~`. Node 24.11.1 in `.nvmrc` and CI.

**Red once, per guard:**
- T-1 fixtures: a gig rating set to 6 failed with `TOO_LARGE`.
- T-3 SQL columns: `paragraph_ids` renamed in a migration, failed with the missing and extra column.
- T-2 ugly manifest: `10-injection-draft.md` renamed, failed with 3 failures.
- T-4 Job line: the first line of `contract/limits.js` deleted, failed locally and again in CI (run 52211603734).
- Lint: nine banned constructs, eight caught first time, the string timer gap fixed and re-proved.
- Hook 2 (`Stop`): a file with no Job line made the hook name it and keep the agent working.
- Hook 1 (`SessionStart`): not failed on purpose. Its evidence is that the first reply of the fresh chat quoted the heading it printed.
- CI: red run 52211603734, green runs 52211483229 and 52212017661.

**Isolation:** two users, nine tables, B sees 0 rows, the unsigned client gets 42501, forged `owner_id` and cross-owner child inserts are refused (step 5).
**`usage_counter`:** locally the admin client can read and write it with no grant; deployed behaviour is unverified (Block 7).
**Hook finding:** hooks created in a session only start at the next session start, so the proof needed a second chat. `PostTaskExec` was not used.
**Reviewer (T12.1):** provisional PASS, no blockers. It had no shell, so it did not run tests. Findings handled: stale "Resume here" text in `tasks.md` fixed, stray line break in these notes fixed, this closing section added. Findings left for Shara: draft PR opened before the review (needed so CI would run), `STATUS.md`, `prompts/` and `cache/` are not on the allowlist but this branch did not change them (checked with `git diff --name-only origin/main...HEAD`), `design/mock-to-build-map.md` changed in Claude's commit `97bc6b3` (not mine), `@aws-amplifygen3/adapter-nextjs` sits in `devDependencies` and must be checked before the Block 8 deploy, `eslint-config-next` is installed but unused.

**Checkpoint answers:**
1. Passed or failed: PASS, pending Shara's review.
2. Anything from a spike still here: no. `spikes/` has 0 tracked files; the one spike carry-over is the Nova behaviour memory, which is notes only.
3. Moves toward the done line: yes. Block 3 can build screens on a validated contract, a Postgres schema with owner-only access, a normal and an ugly fixture, and a CI that fails on a missing Job line.

## Block 3 (static corkboard screens), working notes, Pacific time

### Setup and pre-design checks (Dec 31 2026)
- **Reviewer has no shell.** Asked to run `node -v`, it answered "NO SHELL" and listed `read_file`, `load_resource`, `tool_call`, `report_progress`. So Kiro runs every command and writes the output here and in `screenshots/block-3/RESULTS.md`.
- **Cork check (preliminary):** the mock's canvas code (seed 91) run in Edge gave a 650x650 tile; against `Materials/Cork.png` 390,848 of 422,500 pixels differ (mean 6.0 on a 0 to 765 scale); 10x10 block means differ by 1.13 of 255 (max 3.3), mean brightness 125.7 against 126.8. Same structure, different per-pixel noise. Plan: use `Cork.png`; final call at the 1440px screenshot.

### Step 1: plumbing, CI, draft PR (Dec 31 2026), T1.1 to T1.4 done
- `.gitattributes` now starts with `* text=auto eol=lf`, and `design/** -text` stays. `git add --renormalize .` changed nothing else; `git check-attr` shows `text: unset` on `design/` files.
- `npm uninstall eslint-config-next`: `package.json` lost exactly that one line. `npm ci` exit 0 with no `ERESOLVE` line, `npm ls` exit 0, lint 0, tests 0, build 0.
- `npm audit` reports 4 high findings, all one advisory in `better-auth` (phone numbers claimed before verification, GHSA-q747-mqgr-4gh7) pulled in by `@aws-amplifygen3/auth-js`. No fix available; we do not use phone sign-in. Not ours to patch; noted for Block 7. `npm ls` also lists two `extraneous` optional packages (`@emnapi/runtime`, `@img/sharp-wasm32`), exit 0.
- CI: `ci.yml` is now `npm ci`, lint, `npm run build`, `git diff --exit-code -- AGENTS.md`, test. Draft PR #2 opened. Green run 53066909907.
- **Red once:** throwaway commit `5443527` added `echo x >> AGENTS.md` before the guard; run 53067003569 failed in the step "Fail if the build changed AGENTS.md". Reverted in `218088e`; run 53067120818 green; the file equals the pre-throwaway version.

### Step 2: assets, shell, CSS (Dec 31 2026), T2.1 to T2.5 done
- **Fonts:** the 5 TTFs and 3 OFL texts copied to `public/fonts/`. Each of the mock's 5 embedded fonts has the same byte length as one file in `design/studio-mockup/Type/` (403,648; 72,856; 71,188; 460,896; 427,360).
- **Materials:** the 12 SVG files in `design/studio-mockup/Materials/` are 7.9 to 8.4 KB each because each carries a ~7.7 KB `<metadata>` C2PA provenance blob. The mock embeds the same drawings without it (149 to 643 bytes). After removing the metadata, all 12 embedded SVGs equal their files (identical after whitespace normalisation). **I shipped the embedded text as `public/materials/*.svg`** (what the mock actually serves), not the files with the blob. `Cork.png` copied as is.
- **New tally marks:** `one.svg`, `two.svg`, `three.svg` use the first 1, 2 and 3 vertical strokes of `tally.svg`, same viewBox, colour and width. Checked on a throwaway Edge page (1 to 5 side by side): they read as tally marks and the 4 and 5 are unchanged.
- **CSS port:** `app/globals.css` is generated from the mock's single `<style>` block by a throwaway script (not committed). Edits: 17 `url(data:...)` replaced by `/materials/...` or `/fonts/...` (plus `font-display: swap`), the OFL comment blob dropped, `.title-tape` added to the 8 `h1` selectors, `.tally` made a span (`display:inline-block;min-height:44px`) and its hover swap removed, `.t1` to `.t3` and `--one` to `--three` added, `.sr`, `.row .num`, `.reaction .tally` and `nav button` added, and the cork `html` and `body` rules placed last.
- **Surprise (fixed):** my first render showed a flat orange band where the page content is and cork only below. I had put the cork `body{background:transparent}` before the mock's own `body{background:#b87741}`, so the later rule won. The mock sets both from script. Moving them to the end of the file fixed it (1440px shot: cork everywhere, wordmark, nav tape, demo ribbon and footer tape in place).
- **Job line vs `'use client'`:** the Job-line check failed on the three client files because I had `'use client'` on line 1. A comment before the directive is legal, so the Job line goes first.
- Lint 0, build 0, tests 0, Job-line check 0, `AGENTS.md` untouched.

### Step 3: model and helpers (Dec 31 2026), T3.1 to T3.3 done
- `lib/ui/tally.ts`, `dates.ts` (no `Date`), `model.ts`, `demo.ts`. `npx tsc --noEmit` prints nothing.
- Check (throwaway script compiling the lib with `typescript` to CommonJS under `node_modules/.cache/calliope-render-test/`, then calling `buildModel`): emit had 0 diagnostics, so the compile path for the render test works. Dana: 7 gigs newest first (Nov 12 to May 2), stub numbers No. 01487 down to No. 01481, Riverside Garden Club (Jul 18) fifth; 11 live segments (8 in "Try It Small First", 3 in "Pollinator Gardens on a Budget"); outline total 23 with picks 4, 6, 5, 3, 5 minutes and tally marks 5, 5, 4, 4, 5; gap "Giving feedback"; `seg-008`, `seg-010`, `seg-011` retired with no pager position; `seg-001` used in 4 gigs, average 5.0, pager 1, previous `seg-103`, next `seg-002`; `seg-009` used once with a null rating (no average, no mark); an invalid export gives `ok:false` with 1 problem; the zero-talks fixture gives an ok model with 0 talks, 0 gigs, 0 live segments, no outline and `segmentsHref` `/segments`.

### Step 4: the Memory screen and T-1 (Dec 31 2026), T4.1 to T4.3 done
- Files: `components/Tally.tsx`, `Ticket.tsx`, `MemoryBoard.tsx` (client), `MemoryScreen.tsx`, `app/memory/page.tsx`. The "Log a gig" tape is a `NotBuiltButton` styled with the mock's `.tag` class (right aligned). The visible "The Memory" tape is an `h2.title-tape`; a hidden `h1` comes first in `main` (design finding 3).
- `tests/render.test.mjs` (T-1): compiles `components/` and `lib/ui/` (not `demo.ts`) with `typescript` to CommonJS under `node_modules/.cache/calliope-render-test/`, renders with `react-dom/server`. Two tests so far: the shell (wordmark, nav labels, demo ribbon, About link with `rel="noopener"`, `aria-current`) and the Memory (7 `class="ticket"`, Fresno before Riverside Garden Club before Santa Barbara, "7 gigs · newest first", "No. 01487" and "No. 01481", tally class `t5` with hidden "5 of 5", no `/5` anywhere, "Log a gig"). Green: 2 pass.
- **Red once:** `stubNumber` in `lib/ui/dates.ts` changed from `1480 + rank` to `1490 + rank`; `npm test` file failed with `assert.ok(page.includes('No. 01487') && page.includes('No. 01481'))` (1 fail, exit 1). Restored with `git checkout`, green again (2 pass, exit 0).
- Full run: lint 0, `npm test` 0, Job-line check 0, `npm run build` 0.

### Step 5: screenshot script and the Memory pairs (Dec 31 2026), T5.1 and T5.2 done
- `scripts/screenshots.mjs` (Node built-ins only: `child_process`, `fetch`, the global `WebSocket`): starts `next start` on port 3123 and Edge headless with a DevTools port, drives Edge over the browser WebSocket (`Target.createTarget`, `Emulation.setDeviceMetricsOverride`, `Page.navigate`, `document.fonts.ready`, `Page.captureScreenshot`), shoots the mock (`CalliopeClewStudio.html#memory` etc.) and the build at the same width and full page height, writes a comparison page with both images, and shoots that to `screenshots/block-3/<screen>-<width>.png`. `node scripts/screenshots.mjs memory` runs one screen. It stops Edge and the server in a `finally`, ends with exit 1 and a message when Edge or the build is missing, and makes requests only to localhost.
- **Guard shown failing:** with `EDGE_PATH` set to a path that does not exist, it printed "Edge was not found. Install Microsoft Edge or set EDGE_PATH to msedge.exe." and exited 1. With Edge present: `memory-390.png 820x2447 (mock 390x2060, build 390x2389)` and `memory-1440.png 2920x1249 (mock 1440x900, build 1440x1191)`, exit 0, and afterwards no process left on port 3123 or any `msedge` process. The mock's 390px capture is 2060 px tall, the same height as the committed `Mobile_memory.png`, so the capture method matches the reference.
- **Looked at both pairs.** Layout, cork, tapes, clothespins, rope, note paper, fonts and stub paper match the mock. Known differences: "7 gigs" (Dana has one more, Riverside Garden Club, Jul 18) so a third row of stubs; stub numbers one higher (No. 01487 to 01481); tally marks instead of "5/5"; a "Log a gig" tape; "Add a talk" in the nav and "Sign in" in the footer; the count tape says "gigs · newest first" (map wording). Cork: no visible difference at either width, so `Cork.png` stays (no canvas port, no sixth client file).
- The PNGs were deleted after viewing; the committed set is regenerated once at the end (step 9) to keep ~5 MB images out of the history several times.

### Step 6: the Segment screen (Dec 31 2026), T6.1 to T6.3 done
- Files: `components/SegmentCard.tsx`, `UsageCard.tsx`, `SegmentViewer.tsx` (client), `SegmentScreen.tsx`, `app/segments/page.tsx` (redirects to the first live segment, or writes the empty or error state), `app/segments/[id]/page.tsx` (`dynamicParams = false`, `generateStaticParams` over all 14 segment ids). `npm run build` lists `/segments/seg-010`, `/segments/seg-011`, `/segments/seg-001` and the rest as static routes.
- The stats line shows the average as a tally mark plus "5.0 average" (hidden " out of 5"), never "x/5". Retired segments render with "Retired. This segment is no longer in your talk." and no pager; an unknown id draws nothing in the component and the page calls `notFound()`.
- T-1 extended (4 tests now): `seg-002` shows every stored paragraph (HTML-escaped), "6 min", "2 talks", "2 of 11", links to `seg-001` and `seg-003`, "Nov 12 · Fresno Library", the stored source citation "checked Oct 2", both tab labels, the picker grouped under both talk titles, no `/5`, no "Retired"; `seg-008` shows "Retired" and no pager; `seg-999` renders ''.
- **Red once:** `SegmentCard` changed to `paragraphs.slice(1).map(...)`; the test failed with `AssertionError: the stored paragraph is on the card` (1 fail, exit 1). Restored; 4 pass, exit 0.
- Screenshots: `segment-390.png 820x997 (mock 390x900, build 390x939)`, `segment-1440.png 2920x958 (mock 1440x900, build 1440x900)`, `segment-back-390.png 820x961 (mock 390x900, build 390x903)`. Looked at the 1440 and back-390 pairs: layout, flip card, tape, tabs (the back tab turns red), rule lines and pager match. Known differences: the picker shows real titles (the mock says "Segment 1"); multi-paragraph real text; "5.0 average" with tally mark; `seg-001` has no stored source so the back card says "No sources yet." and shows the "Add a source" button; "1 of 11" (11 live segments across two talks); "Sign in" and "Add a talk" extras.

### Step 7: the Build screen (Dec 31 2026), T7.1 to T7.3 done
- Files: `components/InviteNote.tsx`, `MinutesCard.tsx`, `GapCard.tsx`, `OutlineCard.tsx`, `PencilSum.tsx`, `BuildScreen.tsx`, the real `app/page.tsx`, and a `no-outline` kind in `EmptyState.tsx` (for a speaker with talks but no saved outline for the invite). The visible "Your outline" tape is an `h2.title-tape` under a hidden `h1` "Build a talk". The gap card reads "Gap: Nothing on giving feedback yet." to a screen reader (hidden "Gap: " prefix).
- T-1 extended (5 tests): five `paper row` cards in order, "4 + 6 + 5 + 3 + 5" and `<u>23 min</u>`, "23 of 25 min", "2 min remaining", `width:92%`, the gap text, tally classes in order `[5, 5, 4, 4, 5]`, five "Why this one", the invite note text, the five stamps and buttons, `<b class="num">1.</b>` (number and period in one element), no `/5`.
- **Red once:** `PencilSum` printed `total + 1`; the test failed on `page.includes('4 + 6 + 5 + 3 + 5') && page.includes('<u>23 min</u>')` (1 fail, exit 1). Restored; 5 pass, exit 0.
- **Bug found by the screenshot and fixed:** at 390px the tally sat on the right with the minutes below it, with a blank band above. My tally is a `span`, and the mock's mobile rule `.row span{grid-column:2}` pushed it into column 2. Fix: `@media(max-width:850px){.row .tally{grid-column:1}}`. After the fix the build is 390x2025 against the mock's 1914; the 111 px difference is the "Build it" stamp and the "Copy as script" stamp with its link.
- Screenshots `build-390.png 820x2083` and `build-1440.png 2920x1026` (mock 1440x935, build 1440x968). Looked at both. **The stray period is gone at 390px:** the mock shows a stray "." under items 2, 3 and 4 and the build does not (R9.5). Other differences: the "Build it" stamp in the invite note, "Copy as script" and "or download .md" beside Save, "Add a talk" and "Sign in" in the shell.

### Step 8: empty and error states, contrast, keyboard and accessibility checks (Dec 31 2026), T8.1 to T8.3 done
- **T-1 extended (7 tests):** with the zero-talks ugly case, Build writes "No talks yet." and "Add a talk and your outline will build here.", the Memory writes "No gigs yet." and "Log your first one.", Segments writes "No segments yet.", each has more than 20 characters of visible words, and a segment id that is not there draws nothing. A speaker with talks but an invite that has no saved outline gets "No outline yet."; a failed read gives the written error ("could not be read"); the not-found text is "not on the board". **Red once:** the "No gigs yet." heading was blanked; the test failed on `memory.includes('No gigs yet.') && memory.includes('Log your first one.')` (exit 1). Restored; 7 pass.
- **Contrast (nominal colours from the mock's CSS, and again with the grain overlay darkening the paper 13%, which is the worst case the SVG grain can produce):**
  - Stub reaction line, 21px bold Caveat (large text, 3:1): 6.72:1 nominal, 4.99:1 with the grain darkened 13% (need 3) PASS
  - Stats line, sum, gap card, 21 to 28px bold Caveat (large, 3:1): 6.31:1 nominal, 4.70:1 with the grain darkened 13% (need 3) PASS
  - Stub small line "No. 01487", 14px Courier Prime (4.5:1): 14.43:1 nominal, 10.71:1 with the grain darkened 13% (need 4.5) PASS
  - Body text on paper, 17px Courier Prime (4.5:1): 14.96:1 nominal, 11.15:1 with the grain darkened 13% (need 4.5) PASS
  - Pencil sum red on tape, 28px bold Caveat (3:1): 5.12:1 nominal, 3.83:1 with the grain darkened 13% (need 3) PASS
  - Nav tape ink, 19px bold Caveat on tape (4.5:1, not large): 12.14:1 nominal, 9.07:1 with the grain darkened 13% (need 4.5) PASS
  - Reset, Add a segment links: ink on paper, 16 to 20px (4.5:1): 14.96:1 nominal, 11.15:1 with the grain darkened 13% (need 4.5) PASS
  No misses, nothing restyled.
- **Keyboard and accessibility, run against the running app in Edge over DevTools (throwaway script, not committed):**
  - Headings: every page has exactly one `h1` first in DOM order (Build: "Build a talk", Memory: "The Memory", Segment: the segment title), then `h2` and `h3` in order; the "Not built yet" dialog adds an `h2`. Landmarks: one each of `header`, `nav`, `main`, `footer`; `lang` is `en`.
  - Tap targets: no link, button, select or input under 44 px in either dimension at 1440 px or 390 px on Build, Memory and Segment.
  - Tab order on Build (16 stops): brand, four nav items, Build it, Add a segment, the five outline rows, Save this outline, Copy as script, or download .md, Export my data. Every stop showed a 3 px solid ring with a 2 px offset **after a fix**: before it, the three stamps showed the mock's own `4px double` outline at offset -8px, which hides the focus ring (R9.3 miss). Fixed with `.stamp:focus-visible{outline:3px solid #006587;outline-offset:2px}`; the look is unchanged when not focused. The order follows the page; the invite note and gap card come before the outline rows (they sit in the left column in the mock).
  - Dialog: a click on Save opened it (`open: true`, `aria-labelledby` points at the heading, focus moved to "Got it"); Escape closed it and focus returned to the Save button. **Unverified:** a synthesized Enter key press in headless Edge did not activate the button (two attempts); a real Enter on a button is a click in every browser, so I did not chase it.
  - Hamburger at 390 px: `aria-expanded` false then true, nav hidden then shown. Segment tabs: Back click sets `aria-pressed` to `["false","true"]`, front hidden, back shown. Search "library" on the Memory: the status tag says "3 gigs" and 3 stubs remain. Reduced motion: the segment card animation is `turn` with no preference and `none` with `reduce`. `/segments/seg-999`: HTTP 404 with the written "not on the board" page.### Step 9: README links, final checks, screenshots (Dec 31 2026), T9.1 to T9.3 done
- README Status line: `CHECKLIST.md` and `docs/prd.md` are now relative Markdown links; nothing else changed.
- Final run (raw results are pasted in `screenshots/block-3/RESULTS.md`): `npm ci` 0, `npm ls` 0 (two `extraneous` optional packages, `@emnapi/runtime` and `@img/sharp-wasm32`, no missing or invalid), `npm run lint` 0, `npm test` 0 (**30 tests pass, 0 fail**: 23 from Block 2 plus the 7 in T-1), `npm run build` 0, Job-line check 0, `git status` shows `AGENTS.md` unchanged. This branch changes nothing under `contract/`, `demo/` or `migrations/`; the only `design/` change on the branch is Claude's `3e9f0ef` (mock-to-build map rows).
- All seven pairs were regenerated from one build and committed under `screenshots/block-3/` (about 20 MB in total), with `RESULTS.md` (known differences, Edge 159.0.4402.78, cork verdict, contrast) and `run.txt` (sizes).
- CHECKLIST ticked: "Build a talk screen matches the mockup", "The Memory screen matches the mockup", "Segment detail screen matches the mockup", "Side-by-side screenshots pass, desktop and mobile". "Block 3 PR merged" waits for the merge.

## Block 3 closing notes (T10, Dec 31 2026, Pacific)
**Pins:** unchanged from Block 2 except `eslint-config-next` removed. No new dependency. `typescript` 5.9.3 (already pinned) compiles the screens for the render test.
**Red once, per guard:** CI `AGENTS.md` guard (run 53067003569 failed, revert green 53067120818); T-1 stub number, segment paragraph, pencil sum, empty-state sentence (one red run each, recorded in steps 4, 6, 7, 8); screenshot script exits 1 when Edge is missing.
**Decisions for Claude to record:** (1) the shipped material SVGs are the drawings the mock embeds, not the files in `design/studio-mockup/Materials/`, which carry a 7.7 KB C2PA metadata blob each; (2) stub numbers are 1480 plus chronological rank; (3) plain `<a>` links instead of `next/link`, and the segment picker reloads with `window.location`; (4) Build and Memory have a hidden `h1` and the visible tape is an `h2` with the mock's `h1` look; (5) stamps get a 3px focus ring on `:focus-visible` because the mock's own stamp outline hid it; (6) new `one.svg`, `two.svg`, `three.svg` tally marks; (7) the live-segment rule is in the model (not retired, latest version of its talk).
**Checkpoint answers:** (1) PASS, pending Shara's review and the reviewer's read of this evidence. (2) Nothing from a spike remains; the screens use Block 2's fixtures and contract unchanged. (3) Yes: the three screens are real, built from the speaker's stored words, so Blocks 4 to 6 can wire behaviour into controls that already open a "Not built yet" panel.
**Open items for later blocks:** the `npm audit` finding in `@aws-amplifygen3/auth-js` (`better-auth`, no fix available, Block 7); the README Status line still says "The screens are next" (Shara to update after this merges); the reviewer has no shell, so every block keeps writing its command output into these notes; the synthesized Enter key did not activate a button in headless Edge (dialog checked with a click).

**Reviewer (T10.1):** provisional PASS with no blockers; it read files and the evidence and ran no commands (no shell). Fixed in the next commit: (1) PowerShell had eaten characters in backticked text in `RESULTS.md` and in the Step 8 notes (for example `node`, `aria-expanded`, `footer`), both rewritten from literal text; (2) `RESULTS.md` now holds the raw command results and the scope checks; (3) its sentence about the 390px Memory height contradicted its own table, replaced with the reason (the 7th gig); (4) the panel now says "Not built yet" as its heading, with the control name in bold in the text. Left as they are, for Shara: the gap announcement reads "Gap: Nothing on giving feedback yet." (capital N, same as the visible text); the source `title` is loaded but the card shows only the stored citation and date, as the mock's single line does; a gig with no rating and no note draws an empty reaction strip (only ugly case 04 has that shape, and it is not in the demo); the date filter matches "Nov 12" text, so one day in two different years would collide; about 20 MB of PNGs are committed as plain images; `/segments` lands on `seg-001`, which has no stored source, so the first back card says "No sources yet."; the ribbon text at 390px is CSS generated text (same as the mock).
## Block 4 (Jan 1 2027)
### Step 1: setup and migration
- Branch `block-4-add-talk` from `main` at `bc9cf1a`. Commits: `105deda` Claude's PRD v0.12 (gig fields optional), `4c6565c` requirements.md, `45eded0` the migration.
- **Docker:** the engine was stopped (`docker info` failed on the pipe `dockerDesktopLinuxEngine`). Started Docker Desktop from `C:\Program Files\Docker\Docker\Docker Desktop.exe`; the engine answered within 5 seconds, Server Version 29.2.0. No Windows prompt appeared.
- **Migration** `migrations/20270101183310_gig_optional_minutes_audience_rating.sql` (made with `local migration create`; three `alter table public.gig alter column ... drop not null`). `aws amplifygen3 local run` applied it at boot: `local migration list` shows 7 applied, 0 pending, no drift. `information_schema`: `minutes`, `audience`, `rating` are nullable; `venue` and `date` stay not null. The range checks stay (a null passes a check; a value does not): in a rolled-back transaction a gig with no minutes, audience or rating inserted fine, and a gig with rating 6 failed `gig_rating_check`. `select count(*) from gig` afterwards: 0. `local db lint`: exactly the one known warning (`no_api_grant` on `usage_counter`, intended). `tests/sql-columns.test.mjs` and `tests/fixtures.test.mjs`: 17 pass, 0 fail.
- **Surprise:** `aws amplifygen3 local run` does not return; it holds the shell with the dev server. It timed out my call at 300 s although the backend was healthy after a few seconds. Later blocks must run it in the background. Cleanup: `local stop`, then `taskkill /PID 4136 /T /F` for the recorded dev-server pid; ports free; `git status` clean except the new migration. Deployed behaviour of the migration is unverified (nothing is deployed).
### Steps 1 to 8: the build
- **Step 1** (`8fe3afc`): `contract/gig.js` makes `minutes`, `audience`, `rating` optional (absent or null, limits kept); `tests/gig-optional.test.mjs`, red once (`minutes` made required again: `gig.minutes MISSING_FIELD`). `lib/ui/model.ts`, `components/Ticket.tsx` and `components/MemoryBoard.tsx` are null-safe for a gig without minutes or audience (the null-rating fix named for Claude). `.gitattributes` gained `*.pptx binary`. A PowerShell `Set-Content` run on UTF-8 files garbled the middle dot in `Ticket.tsx`; restored with `git checkout` and redone with the edit tool (lesson: Windows PowerShell 5 rewrites UTF-8 as ANSI, and a double-quoted here-string eats backticks; the first version of these notes was garbled the same way and was rewritten).
- **Step 2** (`d8552f2`): `lib/ingest/zip.js`, `pptx.js`, `draft.js`, `combine.js`; `scripts/make-sample-pptx.mjs` (zlib only; two runs give the same file hash) builds `demo/riverside-sample.pptx` (9 slides, 6,879 bytes) and the ugly case 15 (`contract/fixtures/ugly/15-binary-numbers-only.pptx`, 3,516 bytes); `demo/riverside-sample-draft.md`; one invented source `src-005` on `seg-001`. `tests/ingest.test.mjs` has 11 tests, red once (the number-only rule disabled: the digits `1`, `2`, `3` showed up as boxes); the ugly-manifest test got case 15, red once (file renamed). Python's `zipfile.testzip()` accepts the sample deck. The deck is minimal: it reads in our reader, but it has no slide master or theme, so it is not promised to open in PowerPoint. The 64 MB total-inflate budget is in `pptx.js`; `zip.js` enforces the per-entry cap.
- **Step 3** (`a452706`, `87e9528`): `server/verify.js`, `split-prompt.js`, `split-request.js`, `call-cap.js`, `nova.js`, `app/api/split/route.ts`; `@aws-sdk/client-bedrock-runtime` 3.1193.0 exact (npm also moved a few shared `@aws-sdk/*` transitive patch versions in the lockfile; `npm audit` still shows only the known `better-auth` finding). `npm run build` with `AWS_PROFILE=none` and empty credential file paths: exit 0. Tests: `tests/split-verify.test.mjs` (22 hand-made replies plus one real), `tests/split-request.test.mjs`. Red runs: the skipped-at-end check removed, the tag escaping removed, the origin check returning true, the call cap limit removed: each failed. Live calls: 16 at most, about $0.016 at the ledger price, all in `docs/COSTS.md`. Deviation from design.md section 5: `maxTokens` is `min(8000, max(1000, 300 + 24 x paragraphs))`, not `300 + 8 x paragraphs`, after the first live reply was cut off at 620 tokens.
- **Step 4** (`96b8589`): `lib/segments.js`, `lib/split-client.js`; `tests/segments.test.mjs` has 11 tests, red once (the coverage check in `draftsFromGroups` removed). A real recorded reply turns into segments whose texts joined equal the version's source text.
- **Step 5** (`4135a12`): `lib/demo-store.js`, `components/SavedScreen.tsx`; the Memory and segment pages read this browser's saved talks; `/segments/[id]` now has `dynamicParams = true`. `tests/demo-store.test.mjs` has 10 tests, red once (a `fetch` call added to the save).
- **Step 6** (`eab1b94`): `/add` (`AddTalkScreen`, `AddRail`, `ProposedRow`, `BackfillRows`, `ConfirmDialog`), the extra CSS rules of `add.html` and `diff.html` in `app/globals.css`, nav order as in `add.html`. One addition to the mock: a fifth control, "Minutes", on each proposed card (minutes must be editable).
- **Step 7** (`6d74ac6`): `lib/diff.js`, `lib/version-match.js`, `/changes/[talkId]`; `tests/diff.test.mjs` has 10 tests, red once (threshold 0.5 changed to 0.4).
- **Step 8:** draft PR #3 opened, CI green on the first run (run 53186109561, 37 s). `scripts/drive-browser.mjs` (Node built-ins only, Edge over its debugging port): `add-fallback` 7 pass, `add-shots` 1 pass, `add-save` 7 pass, `changes` 10 pass, `keyboard` 6 pass, `backfill` 5 pass, `add-live --live` pass (`source=model`, in=956 out=147, one group). Screenshots under `screenshots/block-4/` are JPEG at 390 and 1440, 280 KB to 740 KB each, against Block 3's 1 to 5 MB PNGs.
- **Reviewer (provisional PASS, no shell):** no blockers. Non-blocking notes acted on: a one-segment model answer now tells the speaker to use Split here; the simple-split tape no longer says "did not check out" when the model was never asked. Left for Claude: the PRD G4 `replaces_segment_id` carry-over of tallies into a new version was not built (one migration only), so a saved version starts with empty tallies.
- **Not verified:** the dialog's Enter key (same synthesized-key limit as Block 3); PowerPoint opening the sample deck; the new migration on a deployed database.
## Block 5 (Jan 1 2027)
### Steps 1 to 7: the build
- **Setup:** `7d5b925` Claude's Block 5 setup on `main`; branch `block-5-build`; `a2647e5` PRD v0.14 and the steering files; `7e59734` requirements; `d60d82d` design and requirement amendments; `0ee4b66` tasks (and the change that `EMPTY_REPLY` shows zero cards and a written line instead of the fallback).
- **Step 1** (`7c3b7c4`): `lib/candidates.js`, `invite-form.js`, `fit.js`, `fallback-pick.js`, `outline-rows.js`; `tests/candidates.test.mjs` (8 tests) and `tests/fit.test.mjs` (9 tests). Red once each: the live filter removed (`seg-008`, `seg-010` and `seg-011` came back), and the fallback sort made ascending.
- **Step 2** (`4642863`): `server/verify-pick.js`, `pick-prompt.js`, `pick-request.js`, `nova.js` (`converse()`, with `converseSplit` kept as an alias), `app/api/pick/route.ts`, ugly cases 16 to 18. `tests/verify-pick.test.mjs` and `tests/pick-request.test.mjs`. Red runs: the quote window 9 changed to 10; the tag escaping removed; the only-from check removed; a renamed ugly file. `npm run build` with `AWS_PROFILE=none` and empty credential file paths: exit 0. Surprise: the first live request got `400 BAD_SHAPE` because the browser-side candidate list still carried `talkTitle`, which the server (correctly) does not accept; the client now sends exactly the seven fields. First live call through the route: 1040 in, 78 out, fence stripped, 4 picks, 1 gap.
- **Step 3** (`1b5a6bc`): `lib/pick-cache.js`, `lib/pick-client.js`, `lib/ui/pick-copy.ts`; `lib/demo-store.js` gets `outlines` and `saveOutline`. Found while testing: the contract lets a saved outline name a segment that no longer exists (PRD v0.9), so `validateExportFile` accepted a pick for `seg-nope`; `saveOutline` now checks the ids itself. `tests/pick-client.test.mjs` (12 tests) and 6 new demo-store tests; red: the `EMPTY_REPLY` branch removed, the cache write removed, a `fetch` added to the outline save.
- **Step 4** (`91d2010`): `InviteEditor`, the Build screen as a client component, `OutlineCard` with move up, move down and remove, the tapes, `Tally` now draws "New" with a hidden "Not rated yet"; `InviteNote.tsx` deleted (no longer used). `tests/render.test.mjs` now compiles `lib/ui/demo.ts` with `resolveJsonModule` and asserts the editable note.
- **Step 5** (`3bb4828`): `lib/script-text.js`, `OutlineStamps`; `tests/script-text.test.mjs` (5 tests), red once ("To write" changed to "Gap").
- **Step 6** (`7eafee5`): `demo/small-pilots-draft.md` (2,187 words, 9 stories, 17 minutes by `segments.estimateMinutes`), `demo/small-pilots.pptx` (9 slides, one notes page); `scripts/make-sample-pptx.mjs` checks the draft's size and exits 1 if it is off. A test found 6-word runs shared with Dana's talk ("decide in advance what would make you stop"); reworded.
- **Step 7:** `scripts/golden.mjs`. Both guards shown: no `--live` refuses, and a budget set to 5 refuses with "The ledger already holds 1 Block 5 calls". **Golden run 1 (6 live calls, calls 2 to 7 of 30): 6 of 6 invites pass and the model reply verified on 6 of 6.** Every reply was fenced (counted strips), no id was dropped, no `why` failed. Picks and totals: 4 picks 20/25, 3 picks 12/15, 1 pick 4/5, 6 picks 26/120 (never padded), 0 picks and 2 gaps for the no-fit invite, 1 pick 6/10 for the injection invite (no injected words anywhere). Tokens 1,037 to 1,053 in, 29 to 111 out per call. The block total so far is $0.003749 at the ledger price. `tests/verify-pick.test.mjs` re-verifies every recorded raw reply; red once (a total changed by 1).
