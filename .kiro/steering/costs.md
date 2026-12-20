---
inclusion: always
---
# Costs and alerts

Kiro owns cost tracking for this project. Shara decides the amounts.

**AWS access (Shara, Dec 20: no credential setup, no extra hoops):** Kiro works on Shara's own AWS account through the default CLI profile. When credentials are missing or expired, Kiro runs `aws login` itself; it opens Shara's browser and she clicks once. No IAM users, no access keys, no SSO setup, no named profiles. Region `us-east-1`. Never add a step for Shara that Kiro can do.

**Set up in Block 1 (Spike S6), each step proposed first, run after Shara says go:**
1. **AWS Budget** for the account: monthly cost budget with email alerts at 50%, 80%, and 100% of actual spend, plus 100% of forecasted spend. Shara gives the amount and types her email herself. Use `aws budgets create-budget` with notifications; show the exact command before running it.
2. **Cost allocation tags** on every resource that supports them: `Project=CalliopeClew`, `Env=preview|production`, `Owner=shara`, `Purpose=hackathon-amplify`. Activate `Project` as a cost allocation tag in Billing (Shara clicks if the CLI cannot).
3. **Bedrock usage alarm:** STUB. Not in Block 1 (it needs an SNS email confirmation, an extra step for Shara). The budget alerts plus the app daily cap cover cost.
4. **App daily cap (built later, not in Block 1):** `UsageCounter` table in Block 2, `server/guard.js` in Block 7. It stops model calls after N per day (N in env, Shara sets it). The count lives in the Postgres `UsageCounter` table, never in memory, because serverless instances restart. Trips with no decision needed; the app falls back to rating-only picks.

**Track:**
- `docs/COSTS.md` is the ledger. Every live model call made during the build is a row: date, what, model, input tokens, output tokens, cost (from the Bedrock price page, link it), running total.
- Record cost per call in S4 and again at Block 5. Article needs the real number for "what the app costs to run."
- Weekly line in `docs/COSTS.md`: Cost Explorer total filtered by `Project=CalliopeClew` (or the account total if tags are not active yet), with the date checked.
- Never guess a price. Look it up and cite the page and date.

**Never:** a live model call without Shara's OK during the build; raising a cap or threshold on your own; turning off an alert.
