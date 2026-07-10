# Campaign Mode MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable campaign chapter whose 8 missions progressively unlock the full TAO default team (the `classic` gray set: 3 Knight, 1 Scout, 1 Cleric, 2 Pyromancer, 1 Assassin, 1 Enchantress, 1 DarkMagicWitch), granted account-wide via the existing grants system. No story text.

**Architecture:** Battles run client-side as local bot games (the Faceoff pattern: `Tactics.createLocalGame` + `botFactory`). The server owns campaign data (`campaign.json`), per-player progress (`PlayerCampaign` model), and rewards (via `PlayerAvatars.addUnit`), exposed as two new methods on the **existing `game` service** (`getCampaign`, `completeCampaignMission`) — no new socket/service plumbing. Campaign rules (graph availability, loadout validation, rewards) live in one pure module `src/server/campaign/logic.js` shared by server handlers and the client page (webpack has a `server` alias).

**Tech Stack:** Node ESM, jQuery-style client pages (match `faceoff-app.js`), DynamoDB-local via existing `DynamoDBAdapter/GameAdapter`, TypeScript only for `src/models/` (repo convention), `node --test` (new — repo has no test runner).

**Spec:** `docs/superpowers/specs/2026-07-09-campaign-mode-design.md`. Deviations from spec (agreed rationale): "CampaignService" is implemented as pure-logic module + handlers on the existing `game` service (avoids new endpoint/client registration); bot difficulty threads through `team.bot` as a string (`'easy'|'normal'|'hard'`) because Chaos already passes the string `'Chaos'` through that field; `completeCampaignMission` payload is the player's unit list (full game-record verification is a later phase, per spec).

**Verified codebase facts (do not re-derive):**
- Default TAO team = the sole set of the `classic` game type, `src/data/files/game/game_types.json:133-165`.
- Request routing: client `requestAuthorized('game', 'x', args)` → server `onXRequest(client, ...args)` (`src/server/router.js:790`). Arg validators declared in `GameService` constructor methods map (`src/server/GameService.js:36-80`).
- Session/identity in handlers: `GameSession.cache.get(client.id).player`; errors: `throw new ServerError(code, msg)` (see `onGrantUnitRequest`, `GameService.js:565-578` — note it is **admin-gated**; campaign needs its own self-grant path).
- Grants: `avatars.addUnit(unitType)` increments a `Map<string, number>` (`src/models/PlayerAvatars.ts:122-128`); read via `playerAvatars.listUnits` (`GameService.js:897-902`).
- Model template: `src/models/PlayerAvatars.ts` (extends `ActiveModel`, static `create`, static `cache`, `change:*` events mark dirty, `serializer.addType` at bottom of file). Models are authored `.ts`, compiled to sibling `.js` by `npm run compile` (tsc); adapters import the `.js`.
- Persistence template: `src/data/DynamoDBAdapter/GameAdapter.js` — `fileTypes` map entry (`:34-75`), `bootstrap()` loads `game_types.json` via `this.getFile(name, transform)` (`:82-92`), `_getPlayerAvatars`/`_savePlayerAvatars` (`:1452-1485`), public accessor `getPlayerAvatars` (`:339-342`). **Only the DynamoDB adapter is live; do NOT touch `src/data/FileAdapter/` (stale).**
- Local game: `Tactics.createLocalGame(gameStateData)` (`src/tactics/core.js:300`); `gameStateData = { teams: [ { name, bot, set:{units:[{assignment:[x,y], type}]} }, ... ] }`; bot team at slot 0, player slot 1 (Faceoff pattern, `src/faceoff-app.js:11-31`). Game-over signal: `game.on('lock-change', ev => ev.nvalue === 'gameover')` (`faceoff-app.js:307-321`); winner: `game.state.winnerId` (team id number, `src/tactics/GameState.js:235-243`).
- Bots: `GameState.start` calls `botFactory(t.bot, this, t)` for teams with truthy `bot` (`src/tactics/GameState.js:437-439`). `botFactory` is 9 lines (`src/tactics/botFactory.js`). `Bot` constructor takes `(state, team)`.
- Team `bot` schema is `{ type:'boolean' }` in the model schema (`src/models/Team.js:461` — compiled from `Team.ts`) but `'Chaos'` (string) already flows through it in local games.
- Auth on static pages: `tactics.min.js` provides `Tactics.authClient`; pattern `await authClient.whenReady; await authClient.requireAuth()` (`src/online.js:316-320`). Required before grant calls.
- SetBuilder: open via `Tactics.editSet({ gameType, set })` (`src/tactics/core.js:208-245`); resolves after edit; read result from `setBuilder.set`.
- Webpack entries: `webpack.config.cjs:9-27`; static page script tags: `static/faceoff.html:30-36`.
- **No test infrastructure exists.** `npm test` is the failure stub.

**Dev loop note:** server-side changes need `docker compose restart app` (runs tsc + webpack watch + server). Client-only changes rebuild automatically via webpack watch. Model `.ts` edits require the restart (tsc runs at container start).

---

## File map

| File | Action | Responsibility |
|---|---|---|
| `package.json` | modify | `test` script → `node --test test/` |
| `test/campaign-logic.test.js` | create | Tests for pure campaign rules |
| `test/bot-difficulty.test.js` | create | Tests for difficulty choice sampling |
| `src/server/campaign/logic.js` | create | Pure: graph index/validation, availability, loadout validation, rewards |
| `src/data/files/game/campaign.json` | create | Chapter 1 mission data (8 missions) |
| `src/data/files/game/.gitignore` | modify | Whitelist `campaign.json` |
| `src/models/PlayerCampaign.ts` | create | Per-player cleared-mission counts (ActiveModel) |
| `src/data/DynamoDBAdapter/GameAdapter.js` | modify | Load `campaign.json`; persist `PlayerCampaign`; accessors |
| `src/server/GameService.js` | modify | `getCampaign` + `completeCampaignMission` handlers |
| `src/client/GameClient.js` | modify | Two request wrappers |
| `src/tactics/botDifficulty.js` | create | Pure: difficulty → choice index sampling |
| `src/tactics/botFactory.js` | modify | Accept difficulty strings; tag bot instance |
| `src/tactics/Bot.js` | modify | Use sampled choice index instead of always-best |
| `src/models/Team.ts` | modify | Widen `bot` schema to `['boolean','string']` |
| `webpack.config.cjs` | modify | Add `campaign-app` entry |
| `static/campaign.html` | create | Campaign page shell (map + game containers) |
| `src/campaign-app.js` | create | Map screen, briefing, battle launch, completion loop |
| `static/index.html` | modify | Home-page link to campaign |

