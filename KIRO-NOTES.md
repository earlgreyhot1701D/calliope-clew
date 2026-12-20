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
