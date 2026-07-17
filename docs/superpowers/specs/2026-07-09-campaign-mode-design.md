# Campaign mode — design spec

**Date:** 2026-07-09
**Status:** Approved by Charles (design discussion in Claude session)
**Repo:** pongstylin/tactics fork (local), `Desktop/claudecoding/tactics`
NOTE: mission ids in this spec are superseded; shipped scheme is `c1-m*` (see the 2026-07-10 tutorial-arc spec).

## Vision

A Tacticus-style single-player campaign for the Tactics (TAO recreation) game: a branching
map of story-driven missions that showcase the game's units and serve as a primary,
account-wide way to earn unit unlocks. Story text is placeholder in MVP — mechanics first.

Long-term constraints:
- Will eventually integrate into Charles's omnigame project.
- When multiplayer goes public, the campaign must become legitimately server-authoritative.
  MVP draws interface boundaries so the trust model can tighten without a client rewrite.

## Decisions made

| Question | Decision |
|---|---|
| Core experience | Story-driven missions showcasing units; progressive unlock of higher-tier pieces; placeholder story in MVP |
| Unlock scope | Account-wide via the existing grants system (`PlayerAvatars.addUnit`), Tacticus-style |
| Squad building | Per-mission loadout spec: `scripted`, `semi` (required units + free slots), or `free` |
| Mission variety | All of: enemy comps, custom win conditions, bosses, map/terrain variation — phased; MVP ships enemy comps only |
| Opponent | A *character*: named enemy with AI difficulty now; personality + abilities in phase 2 |
| Structure | Branching map (main path + optional farmable side missions); data model flexible for other structures later |
| Rewards | Big first-clear rewards (unit unlocks); side missions freely replayable for extra copies; no energy system |
| Lobby economy | Lobby stays fully unlocked in MVP; restrict to earned-only later via config once campaign content can carry the economy |
| Architecture | Approach A: server owns progress + rewards; battles run client-side as local bot games (existing Faceoff machinery) |

## Architecture

```
Browser (client)                          Node server
┌─────────────────┐   launch   ┌────────────────┐
│ Campaign map UI │──────────▶│ Local battle    │
│ map, briefing,  │            │ existing engine │
│ squad picker    │            │ + bot AI        │
└────────▲────────┘            └───────┬─────────┘
         │ unlocks refresh             │ completeMission(missionId, gameRecord)
┌────────┴────────┐            ┌───────▼─────────┐
│ Unit grants     │◀──────────│ Campaign service │
│ account-wide    │   apply    │ missions,        │
│ (existing)      │  rewards   │ progress, rewards│
└─────────────────┘            └──────────────────┘
```

- **Battles are local client games** with `bot` teams — the exact machinery Faceoff/Chaos
  use today (`Tactics.createLocalGame` + `botFactory`). Zero engine changes for MVP battles.
- **Campaign battles never touch multiplayer game tables** — lobby/ranked data stays clean.
- **`CampaignService`** (new, server): serves campaign definition + player progress,
  validates mission completions, applies rewards through existing grants.
- **`PlayerCampaign`** (new model): per-player mission progress, modeled on `PlayerAvatars`.
- **Multiplayer-legit path:** the engine already records every action in a game.
  `completeMission` carries the full game record. MVP: light sanity checks. Later: the
  server replay-verifies the record, or hosts the bot itself (server-authoritative games).
  The endpoint shape does not change — only the depth of validation behind it.

## Mission data format

Missions live in `campaign.json` on the server (same load pattern as `game_types.json`).
Adding a mission = editing data, no code. Example (semi-locked main mission):

```jsonc
{
  "id": "ch1-m4",
  "title": "PLACEHOLDER: The Enchantress's Debt",
  "type": "main",                          // "main" | "side"
  "requires": ["ch1-m3"],                  // graph edges, any-of semantics
  "map": { "x": 440, "y": 140 },           // hand-placed node position on the map screen
  "story": {
    "intro": "PLACEHOLDER intro text...",
    "victory": "PLACEHOLDER outro text..."
  },
  "loadout": {
    "mode": "semi",                        // "scripted" | "semi" | "free"
    "required": [{ "type": "Enchantress", "assignment": [5, 9] }],
    "freeSlots": 4,
    "maxPoints": 8
  },
  "enemy": {
    "name": "PLACEHOLDER: Captain Veyle",
    "ai": { "difficulty": "normal" },      // schema reserves: personality, abilities
    "units": [
      { "type": "Knight", "assignment": [4, 1] },
      { "type": "Knight", "assignment": [6, 1] },
      { "type": "Cleric", "assignment": [5, 0] }
    ]
  },
  "winCondition": { "type": "standard" },  // MVP accepts ONLY "standard"; schema reserves
                                           // "survive", "killTarget", "protect" for later
  "rewards": {
    "firstClear": [{ "unit": "Enchantress", "count": 1 }],
    "repeat": []                           // side missions put farm drops here
  }
}
```

Notes:
- Fields for future phases (`winCondition` variants, `ai.personality`, `ai.abilities`) are
  in the schema now so later phases add readers, not migrations. MVP validation rejects
  non-standard values loudly.
- `requires` list ⇒ the campaign is a graph: chains, branches, optional side missions all
  fall out of one field. Any-of semantics; an all-of object form can be added later if needed.
