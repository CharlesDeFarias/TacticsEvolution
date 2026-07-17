# Codex task queue

Bounded, pre-specified tasks for **Codex** to execute — the mechanism that offloads
execution from Claude so Charles can run work in parallel. See `../../AGENTS.md` §1.

## How it works
- Claude / Fable (or Charles) write a numbered task file here: `NNN-short-slug.md`.
- Each task is **self-contained and verifiable without a browser**: explicit files to
  touch, a clear scope boundary, and a success criterion Codex can check with `npm test`
  and/or `npx tsc`.
- Codex picks the lowest-numbered **Open** task, does exactly that, keeps `npm test` green,
  commits on a `codex/<slug>` branch, and updates the task's status to **Done (needs
  review)** with a one-line result + any handoff note.
- Charles/Claude review and merge.

## What does NOT belong here
Design decisions, balance/content choices, engine refactors, or anything whose "done"
can only be judged by running the game in a browser. Those stay with Charles + Claude.

## Index
| # | Task | Status |
|---|------|--------|
| 001 | Extract campaign client logic into a pure, tested module | Done (merged 28050b5) |
| 002 | Ward teaching content (BarrierWard + LightningWard) | Done (merged 28050b5) |
| 003 | `campaign` game type + boot-validation regression test | Done (merged c22abf1) |
| 004 | Teaching content: golems + DragonTyrant | Done (merged c22abf1) |
| 005 | Teaching content: the remaining roster | Done (merged) |
| 006 | Extract briefing/map helpers from campaign-app.js | ON HOLD (respec pending — campaign-app.js changed) |
| 007 | Campaign progression regression test | Done (merged) |
| 008 | Mission reachability validation in indexCampaign | Done (merged) |
| 009 | PlayerCampaign model tests | Done (merged) |
| 010 | Visible offline error on campaign page | Done (merged) |
| 011 | Chaos entries + apply pending authored lore | Open (REQUIRES 005 merged) |
| 012 | package.json hygiene: engines + pretest | Done (merged) |
| 013 | Rewards-shape validation in indexCampaign | Open (REQUIRES 008 merged) |
| 014 | Campaign map layout lint | Done (merged) |
| 015 | Docs truth sweep | Open |
| 016 | Asset mirror script | Done (needs review) |
