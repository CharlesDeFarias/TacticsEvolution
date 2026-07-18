# Codex task queue

Bounded, pre-specified tasks for **Codex** to execute — the mechanism that offloads
execution from Claude so Charles can run work in parallel. See `../../AGENTS.md` §1.

## How it works
- Claude / Fable (or Charles) write a numbered task file here: `NNN-short-slug.md`.
- Each task is **self-contained and verifiable without a browser**: explicit files to
  touch, a clear scope boundary, and a success criterion Codex can check with `npm test`
  and/or `npx tsc`.
- Tasks are handed to Codex in BATCHES (3-4 typical, up to 5 for pure tests/data; every
  task file-disjoint from the others and from Claude's lane). Codex works them
  lowest-numbered first, one branch per task, sequentially (no parallel branches — see
  AGENTS.md §8), does exactly what each file says, keeps `npm.cmd test` green,
  commits on a `codex/<slug>` branch, and updates the task's status to **Done (needs
  review)** with a one-line result + any handoff note.
- Charles/Claude review and merge.

## What does NOT belong here
Design decisions, balance/content choices, engine refactors, or anything whose "done"
can only be judged by running the game in a browser. Those stay with Charles + Claude.

## Index
| # | Task | Status |
|---|------|--------|
| 001 | Extract campaign client logic into a pure, tested module | Done (merged) |
| 002 | Ward teaching content (BarrierWard + LightningWard) | Done (merged) |
| 003 | `campaign` game type + boot-validation regression test | Done (merged) |
| 004 | Teaching content: golems + DragonTyrant | Done (merged) |
| 005 | Teaching content: the remaining roster | Done (merged) |
| 006 | Extract briefing/map helpers from campaign-app.js | ON HOLD (respec pending after the M1 refactor; see docs/PLAN.md) |
| 007 | Campaign progression regression test | Done (merged) |
| 008 | Mission reachability validation in indexCampaign | Done (merged) |
| 009 | PlayerCampaign model tests | Done (merged) |
| 010 | Visible offline error on campaign page | Done (merged) |
| 011 | Chaos entries + apply pending authored lore | Done (merged) |
| 012 | package.json hygiene: engines + pretest | Done (merged) |
| 013 | Rewards-shape validation in indexCampaign | Done (merged) |
| 014 | Campaign map layout lint | Done (merged) |
| 015 | Docs truth sweep | Done (merged) |
| 016 | Asset mirror script | Done (merged) |
| 017 | `campaignScrimmage` game type (M3 prep) | Done (merged) |
| 018 | Player-copy voice lint | Done (merged) |
| 019 | botDifficulty deterministic tests (respecced) | Done (merged) |
| 020 | Enemy-block validation in indexCampaign | Done (merged) |
| 021 | Campaign data cross-check vs unitData | Done (merged) |
| 022 | dev-doctor diagnosis script | Done (merged) |
| 023 | SPIKE: headless GameState under node:test | Done (Claude; found+fixed the freeze) |
| 024 | dev-doctor refinement (false positive + --json) | Done (Claude) |
| 025 | mirror-assets --verify mode | Done (Claude) |
| 026 | AGENTS.md §3 architecture refresh | Done (Claude) |