---

### Task 1: Test infrastructure (node:test)

**Files:**
- Modify: `package.json`
- Create: `test/smoke.test.js`

- [ ] **Step 1: Replace the `test` script stub in `package.json`**

Find `"test": "echo \"Error: no test specified\" && exit 1"` and replace with:

```json
"test": "node --test test/"
```

- [ ] **Step 2: Write a smoke test**

Create `test/smoke.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

test('node:test runs', () => {
  assert.equal(1 + 1, 2);
});
```

- [ ] **Step 3: Run it (host Node, not docker)**

Run from repo root: `npm test`
Expected: `# pass 1`, exit 0.

- [ ] **Step 4: Commit**

```bash
git add package.json test/smoke.test.js
git commit -m "chore: add node:test runner"
```

---

### Task 2: Pure campaign logic (TDD)

**Files:**
- Create: `src/server/campaign/logic.js`
- Test: `test/campaign-logic.test.js`

This module must stay dependency-free (no `#server/*` imports) so both the Node server and the webpack client bundle can import it. Errors are plain `Error` with a numeric `.code`; the service handler converts to `ServerError`.

- [ ] **Step 1: Write failing tests**

Create `test/campaign-logic.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  indexCampaign, availableMissionIds, validateLoadout, rewardsFor,
} from '../src/server/campaign/logic.js';

const missions = [
  { id:'m1', type:'main', requires:[], map:{x:0,y:0}, winCondition:{type:'standard'},
    loadout:{ mode:'scripted', units:[ { type:'Knight', assignment:[4,2] }, { type:'Knight', assignment:[5,2] } ] },
    enemy:{ name:'E1', ai:{difficulty:'easy'}, units:[ { type:'Knight', assignment:[5,2] } ] },
    rewards:{ firstClear:[ { unit:'Knight', count:2 } ], repeat:[] } },
  { id:'m2', type:'main', requires:['m1'], map:{x:1,y:0}, winCondition:{type:'standard'},
    loadout:{ mode:'semi', required:[ { type:'Scout', assignment:[9,2] } ], freeSlots:2 },
    enemy:{ name:'E2', ai:{difficulty:'normal'}, units:[ { type:'Knight', assignment:[5,2] } ] },
    rewards:{ firstClear:[ { unit:'Scout', count:1 } ], repeat:[] } },
  { id:'s1', type:'side', requires:['m1'], map:{x:1,y:1}, winCondition:{type:'standard'},
    loadout:{ mode:'free', freeSlots:3 },
    enemy:{ name:'E3', ai:{difficulty:'easy'}, units:[ { type:'Knight', assignment:[5,2] } ] },
    rewards:{ firstClear:[], repeat:[ { unit:'Knight', count:1 } ] } },
];

test('indexCampaign returns a Map keyed by id', () => {
  const map = indexCampaign(missions);
  assert.equal(map.size, 3);
  assert.equal(map.get('m2').enemy.name, 'E2');
});

test('indexCampaign rejects duplicate ids', () => {
  assert.throws(() => indexCampaign([ missions[0], missions[0] ]), /duplicate/i);
});

test('indexCampaign rejects unknown requires', () => {
  assert.throws(() => indexCampaign([ { ...missions[0], requires:['nope'] } ]), /unknown/i);
});

test('indexCampaign rejects non-standard win conditions', () => {
  assert.throws(() => indexCampaign([ { ...missions[0], winCondition:{type:'survive'} } ]), /win/i);
});

test('availability: no prereqs = available; any-of requires', () => {
  const map = indexCampaign(missions);
  assert.deepEqual([...availableMissionIds(map, new Set())], ['m1']);
  assert.deepEqual([...availableMissionIds(map, new Set(['m1']))].sort(), ['m1','m2','s1']);
});

test('cleared missions stay available (replay)', () => {
  const map = indexCampaign(missions);
  assert.ok(availableMissionIds(map, new Set(['m1'])).has('m1'));
});

test('scripted loadout: exact unit-type multiset required', () => {
  const m = missions[0];
  validateLoadout(m, [ { type:'Knight' }, { type:'Knight' } ], new Map());
  assert.throws(() => validateLoadout(m, [ { type:'Knight' } ], new Map()), /scripted/i);
  assert.throws(() => validateLoadout(m, [ { type:'Knight' }, { type:'Scout' } ], new Map()), /scripted/i);
});

test('semi loadout: required present, extras within freeSlots and owned counts', () => {
  const m = missions[1];
  const owned = new Map([ ['Knight', 2] ]);
  validateLoadout(m, [ { type:'Scout' }, { type:'Knight' }, { type:'Knight' } ], owned);
  assert.throws(() => validateLoadout(m, [ { type:'Knight' } ], owned), /required/i);           // missing Scout
  assert.throws(() => validateLoadout(m, [ { type:'Scout' }, { type:'Knight' }, { type:'Knight' }, { type:'Knight' } ], new Map([ ['Knight', 3] ])), /slots/i); // 3 extras > 2 freeSlots
  assert.throws(() => validateLoadout(m, [ { type:'Scout' }, { type:'Knight' }, { type:'Knight' } ], new Map([ ['Knight', 1] ])), /own/i);      // 2 Knights > 1 owned
});

test('free loadout: count within freeSlots, all units owned', () => {
  const m = missions[2];
  validateLoadout(m, [ { type:'Knight' } ], new Map([ ['Knight', 1] ]));
  assert.throws(() => validateLoadout(m, [ { type:'Knight' }, { type:'Knight' } ], new Map([ ['Knight', 1] ])), /own/i);
  assert.throws(() => validateLoadout(m, [], new Map()), /at least one/i);
});

test('rewardsFor: firstClear vs repeat', () => {
  assert.deepEqual(rewardsFor(missions[0], true), [ { unit:'Knight', count:2 } ]);
  assert.deepEqual(rewardsFor(missions[0], false), []);
  assert.deepEqual(rewardsFor(missions[2], false), [ { unit:'Knight', count:1 } ]);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — `Cannot find module .../src/server/campaign/logic.js`

- [ ] **Step 3: Implement `src/server/campaign/logic.js`**

```js
/*
 * Pure campaign rules shared by the server (GameService handlers) and the
 * client (campaign-app pre-launch validation). No imports — keep it that way.
 * Errors carry a numeric `code` for the service to map onto ServerError.
 */
