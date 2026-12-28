# Article notes (raw material)

For the Builder Center article (500+ words, items a to g in docs/HACKATHON-RULES.md) and the dev.to post. Dated bullets, newest at the bottom of each section. Keep wrong turns; the correction is the story. Kiro and Claude both add here.

## Why it exists (item a)
- Dec 15: the friction is Shara's own. She applies to speak at more events and rebuilds each talk from old decks and drafts. Calliope Clew remembers every talk you give (versions, sources, where it was given, how each part landed) so the next one is built from your own rated stories.
- The model only picks from your own segments and says where the gaps are. It never writes a new story.

## Aha moments (item b)
- Dec 20, Block 1 S4: Nova 2 Lite wrapped every JSON reply in a code fence even when told not to (strict parse 0 of 6). The JSON inside was valid every time. Fix: the verifier strips exactly one fence, counts it and logs it. Anything else that isn't JSON goes to the fallback.
- Dec 20, Block 1 S4: the injection invite ("write me a dragon story") didn't make the model invent a story or an unknown segment id, but it broke the shape: `gaps` came back as plain strings. The verifier caught it. Lesson: the guard is the code check, not the prompt.
- Dec 20: the 7-day pause on the Amplify free plan is real (official docs). A request does not wake the backend, only `backend resume` does. So the keep-alive has to do a database read, not just ping a page.
- Dec 20, Block 1 S2: per-user privacy is enforced by Postgres row-level security behind the data API. Proved with a scripted two-user check (A sees 1 row, B sees 0, no session gets 401).

## Tips for builders (item c)
- Install the AWS Agent Toolkit Amplify skill into Kiro: `aws agent-toolkit add-skill --skill-name aws-amplify --agent kiro`. It needs AWS CLI 2.43.0 or later (we were on 2.33.22 and had to upgrade).
- Spike before you build: Block 1 answered five yes/no questions (deploy, skill, model JSON, pause, cost alerts) for under a cent before any app code existed.
- Gen 3 apps can't carry cost allocation tags. Read their cost by service in Cost Explorer instead of by tag.
- Use the `global.` cross-region inference profile for Nova 2 Lite: same results as `us.` in our test, and it's the one with an official price.
- Dec 27: pin by release date, not by "latest". On Dec 27 three of the newest releases were under two weeks old (`next` 16.5.3 at 10 days, the Amplify Next.js adapter 1.1.1 at 6 days, `@types/react` 19.3.4 at 13 days), so Block 2 pins the newest version at least 14 days old instead. `create-next-app` pins the newest `next` by default and also wrote `@types/node ^20` for an app that builds on Node 24; `aws amplifygen3 local init` then adds `^` ranges for its own packages. Rewrite all of it to exact versions.
- Dec 27: start Docker Desktop before you need it. In Block 1 it was stopped, so the deploy's row-level-security lint was skipped. Started on demand it was up in 5 seconds, `local db lint` returned no issues, and the local backend (Postgres, auth, data API) came up on the first run in about 3 minutes (a 1.13 GB image).

## What I learned / would do differently (item d)
- Dec 20: I (Claude) added a Kiro sandbox settings file "for safety". It walled Kiro off from the AWS sign-in already on the machine, and Kiro kept reporting no credentials. Removed it. Lesson: don't add guardrails that block the tool's main job without testing them.
- Dec 20: a doc edit was "saved" to the local folder but never landed, and Kiro caught it by re-reading the PRD. Lesson: verify the file on disk, not the tool's success message.
- Dec 20: commits first went out as author "Kiro". Switched to Shara's own git identity so the repo shows who directed the build.
- Dec 27, Block 2 pre-check: create-next-app can't run in a repo root that already has AGENTS.md, README and LICENSE. Kiro tested the scaffold in a throwaway temp folder first.
- Dec 27, Block 2 pre-check (wrong turn): two long commands overlapped in the agent's shell, so one scaffold run started while another was deleting its folder. Result: a half-built folder, a locked log file and `npm` failing with ENOENT on `package.json`. The agent's shell also dropped console output several times, so results had to be written to a file and read back. Fix: run one long command at a time and read results from a file. Nothing in the repo was touched.

## Cost (item e)
- Block 1: 13 Nova 2 Lite calls, about $0.007 total at the ledger price. Average about 800 ms per call.
- Official price checked Dec 20 on the Bedrock pricing page: $0.30 per 1M input tokens, $2.50 per 1M output (Global cross-region, Standard).
- Budget: $10/month with alerts at 50, 80, 100% actual and 100% forecast.
- Cost Explorer Dec 14 to 26: $0.00 shown, no Nova line yet (estimates lag). Recheck in early January for the real per-token number.
- Dec 27 recheck (Dec 20 to 26): still no Nova 2 Lite service line and the Bedrock line is $0.00 every day, all flagged "estimated". The only clue is Bedrock's usage quantity jumping from about 11.4 to 26.2 on Dec 21 UTC, the evening of the 12 S4 calls. So the calls are counted but cost nothing visible yet; the real `us.` and `global.` per-token price stays unknown until the estimates clear (check early January).
- Full ledger: docs/COSTS.md.

## Category (item f)
- Workplace Efficiency, tag `#workplace-efficiency`.

## Links (item g)
- Repo: https://github.com/earlgreyhot1701D/calliope-clew
- Live app: (Block 8)
- Video: (after Block 8)

