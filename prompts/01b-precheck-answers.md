# Prompt 01b: answers to Kiro's Block 1 pre-check (paste into Kiro)

Written by Claude, Dec 20 2026, after Kiro's read-only pre-check. Paste everything below the line into the same Kiro session.

---

Thanks. Answers below. I re-synced `.kiro/steering/costs.md`, `docs/prd.md` (now v0.4) and `docs/RISKS.md` with these, so re-read those three first.

**My rule for this whole build: don't add steps for me. If you can run it, you run it. I only click a browser or Windows prompt when one appears.**

## AWS access
- I removed `.kiro/settings/sandbox.json`. It was blocking you from `~/.aws`, which is why you saw no credentials. My AWS sign-in already exists on this machine and Kiro is signed in to my account.
- Re-run `aws sts get-caller-identity` (account id only) and use whatever profile and region already work. No named profile, no SSO setup, no IAM users, no access keys.
- Only if it still finds no credentials: run `aws login` yourself and I'll click once in the browser.

## CLI upgrade
- You run the upgrade (`winget upgrade --id Amazon.AWSCLI`, or the MSI if winget isn't there). I'll click the Windows admin prompt. Then confirm the version is 2.43.0 or later.

## Order
1. `sts get-caller-identity` check, then the CLI upgrade.
2. S6 first: the Nova test call (**go**, one call, log it in `docs/COSTS.md`), then the budget.
3. Then write `.kiro/specs/1-spikes/requirements.md` and stop for my approval.
4. Git chore any time.

## Budget (S6)
- Amount: $10 per month. Alerts at 50%, 80%, 100% actual and 100% forecast, to my email. Show me the command with an email placeholder and I'll type my email into it.
- Tags as planned.
- No SNS topic and no CloudWatch alarm. That's a STUB now (it needs an extra confirmation step from me).
- The app daily cap is not in this block. Table in Block 2, guard in Block 7. You were right.

## Your 7 suggestions
1. Incorporate the spikes index in KIRO-NOTES.md. Ignore `// Job:` lines in spike files (spike code gets discarded).
2. Incorporate: S6 before S2.
3. Incorporate: S5 docs check first, console check during S2, keep-alive proposed only.
4. Incorporate: raw S4 replies beside verifier results.
5. Incorporate: stop-after-three-tries note on each spike.
6. Incorporate: two real accounts for the S2 per-user test. Ask me before you try plain email sign-in.
7. Incorporate: model call budget for Block 1 is 13 calls total (S6 one, S4 six plus up to six reruns). Ask before going over.

## Your other flags
- Docker: don't fix it now. If S2 needs a running daemon, report it and propose the cloud-build path instead.
- S3 after S2, and throwaway S4 fixtures in `spikes/s4/`: both fine.
- Git: check `.gitignore` and `.kiroignore` first, then commit everything, design/ included.

Guardrails unchanged: allowlisted files only, DO NOT refactor other code, no app code, you never see or type a secret, preview only.

End with a short recap I can paste back to Claude.
