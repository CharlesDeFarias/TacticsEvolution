# Campaign Tutorial Arc Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restructure Chapter 1 as a character-tutorial arc (3 Knights + Scout start, one character intro per mission), add shared per-unit content (lore/mechanics/tips) consumed by tutorial briefings AND a new in-game unit-info overlay in every mode, add anytime scrimmage vs AI from unlocked units, retheme the campaign page natively, and expose 3x/4x game speed with a 2x campaign default.

**Architecture:** All content lives client-side in a new `src/tactics/unitContent.js` module (the server never needs it). The campaign data file is replaced wholesale (missions gain a passthrough `intro` field). The unit-info button is a small shared helper attached per app page next to the existing card canvas. Scrimmage is a purely local bot game sharing the campaign page's existing launch machinery — it never calls the completion endpoint.

**Tech Stack:** Existing stack (jQuery pages, PIXI canvas card, webpack + style-loader SCSS, node:test). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-07-10-campaign-tutorial-arc-design.md`.

**Verified codebase facts (do not re-derive):**
- Card lifecycle: `Board.drawCard` emits `card-change` (`ovalue`/`nvalue` are live Unit objects); `Game` re-emits (`Game.js:64`). Current card unit: `game.board.carded`. App pages handle `card-change` identically (`campaign-app.js:530-535`, `faceoff-app.js:301-306`): `.show` class toggles only on null→unit / unit→null edges — a unit→unit change fires the event but not the class toggle, so the info button must update on EVERY `card-change` using `event.nvalue`.
- Live unit props (plain fields, no getters): `type`, `health` + `mHealth` (current HP = sum), `power`+`mPower`, `armor`+`mArmor`, `blocking`+`mBlocking`, `ability`, `specialty`, `directional` (`false` = blocks all sides), `paralyzed`/`poisoned`/`barriered` flags.
- Modal conventions: subclass `components/Modal.js`; import own SCSS first line; `options.content` = template string; `super(options, data)`; `this.root.classList.add('<name>')`; defaults `autoOpen:true, autoShow:true, closeOnCancel:true`; `title` given ⇒ header with ✕. Template: `components/Modal/Progress.js`.
- GameSettings speed: radio markup at `GameSettings.js:55-59` (`auto` / `2`), dispatch `case 'gameSpeed'` (~line 90), `detectSettings()` at 128-131 is HARD-CODED to two values (must rewrite), `setGameSpeed()` at 150-158 only numifies `'2'` (must generalize), `restore()` at 175-193 reads `gameConfig.gameSpeed` (default `'auto'`, persisted to localStorage via `config/client.js:85-93` gameConfigProps).
- `Game.js:171-182` `set speed` accepts a number or anything-else⇒`'auto'`; `get speed` resolves `'auto'` to 1 (or 2 in blitz).
- **ORDERING GOTCHA:** `new GameSettingsModal({ game, ... })` calls `restore()` which sets `game.speed = gameConfig.gameSpeed`. Any campaign speed default must be assigned AFTER the modal is constructed (`campaign-app.js:351-374`), and only when `gameConfig.gameSpeed === 'auto'` (respect explicit user choice).
- SCSS: webpack rule exists; components import via alias (`import 'components/Modal/Progress.scss'`); NO `src` alias ⇒ campaign-app imports its stylesheet relatively: `import './campaign.scss';`.
- Page shell CSS to copy (from `static/online.html`): `.page`, `.page > HEADER`, `A.button` rules (verbatim in Task 4). Theme palette: text `#DED8D5`, gold `#b08d57`, dark gold `#804a00`, highlight `#FFCC00`.
- Unit stats (unitData.js): Knight `ability:'Sword & Shield'` p22/a25/h50/block80 directional, move 3, melee 1. Scout `'Long Shot'` p18/a8/h40/block60, move 4, melee range 1-6 LOS, waits first turn. Cleric `'Holy Mass'` p12/h24/block0, heal-ALL allies (aAll), move 3, recovery 5. Pyromancer `'Fire'` p15/h30/block33, magic range 0-3 (0 = can target self — splash), waits first turn. Enchantress `'Paralytic Field'` p0/h35/block0, paralyze-ALL in range 1-2 (focus effect: persists while she concentrates). Assassin `'Multi-Strike'`+`specialty:'Deathblow'` p18/a12/h35/block70, melee hits ALL adjacent, move 4. DarkMagicWitch `'Black Spikes'` p24/h28/block20, magic range 1-4 LINEAR (piercing line), waits first turn.
- Special unit behaviors beyond data live in `src/tactics/Unit/<Type>.js` classes — Task 1 requires reading them before finalizing mechanics text.
- Current briefing markup: `static/campaign.html:49-57`; `showBriefing` at `campaign-app.js:237-262`; `buildAutoLoadout` at 270; `buildSquad` at 294; `launchMission` game creation at 351-374.
- Env: webpack watch DEAD on this Windows bind mount — every client change needs `docker compose restart app` (~50s compile; wait for `compiled successfully` in `docker logs tactics-app`) + browser hard-reload (Ctrl+Shift+R; bundle caches aggressively). Tests run on host: `npm test` (currently 18 pass).
- Old player progress: replaced mission ids make old PlayerCampaign records inert — fine for local; E2E uses a fresh browser profile/incognito or wiped `src/data/ddb/`.

---

## File map

