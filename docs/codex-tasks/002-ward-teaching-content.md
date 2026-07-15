# 002 — Ward teaching content (BarrierWard + LightningWard)

**Status:** Open (mechanics/tips/counters derive from engine code — no design dependency;
lore stays a one-line placeholder as with all units)
**Branch:** `codex/ward-teaching-content`
**Verifiable without a browser:** yes

## Goal
Add `unitContent` entries for `BarrierWard` and `LightningWard` (the two gray wards),
with mechanics/tips/counters derived from the actual engine code, in the established
voice. These feed chapter 2's teaching briefings and the in-game unit-guide overlay.

## Read first
- `AGENTS.md` §4 (voice: short, plain, comedic edge, **no em-dashes**).
- `src/tactics/unitContent.js` — match the existing entries' shape and voice exactly.
- `src/tactics/unitData.js` — the wards' stats entries.
- `src/tactics/Unit/BarrierWard.js` and `LightningWard.js` (if present; otherwise base
  `Unit.js` behavior per their data flags) — VERIFY every gameplay claim against code,
  the way the existing entries were built. Check specifically: what barriers actually do,
  whether wards can move, focus semantics, what breaks the effect, and whether any
  effect hits allies (the engine's area effects historically lack team filtering — see
  `docs/DECISIONS.md` "Engine truths").

## Do exactly this
1. Add `unitContent.set('BarrierWard', {...})` and `unitContent.set('LightningWard', {...})`
   with all five fields (archetype, lore placeholder, mechanics, tips[≥2], counters[≥2]).
   Lore = one-line archetype placeholder (Charles rewrites lore himself).
2. Extend `test/unit-content.test.js`'s `GRAY_ARCHETYPES` list with both wards so the
   completeness test covers them.
3. `npm test` green; commit on the branch; update this file's Status to
   "Done (needs review)" + one-line result.

## Do NOT
- Touch campaign.json (chapter 2 data is a separate task).
- Guess mechanics — every claim must trace to unitData/unit-class code. List your
  evidence (file:line per claim) in the commit body.
- Use em-dashes anywhere in player-facing text.
