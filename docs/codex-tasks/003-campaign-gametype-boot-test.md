# 003 — `campaign` game type + boot-validation regression test

**Status:** Done (needs review)
**Result:** Added boot-time game-type set validation coverage and an archived `campaign` type; `archived:true` hides list/index surfaces but remains loadable by id.
**Branch:** `codex/campaign-gametype-boot-test`
**Verifiable without a browser:** yes (the new test IS the verification)

## Goal
1. A node:test that replicates the server's boot-time game-type set validation, so a bad
   game type fails `npm test` instead of crash-looping the Docker server.
2. A new `campaign` game type in `game_types.json` that restricts picker availability to
   owned units (`included:0`) while still passing boot validation.

## Background (read `docs/DECISIONS.md` "Engine truths")
A previous attempt added a `campaign` type with `included:0` on EVERY unit. The server
crash-looped at boot: set validation runs with zero grants, so every default set fails
("You don't have enough X units") and "No sets remain". Lesson: with all-`included:0`, no
valid default set can exist. The fix: exactly ONE unit type keeps `included:1` (Knight),
and the default set is that single Knight. In practice the phantom "1 Knight always
available" is invisible: the campaign's first mission is scripted and grants Knight ×3
before the squad builder is ever reachable.

## Read first
- `src/tactics/GameType.js` — `getUnitIncludedCount` (~line 255), `getStats` (~297),
  `validateSet`/`validateSetUnitCounts` (~449-480). Understand how `included`, `granted`,
  and `max` produce `available` and how set validation consumes grants.
- `src/data/DynamoDBAdapter/GameAdapter.js` `bootstrap()` (~82-99) — how game types load
  (`serializer.normalize({ $type:'GameType', $data:{ id, config } })`) and where the boot
  set-validation happens (follow what "Skipping ... invalid set" / "No sets remain" logs
  come from — grep those strings).
- `src/data/files/game/game_types.json` — `droplessGray` (~line 168) is the unit list to
  clone; note the file is `[[id, config], ...]` pairs and `.gitignore`-whitelisted.
- `test/campaign-data.test.js` — house style for data tests.

## Do exactly this

### 1. New test: `test/game-types-boot.test.js`
For EVERY `[id, config]` in `game_types.json`: construct the GameType the way the server
does (via `serializer.normalize` from `../src/utils/serializer.js`, mirroring the adapter's
bootstrap line — this also registers/uses the GameType serializer type; check what import
side-effects are needed by reading how `GameType.js` self-registers). Then, for each entry
in `config.sets`, assert that the game type's set validation ACCEPTS it with **zero
grants** (`new Map()`), i.e. boot would not skip it; and assert every game type ends with
at least one surviving set. If constructing GameType in plain node hits a wall (e.g. an
import that needs the browser), STOP and report NEEDS_CONTEXT with the exact error — do
not stub around it.

Run it against the CURRENT file first: all existing game types must pass (they boot today).

### 2. Add the `campaign` game type (last entry in game_types.json)
```json
[
  "campaign",
  {
    "name": "Campaign",
    "description": "Internal: campaign squad building. Availability follows units you have unlocked.",
    "customizable": true,
    "archived": true,
    "limits": {
      "tiles": { "start":[0,0], "end":[10,4] },
      "points": 10,
      "units": {
        "types": [
          ["Cleric",         { "max":1,  "included":0 }],
          ["Knight",         { "max":3,  "included":1 }],
          ["Pyromancer",     { "max":2,  "included":0 }],
          ["Enchantress",    { "max":1,  "included":0 }],
          ["Scout",          { "max":1,  "included":0 }],
          ["Assassin",       { "max":1,  "included":0 }],
          ["BarrierWard",    { "max":1,  "included":0 }],
          ["DarkMagicWitch", { "max":1,  "included":0 }],
          ["LightningWard",  { "max":1,  "included":0 }]
        ]
      }
    },
    "sets": [{ "name":"Default", "units":[{ "assignment":[5,2], "type":"Knight" }] }]
  }
]
```
IMPORTANT — check the `archived` flag semantics first: `config/server.js` filters game
types by `archived` for some purposes (grep `archived`). We WANT campaign hidden from the
public styles list but still loadable by id via `getGameType`. Read how `archived` is
consumed (server + `src/online.js` style lists) and report what it actually does; if
`archived:true` would break `gameClient.getGameType('campaign')`, omit the flag and say so
in the task-file status note instead of guessing.

### 3. Verify
- `npm test`: your boot test passes with all existing types AND the new campaign type
  (25 existing tests + yours, all green).
- Sanity-assert in the test: for the `campaign` type, `included` of Knight is 1 and every
  other unit is 0 (locks the crash-prevention invariant in place).

## Do NOT
- Touch `campaign-app.js`, `SetBuilder.js`, `UnitPicker.js`, or `core.js` — wiring the
  builder to this game type is a separate Claude-lane task.
- Modify any existing game type.
- Weaken the test to make the data pass — if the campaign entry fails your test, fix the
  DATA (that's the whole point).

## Handoff
End with: whether `archived` is safe as specced, and the one-line boot-test result. No
browser note needed — the Docker boot is exactly what your test replicates (Claude will
still restart the server before the builder wiring lands).
