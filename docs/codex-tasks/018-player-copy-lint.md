# 018 — Player-copy voice lint (test only)

**Status:** Done (needs review) - Added dash lint coverage for unit, campaign mission, and campaign game-type copy.
**Branch:** `codex/player-copy-lint`
**Verifiable without a browser:** yes

## Context
Standing voice rule (DECISIONS.md): player-facing copy never contains em-dashes. It is
currently enforced by review only. Make the test suite enforce it forever.

## Do exactly this
Add `test/player-copy-lint.test.js`:
1. Scan every entry in `src/tactics/unitContent.js` (import the Map): `archetype`,
   `lore`, `mechanics`, every string in `tips` and `counters`. Assert none contains
   an em-dash (U+2014) or en-dash (U+2013). Failure message must name the unit and
   field.
2. Scan `src/data/files/game/campaign.json`: every mission's `title`, `intro`, and any
   other free-text string fields you find in the file (inspect the actual shape; cover
   what exists, e.g. enemy display names). Same assertion, failure message names the
   mission id and field.
3. Scan the `name` and `description` of the `campaign` (and, if present when you run,
   `campaignScrimmage`) entries in `game_types.json`.

Write the char checks against the actual Unicode escapes (`—`, `–`) so the
test file itself stays ASCII-safe.

## Verify
`npm test` green — which also proves the CURRENT content is clean. If any existing
string fails the lint, that is a real finding: fix the string (smallest possible edit,
keep meaning) in the same commit and note it in the task status.

## Do NOT
- Touch any content string except to remove a dash violation found by the lint.
- Lint docs/ or code comments (the rule is player-facing copy only).
