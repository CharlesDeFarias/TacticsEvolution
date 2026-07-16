# 008 — Mission reachability validation in indexCampaign (TDD)

**Status:** Done (needs review) - Added fixed-point campaign reachability validation with cycle and chain coverage.
**Branch:** `codex/reachability-validation`
**Verifiable without a browser:** yes

## Goal
`indexCampaign` currently accepts campaigns containing missions that can NEVER become
available (e.g. two missions requiring each other, or a mission requiring itself). Add
fail-fast validation: every mission must be reachable. This crashes the server at boot on
bad data — the established fail-fast pattern — instead of silently shipping dead map nodes.

## Read first
- `src/server/campaign/logic.js` — indexCampaign (extend it), availableMissionIds
  (the any-of semantics your reachability must mirror).
- `test/campaign-logic.test.js` — extend this file; match its style.

## Do exactly this (TDD: tests first)
1. New tests in `test/campaign-logic.test.js`:
   - a self-requiring mission (`requires:['itself']`... i.e. its own id) → indexCampaign
     throws with a message matching `/unreachable/i`;
   - two missions requiring only each other → throws;
   - a valid chain incl. any-of branches → does NOT throw (reuse/extend the existing
     fixture missions);
   - an unreachable mission whose requires all point at OTHER unreachable missions →
     throws (transitive case).
2. Implement in `indexCampaign` after the existing unknown-requires check: compute the
   reachable set as a fixed point — start with all missions whose `requires` is empty;
   repeatedly add missions with AT LEAST ONE require in the reachable set (mirror
   availableMissionIds' any-of rule); when no more can be added, any mission not in the
   set → `throw err(500, \`Campaign: mission '<id>' is unreachable\`)` (report the first
   by file order for determinism).
3. All existing tests must keep passing (current campaign.json is a valid chain and the
   boot test in `test/game-types-boot.test.js` must stay green — run the full suite).

## Do NOT
- Change availableMissionIds, validateLoadout, or rewardsFor.
- Touch campaign.json.
- Add imports to logic.js (it stays dependency-free).
