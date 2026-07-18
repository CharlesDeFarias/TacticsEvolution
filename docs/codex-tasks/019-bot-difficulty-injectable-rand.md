# 019 — botDifficulty: injectable randomness + real tests (M5 groundwork)

**Status:** Open
**Branch:** `codex/bot-difficulty-injectable-rand`
**Verifiable without a browser:** yes

## Goal
`src/tactics/botDifficulty.js` picks which rung of the bot's sorted choice ladder plays
(easy/normal/hard). Its randomness is inline, so current tests can't pin down the
selection distribution. Make the randomness injectable and lock the behavior in tests,
so the M5 personality work later has a tested foundation to extend.

## Do exactly this
1. Read `src/tactics/botDifficulty.js` and its call site in `src/tactics/Bot.js`
   (~line 394) first.
2. Refactor the choice function to accept an optional `rand = Math.random` final
   parameter. Behavior with no argument must be IDENTICAL to today (default param
   only; do not change the call site in Bot.js — default keeps it working).
3. Extend `test/bot-difficulty.test.js` with deterministic tests using injected rand
   values: hard always returns index 0 regardless of rand; normal returns 0 when rand
   is below its threshold and one of the allowed alternates above it (assert the exact
   boundary from the code you read, do not trust this file); easy's index stays within
   its documented range for rand 0, 0.5, and just-under-1; out-of-range guards (empty /
   single-choice ladders) behave sanely.

## Verify
`npm test` green. `git diff` shows NO change to Bot.js.

## Do NOT
- Change any selection probability or add personality logic (M5's job).
- Touch Bot.js, Game.js, or campaign files.
