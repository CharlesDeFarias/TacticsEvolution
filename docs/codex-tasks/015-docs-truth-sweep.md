# 015 — Docs truth sweep (mechanical, docs-only)

**Status:** Done (needs review) - Synced stale docs, task statuses, and the superseded mission-id note.
**Branch:** `codex/docs-truth-sweep`
**Verifiable without a browser:** yes (docs only; `npm test` must stay untouched-green)

## Goal
A research audit (2026-07-17) found the docs drifted from reality. Fix each item below
exactly; touch nothing else. This is a truth sweep, not a rewrite — keep wording style
of each file, minimal diffs.

## Fixes
1. **AGENTS.md stale test gate.** §0 and §2 reference "21 tests" / "the 21-test gate".
   Replace the hardcoded number everywhere with wording that doesn't rot, e.g. "the full
   `npm test` suite must stay green (count only ever grows)". Verify no other stale
   test-count numbers remain in AGENTS.md (grep for `21` and `28`).
2. **AGENTS.md §7 "Open work (as of 2026-07-11)" is stale.** Replace the section body
   with a pointer: open work now lives in `docs/PLAN.md` (milestone ladder) and
   `docs/known-bugs.md`. Keep the section heading, one-line pointer each.
3. **Task-file status sync.** These task files still say "Open" or "Done (needs
   review)" but are merged to master (verify each with `git log --oneline --all --grep`
   or by checking the file exists on master): 003, 004, 005, 007, 008, 009, 010, 012,
   014 → set header to `**Status:** Done (merged)`. 006 → set header to
   `**Status:** ON HOLD (respec pending after the M1 refactor; see docs/PLAN.md)`.
4. **README index sanity.** After (3), confirm docs/codex-tasks/README.md rows agree
   with every task file header. Fix any row that disagrees (README is canonical for
   one-liners, task file for detail).
5. **Mission id scheme note.** docs/superpowers/specs/2026-07-09 uses `ch1-m*` ids; the
   shipped scheme is `c1-m*`. Do NOT edit the old spec; add one line to its header area:
   "NOTE: mission ids in this spec are superseded; shipped scheme is `c1-m*` (see the
   2026-07-10 tutorial-arc spec)."

## Verify
- `npm test` still green (nothing but .md files changed — confirm with `git diff --stat`).
- grep AGENTS.md for `21 test` and `28` returns nothing test-count related.

## Do NOT
- Touch PLAN.md, DECISIONS.md, SESSION-LOG.md, known-bugs.md, lore-brainstorm.md,
  lore-pending.md (Claude's lane), or any code/test file.
