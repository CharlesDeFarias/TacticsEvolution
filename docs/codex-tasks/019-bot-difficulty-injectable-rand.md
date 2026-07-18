# 019 — botDifficulty deterministic tests (RESPECCED 2026-07-17)

**Status:** Done (needs review) - Added deterministic injected-rand coverage for bot difficulty selection bounds.
**Branch:** `codex/bot-difficulty-tests`
**Verifiable without a browser:** yes

## What happened
The original task asked to make `chooseChoiceIndex`'s randomness injectable. Codex
correctly flagged NEEDS_CONTEXT: master's `src/tactics/botDifficulty.js` ALREADY has
`rand = Math.random` as an injectable final parameter. Good catch. But the second half
of the premise was real: `test/bot-difficulty.test.js` contains no rand-injected tests,
so the selection behavior is still unpinned.

## Do exactly this (tests only, no src changes)
Extend `test/bot-difficulty.test.js` with deterministic tests using injected rand
functions (e.g. `() => 0`, `() => 0.5`, `() => 0.99`). Read the current
`chooseChoiceIndex` implementation first and assert its ACTUAL boundaries:
- hard: always index 0 regardless of rand.
- normal: index 0 when rand is below the branch threshold; above it, the returned
  index stays within the alternate pool the code defines (assert the exact pool size
  math for choiceCount 1, 2, 3, and a large value).
- easy: for rand 0, 0.5, just-under-1, the index stays within the code's pool bounds;
  assert the exact pool-size formula.
- Degenerate ladders: choiceCount 1 always yields 0 for every difficulty.

## Verify
`npm.cmd test` green; `git diff` touches ONLY test/bot-difficulty.test.js (plus this
file's Status line).

## Do NOT
- Change botDifficulty.js, Bot.js, or any probability.