| File | Action | Responsibility |
|---|---|---|
| `src/tactics/unitContent.js` | create | Per-unit lore/mechanics/tips/counters (7 gray archetypes) |
| `test/unit-content.test.js` | create | Completeness + campaign coverage |
| `src/data/files/game/campaign.json` | replace | Tutorial arc v2 (7 main + farm, `intro` fields) |
| `test/campaign-data.test.js` | modify | New roster coverage + intro validity |
| `src/components/Modal/GameSettings.js` | modify | 3x/4x radios, generalized parse/detect |
| `src/campaign.scss` | create | Native theme (page shell, nodes, briefing, scrimmage panel) |
| `static/campaign.html` | modify | `.page` shell, briefing/scrimmage containers, drop inline styles |
| `src/campaign-app.js` | modify | Tutorial briefing sections, scrimmage, speed default, scss import |
| `src/components/Modal/UnitInfo.js` + `.scss` | create | Unit info overlay |
| `src/tactics/unitInfoButton.js` | create | Shared ⓘ attach helper |
| `src/faceoff-app.js`, `src/chaos-app.js`, `src/classic-app.js`, `src/game-app.js` | modify | One-line ⓘ integration each |

---

### Task 1: unitContent module (TDD)

**Files:**
- Create: `src/tactics/unitContent.js`
- Test: `test/unit-content.test.js`
- Read first: `src/tactics/Unit/Cleric.js`, `Pyromancer.js`, `Enchantress.js`, `Assassin.js`, `DarkMagicWitch.js`, `Scout.js` (if present; some simple units may have no class file) — verify each special behavior claimed in the mechanics text below (Pyromancer splash, Enchantress focus-paralyze, Assassin multi-strike + any deathblow/self-destruct special, DMW linear spikes, Cleric heal-all). Where a class contradicts the draft text, fix the TEXT to match the code and note it in your report.

- [ ] **Step 1: Write failing test** — `test/unit-content.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import unitContent from '../src/tactics/unitContent.js';

const GRAY_ARCHETYPES = [
  'Knight', 'Scout', 'Cleric', 'Pyromancer', 'Enchantress', 'Assassin', 'DarkMagicWitch',
];

test('every gray archetype has complete content', () => {
  for (const type of GRAY_ARCHETYPES) {
    const content = unitContent.get(type);
    assert.ok(content, `missing content for ${type}`);
    for (const field of [ 'archetype', 'lore', 'mechanics', 'tips', 'counters' ]) {
      assert.ok(content[field], `${type}.${field} missing`);
      if (Array.isArray(content[field]))
        assert.ok(content[field].length >= 2, `${type}.${field} needs >=2 entries`);
      else
        assert.ok(content[field].length >= 20, `${type}.${field} too short`);
    }
  }
});

test('every campaign unit type has content', async () => {
  const missions = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  const types = new Set();
  for (const m of missions) {
    if (m.intro) types.add(m.intro);
    for (const u of m.enemy.units) types.add(u.type);
    for (const u of (m.loadout.units ?? [])) types.add(u.type);
    for (const u of (m.loadout.required ?? [])) types.add(u.type);
  }
  for (const type of types)
    assert.ok(unitContent.get(type), `campaign uses ${type} but unitContent lacks it`);
});
```

- [ ] **Step 2:** `npm test` → new tests FAIL (module not found).

- [ ] **Step 3: Implement `src/tactics/unitContent.js`.** Pure data, zero imports (bundles cleanly, testable on host). `lore` = generic archetype placeholder (Charles rewrites later — keep tone consistent, no proper nouns). `mechanics`/`tips`/`counters` = REAL, from unitData stats and the unit classes you read. Draft (verify special behaviors per the Read-first note, then adjust):

