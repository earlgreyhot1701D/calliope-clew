# Calliope Clew: risk register

Updated Dec 20 2026. Reviewed at every block gate.

| # | Risk | Likelihood | Impact | Plan | Owner |
|---|---|---|---|---|---|
| R1 | Amplify Gen 3 launched in early Dec 2026; docs thin, rough edges | High | Days lost | Block 1 spikes before real code; take the simplest working path | Kiro runs, Shara decides |
| R2 | Per-user access on the data API unclear | Medium | Sign-in drops to STUB | Demo mode plus browser storage, said plainly in README | S2 |
| R3 | Basic plan pauses after 7 days idle; a request does not wake it (verified in official AWS docs, S5 Dec 20) | Medium | Ship gate fails during judging | S5; keep-alive until winners are announced | S5 |
| R4 | Bedrock usage billed outside the free plan | High | Small cost | Kiro sets up budget alerts and tags (S6); app daily cap in Blocks 2 and 7; ledger in docs/COSTS.md | Kiro, Shara sets amounts |
| R5 | Nova 2 Lite past its "EOL no sooner than Dec 2 2026" date | Low | Model swap | Active on Dec 20; legacy period at least 6 months covers judging; recheck before Block 5 | Claude |
| R6 | Nova 2 Lite has no structured outputs; bad JSON | Medium | Broken picks | Parse, validate, verify ids, deterministic fallback | Block 5 |
| R7 | Prompt injection through slide, draft, or invite text | Medium | Wrong or odd output | Data tags, schema check, id verify, fallback; ugly fixture line | Block 4, 5 |
| R8 | Demo mode abused to run up model cost | Low | Cost | Per-IP and per-session limits, daily cap | Block 7 |
| R9 | UI drifts from the mockup | Medium | Craft score | ui-fidelity steering, mock-to-build map, side-by-side PASS | Every UI block |
| R10 | Holidays and weekday hours shrink build time | High | Scope | STUB list and ahead-of-schedule shelf; ship by Jan 11 | Shara |
| R11 | Amplify Agent Toolkit skill behaves differently in Kiro | Low | Setup time | S3 | S3 |
| R12 | ~~Rules say Jan 15 and Jan 30~~ CLOSED Dec 20: the official rules page says only Jan 15, 2027, 11:59 PM PT | n/a | n/a | n/a | Claude |
| R13 | Third-party trademark shown in the demo video or on screen (official rules ban it without permission) | Medium | Entry at risk | Screen copy says "slide file (.pptx)"; no product names or logos in UI or video | Claude, Shara |
| R14 | Category tag missing on the submission | Low | Wrong or no category | Tag `#workplace-efficiency` is a checkbox in HACKATHON-RULES.md | Shara |
| R15 | The Gen 3 app can't be tagged, so its cost doesn't show under Project=CalliopeClew | High | Cost number for the article is harder to find | Read Amplify cost by service in Cost Explorer; ledger notes the method | Kiro |
