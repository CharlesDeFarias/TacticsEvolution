# PLAN — the steering document (Fable deep re-plan, 2026-07-17)

Supersedes ROADMAP.md (now a pointer here). Source: full-repo research sweep (docs,
campaign code, upstream engine survey) + 13-question alignment interview with Charles.
SESSION-LOG records what actually happened; DECISIONS.md records why. This file says
what we're doing next and who does it.

## North star

A hosted, online-ready version of the game that Charles can show and receive players
on. That is the public gate, and it fixes the order of the big rocks: original
placeholder assets, server-authoritative wins, and hosting all sit INSIDE that
milestone, not after it. Whether to expand/monetize gets decided after it exists.

## Charles's goals (stable since 07-11, confirmed 07-17)

- Ambition: conceivably official-TAO-grade; else public career/portfolio piece; reuse
  the foundation (omnigame, possible reskin).
- His fun (protect this): designing systems/missions, watching the pipeline work, the
  career story. Delegate the grinding.
- Lore is core. No full world bible yet; `docs/lore-brainstorm.md` accumulates
  decisions, and Claude asks whenever a bit of lore is crucial to establish now.
- Full-roster campaign eventually; farming/replay incentives ignored for now.
- Workflow: 2 lanes (Claude + one Codex BATCH), master always playable. Batches beat
  piecemeal (Charles, 07-17): 3-4 tasks typical, up to 5 for pure tests/data, 1-2 for
  heavy content (per Codex's self-report, AGENTS.md §8); every task file-disjoint from
  the others and from Claude's active lane. Batches go into one ongoing Codex
  conversation (AGENTS.md on disk is the compaction-proof protocol, re-read per batch).
  ALL handoff pastes, both directions, are written through the
  prompt-engineering-advisor skill.

## Engine leverage discovered 2026-07-17 (changes the plan)

1. **Objective missions are nearly free.** Upstream `GameType.js` already has pluggable
   end conditions: `default` (eliminate), `dead` (named unit type dies = protect /
   assassinate), `placement` (get a unit onto target tiles = seize, powers Furgy Race).
   Our own `logic.js:17` guard is the only thing rejecting them. Survive-N-turns is the
   one type needing real engine work (no turn counter reaches condition functions).
2. **Bot personalities are one file.** The sort chain + offense/defense weights in
   `Bot.js` are the whole behavior surface; difficulty already threads per-team.
3. **All art/sound loads at runtime from the upstream CDN** (`tactics.taorankings.com`
   via `SPRITE_SOURCE`/`SOUND_SOURCE`). Hard external dependency AND the copyright
   surface. Mirroring locally is scriptable; replacement can go unit-by-unit later.
4. **Stale-bundle pain is the service worker** (`src/sw.js`): versioned app cache that
   only busts on build-version bump. A localhost bypass kills the problem in dev.

## Milestone ladder

### M0 — Flush the queue and stabilize (NOW)
Exit: Codex queue empty, docs truthful, dev loop painless, both open bugs closed or
instrumented.
- Codex: 011 (Chaos entries + authored lore), 013 (rewards validation) — may already
  be in flight; then 015 (docs truth sweep), 016 (asset mirror script).
- Claude: service-worker localhost bypass (kills Ctrl+Shift+R dance); Fire-in-the-Ranks
  defeat-popup diagnosis (DIAG line pending from Charles); battle hotkeys (Space =
  confirm, A = cycle phase); c1-m3 briefing wording ("you've been handed a Pyromancer").
- Charles: replay c1-m3 once post-restart, report DIAG or its absence; F12 screenshot
  if the stuck-turn freeze recurs.

### M1 — The heavy refactor (green-lit 2026-07-17)
Exit: `campaign-app.js` (767 lines, ~14 jobs) split into focused modules with the same
behavior; stuck-turn instrumentation built in; task 006 respec'd against the new shape.
- Claude lane, one focused push: extract briefing/map render, squad flow, game-runner
  (startGame/onGameEnd), and connection/bootstrap into separate modules; kill the
  launchMission/launchScrimmage ~90% duplication; add an on-demand battle-state dump
  (for the freeze bug) while inside the game-runner code.
- Codex afterward: 006-respec extraction/tests on the new modules.
- NO new features ride along. Master stays playable at every commit.

### M2 — Asset independence
Exit: game runs fully from locally mirrored assets; upstream CDN can die without
taking us down. Own-server hosting of the mirror comes with M6.
- Codex: 016 writes `scripts/mirror-assets.mjs` (recursive atlas+sound fetcher,
  dry-run mode, manifest, gitignored dest — mirrored TAO assets are NEVER committed or
  redistributed; see legal-notes.md).
- Claude: run the mirror, wire local serving (express.static + env override), verify in
  browser.

### M3 — Unlocked-only everywhere
Exit: every squad-building surface shows only what you own.
- Builder approach (b), now locked: the `campaign` game type keeps one always-valid
  default set so boot never crashes, and the builder's unit list is filtered to
  owned+granted units at open time (the dormant `extraGrants` plumbing finishes this).
- Scrimmage: new archived `campaignScrimmage` game type, 20-point budget, unlocked-only
  via the same grants path. Game-type JSON + boot tests = Codex; client wiring +
  browser verify = Claude (post-M1 modules make this cheap).

### M4 — Chapter 2: wards + objectives (design-first)
Exit: chapter 2 shipped; first objective missions live.
- Design session (Charles + Claude, his favorite part) seeded by lore-brainstorm.md:
  the strike-force story frame now drives mission framing.
- Mechanics scope (locked 07-17): introduce `dead` (protect/assassinate) and
  `placement` (seize) missions; introduce survive-N-turns LIGHTLY (one mission, needs
  the turn-counter hook) without leaning into it yet.
- Difficulty flavor to pilot here (Charles's idea): enemy "summons" = modified unit
  variants giving the AI an edge that stays fun. Cheapest version is pure mission
  data (extra/tweaked enemy units); a real summons system belongs to M5.
- Split: win-condition plumbing in logic.js/GameType/game-runner = Claude (needs
  browser verify); mission data + validators + tests = Codex; teaching content for
  wards already merged.

### M5 — Difficulty & personalities (own milestone, later)
Bot personalities (aggressive/defensive/protect-the-boss) via Bot.js parameterization,
difficulty tuning pass, and the summons concept done properly. Design doc first;
Charles cares that this is WELL-made, not fast.

### M6 — Public gate: hosted online alpha
Everything the "show it and receive players" goal needs, in rough order:
- Asset replacement pass 1: free placeholder packs + AI-generated art through the
  M2 pipeline (atlas authoring), enough to demo without TAO art. Paid assets only if
  Charles later decides the project earned it.
- Server-authoritative campaign wins (close the client-trusted-wins tripwire).
- Lobby/unlock gating decisions, hosting (his server), and the multiplayer-lore hook:
  rival crews (see lore-brainstorm.md).

## Standing sequence (unchanged)
Codex grinds a queued BATCH (up to ~6 tasks, one branch each, worked in order) ⟷
Charles+Claude design the next thing ⟷ Claude lands integration work Codex can't
verify. One batch in flight; within a batch every task is file-disjoint from the others
and from Claude's lane; Codex tasks stay browser-free and test-verifiable. Review and
merge happen per batch, not per task.

## Deferred / not now
Farming + replay incentives (stars, modifiers); full world bible; omnigame integration;
reskin evaluation; localStorage completion retry queue; respec.