```js
/*
 * Per-unit teaching content: archetype label, placeholder lore (to be replaced
 * with authored lore), and real mechanics/tips/counters derived from unitData
 * stats and unit class behavior. Consumed by campaign briefings and the
 * in-game UnitInfo overlay. Keep this module import-free.
 */
const unitContent = new Map();
export default unitContent;

unitContent.set('Knight', {
  archetype: 'Frontline defender',
  lore: 'A stalwart soldier bred for the front rank. Where the line holds, a knight is holding it.',
  mechanics: 'Melee fighter with the best staying power in the roster: 50 HP, 25 armor, and an 80% chance to block attacks from the front. Moves up to 3 tiles and strikes adjacent enemies for 22 power. Blocking is directional — a knight only blocks what it is facing.',
  tips: [
    'End every turn facing the biggest threat — the 80% front block is your real health bar.',
    'Use knights as a wall to protect low-armor units standing behind them.',
    'A knight that gets flanked or attacked from behind blocks nothing — watch your facing after moving.',
  ],
  counters: [
    'Magic attacks (Pyromancer, Dark Magic Witch) ignore blocking entirely.',
    'Attacks from the side or rear bypass the block chance.',
  ],
});

unitContent.set('Scout', {
  archetype: 'Ranged skirmisher',
  lore: 'Eyes first, arrows second. Scouts strike from distances other soldiers cannot answer.',
  mechanics: 'The longest basic reach in the roster: attacks any enemy up to 6 tiles away in line of sight for 18 power. Fast (4 move) but fragile (40 HP, 8 armor, 60% front block). Cannot act on the first turn.',
  tips: [
    'Keep maximum distance — a scout that never gets attacked never needs armor.',
    'Line of sight matters: your own units block your shot lanes, so position on the flanks.',
    'Use the 4-tile move to kite melee units: shoot, then step out of their reach.',
  ],
  counters: [
    'Fast melee (Assassin, Knight) that closes the gap ends a scout quickly.',
    'Anything that reaches it — 40 HP evaporates under focused fire.',
  ],
});

unitContent.set('Cleric', {
  archetype: 'Team healer',
  lore: 'The quiet center of any warband that intends to come home. Every wound is a debt the cleric repays.',
  mechanics: 'Heals ALL friendly units on the board at once for 12 per cast — the only sustain in the gray roster. Extremely fragile: 24 HP, no armor, no block, and a long 5-turn recovery after acting. Moves 3.',
  tips: [
    'The heal hits your whole team — the more wounded allies, the more value per cast.',
    'Hide the cleric behind your wall; it wins long fights only while it lives.',
    'Mind the recovery: after healing, the cleric is helpless for several turns — time casts for when the enemy cannot punish.',
  ],
  counters: [
    'Assassins and scouts that reach the backline delete it instantly.',
    'Focused damage outpaces the heal — 24 HP is one good hit.',
  ],
});

unitContent.set('Pyromancer', {
  archetype: 'Area damage mage',
  lore: 'Fire does not negotiate. Neither does the one who carries it.',
  mechanics: 'Magic attack (ignores blocking) at range 0-3 for 15 power that burns the target tile AND adjacent tiles — including range 0: it can detonate around itself. 30 HP, no armor, 33% block. Cannot act on the first turn.',
  tips: [
    'Punish clumped enemies — every extra unit in the blast is free damage.',
    'Magic ignores block: pyromancers melt knights that scouts cannot scratch.',
    'The self-centered blast (range 0) hits everything around the pyromancer — a desperate but real option when surrounded.',
  ],
  counters: [
    'Spread your units so the splash never hits more than one.',
    'It is fragile — any unit that reaches it wins the trade.',
  ],
});

unitContent.set('Enchantress', {
  archetype: 'Crowd control',
  lore: 'She does not raise a blade. She simply decides that yours will not move.',
  mechanics: 'Paralyzes ALL enemies within range 1-2 — they cannot move or act while she maintains focus. Zero attack power: she wins by removing enemy turns, not by dealing damage. 35 HP, no armor, no block. The paralysis holds only while she concentrates; if she is damaged or acts again, it can break.',
  tips: [
    'Paralyze the enemy\'s strongest unit and kill it while it cannot respond.',
    'Catching two or more units in the field is a massive tempo swing.',
    'Protect her focus: enemies will try to hit her specifically to break the paralysis.',
  ],
  counters: [
    'Ranged attacks break her focus from outside the 2-tile field.',
    'She contributes no damage — outnumber the rest of her team.',
  ],
});

unitContent.set('Assassin', {
  archetype: 'Melee burst / duelist',
  lore: 'By the time you count your enemies, the assassin has already chosen which of you dies first.',
  mechanics: 'Multi-Strike hits ALL adjacent enemies at once for 18 power. Fast (4 move), sturdy for a killer (35 HP, 12 armor, 70% front block). Specialty: Deathblow. Excels at diving past the frontline onto fragile backline targets.',
  tips: [
    'Dive the backline: clerics, pyromancers and witches die to one visit.',
    'Position between two enemies — Multi-Strike hits both for full damage.',
    'The 70% front block makes it a legitimate duelist, not just a glass cannon.',
  ],
  counters: [
    'Magic damage ignores its block.',
    'Body-block the lanes to your backline so it cannot reach the squishies.',
  ],
});

unitContent.set('DarkMagicWitch', {
  archetype: 'Line-piercing mage',
  lore: 'Her spikes do not stop at the first body. Dark magic is patient; it goes through.',
  mechanics: 'Black Spikes: a magic attack (ignores blocking) that pierces in a straight LINE up to 4 tiles, damaging every enemy along it for 24 power — the highest mage damage in the roster. 28 HP, no armor, 20% block. Cannot act on the first turn.',
  tips: [
    'Line up your shot: two or three enemies in a row take full damage each.',
    'Magic through a knight wall — the wall itself becomes the target lane.',
    'Keep her at maximum range; everything that reaches her kills her.',
  ],
  counters: [
    'Never stand in a line against a witch.',
    'She is the softest target in the roster — any pressure forces her back.',
  ],
});
```

- [ ] **Step 4:** `npm test` → content test passes (campaign coverage test will pass fully after Task 2; if it fails now because current campaign.json uses only covered types, fine — all 7 are covered).

- [ ] **Step 5: Commit**

```bash
git add src/tactics/unitContent.js test/unit-content.test.js
git commit -m "feat: per-unit teaching content (archetype lore placeholders + real mechanics)"
```

---

### Task 2: campaign.json v2 — tutorial arc (TDD)

**Files:**
- Replace: `src/data/files/game/campaign.json`
- Modify: `test/campaign-data.test.js`

- [ ] **Step 1: Update the data test** — replace `test/campaign-data.test.js` content:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexCampaign } from '../src/server/campaign/logic.js';

const TUTORIAL_ROSTER = new Map([
  ['Knight',3],['Scout',1],['Cleric',1],['Pyromancer',1],
  ['Enchantress',1],['Assassin',1],['DarkMagicWitch',1],
]);
const VALID_INTROS = new Set([...TUTORIAL_ROSTER.keys()]);

test('campaign.json indexes and unlocks one of each gray archetype', async () => {
  const data = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  const byId = indexCampaign(data);
  assert.ok(byId.size >= 7);

  const granted = new Map();
  for (const mission of byId.values()) {
    for (const grant of mission.rewards.firstClear)
      granted.set(grant.unit, (granted.get(grant.unit) ?? 0) + grant.count);
    if (mission.intro)
      assert.ok(VALID_INTROS.has(mission.intro), `invalid intro '${mission.intro}' in ${mission.id}`);
  }
  for (const [ unit, count ] of TUTORIAL_ROSTER)
    assert.ok((granted.get(unit) ?? 0) >= count, `campaign must grant ${count}x ${unit}`);
});

