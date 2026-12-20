# Costs ledger

Owned by Kiro (see `.kiro/steering/costs.md`). Amounts and thresholds are Shara's.

## Alerts (fill in during Spike S6)
| Alert | Where | Threshold | Emails | Set up on |
|---|---|---|---|---|
| Monthly budget `CalliopeClew-monthly`, actual 50/80/100% | AWS Budgets | $10 per month; 50%, 80%, 100% of actual | Shara (set in the command, not stored in the repo) | Dec 20 2026 |
| Monthly budget `CalliopeClew-monthly`, forecast 100% | AWS Budgets | 100% of forecast | Shara | Dec 20 2026 |
| Nova invocations per day | CloudWatch + SNS | STUB (needs an SNS email confirmation) | Shara | not set up |
| App daily model cap | `server/guard.js` env | `UsageCounter` table in Block 2, guard in Block 7, N set by Shara | n/a | not built |

Tags on the budget: `Project=CalliopeClew`, `Env=preview`, `Owner=shara`, `Purpose=hackathon-amplify`. The `Project` cost allocation tag was already Active on the account (it is shared with other projects, so filter Cost Explorer on `Project=CalliopeClew`). Alerts proved Dec 20 2026 with `aws budgets describe-notifications-for-budget`: ACTUAL 50, 80, 100 and FORECASTED 100, all GREATER_THAN.

## Prices (cite page and date)
| Item | Price | Source | Checked |
|---|---|---|---|
| Nova 2 Lite input per 1M tokens, Global cross-region, Standard tier (official) | $0.30 | https://aws.amazon.com/bedrock/pricing/ (read by Shara) | Dec 20 2026 |
| Nova 2 Lite output per 1M tokens, Global cross-region, Standard tier (official) | $2.50 | https://aws.amazon.com/bedrock/pricing/ (read by Shara) | Dec 20 2026 |
| Nova 2 Lite input per 1M tokens, conservative ledger figure for the `us.` profile | $0.33 (not official) | https://docs.sim.ai/models/bedrock/amazon-nova-2-lite-v1-0 | Dec 20 2026 |
| Nova 2 Lite output per 1M tokens, conservative ledger figure for the `us.` profile | $2.75 (not official) | https://docs.sim.ai/models/bedrock/amazon-nova-2-lite-v1-0 | Dec 20 2026 |
| Amplify Basic plan | $0 | Amplify pricing | |

Price note: the official page lists the Geo (in-region) on-demand row as N/A for Nova 2 Lite, so the real price of our `us.` profile is unknown. The ledger uses $0.33 / $2.75 so costs are never understated. The real figure comes from Cost Explorer later. Before Block 5, Kiro proposes whether to switch to the `global.` inference profile, which has an official price.

## Live model calls during the build
| Date | What | Input tokens | Output tokens | Cost | Running total |
|---|---|---|---|---|---|
| Dec 20 2026 | S6 test call, "Reply with the single word: ready", `us.amazon.nova-2-lite-v1:0`, us-east-1, answered "ready", 470 ms | 53 | 4 | about $0.00003 (53 x 0.33/1M + 4 x 2.75/1M, conservative ledger figure; $0.000026 at the official global price) | about $0.00003 (1 of 13 calls) |

## Weekly totals (Cost Explorer)
| Week ending | Filter | Total | Checked by |
|---|---|---|---|
