# CLAUDE.md

**The canonical agent guide for this repo is [`AGENTS.md`](./AGENTS.md). Read it first.**
Everything about architecture, the build/verify landmines, conventions, crash traps,
branch rules, and open work lives there and is shared with Codex. Do not duplicate it here
(one source of truth, no drift).

## Claude Code specifics (what's different from Codex)

- **You can run Docker and drive a browser** (Bash + the Browser/Chrome MCP). That makes
  you the owner of the verification Codex cannot do: `docker compose restart app`, the
  hard-reload after a client change, and browser E2E of the running game.
- **You still hit the same landmines.** After editing client code, you MUST
  `docker compose restart app`, wait for `compiled successfully` in
  `docker logs tactics-app`, then hard-reload — the browser serves a stale bundle
  otherwise (AGENTS.md §0).
- **Per Charles's standing preference:** for look-and-click visual checks, hand him a short
  test protocol rather than driving the browser yourself (it's slow and token-heavy). Keep
  console/API value-extraction — you're better at that. Use the browser MCP when he's away
  or when only you can capture a specific runtime value.
- **Division of labor** (AGENTS.md §1): let Codex take pure-logic/data/test/TS-model work;
  you take engine edits, integration, and anything needing the app running.