test('every main mission after m1 introduces a character', async () => {
  const data = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  for (const m of data)
    if (m.type === 'main')
      assert.ok(m.intro, `${m.id} lacks an intro field`);
});
```

- [ ] **Step 2:** `npm test` → FAILS against current campaign.json (no intro fields; Pyromancer count differs).

- [ ] **Step 3: Replace `src/data/files/game/campaign.json`** with the tutorial arc. Enemy comps are composed to showcase each intro unit (attrition for Cleric, clumps for Pyromancer, one big threat for Enchantress, exposed backline for Assassin, line formations for DMW):

```json
[
  { "id":"c1-m1", "title":"Basic training", "type":"main", "requires":[], "intro":"Knight", "map":{"x":60,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"scripted","units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[5,2],"type":"Knight"},
      {"assignment":[6,2],"type":"Knight"},{"assignment":[9,2],"type":"Scout"}]},
    "enemy":{"name":"Training dummies","ai":{"difficulty":"easy"},"units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"},{"assignment":[9,2],"type":"Scout"}]},
    "rewards":{"firstClear":[{"unit":"Knight","count":3},{"unit":"Scout","count":1}],"repeat":[]} },

  { "id":"c1-m2", "title":"The healer", "type":"main", "requires":["c1-m1"], "intro":"Cleric", "map":{"x":170,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[5,0],"type":"Cleric"}],"freeSlots":4},
    "enemy":{"name":"War of attrition","ai":{"difficulty":"normal"},"units":[
      {"assignment":[3,2],"type":"Knight"},{"assignment":[5,2],"type":"Knight"},
      {"assignment":[7,2],"type":"Knight"},{"assignment":[9,2],"type":"Scout"}]},
    "rewards":{"firstClear":[{"unit":"Cleric","count":1}],"repeat":[]} },

  { "id":"c1-s1", "title":"Skirmish (farm)", "type":"side", "requires":["c1-m1"], "map":{"x":170,"y":60},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"free","freeSlots":5},
    "enemy":{"name":"Bandits","ai":{"difficulty":"easy"},"units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[5,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"}]},
    "rewards":{"firstClear":[{"unit":"Knight","count":1}],"repeat":[{"unit":"Knight","count":1}]} },

  { "id":"c1-m3", "title":"Fire in the ranks", "type":"main", "requires":["c1-m2"], "intro":"Pyromancer", "map":{"x":280,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[3,1],"type":"Pyromancer"}],"freeSlots":4},
    "enemy":{"name":"The phalanx","ai":{"difficulty":"normal"},"units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[5,2],"type":"Knight"},
      {"assignment":[6,2],"type":"Knight"},{"assignment":[5,1],"type":"Cleric"}]},
    "rewards":{"firstClear":[{"unit":"Pyromancer","count":1}],"repeat":[]} },

  { "id":"c1-m4", "title":"Hold still", "type":"main", "requires":["c1-m3"], "intro":"Enchantress", "map":{"x":390,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[8,1],"type":"Enchantress"}],"freeSlots":4},
    "enemy":{"name":"The champion","ai":{"difficulty":"normal"},"units":[
      {"assignment":[5,2],"type":"Assassin"},{"assignment":[4,2],"type":"Knight"},
      {"assignment":[6,2],"type":"Knight"},{"assignment":[5,0],"type":"Cleric"}]},
    "rewards":{"firstClear":[{"unit":"Enchantress","count":1}],"repeat":[]} },

  { "id":"c1-m5", "title":"The long knife", "type":"main", "requires":["c1-m4"], "intro":"Assassin", "map":{"x":500,"y":170},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[1,2],"type":"Assassin"}],"freeSlots":4},
    "enemy":{"name":"The soft center","ai":{"difficulty":"normal"},"units":[
      {"assignment":[4,2],"type":"Knight"},{"assignment":[6,2],"type":"Knight"},
      {"assignment":[3,1],"type":"Pyromancer"},{"assignment":[5,0],"type":"Cleric"},{"assignment":[7,1],"type":"Scout"}]},
    "rewards":{"firstClear":[{"unit":"Assassin","count":1}],"repeat":[]} },

  { "id":"c1-m6", "title":"Dark magic", "type":"main", "requires":["c1-m5"], "intro":"DarkMagicWitch", "map":{"x":500,"y":280},
    "winCondition":{"type":"standard"},
    "loadout":{"mode":"semi","required":[{"assignment":[2,1],"type":"DarkMagicWitch"}],"freeSlots":5},
    "enemy":{"name":"The coven","ai":{"difficulty":"hard"},"units":[
      {"assignment":[2,1],"type":"DarkMagicWitch"},{"assignment":[8,1],"type":"Enchantress"},
      {"assignment":[4,2],"type":"Knight"},{"assignment":[5,2],"type":"Knight"},
      {"assignment":[6,2],"type":"Knight"},{"assignment":[5,0],"type":"Cleric"}]},
    "rewards":{"firstClear":[{"unit":"DarkMagicWitch","count":1}],"repeat":[]} }
]
```

- [ ] **Step 4:** `npm test` → all pass (data test, content-coverage test from Task 1, existing logic tests).

- [ ] **Step 5:** Boot check: `docker compose restart app`, wait for `running at` in `docker logs tactics-app --since 3m` — the server-side `indexCampaign` validation must accept the new file (the `intro` field passes through untouched).

- [ ] **Step 6: Commit**

```bash
git add src/data/files/game/campaign.json test/campaign-data.test.js
git commit -m "feat: tutorial arc campaign — one character intro per mission"
```

---

### Task 3: Game speed — 3x/4x options + campaign default

**Files:**
- Modify: `src/components/Modal/GameSettings.js` (lines ~55-59, ~128-131, ~150-158)
- Modify: `src/campaign-app.js` (launchMission, after `new GameSettingsModal(...)`)

- [ ] **Step 1: Extend the radio markup** (GameSettings.js:55-59) — replace the two-option row with:

```js
<DIV class="row gameSpeed">
  <DIV class="label">Game Speed</DIV>
  <LABEL><INPUT type="radio" name="gameSpeed" value="auto"> Auto</LABEL>
  <LABEL><INPUT type="radio" name="gameSpeed" value="2"> 2x</LABEL>
  <LABEL><INPUT type="radio" name="gameSpeed" value="3"> 3x</LABEL>
  <LABEL><INPUT type="radio" name="gameSpeed" value="4"> 4x</LABEL>
