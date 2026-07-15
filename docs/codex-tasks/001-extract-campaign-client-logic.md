# 001 — Extract campaign client logic into a pure, tested module

**Status:** Done (needs review)
**Result:** Extracted campaign loadout/scrimmage squad generation into `src/tactics/campaignClientLogic.js` with node:test coverage and a mechanical campaign-app rewire.
**Branch:** `codex/extract-campaign-client-logic`
**Verifiable without a browser:** yes (the extracted logic is pure; the rewire is mechanical)

## Goal
Move the squad-building logic currently embedded in `src/campaign-app.js` into a new
import-free module `src/tactics/campaignClientLogic.js`, add unit tests, and rewire
`campaign-app.js` to call the module. Behavior must not change.

## Why
`campaign-app.js` is browser-coupled and cannot be tested by `npm test`. The squad-building
functions inside it are pure logic hiding in an untestable file. Extracting them makes that
logic Codex-owned and test-covered, and shrinks the browser-only surface.

## Read first
- `AGENTS.md` (§2 feedback loop, §4 conventions, §6 branch rules).
- `src/campaign-app.js` — the functions `buildAutoLoadout` and `buildRandomSquad`, and their
  call sites in `buildSquad`, the Fight-button handler, and `buildScrimmage`.
- `src/server/campaign/logic.js` + `test/campaign-logic.test.js` — the house style for a
  pure module + its tests. Mirror it.

## Do exactly this

### 1. Create `src/tactics/campaignClientLogic.js` (import-free)
Move the bodies of `buildAutoLoadout` and `buildRandomSquad` here, made **pure** — no
reference to the module-level `campaign` variable. Exact API:

```js
// The open board tiles a generated squad is placed on, in fill order.
export const OPEN_SLOTS = [ [5,2],[4,2],[6,2],[3,2],[7,2],[2,2],[8,2],[1,2],[9,2],[0,2],[10,2] ];

// mission.loadout.required units + owned units (in Map iteration order) filling
// remaining freeSlots, placed on OPEN_SLOTS minus the required tiles. Same behavior
// as the current buildAutoLoadout, but ownedUnits is passed in.
export function buildAutoLoadout(mission, ownedUnits) { /* ... */ }

// `count` random legal picks drawn from the owned pool (respecting owned counts),
// placed on OPEN_SLOTS. `rand` is injectable for deterministic tests.
export function buildRandomSquad(count, ownedUnits, rand = Math.random) { /* ... */ }
```

- `ownedUnits` is a `Map<string, number>` (unit type -> owned count).
- Preserve the current tile-placement and fill order **exactly**. The only changes are:
  (a) owned units come from the `ownedUnits` parameter instead of `campaign.units`, and
  (b) `buildRandomSquad` takes an injectable `rand` (default `Math.random`) — mirror how
  `src/tactics/botDifficulty.js` does injectable randomness.

### 2. Create `test/campaign-client-logic.test.js` (node:test)
Cover at minimum:
- `buildAutoLoadout`: a `semi` mission with one `required` unit + `freeSlots` N, owning a
  small pool -> returns required unit(s) at their scripted tiles plus N owned units on
  distinct OPEN_SLOTS tiles that never collide with the required tiles; never exceeds
  freeSlots; never places two units on the same tile.
- `buildRandomSquad`: with a fixed `rand` (e.g. `() => 0`), returns a deterministic squad
  of the requested size drawn only from owned types, respecting owned counts, on distinct
  tiles; requesting more than the pool size returns exactly the pool size.

### 3. Rewire `src/campaign-app.js` (mechanical, behavior identical)
- `import { buildAutoLoadout, buildRandomSquad } from 'tactics/campaignClientLogic.js';`
  (use the `tactics` webpack alias, matching the file's other imports).
- Delete the now-moved function bodies.
- Replace call sites: pass `campaign.units` as `ownedUnits` (and let `buildRandomSquad` use
  its default `Math.random`). The Fight handler, `buildSquad`, and `buildScrimmage` must
  behave exactly as before.

## Success criteria
- `npm test` passes with the new tests (was 21; should be 21 + your new tests).
- `node --check src/campaign-app.js` and `node --check src/tactics/campaignClientLogic.js`
  both clean.
- `git diff` shows only: new module, new test, and `campaign-app.js` losing the two
  function bodies + gaining the import and unchanged call behavior.

## Do NOT
- Change any behavior, tile order, or fill logic.
- Touch `launchMission`, `launchScrimmage`, `startGame`, or any browser/engine code beyond
  the import + the two call-site swaps.
- Add dependencies, formatters, or lint config.
- Commit to `master` — use the branch above.

## Handoff (Codex can't verify the browser)
The extraction + tests are fully verifiable by `npm test`. The `campaign-app.js` rewire is
mechanical but runs only in the browser. End your turn with a note for Charles/Claude:
"Rebuild (`docker compose restart app`), hard-reload `campaign.html`, and confirm a
semi-mission auto-loadout and a scrimmage random squad still build the same as before."
