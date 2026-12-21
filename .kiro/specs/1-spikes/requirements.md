# Block 1 requirements: spikes S2 to S6

Tier: **Spike.** Disposition: discard. Source: `docs/prd.md` G11 (v0.4). Questions and pass lines below are copied word for word. Acceptance criteria use EARS (WHEN / WHILE / IF ... THEN / WHERE, "the system" is Kiro working in this repo and AWS account 831889733571).

## Block rules (apply to every spike)

- R-1. The system shall touch only `.kiro/specs/1-spikes/**`, `spikes/**`, `KIRO-NOTES.md`, `docs/COSTS.md`, `docs/current-block.md` and git metadata.
- R-2. The system shall not create tests, pin dependencies, edit the README, or write app code.
- R-3. The system shall use the `default` AWS profile and region `us-east-1`, never `--profile`, and shall not create IAM users, access keys, SSO config or named profiles.
- R-4. IF credentials are missing or expired THEN the system shall run `aws login` and Shara clicks once in the browser.
- R-5. The system shall never see, type or commit a secret. IF a step needs a secret THEN the system shall stop and tell Shara what to set and where.
- R-6. The system shall make at most 13 live model calls in this block (S6 one, S4 six plus up to six reruns). IF a call beyond 13 is needed THEN the system shall ask Shara first.
- R-7. WHEN a live model call is made THEN the system shall log it in `docs/COSTS.md` (date, what, model, input tokens, output tokens, cost, running total).
- R-8. IF a spike still fails after three tries THEN the system shall stop, report, and record FAIL ("No, not on this stack" is a real answer).
- R-9. The system shall deploy to a preview only, only during S2, and only after Shara says go. No production deploys.
- R-10. WHEN a spike ends, either answer, THEN the system shall write PASS or FAIL with evidence (command output, preview URL, cost per call) in `KIRO-NOTES.md` and add the spike's folder to the spikes index in `KIRO-NOTES.md`.
- R-11. The system shall not add `// Job:` lines to spike files (spike code is discarded in Block 2).
- R-12. IF Docker is needed and its daemon is not running THEN the system shall report it and propose the cloud-build path, and shall not fix Docker.
- R-13. Order of work: S6, then S2 (with S3 recorded after it), then S4, then S5 (docs check first, console check during S2).

---

## S6. Reach Nova 2 Lite directly and put cost tracking in place

**Question:** Can Kiro reach Nova 2 Lite directly and put cost tracking in place?

**Pass:** One test call answers and is logged in `docs/COSTS.md`; budget alerts and tags exist (Bedrock alarm is a STUB) and a test notification reaches Shara

**Acceptance criteria**
- S6.1. WHEN the system calls `us.amazon.nova-2-lite-v1:0` through the Converse API in us-east-1 THEN it shall receive an answer and record input tokens, output tokens and latency.
- S6.2. WHEN the test call finishes THEN the system shall log it in `docs/COSTS.md` with a cost computed from a cited price (page and date).
- S6.3. WHEN Shara supplies the email THEN the system shall create a monthly cost budget of $10 with email alerts at 50%, 80% and 100% of actual spend and 100% of forecasted spend, and Shara's email shall not be written to any committed file.
- S6.4. WHEN the budget is created THEN the system shall prove all four alerts exist with `aws budgets describe-notifications-for-budget`.
- S6.5. The system shall tag every resource it creates that supports tags with `Project=CalliopeClew`, `Env=preview|production`, `Owner=shara`, `Purpose=hackathon-amplify`.
- S6.6. WHEN a tagged resource exists THEN the system shall try to activate `Project` as a cost allocation tag, and IF the CLI refuses THEN it shall tell Shara to click it in Billing.
- S6.7. The system shall record the Bedrock CloudWatch alarm as a STUB and the app daily cap as "table in Block 2, guard in Block 7" in `docs/COSTS.md`.
- S6.8. **Amendment (Shara, Dec 20):** AWS Budgets sends no confirmation email for direct email alerts, so "a test notification reaches Shara" is proved by S6.4, not by waiting on an inbox. The PRD pass line above is unchanged and needs a dated PRD edit by Claude.
- S6.9. Stop after three failed tries (R-8).

---

## S2. Init, run and deploy a Gen 3 Next.js app with per-user data

**Question:** Can Kiro, with the Amplify skill, init, run and deploy a Gen 3 Next.js app with one Postgres table read and written through the data API, with per-user access?

**Pass:** Preview URL returns a row written by a signed-in user, and a second user cannot read it

