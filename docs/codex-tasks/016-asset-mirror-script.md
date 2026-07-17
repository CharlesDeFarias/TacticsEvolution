# 016 — Asset mirror script (write the tool; Claude runs it)

**Status:** Done (needs review) - Added the mirror script, pure asset-plan tests, and ignored local mirror output.
**Branch:** `codex/asset-mirror-script`
**Verifiable without a browser:** yes (planning logic unit-tested; network execution is
Claude's lane, NOT part of this task)

## Context
All sprites/sounds load at runtime from the upstream CDN (`process.env.SPRITE_SOURCE` /
`SOUND_SOURCE`, see `src/tactics/core.js` `Tactics.load`, ~lines 58-197). We want a
local mirror for dev resilience. LEGAL: mirrored assets are copyrighted TAO material —
the destination directory must be gitignored and never committed or redistributed
(docs/legal-notes.md).

## Deliverables
1. `scripts/mirror-assets.mjs` — Node 22, no new dependencies (use global fetch, fs).
   Behavior:
   - Build the initial download plan from `src/tactics/unitData.js`: for every unit
     type, atlas name = `baseSprite ?? unitType`; plus the always-loaded `core` atlas;
     plus each unit's `imports` and `sounds` entries (see how `Tactics.load` merges
     these; sounds prefixed `sprite:` are inside atlases and need no separate fetch,
     others resolve to `<SOUND_SOURCE><src>.mp3`).
   - Fetch each atlas as `<SPRITE_SOURCE><name>.json` into `<dest>/sprites/`, parse it,
     and RECURSE on any `imports` arrays found inside fetched JSON (this is how effect
     atlases are discovered; dedupe, cycle-safe).
   - Fetch sounds into `<dest>/sounds/`.
   - CLI flags: `--dest` (default `assets-mirror/`), `--dry-run` (print the initial
     plan, no network), `--concurrency` (default 4). Idempotent: skip files that
     already exist. On completion write `<dest>/manifest.json` (name, url, bytes,
     fetchedAt) and print a summary (fetched/skipped/failed). Nonzero exit if any
     fetch failed.
   - Read SPRITE_SOURCE/SOUND_SOURCE from process.env with the `.env` values as
     documented fallback defaults.
2. Extract the plan-building step as a pure exported function
   `planInitialAssets(unitData)` (same file or `scripts/lib/` if cleaner) and add
   `test/asset-mirror-plan.test.js`: covers baseSprite override, sound resolution
   (including the `sprite:` skip), dedupe, and that every unit type in unitData yields
   an atlas entry. No network in tests.
3. Add `assets-mirror/` to `.gitignore` with a comment: `# mirrored TAO assets:
   copyrighted, never commit (docs/legal-notes.md)`.

## Do NOT
- Run the actual download (Claude's lane).
- Touch src/ runtime code, docker files, or serving config (local serving wiring is a
  separate Claude task in M2).
- Add npm dependencies.
