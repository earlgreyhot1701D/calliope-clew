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

## What I learned / would do differently (item d)
- Dec 20: I (Claude) added a Kiro sandbox settings file "for safety". It walled Kiro off from the AWS sign-in already on the machine, and Kiro kept reporting no credentials. Removed it. Lesson: don't add guardrails that block the tool's main job without testing them.
- Dec 20: a doc edit was "saved" to the local folder but never landed, and Kiro caught it by re-reading the PRD. Lesson: verify the file on disk, not the tool's success message.
- Dec 20: commits first went out as author "Kiro". Switched to Shara's own git identity so the repo shows who directed the build.
- Dec 28, Block 2 pre-check: create-next-app can't run in a repo root that already has AGENTS.md, README and LICENSE. Kiro tested the scaffold in a throwaway temp folder first.

## Cost (item e)
- Block 1: 13 Nova 2 Lite calls, about $0.007 total at the ledger price. Average about 800 ms per call.
- Official price checked Dec 20 on the Bedrock pricing page: $0.30 per 1M input tokens, $2.50 per 1M output (Global cross-region, Standard).
- Budget: $10/month with alerts at 50, 80, 100% actual and 100% forecast.
- Cost Explorer Dec 14 to 26: $0.00 shown, no Nova line yet (estimates lag). Recheck in early January for the real per-token number.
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
- Dec 28: Block 2 pre-check. Docker Desktop up in 5 s; `local run` first pull was a 1.13 GB image (about 3 min); `local db lint` returned no issues, which closes the gap from the S2 deploy that skipped it.
