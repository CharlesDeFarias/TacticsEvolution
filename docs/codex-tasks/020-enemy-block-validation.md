# 020 — Enemy-block validation in indexCampaign (TDD)

**Status:** Done (needs review) - Added fail-fast enemy block validation with TDD coverage.
**Branch:** `codex/enemy-block-validation`
**Verifiable without a browser:** yes

## Goal
`indexCampaign` (src/server/campaign/logic.js) now validates ids, modes, win
conditions, requires, reachability, and rewards — but ignores `mission.enemy`
entirely. A mission with a missing/empty enemy team or a bogus difficulty string
fails at battle-launch time instead of boot. Close it, same fail-fast style.

## Do exactly this (TDD in test/campaign-logic.test.js first)
SHAPE validation only — logic.js is import-free by design, so it cannot check unit
types against unitData (task 021 covers that as a data test). Validate per mission:
- `enemy` is an object with a non-empty string `name`.
- `enemy.units` is a non-empty array; every entry has a string `type` and an
  `assignment` (match the actual shape used in campaign.json — read it first).
- `enemy.ai`, when present, has `difficulty` in `easy|normal|hard`.
Errors: existing `err(500, ...)` helper, mission id in the message. Follow the
structure of `validateRewards` from task 013 (same file) as the pattern.
Tests: each malformed shape throws with a matching message; the real campaign.json
still indexes clean (the progression/boot tests prove this too).

## Verify
`npm test` green (nothing but logic.js + campaign-logic.test.js in the diff).

## Do NOT
- Import anything into logic.js.
- Touch campaign.json or other exported functions.