- `assignment` coordinates reuse the engine's existing set-formation format — mission
  definitions feed `createLocalGame` with no translation layer.
- Rewards are grant instructions mapping 1:1 onto existing `addUnit` calls. Grants are
  counts, so farming extra copies of a unit works natively (fielding 3 Knights requires 3).

## AI difficulty

The existing `Bot` (src/tactics/Bot.js) enumerates candidate actions, scores each
(threat, expected losses, defense, one-turn lookahead via `calcTeamFuture`), sorts, and
plays the best. Difficulty selects which rung of the bot's own ladder gets played:

- **hard** — always the best-scored choice (today's behavior, unchanged)
- **normal** — ~70% best, else sampled from the top 3 choices
- **easy** — samples widely from the upper half of choices; imperfect but never
  walks-into-death random (a broken-feeling bot is worse than a hard one)

Implementation: `team.bot` (currently a string fed to `botFactory`) becomes an object
`{ type: 'default', difficulty: 'normal' }`, strings still accepted for back-compat so
Faceoff/Chaos are untouched. `enemy.ai` passes straight through.

Phase 2 (schema-reserved, not built in MVP):
- **Personality** — multipliers on the scoring terms the bot already computes
  (aggressive / defensive / hunter). Different weights, same brain.
- **Abilities** — scripted openers or stat-buffed signature units (bosses; ChaosDragon is
  the precedent for a buffed unique unit in this engine).

A mission's challenge = enemy composition × difficulty × (later) personality.

## UI

New `campaign.html` + `src/campaign-app.js`, linked from the home page beside
Faceoff/Chaos. Plain HTML/CSS in the existing app's style; same WebSocket client as the
rest of the game. Screen loop: **map → briefing → battle → victory/rewards → map**.

- **Map screen** — renders the mission graph from `campaign.json` (hand-placed `map.x/y`
  per node; no auto-layout). Node states: cleared (teal ✓), available (amber, selected
  ring), locked (gray, dimmed), side/farm (purple ↻). Tapping a locked node shows its
  unlock requirement. Header shows chapter title + cleared count.
- **Briefing card** — story intro (placeholder), enemy character chip (name + difficulty),
  loadout chips (required units, free slots, points), reward chip, Build squad / Fight.
- **Squad picker** — reuses the existing `SetBuilder` component constrained by the
  loadout spec: required units pre-placed and locked, free slots open, point cap enforced
  (all existing validation).
- **Battle** — the existing game UI, 100% untouched.
- **Victory screen** — placeholder outro, reward card ("Enchantress ×1 added to your
  account"), Continue / Replay. Loss: retry or back, no penalty. Victory screen renders
  from the server's completion response, not the client's assumption.

## Rewards flow

1. Client wins → `completeMission(missionId, gameRecord)` over the authenticated WebSocket.
2. `CampaignService` validates: mission exists; prereqs were cleared for this player;
   record's teams match the mission definition; winner is the player's team.
3. First clear → mark cleared in `PlayerCampaign` + apply `firstClear` grants.
   Repeat clear → apply `repeat` grants only. Progress mark and grant apply in one save.
   Idempotent: re-sending the same completion never double-grants a first-clear.
4. Response returns updated campaign state + granted items; client renders from that.

## Error handling

- **Server down / offline mid-battle** — battle finishes (it's local). MVP as shipped:
  the failure surfaces as an honest "victory could not be saved" popup (server state is
  authoritative; the player replays the mission). A localStorage retry queue that
  resubmits on reconnect is deferred to a later phase.
- **Invalid/tampered completion** — rejected loudly and logged; mission stays unclear.
  No partial states.
- **Malformed `campaign.json`** — server fails fast at boot with a line-level error
  (same behavior as `game_types.json`); never serves a half-loaded campaign.
- **Illegal squad for loadout** — server-side `validateSet` rejects before battle launch
  (existing 429 path).

## Testing

- **Unit tests** for the two pure cores: mission-graph unlock logic (given a progress
  set, what's available) and reward application (first-clear vs repeat, idempotency).
- **Bot difficulty harness** — headless easy-vs-hard bot matches, N games; hard should
  win ~80%+. Validates the dial is real.
- **End-to-end** — fresh account → clear ch1-m1 → grant visible in `getMyUnitList` →
  ch1-m2 unlocked. Against the real local server.
- **Playtesting** — placeholder story means the MVP loop is playable the day it compiles.

## MVP scope

- Mission graph format + ~5 tier-1 missions: 4 main (incl. 1 mini-boss via buffed stats)
  + 1 farmable side mission
- Campaign map UI, briefing, victory screens (placeholder story text throughout)
- Squad picker constrained by loadout spec (SetBuilder reuse)
- Bot difficulty (easy/normal/hard)
- `CampaignService` + `PlayerCampaign` + `completeMission` with grants
- Standard win condition only

## Later phases (explicitly out of MVP)

1. Personalities + boss abilities for enemy characters
2. Custom win conditions (survive N turns, kill target, protect VIP)
3. Map/terrain variation
4. Star ratings / performance scoring per mission
5. Lobby economy flip (earned-only lobby styles)
6. Server-authoritative battles (replay-verification or server-hosted bots) for public
   multiplayer
7. Omnigame integration
