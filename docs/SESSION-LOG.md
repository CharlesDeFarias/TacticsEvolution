# Tactics Campaign — Session Log

Newest first. Each entry: what was done, what's open, decisions pending for Charles.

---

## 2026-07-15 — Defeat-on-win: m2 CONFIRMED FIXED, m3 still failing

- **The Healer (c1-m2) now registers correctly** — instrumented replay: DIAG winnerId=1
  expected=1 lastAction=endGame notice="You win!" → Victory popup → node green. The
  earlier failures were most plausibly a STALE CACHED BUNDLE (pre-hard-reload) — no code
  change between fail and pass runs alters winnerId semantics.
- **Fire in the Ranks (c1-m3) STILL shows Defeat on a win** (same session as the m2
  success). Awaiting the m3 DIAG line from Charles's next replay — if NO diag alert
  appears before the Defeat popup, that absence is itself the finding.
- **Design-communication note (Charles):** in c1-m3 he expected the "flame guy" and saw
  the enemy Cleric instead — by design the PLAYER receives the Pyromancer (required unit,
  back row) and the enemy is the clumped-knights target practice. Briefing should SAY
  "you've been handed a Pyromancer." Add to the lore/design pass.
- **UX gap (Charles): the in-battle surrender popup only offers restart** — needs a
  "Back to map" option (campaign-app.js batch, with hotkeys + builder wiring).

## 2026-07-15 — Defeat-on-win bug hunt (ACTIVE) + fixes

- **BUG (active, top priority): "Defeat." popup on genuine campaign WINS.** Charles won
  The Healer (c1-m2) and Fire in the Ranks (c1-m3) — both got the campaign-branch
  "Defeat." popup, no completion request sent (server logs confirm only the Skirmish's
  completion ever arrived). Basic Training + Skirmish registered correctly earlier. No ⓘ
  clicks in the failing runs. So `game.state.winnerId !== 1` at onGameEnd for those
  missions. Engine's own _endGame reads winnerId at the same moment (Game.js:1719), so
  the value exists — question is what it IS. devMode diagnostic added to onGameEnd
  (alert + console.error: winnerId, lastAction, notice, survivors) — awaiting Charles's
  instrumented replay. Discriminator to capture: did the engine banner say "You win!"
  while our popup said Defeat?
- **FIXED: unmapped-button crash** — clicking the ⓘ unit-info button threw 'handler is
  not a function' in the shared delegated click handler on all four offline pages
  (confirmed via client error report in server logs). game-app.js had upstream's
  `if (!handler) return;` guard; ours didn't. Guard added to all four (7f23382).
- **FEATURE REQUEST (Charles, queued — Claude lane):** battle hotkeys — SPACE confirms
  attack/movement; A cycles select mode (move → attack → turn → end turn) with SPACE
  confirming. Design note: game-app.js already has a keydown handler pattern (~line 467)
  to model on; offline pages have none.

---

## 2026-07-11 (Codex rounds 1+2 merged)

- **Codex tasks 001-004 all reviewed and merged to master** (28050b5, c22abf1; 28 tests
  green). 001 extraction faithful; 002/004 teaching content evidence-verified; 003
  delivered the `campaign` game type (Knight included:1 + single-Knight default set —
  the working fix for the included:0 boot crash) AND a boot-parity regression test that
  now guards ALL game types' default sets at `npm test` time. `archived:true` verified:
  hides lobby lists, still loadable by id — exactly what the builder wiring needs.
- Tasks 005 (remaining roster teaching content) + 006 (extract briefing/map helpers)
  queued. After 006 merges, Claude's builder wiring (editSet → 'campaign' + extraGrants)
  has everything it needs and no file conflicts.
- **BUG NOTED (Charles, recurring symptom):** campaign page sometimes shows NO mission
  nodes — only the Home button (which works). Root cause both times so far: the game
  server was DOWN (Docker Desktop crash) while the PWA served the cached page shell; init
  hangs pre-socket so the map never renders. Docker Desktop died a THIRD time today
  (same stale-socket pattern). TODO (Claude lane, small): make the campaign page show a
  visible "can't reach the game server" state instead of a silent empty map — this has
  fooled Charles twice.

---

## 2026-07-11 (later) — Codex collaboration prep + Fable deep review

**Done (committed: 9e0b957, da775cf, 2f7271b):**
- Repo prepared for two-agent work: `AGENTS.md` (canonical agent guide; Codex reads it),
  `CLAUDE.md` (pointer + Claude-specific notes), `docs/codex-tasks/` queue with README.
- **Codex role locked (Charles):** execution offload of bounded, browser-free,
  test-verifiable tasks. Claude + Fable do planning/design. 2 lanes max (Claude + ONE
  Codex task), never touching the same files.
- **Fable deep review** (12-question interview) → goals distilled into `docs/ROADMAP.md`:
  official-TAO-grade ambition / career piece / reusable foundation (reskin + fuzzy
  omnigame); lore session SOON (core to vision); full-roster campaign eventually; his fun
  = designing + orchestrating; asset replacement planned (pre-public prerequisite);
  stuck-turns bug = session-killer → instrument-then-fix.
- **Next 4 tasks lined up** (ROADMAP.md): Codex 001 (extract campaign client logic) ∥
  lore session (Claude+Charles) → builder+rosters+bug-instrumentation (Claude, after 001
  merges) ∥ chapter-2 design→Codex data execution.
- **Codex kicked off** with tasks 001 + 002 (002 unblocked — ward mechanics research has
  no design dependency; kickoff paste-text handed to Charles).

