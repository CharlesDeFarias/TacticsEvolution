# 007 — Campaign progression regression test

**Status:** Done (needs review) - Added full-campaign reachability and playable-loadout regression coverage.
**Branch:** `codex/progression-regression-test`
**Verifiable without a browser:** yes (the test IS the deliverable)

## Goal
Automate the progression sanity check that has so far been done by hand: simulate a
player clearing the campaign in order and assert every mission is playable when reached.
This becomes a permanent guard — any future campaign.json edit that creates a roster
bottleneck fails `npm test` instead of stranding a player.

## Read first
- `src/server/campaign/logic.js` — indexCampaign, availableMissionIds, validateLoadout,
  rewardsFor (the rules you simulate with).
- `src/tactics/campaignClientLogic.js` — buildAutoLoadout (the squad the Fight button
  actually fields).
- `test/campaign-data.test.js` — house style.

## Do exactly this: `test/campaign-progression.test.js` (new file, no source edits)
Simulate: `owned = new Map()`, `cleared = new Set()`. Loop until no progress:
1. Compute `available = availableMissionIds(missionsById, cleared)` minus already-cleared.
2. For EACH newly available mission, assert its playable squad is legal:
   - scripted: `validateLoadout(mission, mission.loadout.units, owned)` must not throw.
   - semi/free: build the quick-start squad via `buildAutoLoadout(mission, owned)` and
     assert `validateLoadout(mission, squad, owned)` does not throw AND the squad
     contains at least one unit.
3. "Clear" every available mission: apply `rewardsFor(mission, firstClear=true)` grants
   to `owned`, add to `cleared`.
4. Repeat. Assert the loop terminates with EVERY mission cleared (no unreachable or
   unplayable missions).

Also assert the final `owned` covers at least one of each of the 7 gray archetypes
(Knight/Scout/Cleric/Pyromancer/Enchantress/Assassin/DarkMagicWitch) — the chapter-1
promise.

## Do NOT
- Edit any source file — this task is a single new test file.
- Weaken assertions to make current data pass; if current data FAILS your simulation,
  report the exact failing mission in the task status as Done-with-findings (that would
  be a real caught bug, not a test problem).
