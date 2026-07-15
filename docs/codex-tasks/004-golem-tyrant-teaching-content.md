# 004 — Teaching content: golems + DragonTyrant

**Status:** Done (needs review)
**Result:** Added MudGolem, StoneGolem, FrostGolem, and DragonTyrant teaching content with GOLD_UNITS completeness coverage.
**Branch:** `codex/golem-tyrant-teaching-content`
**Verifiable without a browser:** yes

## Goal
Add `unitContent` entries for **MudGolem, StoneGolem, FrostGolem, DragonTyrant** — four
gold-roster units that future chapters will introduce. Same job as task 002 (wards), same
standard of code-verified truth.

## Read first
- `AGENTS.md` §4 voice rules (short, plain, comedic edge, **no em-dashes**) and the
  existing entries in `src/tactics/unitContent.js` — match them.
- `src/tactics/unitData.js` — the four units' stats.
- `src/tactics/Unit/MudGolem.js`, `StoneGolem.js` (if present), `FrostGolem.js`,
  `DragonTyrant.js` — verify EVERY special behavior in code before writing it. Watch for:
  teleport movement (`mType`), armored/focus effects, freeze mechanics, special attacks,
  and whether any area effect hits allies (the engine's area effects historically lack
  team filtering — `docs/DECISIONS.md` "Engine truths"). Units without a class file are
  fully described by their `unitData` flags + base `Unit.js` handling.

## Do exactly this
1. Four new `unitContent.set(...)` entries, all five fields each (archetype label, one-line
   lore placeholder, mechanics, tips ≥2, counters ≥2). Real numbers from unitData.
2. Extend the completeness test: add a second list (e.g. `GOLD_UNITS`) to
   `test/unit-content.test.js` covering these four, validated with the same field checks
   as `GRAY_ARCHETYPES` (do not add them to GRAY_ARCHETYPES — they are not gray units).
3. `npm test` green. Commit on the branch with file:line evidence per gameplay claim in
   the commit body (the 002 standard). Update this file's Status to "Done (needs review)".

## Do NOT
- Touch campaign.json or any code outside `unitContent.js` + the test file.
- Guess mechanics. Em-dashes are banned in player-facing text.