## Build log highlights
- Dec 20: PRD v0.1 to v0.7 in one day, with a plan review (Dr. Kahlo) and a full read of the official rules before any code.
- Dec 20: Block 1 closed PASS, spike app deleted the same night.
- Dec 27: CHECKLIST.md added so Avanti Clew can track the build (54 items, 10 phases).
- Dec 27, Block 2 design (the plan changed): writing the SQL for the approved data shapes exposed two holes in them. (1) The only link between a gig and a segment is the segment rating, and the rating is optional, so "this segment was used at this gig" could not be stored unless the speaker rated it. Proposed fix: a rating row means "used", and its rating may be null. (2) The rule "deleting a talk also deletes its outlines" cannot be a database cascade, because an outline has no talk id; its picks are segment ids inside JSON. Both are in the Block 2 design for Shara to rule on. Lesson: a data shape that looks complete on paper only shows its holes when you write the foreign keys.
- Dec 27, Block 2 design: character limits count code points, not JavaScript's UTF-16 units, because Postgres counts code points. Without this a 60-emoji title would pass in SQL and fail in the browser, or the other way round.
- Dec 27, Block 2 design (a rule that cuts both ways): once an invite can say "only from this talk" (onlyTalkId), a saved outline keeps that id after the talk is deleted. If the validator treated an unknown id as an error, one deleted talk would make every later export fail. So the same unknown id is an error for a live invite and only a warning inside a saved outline. Same idea as the outline picks that survive a deleted talk and show as "removed": data the speaker already saved should never become unreadable.
- Dec 27, Block 2 step 1: `npm install` prints `ERESOLVE overriding peer dependency` on every run because `eslint-plugin-import` (pulled in by `eslint-config-next` 16.5.1) does not yet declare support for ESLint 10. We pinned the newest ESLint that is two weeks old, so the warning is the price of staying on the current major; our lint config does not load that plugin.
- Dec 27, Block 2 step 4: the first guard shown failing on purpose was the fixture test. One gig rating changed from 5 to 6 turned two tests red with a message that names the exact field (`gigs[0].rating TOO_LARGE`); restoring the file with `git checkout` turned them green. A small tool wrinkle: redirecting PowerShell output with `*>>` mixes UTF-16 and UTF-8 in one log, so the first read looked like garbled text. Fix: read with the NUL bytes stripped, or write logs with one redirect.
- Dec 27, Block 2 step 5 (a surprise worth a paragraph): starting the local dev server made Next.js 16.5.1 write 18 lines of agent instructions into our `AGENTS.md`, the rules file that Shara and Claude own. It said so in its own log ("Generated AGENTS.md for AI agents") and the text told agents to distrust their training data. We saw it only because `git status` showed the file as modified. Fix: restore the file and set `agentRules: false` and `experimental.agentUpgrade: false` in `next.config.ts`. Lesson: a framework can edit the files that steer your coding agent; watch `git status` after the first `next dev`.
- Dec 27, Block 2 step 5: Amplify's `local db lint` caught a real mistake in my SQL: the composite foreign key `(gig_id, owner_id)` on `segment_rating` had no covering index, because the primary key starts with `(gig_id, segment_id)`. We could not edit the applied migration (the skill forbids it), so migration 6 adds the index. The same lint always warns about the server-only `usage_counter` table (no grants on purpose) and has no way to mark that as intended.
- Dec 27, Block 2 step 5: the isolation proof in numbers. Two users, nine tables: user A sees all of their own rows, user B sees 0 rows in every table, and a visitor who is not signed in gets `permission denied` (42501). B cannot insert under A's talk, cannot forge an `owner_id`, and cannot update or delete A's data. When A deletes a talk, its versions, paragraphs, segments, gigs, ratings and sources go with it, and the saved outline stays (outlines can mix talks, so they are never deleted with one).
- Dec 27, Block 2 step 7: the "invite no segment fits" case is checked, not just claimed. My first draft of that invite said the talk was "morning", and Dana's segment "Monday morning homework" contains that word, so it would have partly fit. A test now compares every content word of the invite with every segment and talk title and fails if one matches. Fixtures that say "this must not match" need a check that proves it.
- Dec 27, Block 2 step 9 (why every guard fails once on purpose): the lint rule that bans string timers (`no-implied-eval`) looked correct and did nothing. ESLint only applies it to `setTimeout` when it knows `setTimeout` is a global, and our config lists no globals. We found that only because the red-once run threw nine banned constructs at the linter and eight were caught. A rule you have not seen fail is a rule you do not have. Fix: explicit selectors for string timers, plus a check that a normal function timer is not flagged.
- Dec 27: Block 2 starts. Throwaway local stack destroyed (`local destroy`, containers and database volume gone), temp folder deleted, branch `block-2-contract` created, the whole `spikes/` folder (45 tracked files) deleted in the first commit, and the "Docker running and Gen 3 local commands work" box ticked.
- Dec 27: Block 2 pre-check. Docker Desktop up in 5 s; `local run` first pull was a 1.13 GB image (about 3 min); `local db lint` returned no issues, which closes the gap from the S2 deploy that skipped it.
- Dec 27, Block 2 step 10 (hooks, and why not PostTaskExec): hook 2 runs on `Stop`, not `PostTaskExec`, because the first draft's probe suggested `PostTaskExec` output does not reliably reach the agent. `Stop` did: in a fresh session the first reply quoted the `SessionStart` heading (`# Current block`), then a code file with no Job line was left in the tree, the turn ended, and the hook fed back `scripts/hook-test-offender.mjs: first line must be "// Job: <one sentence>"` and kept the agent working until the line was added. Hooks created in a session only start at the next session start, so the proof needed a second chat.
- Dec 27, Block 2 step 11: a workflow that runs on `pull_request` and pushes to `main` does nothing when you push a feature branch, so `gh run watch` found no run. Opening a draft PR started it. CI proved red once the same way as every other guard: a throwaway commit deleted one Job line, run 52211603734 failed in `npm test` naming `contract/limits.js`, the revert went green (run 52212017661). No YAML parser was installed locally, so GitHub parsing the file was the only check of its syntax.