const err = (code, message) => Object.assign(new Error(message), { code });

const MODES = new Set([ 'scripted', 'semi', 'free' ]);

export function indexCampaign(missions) {
  const byId = new Map();
  for (const mission of missions) {
    if (byId.has(mission.id))
      throw err(500, `Campaign: duplicate mission id '${mission.id}'`);
    if (!MODES.has(mission.loadout?.mode))
      throw err(500, `Campaign: mission '${mission.id}' has invalid loadout mode`);
    if ((mission.winCondition?.type ?? 'standard') !== 'standard')
      throw err(500, `Campaign: mission '${mission.id}' has unsupported win condition`);
    byId.set(mission.id, mission);
  }
  for (const mission of byId.values())
    for (const reqId of mission.requires ?? [])
      if (!byId.has(reqId))
        throw err(500, `Campaign: mission '${mission.id}' requires unknown mission '${reqId}'`);
  return byId;
}

export function availableMissionIds(missionsById, clearedIds) {
  const available = new Set();
  for (const mission of missionsById.values()) {
    const requires = mission.requires ?? [];
    if (requires.length === 0 || requires.some(id => clearedIds.has(id)))
      available.add(mission.id);
  }
  return available;
}

const countByType = units => {
  const counts = new Map();
  for (const unit of units)
    counts.set(unit.type, (counts.get(unit.type) ?? 0) + 1);
  return counts;
};

export function validateLoadout(mission, units, ownedUnits) {
  const loadout = mission.loadout;
  if (!Array.isArray(units) || units.length === 0)
    throw err(400, 'Loadout must contain at least one unit');
  const counts = countByType(units);

  if (loadout.mode === 'scripted') {
    const scripted = countByType(loadout.units);
    if (counts.size !== scripted.size || [...scripted].some(([ t, n ]) => counts.get(t) !== n))
      throw err(400, 'Loadout must match the scripted mission loadout');
    return;
  }

  // semi + free: required units are provided by the mission; extras come from
  // the player's owned units and must fit within freeSlots.
  const required = countByType(loadout.required ?? []);
  const extras = new Map(counts);
  for (const [ type, count ] of required) {
    if ((counts.get(type) ?? 0) < count)
      throw err(400, `Loadout is missing required units: ${type}`);
    const extra = counts.get(type) - count;
    if (extra === 0) extras.delete(type);
    else extras.set(type, extra);
  }
  const extraCount = [...extras.values()].reduce((sum, n) => sum + n, 0);
  if (extraCount > loadout.freeSlots)
    throw err(400, `Loadout exceeds available free slots (${loadout.freeSlots})`);
  for (const [ type, count ] of extras)
    if (count > (ownedUnits.get(type) ?? 0))
      throw err(400, `You do not own enough ${type} units`);
}

