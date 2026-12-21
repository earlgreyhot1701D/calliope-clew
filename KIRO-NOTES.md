# Kiro notes

Running notes for the article: what specs caught, what the hooks and reviewer found, where the Amplify skill helped or fought, cost per model call, surprises.

## Dec 20 2026, Block 0
- Repo setup written by Claude from the PRD: AGENTS.md, 7 steering files, reviewer agent, .kiroignore (sandbox file removed Dec 20, Shara's call).
- SPIKE-001 (before Kiro): Gamma .pptx text reads in order with plain zip + XML; no speaker notes in Gamma exports.

## Spikes index (Block 1, all discarded in Block 2)
| Spike | Folder | Result |
|---|---|---|
| S6 | `spikes/s6-nova/`, `spikes/s6-cost/` | PASS (Dec 20 2026) |
| S2 | `spikes/s2-amplify/` | not started |
| S3 | none (output pasted here) | not started, marked after S2 |
| S4 | `spikes/s4/` | not started |
| S5 | none (text here) | not started |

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
