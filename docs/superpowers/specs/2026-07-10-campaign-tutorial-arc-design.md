# Campaign tutorial arc, unit info, scrimmage — design spec

**Date:** 2026-07-10
**Status:** Approved by Charles (design discussion in Claude session)
**Builds on:** `2026-07-09-campaign-mode-design.md` (shipped MVP, merged to master)

## Goals

1. Restructure Chapter 1 as a **tutorial arc**: start owning 3 Knights + 1 Scout; each
   mission introduces and showcases one new character; ends at one of each gray
   archetype (9 units) — a bare-minimum roster for real games.
2. Every intro mission teaches its character: lore (placeholder), mechanics, advanced
   tips, weaknesses — and the minigame itself is composed to make that character's
   strengths/weaknesses matter.
3. **Unit info in ALL games:** selecting a unit exposes a ⓘ button → themed overlay
   with how-the-character-works content plus live stats.
4. **Scrimmage vs AI anytime** using units unlocked so far. No rewards.
5. **Native theme pass** on the campaign page (lobby design language).
6. **Speed:** expose 3x/4x game-speed options; campaign + scrimmage default to 2x.

## Decisions made

| Question | Decision |
|---|---|
| Chapter 1 end roster | One of each gray archetype: 3 Knight (start) + Scout, Cleric, Pyromancer, Enchantress, Assassin, DarkMagicWitch ×1 |
| Starting units | 3 Knights + 1 Scout, granted by clearing Mission 1 ("Basic training", scripted Knight+Scout showcase) — "everything is a mission", no new server grant concept |
| Intro order | Cleric → Pyromancer → Enchantress → Assassin → DarkMagicWitch (concept-difficulty ramp; DMW is the hard finale) |
| Lore | Charles writes real lore later (will differ substantially). Placeholders = generic archetype lore derived from each unit's existing identity/stats. Mechanics/tips text = real, derived from `unitData.js` stats and bot threat behavior |
| Content home | `src/tactics/unitContent.js` — client-side data module (lore/mechanics/tips/counters per gray unit). Consumed by campaign briefing AND the info overlay. Server never sees it |
| Scrimmage setup | Quick config panel on the campaign page: AI difficulty (easy/normal/hard) + enemy squad mode (mirror my squad / random from my unlocked pool) + squad builder from owned units. Local game, no completion call |
| Info UX | Compact canvas card stays; a themed ⓘ button appears on unit selection; tap opens a DOM overlay (lore, mechanics, tips, counters, live stats). Wired once in the shared game layer so every mode gets it |
| Design depth | Native theme pass: lobby `.page`/HEADER shell, gold-bronze node palette (gold=available, green=cleared, dim bronze=locked), themed briefing. Shipped as `campaign.scss` imported by campaign-app (style-loader); `online.html` styles copied, not refactored |
| Speed | Game Speed setting gains 3x/4x (extends existing Auto/2x radio + `setGameSpeed`); campaign and scrimmage games set `game.speed = 2` by default (user setting overrides) |

## Components

### 1. campaign.json v2 (tutorial arc)

- Missions gain an optional `intro: "<UnitType>"` field (server passes it through;
  only the client reads it).
- Arc (all `winCondition: standard`; enemy comps composed to showcase the intro unit):
  - `c1-m1` "Basic training" — scripted 3 Knight + Scout vs easy Knights.
    firstClear grants Knight ×3 + Scout ×1 (the starting roster). `intro: "Knight"`
    (briefing also covers Scout content).
  - `c1-m2` intro Cleric — attrition fight (enemy out-damages you without healing).
    Grants Cleric ×1.
  - `c1-m3` intro Pyromancer — clumped enemies punished by AoE. Grants Pyromancer ×1.
  - `c1-m4` intro Enchantress — one big threat to paralyze. Grants Enchantress ×1.
  - `c1-m5` intro Assassin — squishy high-value backline target. Grants Assassin ×1.
  - `c1-m6` intro DarkMagicWitch — hard finale vs a witch-led force. Grants DMW ×1.
  - `c1-s1` farm (side, repeatable) — Knight ×1 per repeat clear.
- Loadout modes per mission: m1 scripted; m2+ semi (new unit required, free slots from
  owned units).
