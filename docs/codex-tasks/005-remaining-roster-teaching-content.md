# 005 — Teaching content: the remaining roster

**Status:** Done (needs review) - Added seven remaining roster guides with code-checked mechanics and test coverage.
**Branch:** `codex/remaining-roster-teaching-content`
**Verifiable without a browser:** yes

## Goal
Complete `unitContent` coverage of the player-usable roster. Add entries for:
**PoisonWisp, Furgon, GolemAmbusher, Berserker, BeastRider, DragonspeakerMage,
StormDragon** (7 units). Out of scope: ChaosSeed/ChaosDragon (challenge-only bosses;
the overlay's no-guide fallback covers them for now).

## Read first
- `AGENTS.md` §4 voice rules (short, plain, comedic edge, **no em-dashes**) and the
  existing `src/tactics/unitContent.js` entries (the 004 golem entries are the freshest
  house-style reference).
- `src/tactics/unitData.js` for stats; `src/tactics/Unit/<Type>.js` class files for
  special behavior — verify EVERY claim in code (poison mechanics, Furgon's shrub
  summoning, ambusher targeting, berserk behavior, mount/rider rules, speaker auras,
  StormDragon's kit). Watch for ally-hitting area effects (`docs/DECISIONS.md` "Engine
  truths"). Units without a class file are fully described by unitData flags + base
  `Unit.js`.

## Do exactly this
1. Seven `unitContent.set(...)` entries, all five fields each (archetype label, one-line
   lore placeholder, mechanics, tips ≥2, counters ≥2). Real numbers.
2. Extend `test/unit-content.test.js`'s `GOLD_UNITS` list (or add a sibling list if any of
   these aren't "gold" — naming judgment is yours, coverage is not) so all seven get the
   same field checks.
3. `npm test` green (baseline 28). Commit with file:line evidence per gameplay claim in
   the commit body. Update this file's Status to "Done (needs review)".

## Do NOT
- Touch anything outside `unitContent.js` + the test file.
- Guess mechanics. No em-dashes in player-facing text.
- If a unit's special behavior is too tangled to verify confidently (StormDragon is the
  likely candidate), write the entry WITHOUT the uncertain claim and flag it in the task
  status note rather than shipping a maybe-lie.
