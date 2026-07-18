# Known bugs (open, with repro notes)

## Stuck turn / frozen board = FIXED 2026-07-17 (commit a89b7f6)
- **Status:** FIXED and verified. Root cause: `Bot.endTurn` submitted `attack` actions
  WITH a target tile for aAll units (Cleric, Assassin, Enchantress, PoisonWisp);
  `Unit.validateAttackAction` (Unit.js:1910) forbids tile data on aAll attacks; the 403
  rejection was uncaught in the bot's setTimeout chain, so the turn never ended.
  Upstream never hit it (its only bot never fields aAll units; campaign enemy comps do).
- **Fix:** target stripped from aAll submissions (root) + bot-turn safety net (any bot
  error logs and force-passes instead of freezing). Regression locked in
  `test/headless-bot.test.js` (seeded deterministic repro, seed 1 = pre-fix hang at
  turn 22). Verified in-browser post-deploy: the freeze recipe now runs to a clean end
  with zero console errors.
- **Open follow-up (mission feel, not a crash):** on the c1-m4 comp the bot often
  chooses to pass from its spawn tiles against a distant lone enemy — candidate scoring
  looks degenerate when nothing is in range. Revisit with the M5 personality work.
- Original diagnosis notes below for history.
- **What the player sees:** banner "Go The champion!" (the enemy-turn notice
  `Go ${teamMoniker}!`, Game.js:1640, on the trophy card whose hardcoded name is
  "Champion", Board.js:1169) + own units clickable but actions rejected = it is
  the BOT's turn forever.
- **Established by repro (c1-m4, normal difficulty, player = lone passive Enchantress):**
  1. The battle runs in a web worker (`LocalTransport._worker`); the authoritative
     GameState AND the bot live there. `Tactics.game.state` is a transport facade.
  2. The bot's decision chain dies with a swallowed exception BEFORE submitting any
     action (`getTurnData(turn).actions` = [] for the hung turn). The worker itself
     stays healthy (round-trip requests still answer). No error surfaces = freeze.
     When the error DOES surface it reads `Uncaught Error: Action is not allowed`
     (GameState.js:653, `unit.validateAction` returned null).
  3. Timing is rand-dependent: hung at turn 16, turn 20, and turn 2 across three runs.
     Working theory: `normal` difficulty's 30% suboptimal pick selects a candidate
     action from the bot's ladder that fails validation/computation (hard = index 0
     would be safe), so the bug fires randomly on normal missions.
  4. In pre-hang turns the bot repeatedly chose to pass with all four units on their
     spawn tiles (vs a lone distant enemy) — the candidate scoring may be degenerate
     on this comp (Assassin + 2 Knight + Cleric, all unwounded).
  5. **Unstick confirmed:** a main-thread `state.submitAction({type:'endTurn', forced:true})`
     is ACCEPTED during the hang and the game resumes. A watchdog fix is viable.
- **Paralysis is innocent:** reproduced with a player who never attacked once.
- **"Enemy turns skip for no reason" (earlier report) = same disease, other face:**
  when the death is caught/recovers somewhere the turn just ends empty.
- **Fix plan (M0/M1, Claude):**
  a. Bot.js: wrap the startTurn→choose→submit chain in a catch that logs the stack
     (worker console reaches devtools) and gracefully submits endTurn. Freeze becomes
     a logged skipped turn. Plus a belt-and-braces bot-turn watchdog (~15s) forcing
     endTurn.
  b. Repro once more with (a) in place → stack names the exact line → root-fix the
     candidate generation/validation mismatch.
  c. Then revisit why the bot passes from spawn against a distant lone enemy
     (mission feel bug even without the crash).
- **Repro recipe (fresh account, dev bypass):** open c1-m4, Fight (auto squad = lone
  Enchantress), pass every player turn (`Tactics.game.pass()` on a 2.5s interval);
  hang typically arrives within 20 turns. Tactics.game is set after the "Click here
  to play!" gate click.

## Fire in the Ranks shows "Defeat. Good practice." on a win = ROOT CAUSE FOUND
- **Status:** FIX SHIPPED 2026-07-17 (pending Charles's play confirm). Root cause:
  `randomFirstTurn` defaults TRUE and ROTATES the team array at game start
  (GameState.js:367), so HALF of all campaign launches swap which side is team 0 vs
  team 1. Mission data and `PLAYER_TEAM_ID = 1` assume fixed sides. In swapped
  launches a real win carries the "wrong" winnerId, so onGameEnd shows Defeat. In the
  worst variant (observed live 2026-07-17) the bot flag effectively drives the
  player's squad and the human holds the enemy squad nobody controls, which reads as
  a silent stall.
- **Fix:** `randomFirstTurn: false` at both `createLocalGame` sites (launchMission +
  launchScrimmage). Enemy is always team 0 and moves first; player is always team 1.
- **Explains:** intermittent Defeat-on-win (m2 once, m3 twice), why replays sometimes
  "just worked" (coin flip), and residual "enemy never acts" stalls after the aAll
  bot fix.
- **History (superseded theories):** scrimmage-branch isScrimmage leak; stale bundle.
  The DIAG popup instrumentation can come out once Charles confirms a clean win.
