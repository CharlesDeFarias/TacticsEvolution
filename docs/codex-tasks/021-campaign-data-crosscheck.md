# 021 — Campaign data cross-check vs unitData (data test only)

**Status:** Done (needs review) - Added campaign unitData/unitContent cross-checks; no existing data typos found.
**Branch:** `codex/campaign-data-crosscheck`
**Verifiable without a browser:** yes

## Goal
Nothing verifies that unit type strings in `campaign.json` are real units. A typo
("Pyromancr") would pass every validator and explode at sprite-load time in the
browser. Add the cross-reference as a data test — the complement of task 020's
import-free shape validation.

## Do exactly this
Extend `test/campaign-data.test.js` (follow its existing style):
1. Import the unit catalog the client uses (`src/tactics/unitData.js` — read it to
   find the exported map/structure and use its actual keys).
2. For every mission in campaign.json assert:
   - every `enemy.units[].type` is a known unit type;
   - every reward grant `unit` (firstClear and repeat) is a known unit type;
   - every scripted/required loadout unit type is a known unit type;
   - every `intro` unit (the character a mission introduces) is a known unit type AND
     has an entry in `src/tactics/unitContent.js`.
3. Failure messages name the mission id, field, and the bad string.

## Verify
`npm test` green against current data (if the cross-check finds a REAL existing typo,
that is a finding: fix the data string minimally in the same commit and note it in the
task status).

## Do NOT
- Touch any src/ file. Test file only (plus a minimal campaign.json typo fix if the
  test genuinely catches one).