export function rewardsFor(mission, isFirstClear) {
  return (isFirstClear ? mission.rewards.firstClear : mission.rewards.repeat) ?? [];
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test`
Expected: all `campaign-logic` tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/server/campaign/logic.js test/campaign-logic.test.js
git commit -m "feat: pure campaign rules (graph, availability, loadout, rewards)"
```

---

### Task 3: Chapter 1 mission data

**Files:**
- Create: `src/data/files/game/campaign.json`
- Modify: `src/data/files/game/.gitignore`
- Test: `test/campaign-data.test.js`

Unlock arc (matches the `classic` set at `game_types.json:133-165` exactly): m1→Knight×3, m2→Scout, m3→Cleric, m4→Pyromancer×2, m5→Assassin, m6→Enchantress, m7 (boss)→DarkMagicWitch. s1 = repeatable Knight farm. `map` x/y are hand-placed page coordinates (px within a 640-wide map div).

- [ ] **Step 1: Write failing data-sanity test**

Create `test/campaign-data.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexCampaign } from '../src/server/campaign/logic.js';

const CLASSIC_SET = new Map([
  ['Knight',3],['Scout',1],['Cleric',1],['Pyromancer',2],
  ['Assassin',1],['Enchantress',1],['DarkMagicWitch',1],
]);

test('campaign.json parses, indexes, and unlocks the full classic set', async () => {
  const data = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  const byId = indexCampaign(data);
  assert.ok(byId.size >= 8);

  const granted = new Map();
  for (const mission of byId.values())
    for (const grant of mission.rewards.firstClear)
      granted.set(grant.unit, (granted.get(grant.unit) ?? 0) + grant.count);
  for (const [ unit, count ] of CLASSIC_SET)
    assert.ok((granted.get(unit) ?? 0) >= count, `campaign must grant ${count}x ${unit}`);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — ENOENT on `campaign.json`.

- [ ] **Step 3: Create `src/data/files/game/campaign.json`**

```json
[
  { "id":"c1-m1", "title":"Mission 1", "type":"main", "requires":[], "map":{"x":60,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"scripted","units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[5,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"}]},
    "enemy":{"name":"Recruit","ai":{"difficulty":"easy"},"units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"}]},
    "rewards":{"firstClear":[{"unit":"Knight","count":3}],"repeat":[]} },

  { "id":"c1-m2", "title":"Mission 2", "type":"main", "requires":["c1-m1"], "map":{"x":170,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"scripted","units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[5,2],"type":"Knight"},
      {"assignment":[6,2],"type":"Knight"},{"assignment":[9,2],"type":"Scout"}]},
    "enemy":{"name":"Skirmisher","ai":{"difficulty":"easy"},"units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"},{"assignment":[9,2],"type":"Scout"}]},
    "rewards":{"firstClear":[{"unit":"Scout","count":1}],"repeat":[]} },

  { "id":"c1-s1", "title":"Skirmish (farm)", "type":"side", "requires":["c1-m2"], "map":{"x":280,"y":60},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"free","freeSlots":4},
    "enemy":{"name":"Bandits","ai":{"difficulty":"easy"},"units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[5,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"}]},
    "rewards":{"firstClear":[],"repeat":[{"unit":"Knight","count":1}]} },

  { "id":"c1-m3", "title":"Mission 3", "type":"main", "requires":["c1-m2"], "map":{"x":280,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[9,2],"type":"Scout"}],"freeSlots":3},
    "enemy":{"name":"Acolyte","ai":{"difficulty":"easy"},"units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"},{"assignment":[5,0],"type":"Cleric"}]},
    "rewards":{"firstClear":[{"unit":"Cleric","count":1}],"repeat":[]} },

  { "id":"c1-m4", "title":"Mission 4", "type":"main", "requires":["c1-m3"], "map":{"x":390,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[5,0],"type":"Cleric"}],"freeSlots":4},
    "enemy":{"name":"Firebrand","ai":{"difficulty":"normal"},"units":[
      {"assignment":[3,1],"type":"Pyromancer"},{"assignment":[4,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"}]},
    "rewards":{"firstClear":[{"unit":"Pyromancer","count":2}],"repeat":[]} },

  { "id":"c1-m5", "title":"Mission 5", "type":"main", "requires":["c1-m4"], "map":{"x":500,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[3,1],"type":"Pyromancer"}],"freeSlots":4},
    "enemy":{"name":"Shade","ai":{"difficulty":"normal"},"units":[
      {"assignment":[1,2],"type":"Assassin"},{"assignment":[4,2],"type":"Knight"},
      {"assignment":[6,2],"type":"Knight"},{"assignment":[5,0],"type":"Cleric"}]},
    "rewards":{"firstClear":[{"unit":"Assassin","count":1}],"repeat":[]} },

  { "id":"c1-m6", "title":"Mission 6", "type":"main", "requires":["c1-m5"], "map":{"x":500,"y":280},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[1,2],"type":"Assassin"}],"freeSlots":5},
    "enemy":{"name":"Spellblade","ai":{"difficulty":"normal"},"units":[
      {"assignment":[8,1],"type":"Enchantress"},{"assignment":[3,1],"type":"Pyromancer"},
      {"assignment":[4,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"}]},
    "rewards":{"firstClear":[{"unit":"Enchantress","count":1}],"repeat":[]} },

  { "id":"c1-m7", "title":"Boss", "type":"main", "requires":["c1-m6"], "map":{"x":390,"y":280},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"free","freeSlots":9},
    "enemy":{"name":"The Witch","ai":{"difficulty":"hard"},"units":[
      {"assignment":[2,1],"type":"DarkMagicWitch"},{"assignment":[8,1],"type":"Enchantress"},
      {"assignment":[3,1],"type":"Pyromancer"},{"assignment":[7,1],"type":"Pyromancer"},
      {"assignment":[4,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"},{"assignment":[5,0],"type":"Cleric"}]},
    "rewards":{"firstClear":[{"unit":"DarkMagicWitch","count":1}],"repeat":[]} }
]
```

- [ ] **Step 4: Whitelist in `src/data/files/game/.gitignore`**

Open the file; it whitelists `game_types.json` (pattern like `!game_types.json`). Add a matching line:

```
!campaign.json
```

- [ ] **Step 5: Run tests to verify pass**

Run: `npm test`
Expected: `campaign-data` test PASSES.

- [ ] **Step 6: Commit**

```bash
git add src/data/files/game/campaign.json src/data/files/game/.gitignore test/campaign-data.test.js
git commit -m "feat: chapter 1 campaign data unlocking the classic gray set"
```

---

### Task 4: PlayerCampaign model

**Files:**
- Create: `src/models/PlayerCampaign.ts`
- Reference (read first, copy conventions): `src/models/PlayerAvatars.ts`, `src/models/ActiveModel.ts`

No unit test (the repo's serializer/cache machinery isn't test-harnessed; behavior is covered by the E2E in Task 9). Keep the model dumb.

- [ ] **Step 1: Read `src/models/PlayerAvatars.ts` in full**

Note its exact import specifiers, `ActiveModel` usage, static `create`/`cache`, event emits, and the `serializer.addType` block (lines ~139-169). Mirror all of it.

- [ ] **Step 2: Create `src/models/PlayerCampaign.ts`**

Use the SAME import block as `PlayerAvatars.ts` (serializer, ActiveModel, Cache — whatever it imports, minus `unitData`/`ServerError` if unused). Then:

```ts
export default class PlayerCampaign extends ActiveModel {
  protected data: {
    playerId: string
    cleared: Map<string, number>   // missionId -> clear count
    createdAt: Date
    updatedAt: Date | null
  }

  constructor(data) {
    super();
    this.data = data;
  }

  static create(playerId: string) {
    const playerCampaign = new PlayerCampaign({
      playerId,
      cleared: new Map(),
      createdAt: new Date(),
      updatedAt: null,
    });
    // Ensure a newly created object is persisted (see PlayerAvatars.create)
    playerCampaign.isClean = false;
    return playerCampaign;
  }

  static get cache() {
    // Mirror PlayerAvatars' static cache getter exactly, with name 'PlayerCampaign'
    return (this._cache ??= new Cache('PlayerCampaign', { limit: 200 }));
  }

  get playerId() { return this.data.playerId; }
  get listCleared() { return this.data.cleared; }
  get clearedIds() { return new Set(this.data.cleared.keys()); }

  isCleared(missionId: string) { return this.data.cleared.has(missionId); }

  recordClear(missionId: string): { firstClear: boolean } {
    const count = (this.data.cleared.get(missionId) ?? 0) + 1;
    this.data.cleared.set(missionId, count);
    this.data.updatedAt = new Date();
    this.emit('change:recordClear');
    return { firstClear: count === 1 };
  }
}
```

Then append the `serializer.addType` block, copying `PlayerAvatars.ts`'s registration verbatim and adapting: `name:'PlayerCampaign'`, `constructor:PlayerCampaign`, and in `schema.properties` replace the `units` Map entry with a structurally identical `cleared` entry (`type:'array', subType:'Map'`, item tuple `[string, number]`), keeping `playerId`/`createdAt`/`updatedAt` entries identical. If `PlayerAvatars`'s static `cache` uses a different construction, copy that instead of the snippet above — **PlayerAvatars is authoritative for every convention in this file.**

- [ ] **Step 3: Compile and check output**

Run: `npx tsc`
Expected: exit 0; `src/models/PlayerCampaign.js` now exists. Fix any type errors (compare against how PlayerAvatars types the same constructs — e.g. `exactOptionalPropertyTypes` is on).

- [ ] **Step 4: Commit**

```bash
git add src/models/PlayerCampaign.ts src/models/PlayerCampaign.js
git commit -m "feat: PlayerCampaign model (per-player mission clear counts)"
```

---

### Task 5: Adapter — load campaign.json, persist PlayerCampaign

**Files:**
- Modify: `src/data/DynamoDBAdapter/GameAdapter.js` (only this adapter — FileAdapter is stale)

- [ ] **Step 1: Import the model and logic**

At the top of `GameAdapter.js`, alongside `import PlayerAvatars from '#models/PlayerAvatars.js';` add:

```js
import PlayerCampaign from '#models/PlayerCampaign.js';
import { indexCampaign } from '#server/campaign/logic.js';
```

- [ ] **Step 2: Register the file type**

In the constructor's `fileTypes` map (lines ~34-75), next to the `[ 'playerAvatars', { saver:'_savePlayerAvatars' } ]` entry, add:

```js
[ 'playerCampaign', { saver: '_savePlayerCampaign' } ],
```

- [ ] **Step 3: Load campaign data in `bootstrap()`**

In `bootstrap()` (lines ~82-92), after the `game_types` load, add:

```js
this._campaign = await this.getFile('campaign', data => indexCampaign(data));
```

- [ ] **Step 4: Public accessors**

Next to `getPlayerAvatars` (lines ~339-345), add:

```js
getCampaign() {
  return this._campaign;
}
getPlayerCampaign(player) {
  return this._getPlayerCampaign(player.id);
}
```

- [ ] **Step 5: Private load/save**

Copy `_getPlayerAvatars` / `_savePlayerAvatars` (lines ~1452-1485) verbatim and adapt every occurrence — cache → `PlayerCampaign.cache`, type/name strings → `'playerCampaign'` / `` `player_${playerId}_campaign` ``, factory → `() => PlayerCampaign.create(playerId)`, buffer key → `'playerCampaign'`. Keep the `once('change', ...)` re-buffer hook and TTL logic identical to the avatars pair.

- [ ] **Step 6: Restart and verify boot**

Run: `docker compose restart app`, then after ~60s: `docker logs tactics-app --since 2m 2>&1 | tail -5`
Expected: `Tactics now running at URL: http://localhost:2000` and NO campaign-related stack trace. (A malformed campaign.json must crash the boot — that's the fail-fast requirement; verify by temporarily breaking the JSON if you want, then restore.)

- [ ] **Step 7: Commit**

```bash
git add src/data/DynamoDBAdapter/GameAdapter.js
git commit -m "feat: adapter support for campaign data + PlayerCampaign persistence"
```

---

### Task 6: GameService handlers

**Files:**
- Modify: `src/server/GameService.js`

- [ ] **Step 1: Import logic**

Alongside existing imports:

```js
import { availableMissionIds, validateLoadout, rewardsFor } from '#server/campaign/logic.js';
```

- [ ] **Step 2: Register request validators**

In the constructor's methods map (lines ~36-80) add:

```js
getCampaign: [],
completeCampaignMission: [ 'string', 'any' ],
```

- [ ] **Step 3: Add handlers**

Near `onGetMyUnitListRequest` (~line 897), add. The auth pattern is copied from `onGrantUnitRequest` (line 565) but with NO admin gate — this is a self-grant limited to campaign rewards:

```js
async onGetCampaignRequest(client) {
  if (!GameSession.cache.has(client.id))
    throw new ServerError(401, 'Authorization is required');
  const player = GameSession.cache.get(client.id).player;
  const campaign = this.data.getCampaign();
  const playerCampaign = await this.data.getPlayerCampaign(player);
  const playerAvatars = await this.data.getPlayerAvatars(player);

  return {
    missions: [ ...campaign.values() ],
    cleared: [ ...playerCampaign.listCleared ],
    units: playerAvatars.listUnits,
  };
}

async onCompleteCampaignMissionRequest(client, missionId, playerUnits) {
  if (!GameSession.cache.has(client.id))
    throw new ServerError(401, 'Authorization is required');
  const player = GameSession.cache.get(client.id).player;
  const campaign = this.data.getCampaign();
  const mission = campaign.get(missionId);
  if (!mission)
    throw new ServerError(404, 'No such mission');

  const playerCampaign = await this.data.getPlayerCampaign(player);
  if (!availableMissionIds(campaign, playerCampaign.clearedIds).has(missionId))
    throw new ServerError(403, 'This mission is locked');

  const playerAvatars = await this.data.getPlayerAvatars(player);
  try {
    validateLoadout(mission, playerUnits, playerAvatars.listUnits);
  } catch (error) {
    throw new ServerError(error.code ?? 400, error.message);
  }

  const { firstClear } = playerCampaign.recordClear(missionId);
  const granted = rewardsFor(mission, firstClear);
  for (const grant of granted)
    for (let i = 0; i < grant.count; i++)
      playerAvatars.addUnit(grant.unit);

  return { firstClear, granted, cleared: [ ...playerCampaign.listCleared ] };
}
```

Idempotency note: `recordClear` increments a counter, and repeat clears of main missions grant `[]` — so a re-sent completion cannot double-grant `firstClear` rewards. A retried *first* completion that already landed grants nothing extra (second call is a repeat). This satisfies the spec's no-double-grant rule.

- [ ] **Step 4: Restart, smoke the boot**

Run: `docker compose restart app`; wait for `Tactics now running`; no errors in `docker logs tactics-app --since 2m`.

- [ ] **Step 5: Commit**

```bash
git add src/server/GameService.js
git commit -m "feat: getCampaign + completeCampaignMission handlers with self-grants"
```

---

### Task 7: GameClient wrappers

**Files:**
- Modify: `src/client/GameClient.js`

- [ ] **Step 1: Add wrappers**

Next to `getMyUnitList()` (~line 264), following the exact style of neighboring methods (same retry idiom if they use one):

```js
getCampaign() {
  return this._server.requestAuthorized(this.name, 'getCampaign');
}
completeCampaignMission(missionId, playerUnits) {
  return this._server.requestAuthorized(this.name, 'completeCampaignMission', [ missionId, playerUnits ]);
}
```

If neighboring methods chain a `'Connection reset'` retry (`.catch(error => { if (error === 'Connection reset') return this.method(...); throw error; })`), replicate it on both.

- [ ] **Step 2: Commit**

```bash
git add src/client/GameClient.js
git commit -m "feat: campaign client wrappers"
```

---

### Task 8: Bot difficulty

**Files:**
- Create: `src/tactics/botDifficulty.js`
- Modify: `src/tactics/botFactory.js`, `src/tactics/Bot.js`, `src/models/Team.ts` (schema)
- Test: `test/bot-difficulty.test.js`

- [ ] **Step 1: Write failing tests**

Create `test/bot-difficulty.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseChoiceIndex } from '../src/tactics/botDifficulty.js';

test('hard always plays the best choice', () => {
  for (let i = 0; i < 50; i++)
    assert.equal(chooseChoiceIndex('hard', 10), 0);
});

test('single choice is always index 0', () => {
  assert.equal(chooseChoiceIndex('easy', 1), 0);
});

test('normal: 70% best, else uniform over top 3', () => {
  assert.equal(chooseChoiceIndex('normal', 10, () => 0.5), 0);   // < 0.7 -> best
  const idx = chooseChoiceIndex('normal', 10, () => 0.9);        // >= 0.7 -> 0.9*3 = 2
  assert.equal(idx, 2);
});

test('easy: uniform over top half, clamped to [2,5]', () => {
  assert.equal(chooseChoiceIndex('easy', 10, () => 0.99), 4);    // pool 5 -> idx 4
  assert.equal(chooseChoiceIndex('easy', 2, () => 0.99), 1);     // pool 2 -> idx 1
  assert.equal(chooseChoiceIndex('easy', 20, () => 0.0), 0);
});

test('unknown difficulty defaults to hard', () => {
  assert.equal(chooseChoiceIndex(undefined, 10, () => 0.99), 0);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test` — FAIL, module not found.

- [ ] **Step 3: Implement `src/tactics/botDifficulty.js`**

```js
/*
 * Maps a difficulty level to which rung of the bot's sorted choice ladder
 * gets played. Index 0 is the bot's best-scored choice.
 */
export const BOT_DIFFICULTIES = new Set([ 'easy', 'normal', 'hard' ]);

export function chooseChoiceIndex(difficulty, choiceCount, rand = Math.random) {
  if (choiceCount <= 1 || difficulty === 'hard' || !BOT_DIFFICULTIES.has(difficulty))
    return 0;
  if (difficulty === 'normal')
    return rand() < 0.7 ? 0 : Math.floor(rand() * Math.min(3, choiceCount));
  // easy: uniform over the top half, at least 2 and at most 5 candidates
  const pool = Math.min(choiceCount, Math.max(2, Math.min(5, Math.ceil(choiceCount / 2))));
  return Math.floor(rand() * pool);
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test` — all bot-difficulty tests PASS.

- [ ] **Step 5: Extend `src/tactics/botFactory.js`**

Replace the whole file (it is 9 lines):

```js
import Bot from '#tactics/Bot.js';
import BotChaos from '#tactics/BotChaos.js';
import { BOT_DIFFICULTIES } from '#tactics/botDifficulty.js';

export default function (subclass, state, team) {
  if (subclass === 'Chaos')
    return new BotChaos(state, team);

  const bot = new Bot(state, team);
  // team.bot may be `true` (default = hard) or a difficulty string.
  bot.difficulty = BOT_DIFFICULTIES.has(subclass) ? subclass : 'hard';
  return bot;
}
```

- [ ] **Step 6: Splice the choice selection in `src/tactics/Bot.js`**

Add the import at the top:

```js
import { chooseChoiceIndex } from '#tactics/botDifficulty.js';
```

Open `endTurn` (starts ~line 345). After the `choices.sort(...)` call, the code reads the winning choice (today effectively `choices[0]` — it may be destructured or indexed; read the actual lines). Replace that single selection expression with:

```js
const choice = choices[chooseChoiceIndex(this.difficulty, choices.length)];
```

and make the subsequent action-encoding lines read from `choice`. Change NOTHING else in `endTurn` — the sort, scoring, and action encoding stay untouched. If the existing code names the selected choice differently (e.g. `let first = choices[0]`), keep that variable name and only swap the right-hand side.

- [ ] **Step 7: Widen the Team schema**

In `src/models/Team.ts`, find the schema property `bot: { type: 'boolean' }` (compiled `Team.js:461`) and change to:

```ts
bot: { type: [ 'boolean', 'string' ] },
```

Run: `npx tsc` — exit 0, `src/models/Team.js` regenerated.

- [ ] **Step 8: Regression-check Faceoff**

Run: `docker compose restart app`; open `http://localhost:2000/faceoff.html`; play 2-3 turns.
Expected: bot moves normally (it now runs as `difficulty:'hard'`, identical behavior since hard = index 0).

- [ ] **Step 9: Commit**

```bash
git add src/tactics/botDifficulty.js src/tactics/botFactory.js src/tactics/Bot.js src/models/Team.ts src/models/Team.js test/bot-difficulty.test.js
git commit -m "feat: bot difficulty levels (easy/normal/hard) via team.bot string"
```

---

### Task 9: Campaign page — shell, map, battle loop

**Files:**
- Modify: `webpack.config.cjs`, `static/index.html`
- Create: `static/campaign.html`, `src/campaign-app.js`

- [ ] **Step 1: Add the webpack entry**

In `webpack.config.cjs` entry map (lines 9-27), after `'faceoff-app'`:

```js
'campaign-app': path.resolve(__dirname, 'src', 'campaign-app.js'),
```

- [ ] **Step 2: Create `static/campaign.html`**

Copy `static/faceoff.html` verbatim, then: change `<TITLE>` to `Tactics Campaign`; swap `faceoff-app.min.js` → `campaign-app.min.js` in the script tags (keep jquery, theme, errors, tactics, check, install); directly inside `<BODY>` before the existing `#app` div, add the map screen container:

```html
<DIV id="campaign" class="show">
  <H1>Campaign</H1>
  <DIV id="campaign-map"></DIV>
  <DIV id="campaign-briefing" style="display:none">
    <H2 id="briefing-title"></H2>
    <P id="briefing-enemy"></P>
    <P id="briefing-loadout"></P>
    <P id="briefing-reward"></P>
    <BUTTON name="squad" style="display:none">Build squad</BUTTON>
    <BUTTON name="fight">Fight</BUTTON>
    <BUTTON name="back">Back</BUTTON>
  </DIV>
</DIV>
<STYLE>
  #campaign { max-width:640px; margin:0 auto; padding:12px; }
  #campaign.hide { display:none; }
  #campaign-map { position:relative; height:360px; }
  #campaign-map .node { position:absolute; width:56px; height:56px; border-radius:50%;
    border:2px solid #888; background:#333; color:#eee; font-size:12px; cursor:pointer; }
  #campaign-map .node.cleared { border-color:#2a9; }
  #campaign-map .node.available { border-color:#fa3; }
  #campaign-map .node.locked { opacity:0.4; cursor:default; }
  #campaign-map .node.side { border-style:dashed; }
</STYLE>
```

The existing `#app`/`#game`/`#field` structure from faceoff.html stays — the battle renders there; the page toggles between `#campaign` and `#app`.

- [ ] **Step 3: Create `src/campaign-app.js`**

Model the file on `src/faceoff-app.js` (same imports: `config/gameConfig.js`, `components/popup.js`; same `$(() => {...})` bootstrap; same `startGame()` DOM/event wiring copied from faceoff-app.js:237-330). The campaign-specific core:

```js
import { availableMissionIds, indexCampaign, validateLoadout } from 'server/campaign/logic.js';
import popup from 'components/popup.js';

let campaign;        // { missionsById:Map, cleared:Map, units:Map }
let currentMission;  // mission being briefed/fought
let game;

$(() => {
  init();
});

async function init() {
  const authClient = Tactics.authClient;
  await authClient.whenReady;
  if (!authClient.token)
    await authClient.requireAuth();   // same gate online.js uses (online.js:316-320)
  await refreshCampaign();
  renderMap();
  bindBriefing();
}

async function refreshCampaign() {
  const data = await Tactics.gameClient.getCampaign();
  campaign = {
    missionsById: indexCampaign(data.missions),
    cleared: new Map(data.cleared),
    units: new Map(data.units),
  };
}

function renderMap() {
  const clearedIds = new Set(campaign.cleared.keys());
  const available = availableMissionIds(campaign.missionsById, clearedIds);
  const $map = $('#campaign-map').empty();

  for (const mission of campaign.missionsById.values()) {
    const state = clearedIds.has(mission.id) ? 'cleared'
      : available.has(mission.id) ? 'available' : 'locked';
    $('<button>')
      .addClass(`node ${state} ${mission.type}`)
      .css({ left: mission.map.x, top: mission.map.y })
      .text(clearedIds.has(mission.id) ? '✓' : mission.title)
      .on('click', () => {
        if (state === 'locked')
          return popup(`Clear ${mission.requires.join(' or ')} first.`);
        showBriefing(mission);
      })
      .appendTo($map);
  }
}

function showBriefing(mission) {
  currentMission = mission;
  $('#briefing-title').text(mission.title + (campaign.cleared.has(mission.id) ? ' (cleared)' : ''));
  $('#briefing-enemy').text(`vs ${mission.enemy.name} — ${mission.enemy.ai.difficulty}`);
  $('#briefing-loadout').text(describeLoadout(mission.loadout));
  $('#briefing-reward').text(describeRewards(mission, !campaign.cleared.has(mission.id)));
  $('BUTTON[name=squad]').toggle(mission.loadout.mode !== 'scripted');
  $('#campaign-briefing').show();
}

async function launchMission(playerUnits) {
  validateLoadout(currentMission, playerUnits, campaign.units);  // client-side mirror; server re-validates
  const unitTypes = [ ...new Set([
    ...playerUnits.map(u => u.type),
    ...currentMission.enemy.units.map(u => u.type),
  ]) ];
  await loadResources(unitTypes);   // adapt faceoff-app.js:181-222 (Tactics.load + progress gate)

  game = await Tactics.createLocalGame({
    teams: [
      { name: currentMission.enemy.name, bot: currentMission.enemy.ai.difficulty,
        set: { units: currentMission.enemy.units } },
      { name: null, bot: false, set: { units: playerUnits } },
    ],
  });
  $('#campaign').addClass('hide');
  game.on('lock-change', ev => {
    if (ev.nvalue === 'gameover') onGameEnd(playerUnits);
  });
  await startGame();  // faceoff-app.js:237-330 wiring, minus its own lock-change gameover CSS if duplicated
}

async function onGameEnd(playerUnits) {
  const PLAYER_TEAM_ID = 1;
  if (game.state.winnerId !== PLAYER_TEAM_ID) {
    popup({ message: 'Defeat.', buttons: [ { label:'Back to map', onClick: backToMap } ] });
    return;
  }
  try {
    const result = await Tactics.gameClient.completeCampaignMission(
      currentMission.id, playerUnits.map(u => ({ type: u.type })),
    );
    const grantText = result.granted.length
      ? 'Unlocked: ' + result.granted.map(g => `${g.unit} ×${g.count}`).join(', ')
      : 'No new rewards.';
    popup({ message: `Victory! ${grantText}`, buttons: [ { label:'Back to map', onClick: backToMap } ] });
  } catch (error) {
    // Server rejected or unreachable — progress is server-authoritative, tell the truth.
    popup({ message: `Victory, but the result could not be saved: ${error.message ?? error}`,
      buttons: [ { label:'Back to map', onClick: backToMap } ] });
  }
}

async function backToMap() {
  location.reload();  // MVP: reload re-fetches campaign + tears down the game cleanly
}
```

Plus, copied-and-adapted from faceoff-app.js (do this by reading that file, not from memory): `loadResources(unitTypes)` (lines 181-222 — parameterize the hardcoded `['Knight']`), `startGame()` (lines 237-330 — identical except no undo/settings buttons required for MVP), and the `$(window).on('resize', ...)` hook (line 177). Scripted missions call `launchMission(currentMission.loadout.units)` directly from the Fight button; `bindBriefing()` wires Fight/Back buttons (`Back` hides the briefing).

- [ ] **Step 4: Link from the home page**

In `static/index.html`, next to the faceoff link (~line 86), add:

```html
<DIV><A href="campaign.html">Campaign</A></DIV>
```

(Match the exact markup of the sibling links — read lines 80-92 first.)

- [ ] **Step 5: Rebuild and smoke-test**

Webpack watch picks up the new entry only on restart: `docker compose restart app`. Then open `http://localhost:2000/campaign.html`.
Expected: auth prompt (if not registered) → map renders 8 nodes, only Mission 1 amber/available → briefing opens → Fight loads sprites → battle plays vs easy bot → win → "Victory! Unlocked: Knight ×3" → back to map → Mission 2 available.

Debug loop if broken: browser console + `docker logs tactics-app --since 5m`.

- [ ] **Step 6: Commit**

```bash
git add webpack.config.cjs static/campaign.html static/index.html src/campaign-app.js
git commit -m "feat: campaign page — map, briefing, battle loop, completion grants"
```

---

### Task 10: Squad picker for semi/free missions

**Files:**
- Modify: `src/campaign-app.js`

- [ ] **Step 1: Implement `buildSquad()`**

Wire the `Build squad` button (visible for non-scripted missions):

```js
async function buildSquad() {
  const loadout = currentMission.loadout;
  const seedUnits = loadout.mode === 'semi' ? [ ...loadout.required ] : [];

  // droplessGray covers exactly the gray units this chapter deals in.
  const setBuilder = await Tactics.editSet({
    gameType: 'droplessGray',
    set: { units: seedUnits },
  });
  const units = setBuilder.set.units;

  try {
    validateLoadout(currentMission, units, campaign.units);
  } catch (error) {
    return popup(error.message);   // e.g. missing required unit, not enough owned copies
  }
  return launchMission(units);
}
```

For scripted missions the Fight button calls `launchMission(currentMission.loadout.units)`; for semi/free, Fight is disabled until a squad passes validation (simplest: Fight for non-scripted missions calls `buildSquad()` too — one path, YAGNI).

- [ ] **Step 2: Manual test the constraint matrix**

On `http://localhost:2000/campaign.html` with Missions 1-2 cleared (roster: Knight ×3, Scout ×1):
- Mission 3 (semi, Scout required, 3 free slots): builder opens seeded with Scout. Removing the Scout and fighting → popup "missing required units". Adding 4 Knights → "not enough Knight units" (own 3). Valid squad → battle launches.
- Side mission s1 (free): any owned subset ≤4 units works; repeat win grants Knight ×1 each time (verify the popup after two consecutive clears).

- [ ] **Step 3: Commit**

```bash
git add src/campaign-app.js
git commit -m "feat: loadout-constrained squad picker for semi/free missions"
```

---

### Task 11: End-to-end verification (the milestone gate)

**Files:** none (verification only; fix regressions where found)

- [ ] **Step 1: Full reset run**

Register a FRESH account (or wipe: `docker compose down`, delete `src/data/ddb/`, `docker compose up`). Play the campaign start to finish: m1 → m2 → m3 → m4 → m5 → m6 → m7, plus s1 at least twice.

- [ ] **Step 2: Verify the milestone — full classic set owned**

After clearing m7, in the browser console on any game page:

```js
const units = await Tactics.gameClient.getMyUnitList();
console.log([...units]);
```

Expected: at least `Knight 3+ (5+ with two s1 farms), Scout 1, Cleric 1, Pyromancer 2, Assassin 1, Enchantress 1, DarkMagicWitch 1` — the full TAO default team, account-wide.

- [ ] **Step 3: Verify the negative paths**

- Reload mid-campaign → progress persists (server-side, not localStorage).
- Attempt `Tactics.gameClient.completeCampaignMission('c1-m7', [{type:'Knight'}])` from the console on a fresh account → 403 "This mission is locked".
- Lose a mission → no grant, mission still available.

- [ ] **Step 4: Run the full test suite one last time**

Run: `npm test` — all green.

- [ ] **Step 5: Commit any fixes; final commit**

```bash
git add -A && git commit -m "test: campaign MVP end-to-end verified — classic set unlockable"
```

---

## Self-review notes (already applied)

- **Spec coverage:** graph data ✔ (T3), map UI ✔ (T9), loadout picker ✔ (T10), bot difficulty ✔ (T8), progress model + grants ✔ (T4-6), client wrappers ✔ (T7), error handling: fail-fast boot ✔ (T5.6), locked-mission 403 ✔ (T6/T11), offline completion → honest failure popup ✔ (T9 `onGameEnd` catch; the spec's localStorage retry queue is deferred — MVP reports the failure instead of silently losing it). Deferred per spec: story text, win conditions, terrain, personalities, star ratings, lobby restriction, server-authoritative replay verification.
- **Type consistency:** `getCampaign` returns `{missions, cleared, units}` (T6) = what `refreshCampaign` consumes (T9); `completeCampaignMission(missionId, playerUnits:[{type}])` (T6/T7) = what `onGameEnd` sends (T9); `validateLoadout(mission, units, Map)` signature identical at all three call sites (T2, T6, T9/T10).
- **Known adaptation points (deliberate, marked in tasks):** PlayerCampaign serializer block mirrors PlayerAvatars (T4.2); Bot.js choice-selection splice targets the actual variable name at ~line 345 (T8.6); loadResources/startGame copied from faceoff-app with listed line ranges (T9.3). These reference live code the executor must read — not placeholders.
