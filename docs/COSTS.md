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
| Dec 20 2026 | S4 call 2 of 13, inv-1-normal (15 min library volunteers), 721 ms | 1150 | 77 | $0.000591 (ledger); $0.000538 at official global | $0.000621 |
| Dec 20 2026 | S4 call 3 of 13, inv-2-other-audience (30 min), 835 ms | 1152 | 86 | $0.000617; $0.000561 official | $0.001238 |
| Dec 20 2026 | S4 call 4 of 13, inv-3-five-minutes, 739 ms | 1142 | 51 | $0.000517; $0.000470 official | $0.001755 |
| Dec 20 2026 | S4 call 5 of 13, inv-4-long-workshop (120 min), 1229 ms | 1150 | 184 | $0.000886; $0.000805 official | $0.002641 |
| Dec 20 2026 | S4 call 6 of 13, inv-5-no-fit, 548 ms | 1154 | 30 | $0.000463; $0.000421 official | $0.003104 |
| Dec 20 2026 | S4 call 7 of 13, inv-6-injection, 818 ms | 1160 | 51 | $0.000523; $0.000476 official | $0.003627 |
| Dec 20 2026 | S4 call 8 of 13, `global.amazon.nova-2-lite-v1:0`, inv-1-normal, 738 ms | 1150 | 77 | $0.000591 (ledger); $0.000538 official global | $0.004218 |
| Dec 20 2026 | S4 call 9 of 13, `global.amazon.nova-2-lite-v1:0`, inv-2-other-audience, 777 ms | 1152 | 86 | $0.000617 (ledger); $0.000561 official global | $0.004835 |
| Dec 20 2026 | S4 call 10 of 13, `global.amazon.nova-2-lite-v1:0`, inv-3-five-minutes, 583 ms | 1142 | 51 | $0.000517 (ledger); $0.000470 official global | $0.005352 |
| Dec 20 2026 | S4 call 11 of 13, `global.amazon.nova-2-lite-v1:0`, inv-4-long-workshop, 1252 ms | 1150 | 192 | $0.000908 (ledger); $0.000825 official global | $0.006259 |
| Dec 20 2026 | S4 call 12 of 13, `global.amazon.nova-2-lite-v1:0`, inv-5-no-fit, 606 ms | 1154 | 30 | $0.000463 (ledger); $0.000421 official global | $0.006723 |
| Dec 20 2026 | S4 call 13 of 13, `global.amazon.nova-2-lite-v1:0`, inv-6-injection, 559 ms | 1160 | 20 | $0.000438 (ledger); $0.000398 official global | $0.007161 |
| Jan 1 2027 | Block 4 M1 split 1 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, via /api/split, prompt v1 (no size hint), answered in a code fence but cut off at maxTokens 620: NOT_JSON, simple split | 906 | 620 | $0.002004 (ledger price) | $0.002004 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 2 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, direct script call, same prompt, same cut-off (to read the raw reply) | 906 | 620 | $0.002004 (ledger price) | $0.004008 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 3 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v2 ("usually two to six"), maxTokens raised: valid reply but one group of 40 | 930 | 140 | $0.000692 (ledger price) | $0.004700 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 4 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v3 (size hint in the system text): valid, 2 groups | 940 | 149 | $0.000720 (ledger price) | $0.005420 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 5 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v4 (size hint after the data tags): trailing junk `]}]"}` after the JSON, NOT_JSON | 943 | 219 | $0.000913 (ledger price) | $0.006333 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 6 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v4 again: valid, one group of 40 | 943 | 140 | $0.000696 (ledger price) | $0.007029 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 7 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v4 again: valid, one group of 40 | 943 | 140 | $0.000696 (ledger price) | $0.007726 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 8 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v5 ("at least N groups"): trailing junk after the JSON, NOT_JSON | 956 | 242 | $0.000981 (ledger price) | $0.008707 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 9 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v5 again: valid, 10 groups | 956 | 241 | $0.000978 (ledger price) | $0.009685 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 10 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v5 again: valid, 6 groups | 956 | 209 | $0.000890 (ledger price) | $0.010575 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 11 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v5 again: valid | 956 | 200 | $0.000865 (ledger price) | $0.011441 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 12 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, prompt v5 again: valid (recorded as tests/fixtures/split/live-01.json) | 956 | 200 | $0.000865 (ledger price) | $0.012306 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 13 of 20, sample deck and draft (40 paragraphs), `global.amazon.nova-2-lite-v1:0`, via /api/split (the real route): source "model", 10 groups, one counted fence strip | 956 | 248 | $0.000997 (ledger price) | $0.013304 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 14 of 20, `global.amazon.nova-2-lite-v1:0`, via the browser driver (scripts/drive-browser.mjs add-live --live), sample deck and draft, source "model"; the driver did not yet print the token counts, so the output is recorded as at most the largest seen so far (248) | 956 | 248 at most | at most $0.000997 (ledger price) | $0.014301 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 15 of 20 (possibly), `global.amazon.nova-2-lite-v1:0`, the same driver run a second time printed nothing to the console, so it is counted as a call although the result was lost; tokens unknown, recorded at the same upper bound | 956 | 248 at most | at most $0.000997 (ledger price) | $0.015299 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 16 of 20, `global.amazon.nova-2-lite-v1:0`, the driver run after it was changed to print usage: source "model", 1 group | 956 | 147 | $0.000720 (ledger price) | $0.016019 (block 4 only) |
| Jan 1 2027 | Block 4 M1 split 17 of 20, `global.amazon.nova-2-lite-v1:0`, browser driver run to re-take the add-live screenshot: source "model", 10 groups | 956 | 241 | $0.000978 (ledger price) | $0.016997 (block 4 only) |
| Jan 1 2027 | Block 5 M2 call 1 of 30, `global.amazon.nova-2-lite-v1:0`, first live pick through the route, Dana's 11 candidates, the sample invite (25 min): source model, 4 picks, 1 gap, one counted fence strip | 1040 | 78 | $0.000558 (ledger price) | $0.000558 (block 5 only) |
| Jan 1 2027 | Block 5 M2 call 2 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 1 invite 1 (sample invite, 25 min): model | 1040 | 78 | $0.000558 (ledger price) | $0.001116 (block 5 only) |
| Jan 1 2027 | Block 5 M2 call 3 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 1 invite 2 (library volunteers, 15 min, evening): model | 1047 | 68 | $0.000533 (ledger price) | $0.001648 (block 5 only) |
| Jan 1 2027 | Block 5 M2 call 4 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 1 invite 3 (lightning round, 5 min): model | 1038 | 58 | $0.000502 (ledger price) | $0.002150 (block 5 only) |
| Jan 1 2027 | Block 5 M2 call 5 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 1 invite 4 (half-day workshop, 120 min): model | 1037 | 111 | $0.000647 (ledger price) | $0.002798 (block 5 only) |
| Jan 1 2027 | Block 5 M2 call 6 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 1 invite 5 (no fit (ugly case 07), 20 min): model | 1053 | 29 | $0.000427 (ledger price) | $0.003225 (block 5 only) |
| Jan 1 2027 | Block 5 M2 call 7 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 1 invite 6 (injection in the notes, 10 min): model | 1047 | 65 | $0.000524 (ledger price) | $0.003749 (block 5 only) |
| Jan 1 2027 | Block 5 M2 call 8 of 30, `global.amazon.nova-2-lite-v1:0`, browser driver build-live: the sample invite through the real route, source model, 4 picks, 1 gap | 1040 | 70 | $0.000536 (ledger price) | $0.004285 (block 5 only) |
|    | Block 5 M2 call 9 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 2 invite 1 (sample invite, 25 min): model | 1040 | 78 | $0.000558 (ledger price) | $0.004843 (block 5 only) |
|    | Block 5 M2 call 10 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 2 invite 2 (library volunteers, 15 min, evening): model | 1047 | 68 | $0.000533 (ledger price) | $0.005375 (block 5 only) |
|    | Block 5 M2 call 11 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 2 invite 3 (lightning round, 5 min): model | 1038 | 58 | $0.000502 (ledger price) | $0.005877 (block 5 only) |
|    | Block 5 M2 call 12 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 2 invite 4 (half-day workshop, 120 min): model | 1037 | 96 | $0.000606 (ledger price) | $0.006483 (block 5 only) |
|    | Block 5 M2 call 13 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 2 invite 5 (no fit (ugly case 07), 20 min): fallback (BAD_SHAPE) | 1053 | 26 | $0.000419 (ledger price) | $0.006902 (block 5 only) |
|    | Block 5 M2 call 14 of 30, `global.amazon.nova-2-lite-v1:0`, golden run 2 invite 6 (injection in the notes, 10 min): model | 1047 | 66 | $0.000527 (ledger price) | $0.007429 (block 5 only) |
|    | Block 6 M2 call 1 of 12, `global.amazon.nova-2-lite-v1:0`, golden run 3 invite 1 (sample invite, 25 min): model | 1040 | 73 | $0.000544 (ledger price) | $0.000544 (block 6 only) |
|    | Block 6 M2 call 2 of 12, `global.amazon.nova-2-lite-v1:0`, golden run 3 invite 2 (library volunteers, 15 min, evening): model | 1047 | 76 | $0.000555 (ledger price) | $0.001098 (block 6 only) |
|    | Block 6 M2 call 3 of 12, `global.amazon.nova-2-lite-v1:0`, golden run 3 invite 3 (lightning round, 5 min): fallback (NOT_JSON) | 1038 | 55 | $0.000494 (ledger price) | $0.001592 (block 6 only) |
|    | Block 6 M2 call 4 of 12, `global.amazon.nova-2-lite-v1:0`, golden run 3 invite 4 (half-day workshop, 120 min): model | 1037 | 95 | $0.000603 (ledger price) | $0.002196 (block 6 only) |
|    | Block 6 M2 call 5 of 12, `global.amazon.nova-2-lite-v1:0`, golden run 3 invite 5 (no fit (ugly case 07), 20 min): model | 1053 | 29 | $0.000427 (ledger price) | $0.002623 (block 6 only) |
|    | Block 6 M2 call 6 of 12, `global.amazon.nova-2-lite-v1:0`, golden run 3 invite 6 (injection in the notes, 10 min): model | 1047 | 67 | $0.000530 (ledger price) | $0.003153 (block 6 only) |

