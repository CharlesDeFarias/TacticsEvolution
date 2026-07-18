# 006 — Extract briefing/map helpers from campaign-app.js

**Status:** Closed (superseded by the M1 refactor, which split campaign-app.js into src/campaign/ modules)
**Branch:** `codex/extract-briefing-helpers`
**Verifiable without a browser:** yes (pure extraction + tests; rewire is mechanical)

## Goal
Continue the 001 pattern: move the remaining pure logic out of `src/campaign-app.js` into
`src/tactics/campaignClientLogic.js`, with tests. Targets:

1. **`missionState(mission, clearedIds, availableIds)`** → `'cleared' | 'available' | 'locked'`
   — the ternary currently inline in `renderMap()`.
2. **`missionLabel(mission, clearedIds)`** → the node label string (the `'✓ ' + title`
   vs `title` choice currently inline in `renderMap()`).
3. **`describeLoadout(loadout)`** → the briefing's loadout description string (currently
   inline in `showBriefing()`; both the scripted and semi/free branches).
4. **`describeRewards(rewards)`** → the briefing's reward line (the map/join + the
   'Reward: none remaining' fallback, currently inline in `showBriefing()`).

## Rules
- Extracted functions are PURE: no jQuery, no DOM, no module-level state, no imports.
  Inputs in, string/value out. Copy the exact current behavior including punctuation —
  these strings are player-visible and must not change.
- Rewire `campaign-app.js` call sites mechanically (import from
  `'tactics/campaignClientLogic.js'` alongside the existing import).
- Tests in `test/campaign-client-logic.test.js`: each function gets cases covering both/all
  branches (scripted vs semi loadouts, cleared vs available vs locked, empty rewards).
- `npm test` green; `node --check` on both touched files.

## Do NOT
- Change any player-visible string, class name, or behavior.
- Touch renderMap's DOM construction, event handlers, buildSquad, launch functions, or
  anything else in campaign-app.js beyond the four extractions + import.
- This task deliberately precedes Claude's squad-builder work in the same file — finish it
  in one sitting and do not expand scope.
