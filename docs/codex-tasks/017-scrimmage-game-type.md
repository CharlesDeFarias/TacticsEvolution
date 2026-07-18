# 017 — `campaignScrimmage` game type (M3 prep, data + boot tests)

**Status:** Done (needs review) - Added archived campaignScrimmage data with boot and roster-parity coverage.
**Branch:** `codex/scrimmage-game-type`
**Verifiable without a browser:** yes

## Context
Decision (DECISIONS.md 2026-07-17): scrimmage lets you build a 20-point army from
unlocked units only. The client wiring is Claude's lane (post-M1 refactor). This task
lands the DATA: a new game type that exists, boots, and is tested, but is not yet used
by any page. Zero runtime impact until Claude wires it.

## Do exactly this
1. In `src/data/files/game/game_types.json`, add a new entry `campaignScrimmage`,
   modeled on the existing `campaign` entry (read it first; it is the reference for
   shape and for the boot-validation trick):
   - `archived: true`, `customizable: true`.
   - `points: 20` (double the campaign type's 10).
   - Same unit-type roster as the `campaign` entry. Per-type `max` values: double the
     campaign entry's max where that stays at or below the same unit's max in the
     `freestyle` entry; otherwise cap at the freestyle max. Keep `included` at 0 for
     everything EXCEPT Knight (`included: 1`), same as campaign — this plus a valid
     default set is what keeps boot-time set validation alive (DECISIONS.md: all-zero
     included crashes boot).
   - One default set, same shape as campaign's (a single Knight) — copy it.
   - `name`/`description`: short, plain, Charles-voice, NO em-dashes. Description
     should say it is practice, no rewards.
2. Extend `test/game-types-boot.test.js` (follow its existing pattern for `campaign`):
   - `campaignScrimmage` exists, is archived, `points === 20`.
   - Its default set passes the same boot-parity validation the campaign test does.
   - Only Knight has `included > 0`.
   - Every unit type listed in the `campaign` entry is also listed in
     `campaignScrimmage` (roster parity, so grants always have a slot).

## Verify
`npm test` green (baseline 49). No file touched except game_types.json + the boot test.

## Do NOT
- Touch campaign-app.js, campaign.html, or the `campaign` game type entry.
- Wire the type into any page (Claude's lane).