**Open:** await Codex branches (`codex/extract-campaign-client-logic`,
`codex/ward-teaching-content`) → review/merge + 30s browser smoke for 001's rewire.
Lore session ready to start any time in parallel.

---

## 2026-07-11 — Polish pass (speed, dev bypass, voice) + a reverted feature

**Done (all committed to `master`; final tip `b212e7b`):**
- **Game speed 8x + 16x** options added (`GameSettings.js`); practical max is 16x.
- **16x attack visibility fix** — attack swing + damage/health-drain floored to ≤4x
  (`ATTACK_SPEED_CAP` in `Game.js._performAction`); movement and turns keep full speed.
  Charles's complaint: at 16x the hit landed but was invisible. Fixed.
- **Dev bypass to play/complete locked missions** — `getCampaign` returns
  `devMode: NODE_ENV==='development'`; client renderMap lets locked nodes open; server
  `completeCampaignMission` skips the lock check in dev. Auto-off in production. Charles
  wants "play any game before unlocking it" now, removed later.
- **Win registration confirmed working** — Charles won Basic training; DIAG showed
  `winnerId=1 playerTeamId=1`, "Victory! Unlocked: Knight ×3, Scout ×1", next level
  unlocked. Also reset `gameEnded=false` per launch as a latent-bug guard (removed the
  temporary DIAG alert after).
- **All 7 unit guides rewritten in Charles's voice** (`unitContent.js`) — short, comedic,
  NO em-dashes. Charles approved the voice ("copy looks good"). Test archetype length
  minimum relaxed (short labels like "The wall").

**Reverted (crashed, understood):**
- **Unlocked-only squad builder** — attempted a `campaign` game type with `included:0`
  so the picker only offers owned units. It **crash-loops the server at boot**: set
  validation rejects every default set at zero grants ("No sets remain for Campaign").
  Reverted the game type + the two `editSet` call sites back to `droplessGray`. The
  `extraGrants` plumbing (core.js `editSet` passthrough + SetBuilder `_effectiveGrants`)
  is kept DORMANT for a proper fix. **Squad builder currently shows all gray units again.**

**Open / next session (in priority order):**
1. **Unlocked-only squad builder (redo).** Needs to sidestep boot-time set validation —
   options: (a) skip set validation for a customizable "campaign" type, (b) give the
   type a valid throwaway default set while keeping `included:0` for the picker, or
   (c) filter availability inside UnitPicker without the `included:0` game type. Server
   already enforces the real rule (`validateLoadout` exempts mission-required units,
   checks extras vs owned) — this is a client DISPLAY fix only. Dormant `extraGrants`
   plumbing is ready to thread the featured (unowned) unit as saveable.
2. **Each mission should have a sensible starting roster made only of already-unlocked
   heroes** (Charles's request, paired with #1). Pre-seed loadouts from owned units.
3. **Stuck-turns / enemy-skip bug (deferred).** Charles has hit, more than once: cannot
   move/attack and everything freezes; and enemy turns that seem to skip for no reason.
   Needs repro notes (unit + action + whose turn) to chase.

**Decisions pending for Charles:** none blocking — priorities above are agreed; just
needs the builder-restriction approach chosen when we pick it up (I'll recommend (b)).

---

## 2026-07-09/10 — Campaign MVP (iter 1) + tutorial arc (iter 2)

Both iterations designed (brainstorm → spec → plan), built task-by-task with two-stage
review (spec + code quality), E2E-verified in browser, and **merged to `master`**.
- **Iter 1 (MVP):** branching campaign map, account-wide unit grants, bot difficulty,
  `PlayerCampaign` model, `getCampaign`/`completeCampaignMission`, squad picker,
  scrimmage groundwork. Milestone: clear the chapter → own the full TAO classic set.
- **Iter 2 (tutorial arc):** one-character-per-mission restructure, `unitContent.js`
  teaching module, tutorial briefings, unit-info ⓘ overlay in ALL game modes, scrimmage
  vs AI (no rewards), native gold/bronze theme, 3x/4x speed + campaign 2x default.
- Specs: `docs/superpowers/specs/`. Plans: `docs/superpowers/plans/`.

## 2026-07-18 (Fable session, continued): M0 closed, M1 shipped, both freeze bugs dead
- M0 Claude lane done: SW localhost bypass (stale-bundle dance over), battle hotkeys
  (A phase ring + Space confirm/armed pass, aAll-aware), briefing copy fix.
- Root-caused + fixed BOTH long-standing bugs: (1) bot freeze = targeted attacks
  submitted for aAll units, rejected by validateAttackAction, rejection swallowed in
  the worker (fix: strip target + turn safety net; seeded headless regression test);
  (2) Defeat-on-win + residual stalls = randomFirstTurn rotating the team array,
  swapping sides in half of launches vs hardcoded PLAYER_TEAM_ID (fix: pin sides,
  enemy = team 0). Headless GameState harness born from the 023 spike made both
  findable. Charles's clean-win confirm pending; then strip DIAG from popups.
- M1 refactor shipped same session: campaign-app.js -> src/campaign/ six-module split,
  launchers unified, A/B-verified against master in browser. 006 closed superseded.
- Codex weekly limit hit; Claude executed 023-026 solo. Suite at 72.
- M2 first half DONE same session: mirror run fetched 42/42 assets (37 atlases + 5
  sounds, 5.1 MB, textures embedded base64 so fully self-contained), --verify clean,
  gitignore holding. Remaining M2: env-override + local static serving + browser proof.
