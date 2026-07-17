# Tactics Campaign — Locked Decisions

Durable design/architecture decisions for the campaign work on this fork of
`pongstylin/tactics` (a recreation of the defunct Tactics Arena Online). Append
new locked decisions; do not rewrite history.

## Product
- **This is Charles's personal hobby project.** End goal: eventually fold into his
  "omnigame" project (a hub of games; details TBD).
- **Campaign = tutorial arc.** Chapter 1 starts the player with 3 Knights + 1 Scout
  (granted by clearing mission 1 "Basic training") and introduces exactly one new
  character per mission: Cleric → Pyromancer → Enchantress → Assassin → DarkMagicWitch.
  Ends owning one of each gray archetype (a bare-minimum full-game roster).
- **Each intro mission teaches its unit**: briefing shows lore + mechanics + tips +
  counters, and the enemy composition is designed to showcase that unit's strengths.
- **Rewards**: big first-clear grants (unit unlocks); side missions freely replayable
  for extra unit copies. No energy/stamina system.
- **Unit grants are account-wide** (via the game's existing `PlayerAvatars.addUnit`).

## Architecture
- **Battles run client-side as local bot games** (the Faceoff machinery:
  `Tactics.createLocalGame` + `botFactory`). The server owns campaign data, per-player
  progress (`PlayerCampaign` model), and rewards. No new socket/service — campaign
  methods (`getCampaign`, `completeCampaignMission`) live on the existing `game` service.
- **Content lives client-side** in `src/tactics/unitContent.js` (import-free), consumed
  by BOTH the campaign briefing and the in-game unit-info overlay. Server never sees it.
- **Bot difficulty** = which rung of the bot's own sorted choice ladder it plays
  (easy/normal/hard), threaded via `team.bot` as a string.
- **Multiplayer end goal**: when it goes public it must become properly
  server-authoritative (replay-verify the game record, or host the bot server-side).
  MVP endpoints are shaped so the trust model can tighten without a client rewrite.

## Engine truths discovered (do not re-learn the hard way)
- **Area attacks hit ALLIES too** — Assassin Multi-Strike, Enchantress Paralytic Field,
  DarkMagicWitch Black Spikes, and Pyromancer splash have NO team filtering in the
  attack pipeline. Unit-guide copy reflects this (friendly-fire warnings).
- **Assassin Deathblow** = a lone Assassin below 5 HP self-destructs for 99 unblockable
  pierce damage to itself and all adjacent tiles.
- **Game speed** is a single `game.speed` multiplier; `sleep(N/speed)` + `fps*speed`
  with frame-skipping. Practical max ≈ 16x. Attacks are floored to ≤4x so hits stay
  visible (`ATTACK_SPEED_CAP` in `Game.js._performAction`); movement/turns keep full speed.
- **`GameSettingsModal` construction overwrites `game.speed`** via `restore()` — set any
  campaign default speed AFTER the modal is built, and only when `gameConfig.gameSpeed`
  is `'auto'` (respect explicit user choice).
- **A game type with `included:0` on all units cannot pass boot-time set validation** —
  no valid default set exists at zero grants → the server fail-fast crashes at boot.
  This blocked the "unlocked-only squad builder" (see SESSION-LOG 2026-07-11).

## Voice / copy
- **Charles's voice**: short, less "AI", comedic edge, and specifically **no em-dashes**
  (he flags em-dashes as an AI tell). The current `unitContent.js` guides are written to
  this. Lore fields remain placeholders — Charles will author the real lore later.

## Locked 2026-07-17 (Fable deep re-plan interview)
- **Story frame:** the campaign is a common person, incapable of fighting, assembling a
  strike force to liberate the kingdom; progression = crew-building toward one final
  boss. Multiplayer lore = rival crews. Notes live in `docs/lore-brainstorm.md`; the
  full world bible is deliberately deferred.
- **Chapter 2 introduces objective missions** using the engine's existing
  `endGameCondition` types (`dead` = protect/assassinate, `placement` = seize).
  Survive-N-turns gets introduced lightly (one mission; needs a turn-counter hook) but
  not leaned into yet.
- **Bot personalities are their own later milestone (M5)**, designed doc-first.
  Additional difficulty lever approved: enemy "summons" = modified unit variants that
  give the AI an edge that stays fun (pilot as plain mission data in ch2; real system
  in M5).
- **Assets:** mirror the upstream CDN locally now for dev resilience (NEVER committed or
  redistributed; see legal-notes.md), host the mirror on Charles's own server at the
  public milestone. Replacement path: free placeholder packs + AI-generated art first;
  paid assets only if the project later earns it.
- **Public gate = a hosted, online-ready build Charles can receive players on.** Asset
  replacement and server-authoritative wins are inside that milestone.
- **Client-trusted campaign wins are accepted until multiplayer work begins**
  (`completeCampaignMission` grants on the client's word). Tripwire: this MUST close in
  M6 before hosting real players.
- **Unlocked-only builder = approach (b):** the campaign game type keeps one
  always-valid default set (so boot-time set validation never crashes) and the
  builder filters its unit list to owned+granted units at open time.
- **Scrimmage:** unlocked-only units, 20-point army budget (its own archived game type;
  the campaign type's 10-point budget stays for missions).
- **Farming and replay incentives are ignored for now** (side-mission farm included);
  they return as a later milestone with stars/modifiers.
- **Heavy refactor of campaign-app.js happens BEFORE chapter 2 work** (M1). No features
  ride along with the refactor.
- **Dev service-worker bypass on localhost** approved, to end the stale-bundle
  hard-reload dance.

## Environment (this machine)
- **Webpack watch does NOT fire on the Windows bind mount** — every client change needs
  `docker compose restart app` (~50s compile; wait for `compiled successfully` +
  `Tactics now running at` in `docker logs tactics-app`), then a browser hard-reload
  (Ctrl+Shift+R; the bundle caches aggressively).
- **`jQuery 1.12` treats `$(asyncFn)` as a selector** (silent no-op) — use a sync ready
  callback that invokes the async init.
- Server-connected pages need `window.AUTO_CONNECT = true` before `tactics.min.js`.
- Runs in Docker; `NODE_ENV=development` locally (dev bypasses key off this).
