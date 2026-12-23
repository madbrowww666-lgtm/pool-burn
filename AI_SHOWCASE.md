# AI-Powered Workflow Story — POOL BURN

## The workflow, honestly
Pool Burn was rebuilt from zero on 23 Dec 2026 under a strict gate system:
field dissection of the strongest public Category-2 submissions first
(dashboards/war-rooms with GRID data), then a written plan and a build gate,
then code. The gap the dissection found became the product: nobody priced the
fact that **a ban protects** a champion in Fearless Draft.

## Where AI agents did real work
1. **Field research** — an agent surveyed public submissions and the official
   rules/judging criteria, producing the written dissection the build followed.
2. **Engine-first build** — the draft law, exhaustion clocks, recommendation
   scoring and beam-search solver were written as a pure, DOM-free module so
   they could be fuzz-tested headlessly (600 seeded Bo5 series, 614 checks).
3. **Measured iteration, not vibes** — solver parameters were tuned over
   5 recorded cycles (BENCHMARK_LOG.md); two real bugs (double-role picks,
   empty-evidence filler calls) were caught by the harness and fixed.
4. **Visual QA loop** — headless-browser screenshots were inspected and a real
   layout bug (duplicate DOM ids collapsing the calls/clocks grids) was found
   from the screenshots and fixed.

## JetBrains tooling
- `.junie/guidelines.md` is committed with the project rules Junie follows in
  this repo (engine purity, evidence-on-every-score, honest SAMPLE labelling).
- **Status, stated plainly:** the team's JetBrains All Products Pack + AI
  Ultimate activation is a pending account step by the team owner; the Junie
  session evidence will be added to this file before final submission.
  Nothing in this repo claims a JetBrains session that has not happened.

## Guardrails the AI worked under
- No fabricated data: sample pools are fictional and labelled; no GRID claims.
- No score without evidence: every recommendation renders its reasons.
- Gates before code and before submit; benchmark log with a v1 baseline.