</DIV>
```

- [ ] **Step 2: Generalize `detectSettings()`** (lines 128-131) — replace the hard-coded pair with:

```js
const gameSpeed = String(settings.gameSpeed);
const speedInput = this.root.querySelector(`INPUT[name=gameSpeed][value="${gameSpeed}"]`)
  ?? this.root.querySelector('INPUT[name=gameSpeed][value=auto]');
speedInput.checked = true;
```

- [ ] **Step 3: Generalize `setGameSpeed()`** (lines 150-158):

```js
setGameSpeed(gameSpeed) {
  if (gameSpeed !== 'auto')
    gameSpeed = parseInt(gameSpeed);

  this.data.settings.gameSpeed = gameSpeed;
  gameConfig.gameSpeed = gameSpeed;

  this.data.game.speed = gameSpeed;
}
```

- [ ] **Step 4: Campaign default 2x.** In `campaign-app.js` `launchMission`, AFTER the `settings = new GameSettingsModal(...)` construction (the modal's restore() overwrites game.speed — verified ordering gotcha), add:

```js
// Campaign battles default to double speed; an explicit user choice
// (gameConfig.gameSpeed !== 'auto') wins.
if (gameConfig.gameSpeed === 'auto')
  game.speed = 2;
```

(`gameConfig` is already imported at campaign-app.js:1.)

- [ ] **Step 5: Verify** — `docker compose restart app`, hard-reload, play any mission: settings modal shows 4 speed options; battle at default visibly ~2x (compare a knight walk). Flip to 4x in settings mid-game and confirm faster. Also open faceoff.html settings — 4 options there too, Auto behaves as before.

- [ ] **Step 6: Commit**

```bash
git add src/components/Modal/GameSettings.js src/campaign-app.js
git commit -m "feat: 3x/4x game speed options; campaign defaults to 2x"
```

---

### Task 4: Native theme pass (campaign.scss + page shell)

**Files:**
- Create: `src/campaign.scss`
- Modify: `static/campaign.html` (replace body content + remove BOTH inline STYLE blocks except the `touch-action` one), `src/campaign-app.js` (line 1 area: add `import './campaign.scss';`)

- [ ] **Step 1: Create `src/campaign.scss`** (copied page-shell rules from online.html + node/briefing theming on the global palette):

```scss
/* Page shell — copied from static/online.html's inline styles (the lobby look). */
#campaign.page {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  max-width: 640px;
  margin: 0 auto;
  padding: 12px;

  & > HEADER {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 8px 8px 0 8px;
    font-size: 1.2em;

    A, BUTTON {
      display: inline-block;
      border-radius: 2px;
      border: 1px solid #804a00;
      padding: 0 8px;
      color: #b08d57;
      font-weight: bold;
      text-decoration: none;
      text-align: center;

      &:hover {
        border-color: #FFCC00;
        color: #FFCC00;
        text-decoration: none;
      }
    }
  }

  &.hide { display: none; }
}

