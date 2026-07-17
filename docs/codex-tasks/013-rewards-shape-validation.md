# 013 — Rewards-shape validation in indexCampaign (TDD)

**Status:** Done (needs review) - Added fail-fast reward shape validation with TDD coverage.
**Branch:** `codex/rewards-shape-validation`
**Verifiable without a browser:** yes
**PREREQUISITE:** task 008 (reachability validation) merged — this extends the same
function and test file; if indexCampaign has no unreachable-mission check yet, STOP and
report NEEDS_CONTEXT.

## Goal
`indexCampaign` validates ids, loadout modes, win conditions, requires, and (post-008)
reachability — but not rewards. A mission missing `rewards.firstClear` crashes at
`rewardsFor` time (runtime, mid-victory) instead of at boot. Close the gap fail-fast.

## Do exactly this (TDD in test/campaign-logic.test.js first)
Tests: a mission with no `rewards` object → throws matching /rewards/i; `rewards` present
but `firstClear` missing or not an array → throws; a grant entry without a string `unit`
or a positive integer `count` → throws; `repeat` missing is FINE (defaults allowed —
match rewardsFor's existing `?? []` behavior); the existing fixture missions still pass.

Implementation in `indexCampaign`'s per-mission loop: validate `mission.rewards` is an
object, `rewards.firstClear` is an array, every entry in `firstClear` (and in `repeat`
when present) has a string `unit` and an integer `count >= 1`. Error style: the existing
`err(500, ...)` helper with the mission id in the message.

## Verify
Full suite green including the boot test and (post-batch) the progression test — the real
campaign.json must pass untouched.

## Do NOT
- Touch campaign.json, rewardsFor's behavior, or any other exported function.
- Add imports to logic.js.
