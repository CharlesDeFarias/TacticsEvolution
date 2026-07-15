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

## Environment (this machine)
- **Webpack watch does NOT fire on the Windows bind mount** — every client change needs
  `docker compose restart app` (~50s compile; wait for `compiled successfully` +
  `Tactics now running at` in `docker logs tactics-app`), then a browser hard-reload
  (Ctrl+Shift+R; the bundle caches aggressively).
- **`jQuery 1.12` treats `$(asyncFn)` as a selector** (silent no-op) — use a sync ready
  callback that invokes the async init.
- Server-connected pages need `window.AUTO_CONNECT = true` before `tactics.min.js`.
- Runs in Docker; `NODE_ENV=development` locally (dev bypasses key off this).
