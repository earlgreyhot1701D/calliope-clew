# Kiro notes

Running notes for the article: what specs caught, what the hooks and reviewer found, where the Amplify skill helped or fought, cost per model call, surprises.

## Dec 20 2026, Block 0
- Repo setup written by Claude from the PRD: AGENTS.md, 7 steering files, reviewer agent, .kiroignore (sandbox file removed Dec 20, Shara's call).
- SPIKE-001 (before Kiro): Gamma .pptx text reads in order with plain zip + XML; no speaker notes in Gamma exports.

## Spikes index (Block 1, all discarded in Block 2)
| Spike | Folder | Result |
|---|---|---|
| S6 | `spikes/s6-nova/`, `spikes/s6-cost/` | PASS (Dec 20 2026) |
| S2 | `spikes/s2-amplify/` | PASS (Dec 20 2026) |
| S3 | none (output pasted here) | PASS with caveat (Dec 20 2026) |
| S4 | `spikes/s4/` | not started |
| S5 | none (text here) | official docs found; ping test running |

## Dec 20 2026, Block 1, S2/S3 in progress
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

## S3: PASS (Dec 20 2026), with a caveat on "unprompted"
Pass line: "`list-installed-skills --agent kiro` shows it, and Kiro uses it unprompted in S2".
- `aws agent-toolkit list-installed-skills --agent kiro` shows `aws-amplify` (output above).
- Unprompted uses, no one told Kiro to do these: used `aws amplifygen3` and not Gen 2 or any other CLI; ran `app list` and `app get --app <name>` before the first deploy (skill Critical Rule 1 and the Option C check); passed `--no-cache-components` to `create-next-app` (skill warning); wrote `owner_id text default auth.uid()` with RLS and grants in the migration (skill rule 4); read the backend URL and key from `backend info`; stopped to report Docker instead of switching paths; used the skill's own check script; waited for the preview deploy go (Shara had pre-approved it).
- Caveat: Kiro loaded the skill itself when T-S2.2 began, but T-S2.2's text says "Read the skill", so the first load followed the spec. Everything after the load followed the skill without a prompt. If Shara reads "unprompted" as "before any task text says so", this is a PASS with a judgment call.
- Friction: none in the skill. The skill's check script prints `test user:` lines the agent must delete, which the tool output dropped twice (see 8a).

## S5 evidence so far (Dec 20 2026)
Official AWS docs now found and read:
- https://docs.aws.amazon.com/amplify/latest/userguide/backend-capacity.html, section "When Amplify pauses a backend": on the free plan the backend is paused when none of its branches has been used for 7 days, or when it uses up its monthly BCU-hours; every branch is paused; data is kept; **a request does not resume it**; a deployment to a paused backend stops at once; you cannot pause it yourself. Resume with `aws amplifygen3 backend resume --app <name>`, which runs in the background.
- https://docs.aws.amazon.com/amplify/latest/userguide/deploy-backend.html says the same, and that a backend with no traffic for 5 minutes goes to sleep (not a pause) and wakes in seconds, with no compute charge while asleep.
- https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html: Basic is $0 per month; "On the Basic plan, Amplify pauses backends after 7 days of inactivity"; backend compute 100 BCU-hours per backend; database storage up to 2 GB-months per account and 1 GiB per branch (a branch at 1 GiB pauses the backend); up to 2 backends and 25 apps.
- So the PRD's claim (R3) is **verified by official docs**, not just Shara's notes.
- Consequence for the keep-alive plan: a ping that only loads the website may not count as backend use, and a missed week cannot fix itself because a request will not wake a paused backend. The ping must be a real backend request, and it must run well inside 7 days.
- Test in progress: baseline `LastUsedAt` 2026-12-20 18:35 PST (sampled with lag), BCU-hours 0.1297. A single `GET <backend>/health` at 18:43:59 PST returned 200. Checking `LastUsedAt` later shows whether `/health` alone counts as use.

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