**Acceptance criteria**
- S2.1. WHEN S6 has passed THEN the system shall install the skill with `aws agent-toolkit add-skill --skill-name aws-amplify --agent kiro` and confirm the AWS CLI is 2.43.0 or later.
- S2.2. WHEN the skill is installed THEN the system shall init a Gen 3 Next.js app under `spikes/s2-amplify/` using the skill, with the Node 24 build.
- S2.3. The system shall create one Postgres table with an owner column through `migrations/`-style SQL inside `spikes/s2-amplify/`, and read and write it through the generated data API.
- S2.4. WHEN the system is ready to deploy THEN it shall ask Shara for "go" and deploy to a preview only.
- S2.5. WHEN two real accounts exist THEN the system shall record both parts, with no session cookie or token shared with Kiro (R-5): (8a) Shara signs in as A in a normal window and as B in a private window, and reports that A sees the row A wrote and B does not; (8b) Kiro calls the preview's data API with no session or token and records that it returns nothing (status code and result).
- S2.6. IF plain email sign-in is not available THEN the system shall ask Shara before trying any other sign-in method.
- S2.7. IF the per-user rule can only be enforced in the browser and not on the server THEN the system shall record FAIL, which triggers the PRD G7 fallback (sign-in drops to STUB).
- S2.8. IF a running Docker daemon is required THEN the system shall report it and propose the cloud-build path (R-12).
- S2.9. WHEN the preview exists THEN the system shall tag its resources (S6.5) and record the preview URL and region in `KIRO-NOTES.md`.
- S2.10. WHEN password reset settings are visible THEN the system shall record whether expiration is managed by Amplify auth (PRD G9 item 5).
- S2.11. Stop after three failed tries (R-8).

---

## S3. Amplify skill loads in Kiro

**Question:** Does the Agent Toolkit Amplify skill load in Kiro?

**Pass:** `list-installed-skills --agent kiro` shows it, and Kiro uses it unprompted in S2

**Acceptance criteria**
- S3.1. WHEN the skill is installed THEN `aws agent-toolkit list-installed-skills --agent kiro` shall show `aws-amplify`, and the system shall paste the output into `KIRO-NOTES.md`.
- S3.2. WHILE S2 runs THEN the system shall note each point where it used the skill without being told to, and each point where it did not.
- S3.3. IF the skill is listed but never used unprompted in S2 THEN the system shall record FAIL for S3 with the reason.
- S3.4. S3 is marked only after S2 finishes.

---

## S4. Nova 2 Lite returns valid pick JSON

**Question:** Can Nova 2 Lite return valid pick JSON that survives the M2 verifier?

**Pass:** 5 of 6 golden invites pass with no unknown ids; cost per call recorded

**Acceptance criteria**
- S4.1. The system shall build throwaway candidates and six invites in `spikes/s4/`, including a no-fit invite, a 5-minute invite, a 120-minute invite and an injection line in the source text.
- S4.2. WHEN calling the model THEN the system shall send candidates and invite text inside labelled data tags, and only after Shara has OK'd the number of calls (R-6).
- S4.3. WHEN a reply arrives THEN the system shall parse JSON in code, schema-check it, drop unknown and duplicate ids (counting them), and check "why" is at most 120 chars and quotes no more than 8 words from a segment, per PRD G5 M2.
- S4.4. The system shall store the raw reply beside each verifier result so a FAIL shows why (bad JSON, unknown id, over budget).
- S4.5. WHEN all six invites are run THEN the system shall count how many pass with no unknown ids and record it against "5 of 6".
- S4.6. The system shall log every call and the cost per call in `docs/COSTS.md` (R-7).
- S4.7. Logs and notes shall hold ids, counts and timings only, not talk text.
- S4.8. IF a reply is invalid JSON THEN the system shall treat it as a failed invite, not repair it silently.
- S4.9. The system shall use at most 12 calls (six plus up to six reruns) with S6's one, within the cap of 13 (R-6). Stop after three failed tries (R-8).

---

## S5. Does the Basic plan pause, and does a ping keep it awake?

**Question:** Does the Basic plan pause, and does a scheduled ping keep it awake?

**Pass:** Documented answer from the console or docs, plus a working keep-alive plan

**Acceptance criteria**
- S5.1. The system shall first search the official Amplify docs and pricing for any idle pause on the Basic plan, and cite page and date.
- S5.2. WHEN the S2 app exists THEN the system shall check the console for any pause or idle setting and record what it shows.
- S5.3. IF no official source states the 7-day pause THEN the system shall record the claim as "unverified" with what was searched.
- S5.4. The system shall write a keep-alive plan (a scheduled GitHub Action calling a read-only health route every 3 days until winners are announced) as text in `KIRO-NOTES.md`. It shall not build the action, which is Block 8.
- S5.5. WHERE the plan can be tested cheaply against the S2 preview THEN the system shall call the health route once and record the result.
- S5.6. Stop after three failed tries (R-8).

---

## Done when

Each of S2 to S6 has a written PASS or FAIL in `KIRO-NOTES.md` with evidence. The reviewer then answers: pass or fail, is anything from a spike still here, does this move toward the done line.

## Items for Claude or Shara (outside this spec's file allowlist)
- Dated PRD edit for the S6 pass line (S6.8) and the Nova price note.
- The `global.` inference profile question before Block 5 (see `docs/COSTS.md`).
