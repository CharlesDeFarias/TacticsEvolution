# 012 — package.json hygiene: engines + pretest compile

**Status:** Done (needs review) - Added Node >=22 engines metadata and pretest TypeScript compile.
**Branch:** `codex/node-engines-pretest`
**Verifiable without a browser:** yes

## Goal
Two one-line guards in `package.json`:
1. `"engines": { "node": ">=22" }` — node:test globs and the test suite assume a modern
   node; make the requirement explicit (npm warns on mismatch).
2. `"pretest": "tsc"` in scripts — `test/player-campaign.test.js` (task 009) imports the
   compiled `src/models/PlayerCampaign.js`, which is gitignored; on a fresh clone
   `npm test` would fail confusingly. `pretest` makes `npm test` self-sufficient.

## Verify
- `npm test` still green end-to-end (now runs tsc first — confirm tsc exits 0 and the
  suite runs after it; time cost is acceptable).
- `node --check` not needed (JSON), but validate with `node -e "require('./package.json')"`.
- CAREFUL: do not reorder or reformat the rest of package.json; two surgical additions.

## Do NOT
- Touch package-lock.json, any script other than adding `pretest`, or any other file.
