# 011 — Chaos teaching entries + apply pending authored lore

**Status:** Done (needs review) - Applied authored Group-B lore and added Chaos boss guides with coverage.
**Branch:** `codex/chaos-entries-and-pending-lore`
**Verifiable without a browser:** yes
**PREREQUISITE:** task 005 must already be merged to master. GUARD: if
`src/tactics/unitContent.js` has no `PoisonWisp` entry when you start, STOP and report
NEEDS_CONTEXT ("005 not merged yet") — do not proceed.

## Goal
Finish `unitContent.js`: (1) replace the placeholder `lore` of the seven 005 units with
Charles's authored lore, verbatim; (2) add full entries for ChaosSeed and ChaosDragon.

## Part 1 — apply pending lore (mechanical, verbatim)
`docs/lore-pending.md` "Group B" holds the authored lore + archetype for: StormDragon,
PoisonWisp, Furgon, GolemAmbusher, Berserker, BeastRider, DragonspeakerMage. For each:
replace the entry's `lore` string AND `archetype` string with the pending values,
character-for-character (use double-quoted JS strings; the text contains apostrophes).
Touch nothing else in those entries.

## Part 2 — ChaosSeed + ChaosDragon entries (code-verified mechanics)
Lore + archetype come verbatim from `docs/lore-pending.md` "Group C". Mechanics/tips/
counters you author from code, the 002/004/005 way:
- `src/tactics/unitData.js` entries for ChaosSeed/ChaosDragon.
- `src/tactics/Unit/ChaosSeed.js` and `ChaosDragon.js` — these are the most complex unit
  classes in the game (phase changes, self-resurrection, the seed hatching into the
  dragon, lightning retaliation). Verify every claim; if a behavior is too tangled to
  state confidently, leave it out and flag in the task status. Cite file:line evidence
  per claim in the commit body.
- These are challenge-only bosses (the Chaos page), so write mechanics from the
  PLAYER-FACING perspective: what it does to you and how to survive it.

## Part 3 — test coverage
Extend `test/unit-content.test.js` with a `CHAOS_UNITS` list ([ 'ChaosSeed',
'ChaosDragon' ]) getting the same field checks. Also assert (new tiny test) that the
seven Group-B units' `lore` strings each exceed 200 characters — locks in that the
authored lore, not a placeholder, is present.

## Do NOT
- Touch any file other than `src/tactics/unitContent.js` and `test/unit-content.test.js`.
- Edit, paraphrase, "improve", or em-dash Charles's lore. Verbatim means verbatim.
- Guess Chaos mechanics.