- Reward-coverage test updated: firstClear grants must sum to ≥ {Knight 3, Scout 1,
  Cleric 1, Pyromancer 1, Enchantress 1, Assassin 1, DarkMagicWitch 1}.
- Existing player progress: prior mission ids are replaced; PlayerCampaign records
  for old ids simply become inert (local server, acceptable; wipe ddb if desired).

### 2. unitContent.js (shared content module)

- `src/tactics/unitContent.js`: `Map<unitType, { archetype, lore, mechanics, tips, counters }>`
  for the 7 gray archetypes (wards later).
  - `lore`: 2-3 sentence generic archetype placeholder (Charles replaces later).
  - `mechanics`: how the unit actually plays — real ranges/damage/abilities from `unitData.js`.
  - `tips`: 2-3 advanced tips.
  - `counters`: what beats it / what it's weak to.
- Test: every entry has all fields non-empty; every gray unit in unitData that appears
  in campaign.json has an entry.

### 3. Tutorial briefing (campaign page)

- When `mission.intro` is set, the briefing shows a character section sourced from
  `unitContent.js`: name + archetype, lore, mechanics, tips, counters.
- m1 shows both Knight and Scout sections.

### 4. Unit info overlay (all game modes)

- New component `src/components/Modal/UnitInfo.js` (Modal subclass, themed).
- A ⓘ control appears when a unit is selected — attached at the shared layer
  (where the unit card lifecycle lives: Game.js `card-change` / drawCard events),
  so campaign/faceoff/chaos/classic/online/game pages all get it without per-page code.
- Overlay contents: unit name, lore, mechanics, tips, counters (from unitContent.js)
  + current stats (HP, power, armor, block from the live unit).
- Unknown unit types (Chaos, wards until authored): overlay simply omits missing
  sections or shows stats only — never crashes.

### 5. Scrimmage (campaign page section)

- Entry button on the campaign map screen: "Scrimmage".
- Config panel: difficulty (easy/normal/hard radio) + enemy squad mode:
  - mirror: enemy set = your chosen set.
  - random: enemy set = random legal picks from YOUR unlocked pool (same total count).
- Squad building reuses the campaign's SetBuilder flow constrained to owned units
  (same validateLoadout free-mode rules; freeSlots = 10).
- Launches a local bot game (same machinery as missions). On game end: victory/defeat
  popup with "Again" / "Back to map". NO completeCampaignMission call — zero effect
  on progress or grants.

### 6. Native theme pass

- `src/campaign.scss` imported by campaign-app.js (style-loader, like other app SCSS).
- Adopt: `.page` + `.page > HEADER` shell (copied from online.html's inline styles),
  gold-bronze node palette — available `#FFCC00` border, cleared `#00CC00`, locked
  dim `#804a00` at reduced opacity, side missions keep dashed borders.
- Briefing panel: bordered gold panel consistent with lobby cards; buttons already
  inherit the global theme.
- Remove the hardcoded off-palette inline STYLE block from campaign.html.

### 7. Game speed

- `components/Modal/GameSettings.js`: Game Speed radios Auto / 2x / 3x / 4x
  (extend `setGameSpeed` numeric parse).
- `Game.js` `set speed` already accepts numbers — no model change.
- Campaign missions and scrimmages construct local games then set `game.speed`:
  default 2 unless the user's saved gameSpeed setting says otherwise.

## Error handling

- Missing unitContent entry → briefing/overlay omit that section (never block a mission).
- Scrimmage with an empty owned pool cannot happen (campaign grants Knights ×3 + Scout
  on m1; scrimmage requires ≥1 owned unit — button disabled with hint until m1 cleared).
- All existing campaign error paths unchanged (locked 403, loadout 400, save-failure popup).

## Testing

- Updated campaign-data test (new arc coverage, intro fields valid unit types).
- New unitContent completeness test.
- Existing 18 tests keep passing (logic module untouched except none needed).
- Browser E2E: m1 grants starting roster; briefing shows character sections; ⓘ overlay
  opens in campaign AND faceoff; scrimmage launches and does NOT alter progress;
  speed 4x visibly faster; themed map renders.

## Out of scope (unchanged from MVP spec)

Story beyond placeholders (Charles authors), win-condition variety, terrain, wards
content, personalities/abilities, lobby economy flip, server-authoritative battles,
game-speed engine rework beyond exposing the existing multiplier.
