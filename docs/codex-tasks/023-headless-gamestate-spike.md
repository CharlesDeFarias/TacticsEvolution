# 023 — SPIKE: can GameState run under node:test? (feeds the bot-freeze fix)

**Status:** Done (executed by Claude; see 023-FINDINGS.md)
**Branch:** `codex/headless-gamestate-spike`
**Verifiable without a browser:** yes (the deliverable is a findings report + optional test)

## Context
The stuck-turn bug (docs/known-bugs.md) is a silent bot decision-chain death inside the
game's web worker. The worker bundle (`src/ww.js` entry) runs GameState + Bot + unit
classes WITHOUT a DOM, which suggests the battle engine might be instantiable under
plain node:test too. If it is, we gain a headless repro harness for bot bugs and, later,
personality testing (M5). If it is not, knowing exactly WHY (which import pulls PIXI or
browser globals, and what shimming the worker gets) is nearly as valuable.

## Do exactly this
1. Read `src/ww.js` (worker entry) and whatever bootstraps GameState there; trace what
   environment/shims the worker provides.
2. Attempt, in a scratch test file, to import and create a minimal game:
   `GameState.create(...)` with the `campaign` or `freestyle` game type, two teams with
   a couple of units, and step a turn or two (including instantiating a Bot via
   `botFactory`). Iterate on the import walls you hit; document each one.
3. Deliverable A (always): `docs/codex-tasks/023-FINDINGS.md` — can it run headless?
   If yes: what setup is required. If no: the exact blocking imports/globals, and the
   smallest plausible shim list. Cite file:line for every wall.
4. Deliverable B (only if it works): `test/headless-gamestate.test.js` — a smoke test
   that creates a game, lets a bot play one turn, asserts the turn ended. Keep it
   deterministic (inject rand via botDifficulty if needed). If flaky or slow, skip B
   and say so in A.

## Rules
- Do NOT modify any src/ file to make it work — the spike measures the CURRENT code.
  Shims/mocks live in the test file only.
- Timebox yourself: if the wall count keeps growing past ~5 distinct shims, stop and
  write up A. That result is a valid outcome, not a failure.
- `npm.cmd test` must stay green (Deliverable B included only when it passes reliably).