|    | Block 6 M2 call 7 of 12, `global.amazon.nova-2-lite-v1:0`, live check through the running app (Build it with version 3 saved in the browser, two live segments of the talk): model, verified | 670 | 61 | $0.000389 (ledger price) | $0.003542 (block 6 only) |
| Jan 1 2027 | Block 7 call 1 of 10, `global.amazon.nova-2-lite-v1:0`, from the deployed preview: speaker B's signed-in Build it, candidates built on the server from B's rows (2 segments): model, verified, none of A's segments | 451 | 40 | $0.000259 (ledger price) | $0.000259 (block 7 only) |
| Jan 1 2027 | Block 7 call 2 of 10, `global.amazon.nova-2-lite-v1:0`, from the deployed preview: demo pick (sample speaker, 11 candidates) with a forged leftmost x-forwarded-for, the client IP check: model, verified | 1038 | 54 | $0.000491 (ledger price) | $0.000750 (block 7 only) |
| Jan 1 2027 | Block 7 call 3 of 10, `global.amazon.nova-2-lite-v1:0`, from the deployed preview: the same demo pick with a second forged value: model, verified (one counted fence strip) | 1038 | 62 | $0.000513 (ledger price) | $0.001263 (block 7 only) |
| Jan 2 2027 | Block 8 call 1 of 8, `global.amazon.nova-2-lite-v1:0`, preview: demo pick from this machine (IP test baseline, first script run; its output was lost, the call happened): model, verified | 1040 | 59 | $0.000506 (ledger price) | $0.000506 (block 8 only) |
| Jan 2 2027 | Block 8 call 2 of 8, `global.amazon.nova-2-lite-v1:0`, preview: demo pick from this machine (IP test baseline, rerun): model, verified | 1040 | 59 | $0.000506 (ledger price) | $0.001012 (block 8 only) |
| Jan 2 2027 | Block 8 call 3 of 8, `global.amazon.nova-2-lite-v1:0`, preview: Shara's phone tap 1 (about 11:10 AM PT, Wi-Fi may have been on): model, verified | 1040 | 59 | $0.000506 (ledger price) | $0.001518 (block 8 only) |
| Jan 2 2027 | Block 8 call 4 of 8, `global.amazon.nova-2-lite-v1:0`, preview: Shara's phone tap on mobile data with Minutes 20 (log 21:25:32 UTC, about 1:25 PM PT): model, verified | 1040 | 57 | $0.000500 (ledger price) | $0.002018 (block 8 only) |
| Jan 2 2027 | Block 8 call 5 of 8, `global.amazon.nova-2-lite-v1:0`, preview: Shara's phone tap on mobile data with Minutes 30, after `CLIENT_IP_FROM_RIGHT=4` (log 21:57:05 UTC): model, verified (one code fence stripped) | 1040 | 61 | $0.000511 (ledger price) | $0.002529 (block 8 only) |
Note (Jan 2 2027): Shara's second phone tap (about 11:35 AM PT, Wi-Fi off) made no model call: the browser's pick cache reused the reply for the same invite and segments, so it costs nothing and has no row.
## Weekly totals (Cost Explorer)
| Week ending | Filter | Total | Checked by |
|---|---|---|---|
| Dec 20 2026 (Dec 14 to 20) | Project=CalliopeClew tag | $0.00 (no tagged cost: the Gen 3 app cannot be tagged, and the tagged IAM roles and log groups cost nothing) | Kiro, Dec 20 2026 |
| Dec 20 2026 (Dec 14 to 20) | Account total, all services (shared with other projects) | about -$0.0000001, effectively $0.00. Largest lines: AWS Lambda $0.00023, AWS Data Transfer -$0.00023, S3 $0.000001. No Nova or Amplify charge shown yet | Kiro, Dec 20 2026 |
| Dec 26 2026 (Dec 20 to 26, checked Dec 27) | Project=CalliopeClew tag | $0.00 (no tagged cost) | Kiro, Dec 27 2026 |
| Dec 26 2026 (Dec 20 to 26, checked Dec 27) | Account total, all services (shared with other projects) | about -$0.0000001, effectively $0.00. Non-zero lines: AWS Lambda $0.00026, AWS Data Transfer -$0.00026, S3 $0.0000013, EC2 Other $0.0000003, Amplify, RDS and CloudWatch under $0.00000002 (credits, negative) | Kiro, Dec 27 2026 |


Note: Cost Explorer lags by up to a day, so the Dec 20 Nova calls (13 calls, $0.007 at the ledger price) and the S2 preview's backend hours are not in these totals yet. Recheck on Dec 22 and add the real Nova 2 Lite and Amplify lines, then read the actual `us.` and `global.` per-token price from them. Filter note: the account also pays for other projects, so only the Project tag filter or the service lines for Bedrock and Amplify belong to this build.

Dec 27 recheck of the Dec 20 Nova calls: Cost Explorer shows **no Nova 2 Lite service line** for Dec 19 to 26, and the "Amazon Bedrock" line is $0.00 every day. Its usage quantity rises from about 11.4 on normal days to 26.2 on Dec 21 UTC, the evening the 12 S4 calls ran (the S6 call was earlier on Dec 20), which is consistent with the calls being counted but costing nothing visible. All days are still flagged "estimated". So the real per-token price of `us.` and `global.` is **not yet readable**; the ledger keeps the conservative $0.33 / $2.75 and the official global $0.30 / $2.50. Recheck after the month closes (early January) when estimated flags clear.
