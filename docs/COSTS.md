# Costs ledger

Owned by Kiro (see `.kiro/steering/costs.md`). Amounts and thresholds are Shara's.

## Alerts (fill in during Spike S6)
| Alert | Where | Threshold | Emails | Set up on |
|---|---|---|---|---|
| Monthly budget, actual 50/80/100% | AWS Budgets | | Shara | |
| Monthly budget, forecast 100% | AWS Budgets | | Shara | |
| Nova invocations per day | CloudWatch + SNS | | Shara | |
| App daily model cap | `server/guard.js` env | | n/a | |

## Prices (cite page and date)
| Item | Price | Source | Checked |
|---|---|---|---|
| Nova 2 Lite input per 1M tokens | $0.30 (global) or $0.33 (regional). UNVERIFIED, see note | https://models.litellm.ai/models/nova-2-lite ($0.30); https://docs.sim.ai/models/bedrock/amazon-nova-2-lite-v1-0 ($0.33) | Dec 20 2026 |
| Nova 2 Lite output per 1M tokens | $2.50 (global) or $2.75 (regional). UNVERIFIED, see note | same two pages | Dec 20 2026 |

Price note: the official Bedrock pricing page (https://aws.amazon.com/bedrock/pricing/) is rendered by JavaScript and could not be read by Kiro's fetch tool, and the AWS Price List API has no Nova entries. The rows above are third-party pages that disagree. This ledger uses the higher regional figures ($0.33 / $2.75) so costs are never understated. Shara or Kiro should confirm against the official page before the number goes in the article.
| Amplify Basic plan | $0 | Amplify pricing | |

## Live model calls during the build
| Date | What | Input tokens | Output tokens | Cost | Running total |
|---|---|---|---|---|---|
| Dec 20 2026 | S6 test call, "Reply with the single word: ready", `us.amazon.nova-2-lite-v1:0`, us-east-1, answered "ready", 470 ms | 53 | 4 | about $0.00003 (53 x 0.33/1M + 4 x 2.75/1M, price unverified) | about $0.00003 (1 of 13 calls) |

## Weekly totals (Cost Explorer)
| Week ending | Filter | Total | Checked by |
|---|---|---|---|
