# 023 findings — headless GameState: YES, and it found the freeze bug

Executed by Claude (Charles hit the Codex weekly limit), 2026-07-17.

## Headline
GameState + Team + Bot run under plain node with ZERO shims. The engine is genuinely
render-free; PIXI never enters the import graph from `#tactics/GameState.js`.

## Recipe
- Import `#plugins/index.js` first (prototype extensions the engine expects), then
  `#models/Team.js` and `#tactics/GameState.js`. The `#` aliases come from
  package.json `imports`, so the importing file must live INSIDE the repo package
  (a scratch file outside it gets ERR_PACKAGE_IMPORT_NOT_DEFINED).
- `GameState.create({ type, numTeams, ... })` + `state.join(Team.create({ slot, bot,
  set:{ units } }))` + `state.start()`. Bots construct automatically from `team.bot`
  and play in real time (setTimeout-paced; a 20-turn game takes a few seconds).
- Determinism: override `Math.random` with a seeded PRNG before `start()` (bot
  difficulty + hit rolls). See `test/headless-bot.test.js` (mulberry32).
- Under node, the bot's previously-invisible failure surfaced as an unhandled
  rejection WITH a full stack in one run. This alone justified the spike.

## What the harness immediately caught (and we fixed)
The stuck-turn freeze (docs/known-bugs.md): `Bot.endTurn` submitted `attack` actions
WITH a target tile for `aAll` units (Cleric, Assassin, Enchantress, PoisonWisp), and
`Unit.validateAttackAction` (Unit.js:1910) rejects tile data on aAll attacks. The 403
rejection was uncaught in the bot's setTimeout chain, so the turn never ended.
Upstream never hit it because its only bot (Chaos) never fields aAll units; our
campaign enemy comps do. Fixed in Bot.js (target stripped for aAll submissions) plus
a safety net (any bot-turn error logs and force-passes instead of freezing).
Regression: `test/headless-bot.test.js`, seeds 1-3 on the c1-m4 comp; seed 1 was the
deterministic pre-fix hang.

## Limits discovered
- Bot pacing is real-time; long sims should poll with short sleeps and cap duration.
- One process per test file (node:test default) keeps the Math.random override and
  plugin prototype patches isolated.

## What this unlocks
- Deterministic bot regression tests (this file's test is the template).
- M5 personality work can be developed against seeded headless sims.
- Future mission-comp smoke tests: sim every campaign enemy comp for N turns headless
  to catch bot incompatibilities before a player ever sees them.