#campaign-map {
  position: relative;
  height: 360px;

  .node {
    position: absolute;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    border: 2px solid #804a00;
    background: radial-gradient(#2a2118 10%, #120d08);
    color: #DED8D5;
    font-size: 12px;
    cursor: pointer;

    &.available { border-color: #FFCC00; color: #FFEECC; }
    &.cleared   { border-color: #00CC00; }
    &.locked    { opacity: 0.4; cursor: default; }
    &.side      { border-style: dashed; }
  }
}

#campaign-briefing {
  border: 1px solid #804a00;
  border-radius: 8px;
  padding: 12px;
  margin-top: 8px;

  H2 { margin: 0 0 4px 0; color: #FFEECC; }

  .character {
    border-top: 1px solid #804a00;
    margin-top: 8px;
    padding-top: 8px;

    H3 { margin: 0; color: #FFCC00; }
    .archetype { color: #b08d57; font-style: italic; }
    .lore { font-style: italic; }
    UL { margin: 4px 0 4px 16px; padding: 0; }
    .label { color: #b08d57; font-weight: bold; margin-top: 6px; }
  }
}

#campaign-scrimmage {
  border: 1px solid #804a00;
  border-radius: 8px;
  padding: 12px;
  margin-top: 8px;

  .row { margin: 6px 0; }
  .label { color: #b08d57; font-weight: bold; margin-right: 8px; }
  LABEL { margin-right: 12px; }
}
```

- [ ] **Step 2: Add the import** at the very top of `src/campaign-app.js` (before the config import):

```js
import './campaign.scss';
```

- [ ] **Step 3: Rework `static/campaign.html` body.** Replace the `#campaign` div and DELETE the second inline `<STYLE>` block (lines ~59-69, the hardcoded node colors; keep the `touch-action` style in HEAD and everything else):

```html
<DIV id="campaign" class="page">
  <HEADER>
    <DIV>Campaign</DIV>
    <DIV><A href="/">Home</A></DIV>
  </HEADER>
  <DIV id="campaign-map"></DIV>
  <DIV id="campaign-briefing" style="display:none">
    <H2 id="briefing-title"></H2>
    <P id="briefing-enemy"></P>
    <P id="briefing-loadout"></P>
    <P id="briefing-reward"></P>
    <DIV id="briefing-characters"></DIV>
    <BUTTON name="squad" style="display:none">Build squad</BUTTON>
    <BUTTON name="fight">Fight</BUTTON>
    <BUTTON name="back">Back</BUTTON>
  </DIV>
  <DIV id="campaign-scrimmage-entry">
    <BUTTON name="scrimmage">Scrimmage vs AI</BUTTON>
  </DIV>
  <DIV id="campaign-scrimmage" style="display:none">
    <H2>Scrimmage</H2>
    <DIV class="row"><SPAN class="label">Difficulty</SPAN>
      <LABEL><INPUT type="radio" name="scrim-difficulty" value="easy"> Easy</LABEL>
      <LABEL><INPUT type="radio" name="scrim-difficulty" value="normal" checked> Normal</LABEL>
      <LABEL><INPUT type="radio" name="scrim-difficulty" value="hard"> Hard</LABEL>
    </DIV>
    <DIV class="row"><SPAN class="label">Enemy squad</SPAN>
      <LABEL><INPUT type="radio" name="scrim-enemy" value="mirror" checked> Mirror mine</LABEL>
      <LABEL><INPUT type="radio" name="scrim-enemy" value="random"> Random from my units</LABEL>
    </DIV>
    <BUTTON name="scrim-fight">Build squad &amp; fight</BUTTON>
    <BUTTON name="scrim-back">Back</BUTTON>
  </DIV>
</DIV>
```

(Scrimmage wiring is Task 7 — the markup ships now so the theme covers it; the buttons are inert until then. `#briefing-characters` is filled by Task 5.)

- [ ] **Step 4:** `docker compose restart app`, hard reload → page shows lobby-style header, gold/green/bronze nodes, bordered briefing panel. No console errors. Faceoff unaffected.

- [ ] **Step 5: Commit**

```bash
git add src/campaign.scss src/campaign-app.js static/campaign.html
git commit -m "feat: native theme pass for the campaign page"
```

---

### Task 5: Tutorial briefing sections

**Files:**
- Modify: `src/campaign-app.js` — import unitContent; extend `showBriefing` (currently lines 237-262)

- [ ] **Step 1: Import** (top of campaign-app.js, with the other tactics imports):

```js
import unitContent from 'tactics/unitContent.js';
```

- [ ] **Step 2: Add a render helper + extend `showBriefing`.** Add below `showBriefing`:

```js
function renderCharacterSection(type) {
  const content = unitContent.get(type);
  if (!content) return $();   // unknown type: omit silently, never block a mission

  const esc = s => $('<i>').text(s).html();
  return $(`
    <DIV class="character">
      <H3>${esc(type)}</H3>
      <DIV class="archetype">${esc(content.archetype)}</DIV>
      <P class="lore">${esc(content.lore)}</P>
      <DIV class="label">How it works</DIV>
      <P>${esc(content.mechanics)}</P>
      <DIV class="label">Tips</DIV>
      <UL>${content.tips.map(t => `<LI>${esc(t)}</LI>`).join('')}</UL>
      <DIV class="label">Watch out for</DIV>
      <UL>${content.counters.map(c => `<LI>${esc(c)}</LI>`).join('')}</UL>
    </DIV>
  `);
}
```

Inside `showBriefing(mission)`, before the final `.show()`, add:

```js
const $chars = $('#briefing-characters').empty();
if (mission.intro) {
  $chars.append(renderCharacterSection(mission.intro));
  // Basic training introduces both starting units.
  if (mission.id === 'c1-m1')
    $chars.append(renderCharacterSection('Scout'));
}
```

- [ ] **Step 3:** Restart + hard reload → open Mission 1 briefing: Knight AND Scout sections render (archetype, lore, mechanics, tips, counters). Open a locked node → unchanged behavior.

- [ ] **Step 4: Commit**

```bash
git add src/campaign-app.js
git commit -m "feat: tutorial briefings — character lore/mechanics/tips per mission"
```

---

### Task 6: UnitInfo overlay + shared ⓘ button

**Files:**
- Create: `src/components/Modal/UnitInfo.js`, `src/components/Modal/UnitInfo.scss`, `src/tactics/unitInfoButton.js`
- Modify: `src/campaign-app.js`, `src/faceoff-app.js`, `src/chaos-app.js`, `src/classic-app.js`, `src/game-app.js` (one integration line each, in their startGame card wiring)

- [ ] **Step 1: `src/components/Modal/UnitInfo.js`** (mirrors Progress.js conventions exactly):

```js
import 'components/Modal/UnitInfo.scss';

import Modal from 'components/Modal.js';
import unitContent from 'tactics/unitContent.js';

export default class UnitInfo extends Modal {
  constructor(options = {}) {
    options.autoShow = false;
    options.content = '<DIV class="unitInfoContent"></DIV>';

    super(options);

    this.root.classList.add('unitInfo');
  }

  showUnit(unit) {
    const esc = s => { const d = document.createElement('i'); d.textContent = s; return d.innerHTML; };
    const content = unitContent.get(unit.type);
    const hp = unit.health + unit.mHealth;
    const stats = `
      <DIV class="stats">
        HP ${hp}/${unit.health} &nbsp; Power ${unit.power + unit.mPower} &nbsp;
        Armor ${unit.armor + unit.mArmor} &nbsp; Block ${unit.blocking + unit.mBlocking}%
        ${unit.directional === false ? ' (all sides)' : ' (front)'}
      </DIV>`;
    const body = content ? `
      <DIV class="archetype">${esc(content.archetype)}</DIV>
      <P class="lore">${esc(content.lore)}</P>
      <DIV class="label">How it works</DIV>
      <P>${esc(content.mechanics)}</P>
      <DIV class="label">Tips</DIV>
      <UL>${content.tips.map(t => `<LI>${esc(t)}</LI>`).join('')}</UL>
      <DIV class="label">Watch out for</DIV>
      <UL>${content.counters.map(c => `<LI>${esc(c)}</LI>`).join('')}</UL>
    ` : '<P class="noContent">No guide written for this unit yet.</P>';

    this.title = esc(unit.type.replace(/([A-Z])/g, ' $1').trim());
    this.root.querySelector('.unitInfoContent').innerHTML = stats + body;
    this.show();
  }
}
```

Check how `Modal` handles a `title` set after construction (`set title` exists? read Modal.js). If there is no title setter, pass `options.title = 'Unit guide'` in the constructor instead and render the unit name inside the content as an `<H3>` — adapt, do not invent a setter.

- [ ] **Step 2: `src/components/Modal/UnitInfo.scss`:**

```scss
.modal.unitInfo {
  .unitInfoContent {
    max-width: 360px;
    max-height: 70vh;
    overflow-y: auto;

    .stats { color: #FFEECC; margin-bottom: 8px; }
    .archetype { color: #b08d57; font-style: italic; }
    .lore { font-style: italic; }
    .label { color: #b08d57; font-weight: bold; margin-top: 6px; }
    UL { margin: 4px 0 4px 16px; padding: 0; }
  }
}
```

- [ ] **Step 3: `src/tactics/unitInfoButton.js`** (the shared attach helper):

```js
import UnitInfo from 'components/Modal/UnitInfo.js';

/*
 * Attaches a small "unit guide" button next to the game's unit card.
 * Call once per page after the card canvas is in the DOM:
 *   attachUnitInfoButton(game, document.getElementById('field'));
 * The button follows card-change events: visible whenever a unit is carded.
 */
export default function attachUnitInfoButton(game, container) {
  const button = document.createElement('BUTTON');
  button.id = 'unit-info';
  button.type = 'button';
  button.title = 'Unit guide';
  button.textContent = 'ⓘ';
  button.style.display = 'none';
  container.appendChild(button);

  let unitInfo = null;
  button.addEventListener('click', () => {
    const unit = game.board.carded;
    if (!unit) return;
    unitInfo ??= new UnitInfo();
    unitInfo.showUnit(unit);
  });

  // Update on EVERY card-change: unit->unit changes do not re-fire the
  // card's own show/hide edges, but must retarget the button.
  game.on('card-change', event => {
    button.style.display = event.nvalue ? '' : 'none';
  });

  return button;
}
```

Style the button in `UnitInfo.scss` (it ships with the component):

```scss
#unit-info {
  position: absolute;
  top: 4px;
  left: 188px;   /* just right of the 175px-wide card */
  z-index: 10;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  padding: 0;
}
```

Verify the card's on-screen geometry per page (the card canvas is `#card` inside `#field`); adjust `top/left` so the button sits beside the card without covering board tiles. If `#field` is not `position:relative` on some pages, add that to the rule: `#field { position: relative; }` scoped safely.

- [ ] **Step 4: Integrate per page.** In each app's `startGame()` right after `$card`/`game.canvas` are appended to `#field` (campaign-app.js ~line 470, faceoff-app.js ~line 250, chaos-app.js ~line 265, classic-app.js ~line 250, game-app.js ~line 2090 — locate the exact append in each):

```js
attachUnitInfoButton(game, document.getElementById('field'));
```

with the import at the top of each file:

```js
import attachUnitInfoButton from 'tactics/unitInfoButton.js';
```

game-app.js is the online game page — read its card wiring first; if its startGame equivalent runs on rejoin/spectate paths, guard against attaching twice (e.g. skip if `document.getElementById('unit-info')` exists).

- [ ] **Step 5: Verify.** Restart + hard reload. In a campaign battle: select a unit → ⓘ appears; tap → overlay with stats + content; deselect → ⓘ hides; select an ENEMY unit → content updates. Repeat on faceoff.html. Chaos page: select the Chaos Seed → overlay shows stats + "No guide written" (no crash).

- [ ] **Step 6: Commit**

```bash
git add src/components/Modal/UnitInfo.js src/components/Modal/UnitInfo.scss src/tactics/unitInfoButton.js src/campaign-app.js src/faceoff-app.js src/chaos-app.js src/classic-app.js src/game-app.js
git commit -m "feat: unit guide overlay with info button in all game modes"
```

---

### Task 7: Scrimmage

**Files:**
- Modify: `src/campaign-app.js` (markup shipped in Task 4)

- [ ] **Step 1: Wire the panels.** In `bindBriefing()` (or a new `bindScrimmage()` called next to it in init), add:

```js
$('#campaign-scrimmage-entry BUTTON[name=scrimmage]').on('click', () => {
  if (![...campaign.units.values()].some(count => count > 0))
    return void popup('Clear Basic training first to unlock scrimmages.');
  $('#campaign-briefing').hide();
  $('#campaign-scrimmage').show();
});
$('#campaign-scrimmage BUTTON[name=scrim-back]').on('click', () => {
  $('#campaign-scrimmage').hide();
});
$('#campaign-scrimmage BUTTON[name=scrim-fight]').on('click', () => {
  buildScrimmage().catch(error => {
    progress.hide();
    $('#campaign').removeClass('hide');
    popup(`Failed to launch the scrimmage: ${error.message ?? error}`);
  });
});
```

- [ ] **Step 2: Implement squad + enemy generation + launch.** Add near `buildSquad`:

```js
const SCRIM_SLOTS = 10;

async function buildScrimmage() {
  // Player squad: free pick from owned units (same rules as free missions).
  const setBuilder = await Tactics.editSet({ gameType:'droplessGray', set:{ units:[] } });
  if (setBuilder.isCancelled) return;
  const units = setBuilder.set?.units;
  if (!units || units.length === 0) return;

  const scrimMission = { loadout:{ mode:'free', freeSlots:SCRIM_SLOTS } };
  try {
    validateLoadout(scrimMission, units, campaign.units);
  } catch (error) {
    return void popup(error.message);
  }

  const difficulty = $('INPUT[name=scrim-difficulty]:checked').val();
  const enemyMode = $('INPUT[name=scrim-enemy]:checked').val();
  const enemyUnits = enemyMode === 'mirror'
    ? units.map(u => ({ ...u }))
    : buildRandomSquad(units.length);

  return launchScrimmage(units, enemyUnits, difficulty);
}

function buildRandomSquad(count) {
  // Random picks from the player's unlocked pool, respecting owned counts.
  const pool = [];
  for (const [ type, owned ] of campaign.units)
    for (let i = 0; i < owned; i++) pool.push(type);
  const picks = [];
  while (picks.length < count && pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    picks.push(pool.splice(i, 1)[0]);
  }
  const openSlots = [ [5,2],[4,2],[6,2],[3,2],[7,2],[2,2],[8,2],[1,2],[9,2],[0,2],[10,2] ];
  return picks.map((type, i) => ({ type, assignment: openSlots[i] }));
}

async function launchScrimmage(playerUnits, enemyUnits, difficulty) {
  isScrimmage = true;   // module-level: var isScrimmage; declared with the other vars
  const unitTypes = [ ...new Set([ ...playerUnits.map(u => u.type), ...enemyUnits.map(u => u.type) ]) ];
  await loadResources(unitTypes);

  game = await Tactics.createLocalGame({
    teams: [
      { name:'Sparring partner', bot:difficulty, set:{ units:enemyUnits } },
      { name:null, bot:false, set:{ units:playerUnits } },
    ],
  });
  settings = new GameSettingsModal(
    { game, gameType:{ name:'Scrimmage' } },
    { autoShow:false, hideOnCancel:true },
  );
  if (gameConfig.gameSpeed === 'auto')
    game.speed = 2;

  $('#campaign').addClass('hide');
  await startGame(playerUnits);
}
```

- [ ] **Step 3: Fork `onGameEnd`.** In `onGameEnd(playerUnits)` add the scrimmage branch FIRST (before any completion call):

```js
if (isScrimmage) {
  const won = game.state.winnerId === PLAYER_TEAM_ID;
  return void popup({
    message: won ? 'Victory! (Scrimmages grant no rewards.)' : 'Defeat. Good practice.',
    buttons: [ { label:'Back to map', onClick: backToMap } ],
  });
}
```

`PLAYER_TEAM_ID` is currently a const inside onGameEnd — hoist it to module scope if needed. `backToMap()` reloads, which resets `isScrimmage` naturally. CRITICAL invariant: no `completeCampaignMission` call on any scrimmage path.

- [ ] **Step 4: Verify.** Restart + hard reload. Scrimmage → mirror/normal: build squad from owned units → battle → finish (or surrender-restart then finish) → popup mentions no rewards → back to map → cleared/available states UNCHANGED (compare before/after via `Tactics.gameClient.getCampaign()` in console: `cleared` array identical). Random mode: enemy squad differs from yours, drawn from your pool. Trying to over-pick units you don't own → validation popup.

- [ ] **Step 5: Commit**

```bash
git add src/campaign-app.js
git commit -m "feat: scrimmage vs AI from unlocked units (no rewards)"
```

---

### Task 8: E2E verification (browser)

**Files:** none (verification; fix regressions where found)

- [ ] **Step 1:** Fresh state: wipe progress (stop server, delete `src/data/ddb/`, `docker compose up -d`) or use a fresh browser profile. Hard-reload campaign.html.
- [ ] **Step 2:** Verify the arc: only "Basic training" available → briefing shows Knight AND Scout tutorial sections → clear it (play or console-complete with the scripted loadout) → grants Knight ×3 + Scout ×1 → m2 (Cleric) + farm unlock. Verify m2's briefing shows the Cleric section.
- [ ] **Step 3:** Chain-complete m2..m6 via console (real endpoint semantics, per the established pattern) → final `getMyUnitList` = Knight 3+, Scout 1, Cleric 1, Pyromancer 1, Enchantress 1, Assassin 1, DarkMagicWitch 1.
- [ ] **Step 4:** ⓘ overlay: campaign battle + faceoff battle — select own unit, enemy unit, deselect; overlay content correct, no console errors. Chaos page: no-content unit shows stats-only overlay.
- [ ] **Step 5:** Scrimmage: mirror + random; confirm `getCampaign().cleared` identical before/after; difficulty radio reaches the bot (hard bot visibly better than easy over a few turns — spot check).
- [ ] **Step 6:** Speed: default campaign battle visibly 2x; settings shows Auto/2x/3x/4x; picking 4x speeds up mid-game; faceoff still defaults Auto.
- [ ] **Step 7:** Theme: page shell header, gold available / green cleared nodes, themed briefing + scrimmage panels. Screenshot for the report.
- [ ] **Step 8:** `npm test` → all green. Commit any fixes:

```bash
git add -A && git commit -m "test: tutorial arc E2E verified"
```

---

## Self-review notes (already applied)

- **Spec coverage:** arc restructure ✔ (T2), starting roster via m1 ✔ (T2), intro order C→P→E→A→DMW ✔ (T2 — note spec order preserved; m3=Pyro, m4=Ench), showcase comps ✔ (T2 enemy designs), content module ✔ (T1), tutorial briefings ✔ (T5), all-modes info overlay ✔ (T6), scrimmage ✔ (T7 incl. no-rewards invariant + empty-pool guard), theme pass ✔ (T4), speed ✔ (T3 incl. ordering gotcha). Deferred/out-of-scope items match spec.
- **Type consistency:** `unitContent` Map shape identical across T1/T5/T6; `validateLoadout(mission, units, ownedMap)` reused unchanged (T7 passes a synthetic free-mode mission — same shape logic.js already validates); `intro` read only client-side (T5) and validated in tests (T2).
- **Adaptation points (deliberate):** T1 verifies mechanics text against unit classes; T6 checks Modal title-setter existence and per-page card geometry; T6 game-app double-attach guard. These reference live code the executor must read — not placeholders.
