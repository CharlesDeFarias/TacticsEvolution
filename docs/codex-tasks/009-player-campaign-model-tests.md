# 009 — PlayerCampaign model tests

**Status:** Done (needs review) - Added PlayerCampaign create, recordClear, dirty-state, and serializer round-trip tests.
**Branch:** `codex/player-campaign-model-tests`
**Verifiable without a browser:** yes

## Goal
`src/models/PlayerCampaign.ts` (the per-player progress model) has no unit tests. Add
them: creation, recordClear semantics (the rewards-idempotency primitive), and a full
serializer round-trip (the save/load path).

## Read first
- `src/models/PlayerCampaign.ts` — the model under test. Note the compiled import target
  is `../src/models/PlayerCampaign.js` (gitignored, produced by `npx tsc`; it already
  exists on this machine — if it is missing, run `npx tsc` once first).
- `test/game-types-boot.test.js` — the precedent for importing `../src/plugins/index.js`
  and the serializer in node tests (the plugins import is REQUIRED before serializing:
  it polyfills Map.prototype.toJSON).

## Do exactly this: `test/player-campaign.test.js` (new file only)
Cover at minimum:
1. `PlayerCampaign.create(playerId)`: playerId set, `listCleared` empty, `isClean` false.
2. `recordClear('x')` → `{ firstClear:true }`; second call → `{ firstClear:false }`;
   `listCleared.get('x') === 2`; `clearedIds` contains 'x'; `isCleared('x')` true and
   `isCleared('y')` false.
3. Change-event dirtiness: after `clean(true)` (or however ActiveModel marks clean —
   read ActiveModel.ts and use its real API), a `recordClear` flips `isClean` to false.
4. Serializer round-trip: `serializer.stringify(pc)` → `serializer.parse(...)` returns a
   working PlayerCampaign with the cleared Map intact (counts preserved) and methods
   functional (`recordClear` works on the revived instance). Import plugins first, and
   import the model module so its serializer type registers (check how the model
   self-registers at the bottom of the file).

## Do NOT
- Modify the model or any source file — test file only. If a behavior surprises you
  (e.g. round-trip loses data), DO NOT fix it silently: report it in the task status as
  a finding with the failing assertion left in place but skipped (`test.skip`) and a
  comment. A surprising model bug is a catch, not a blocker.
