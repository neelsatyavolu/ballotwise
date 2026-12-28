# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (a native iOS app in `ios/` wraps the same account; this record covers the web app)

## Users
US voters getting ready to fill in their own ballot. They arrive before an election, often weeks early and again in the last days, wanting to know who and what is on their ballot and which candidate agrees with them, without being steered by a party or campaign. Many are low-information voters facing long down-ballot lists (judges, local offices, propositions) they have never heard of.

## Product Purpose
Ballotwise is a nonpartisan voter guide. Look up any race and see every candidate's positions side by side, each claim linked to its source. Add a home address and it finds every contest on that ballot, including judges and ballot measures, researches each one in the background on the voter's own AI account, matches candidates to the voter's interview answers, and tracks which races the voter has marked as voted. Success is a voter who reaches election day with every race on their ballot understood and marked.

## Positioning
Every candidate is researched by a separate request with the same template; every claim must carry a source the model actually retrieved, unsourced claims are dropped; side order is a coin flip per issue and candidate order is shuffled on every visit. The match is plain arithmetic on the voter's answers that can be inspected and corrected, not an AI verdict.

## Operating Context
- My ballot is a recurring checklist: the voter returns across an election season, marks races as voted, and the ballot rolls forward to the next election once one passes.
- The values interview (about 10 minutes) feeds matches on every race.
- Research takes minutes and runs in the background; pages poll and show live progress.
- A separate live elections tracker lives at `/elections` (at `/midterms` until December 2026) with its own results-terminal styling and party colors; it is out of scope for the voter-guide redesign and keeps its look.

## Capabilities and Constraints
- Next.js 16 on Cloudflare Workers (OpenNext), D1, Queues. Research on the user's own Grok or ChatGPT account.
- Ballots cover contests in elections from today forward; when every election on a ballot has passed, Ballotwise looks for the next elections at that address.
- Categories on a ballot: Federal & state, Local offices, Judges, State propositions, Local measures.
- Judges are not matched; their record is shown instead.

## Brand Commitments
- Name: Ballotwise. Nonpartisan; not affiliated with any campaign, party or election office.
- Neutrality is binding product truth: no party colors anywhere in the voter guide, party shown as text only, no candidate photos, identical template for every candidate, shuffled order that says so, inline numbered sources on every claim.
- No visual element of the previous identity is binding (decided 2026-11-27): the dark terminal, Inter, yellow accent, ballot ovals and flag stripe may all be replaced.

## Evidence on Hand
Real races, candidates and sourced profiles come from research at runtime. There are no testimonials, user counts or press; do not invent any.

## Product Principles
1. Fairness is shown, not claimed: the same treatment for every candidate is visible in the layout.
2. Every fact traces to a source the voter can open.
3. The voter's own answers are the only thing that ranks candidates, and the math is inspectable.
4. Respect the voter's time: tell them what is left to do on their ballot and what comes next.

## Accessibility & Inclusion
Public civic tool used by voters of every age and ability: WCAG 2.2 AA contrast, full keyboard use, 44px touch targets, plain language at a general reading level.
