# 026 — AGENTS.md §3 architecture map refresh (docs only)

**Status:** Done (executed by Claude)
**Branch:** `codex/agents-architecture-refresh`
**Verifiable without a browser:** yes (docs only; suite untouched-green)

## Context
AGENTS.md §3 predates roughly ten merged tasks. New load-bearing surfaces are missing,
so agents keep rediscovering them. Ground every line you write by reading the actual
file first; keep §3's existing style and brevity.

## Add/update in §3 (campaign layer list)
- `src/tactics/campaignClientLogic.js` (pure client squad seeding; tested).
- `scripts/mirror-assets.mjs` + `scripts/dev-doctor.mjs` (+ npm run doctor).
- The tests now covering data: map-layout lint, player-copy dash lint, campaign
  data cross-check, progression simulation (one line, grouped).
- `game_types.json`: note the fork-added `campaign` AND `campaignScrimmage` types
  (archived, internal; the boot-validation Knight trick).
- NEW subsection or bullet under the engine list: local battles run in a web worker
  (`src/ww.js` entry → LocalTransport `_worker`); `game.state` on a page is a
  transport facade, the authoritative GameState + Bot live in the worker. Cite
  docs/known-bugs.md for the bot-freeze diagnosis. This fact cost a debugging session
  to discover; it belongs in the map.

## Do NOT
- Touch any section other than §3, or any other file.
- Editorialize; §3 is a map, not a narrative.
