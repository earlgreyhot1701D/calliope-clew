# AWS Builder Center: "Amplify Your Ideas" hackathon

Read in full from the official rules page on Dec 20, 2026 (terms "Last Updated: December 9, 2026"):
https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules
Re-read the page before submitting in case the terms change.

## Dates
- Submission period: Dec 7, 2026, 5:00 PM PT to **Jan 15, 2027, 11:59 PM PT**. No other deadline appears on the page.
- Judging: Jan 16, 2027, 12:00 AM PT to Feb 12, 2027, 11:59 PM PT.
  - Gate 1: AI scoring plus human review, top 100 advance.
  - Gate 2: AWS expert panel picks 50 finalists.
  - Finalists get feedback and one week to revise. The app must stay live and every requirement must still be met.
  - Gate 3: final panel picks 10 winners (a champion and runner-up per category).
- AWS may extend the winner announcement for eligibility checks. **Keep the app live until winners are announced.**

## Prizes (per category)
| Place | Cash | AWS credits | Plus |
|---|---|---|---|
| Champion | $15,000 | $5,000 | Swag bundle (~$600), certificate, winners showcase, re:Invent 2027 demo video feature |
| Runner-up | $5,000 | $5,000 | Same |

## Eligibility
- 18+, with a builder.aws.com profile. Excluded countries are listed on the page (the US is not excluded).
- Amazon/AWS employees and their households are not eligible.
- One entry per person or team. Teams of up to 5 are allowed. Shara is entering solo.
- Finalists' eligibility is verified, and AWS may ask for LinkedIn or another third-party source.

## Must submit (every line from the rules)
- [ ] Install the AWS Agent Toolkit with the AWS Amplify skill and use it to build the app. The rules give no proof format, so record the evidence in KIRO-NOTES.md, the README and the article.
- [ ] Web app with an AWS Amplify front end, built on the Amplify free tier, live and publicly reachable by judges **and the AI scoring system**
- [ ] One category, and **tag the submission** with it: `#workplace-efficiency` (decided Dec 20)
- [ ] Public GitHub repo with the app code and a README
- [ ] Repo carries an approved OSI open source license (MIT)
- [ ] Demo video under 3 minutes (judges may stop at 3:00)
  - [ ] Say the competition name aloud in the video
  - [ ] Start the video description with `#AWSAmplifyCompetition`
  - [ ] Public on YouTube, Vimeo, Facebook Video or Youku, with the link in the submission
  - [ ] **No third-party trademarks**, copyrighted music or other material without permission. Say "slide file (.pptx)", not product names.
- [ ] Article, 500+ words, published on Builder Center, covering:
  - [ ] (a) overview: why it matters, what problem it solves
  - [ ] (b) a key insight or "aha" moment
  - [ ] (c) a tip or resource for the builder community
  - [ ] (d) what I learned and would do differently
  - [ ] (e) the cost of running the app (from docs/COSTS.md)
  - [ ] (f) the category
  - [ ] (g) links to the live app, the repo and the video
- [ ] An original app that has not been previously published

## Ship gate (pass/fail, no exceptions)
- Live on AWS Amplify at a public URL at the time of evaluation
- Every submission requirement present: article, repo, video
- Reachable by the AI scoring system and human judges (demo mode needs no login)

## Scoring (25% each, same at every gate)
| Criterion | Weight |
|---|---|
| Technical innovation and originality | 25% (tie-break) |
| Craft and execution | 25% |
| Usefulness and impact | 25% |
| Creativity and storytelling | 25% |

## Originality
Official rule: "Create an original application that has not been previously published."
AWS staff added in writing (via Shara): an app, or an earlier version of it, that was ever publicly available does not qualify.
Calliope Clew comes from a private idea note (Speaker Clew, Sep 2026) that was never built or published. Checked Dec 15 against 85 public repos and the 33 Hot AR Summer apps.

## Not in the rules (from Shara's notes, checked in spikes)
- Free Basic plan pauses the backend after 7 days unused: not stated on the rules page or any source found. Spike S5.
- Gen 3 facts (Postgres, Better Auth, Bedrock via Integrations, no file storage): see PRD G3.
- Agent Toolkit supports Kiro (`--agent kiro`): confirmed in the AWS CLI docs Dec 20. Spike S3.
