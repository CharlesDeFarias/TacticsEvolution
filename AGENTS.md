# AGENTS.md — instructions for AI coding agents

This repo is worked on by **two agents plus a human**: OpenAI **Codex**, **Claude Code**,
and **Charles** (owner). Read this file fully before touching anything. It is the canonical
guide; `CLAUDE.md` points here.

---

## 0. Hard constraints (read before you plan)

- **You almost certainly cannot run the app.** The dev stack is Docker (Node server +
  DynamoDB container) and the game only runs in a browser. If your sandbox has no Docker
  or no browser, **do not try to verify runtime behavior yourself and do not claim a
  runtime change "works."** Your job ends at code + the checks in §2. Hand runtime
  verification to Charles or Claude Code (see §1).
- **Never conclude a client-code change works by looking at the running app.** Webpack
  watch is **broken on this Windows bind mount** — the browser serves a **stale bundle**
  until a human runs `docker compose restart app` (~50s) and hard-reloads. A running app
  you didn't just rebuild is lying to you.
- **The test suite is the only automated gate. Keep it green.** The full `npm test`
  suite must stay green (count only ever grows). There is no CI and `npm run lint` uses
  deprecated tslint — do not rely on it.
- **This is a large upstream fork.** Most of `src/` is the original Tactics Arena Online
  engine. Match existing patterns; do not restructure, reformat, or "modernize" engine
  code. Additive, surgical changes only.

---

## 1. Who does what (division of labor)

**Codex's role is execution offload, not design.** Charles drives with Claude (and Fable
for high-level planning). Claude/Fable scope and spec the work; **Codex executes bounded,
pre-specified tasks that are verifiable without a browser** — so Claude's token budget
goes to planning/judgment and Charles can run tasks in parallel. Codex does **not** make
design decisions, choose balance/content, or restructure the architecture. If a task
reaches you underspecified, ask for the spec rather than guessing.

| Work | Owner | Why |
|---|---|---|
| Pure-logic modules, data files, tests, TS models — anything verifiable by `npm test` / `npx tsc` | **Codex** (primary executor) | No Docker/browser needed; deterministic, testable; offloads Claude tokens |
| Design, planning, campaign content/balance, product direction | **Charles + Claude + Fable** | Judgment calls; Codex executes the result, doesn't originate it |
| Engine edits (`src/tactics/*`), anything needing the running game rendered | **Claude Code + Charles** | Requires Docker rebuild + browser E2E |
| Browser E2E, "does it actually render/play" verification | **Charles** (drives) or **Claude Code** (Browser MCP) | Codex can't drive a browser |

**Task intake:** bounded tasks for Codex live in `docs/codex-tasks/` — each has explicit
files, a scope boundary, and a `npm test`-checkable success criterion. Work arrives in
BATCHES (3-4 tasks typical, up to 5 when they're pure tests/data; 1-2 for heavy
evidence/content work — sized per Codex's own self-report, §8). Every task in a batch is
file-disjoint from the others and from Claude's lane. Within a batch, work
lowest-numbered first, one branch per task, sequentially. **Update only your task file's
Status line — do NOT edit the README index** (parallel branches conflict there; Claude
syncs the index at merge). Batches arrive in ONE ongoing Codex conversation (Charles's preference; fresh threads
are clutter). Compaction-proofing lives here, not in chat history: at the START of
EVERY batch, re-read AGENTS.md and the batch's task files from disk rather than
trusting remembered instructions. If context feels blurry mid-batch, say so in the
report; a fresh thread is a recovery move, not a routine. If you finish a change that still *needs*
runtime verification, end with a copy-pasteable **handoff note** (what to rebuild, what to
click, what "correct" looks like). Never silently assume a runtime change works.

---

## 2. Your feedback loop (what you CAN run)

Run from repo root. These need Node ≥22 (host), no Docker:

```bash
npm test              # node:test — the full suite gate. Fast. Run this constantly.
npx tsc               # typecheck + compile src/models/*.ts -> .js (gitignored output)
node --check <file>   # syntax check a single JS file before committing
```

**Codex/PowerShell note:** Codex's sandbox runs Windows PowerShell where `npm.ps1` is
blocked by execution policy — use **`npm.cmd test`** (and `npx.cmd` if npx misbehaves).

- `npm test` covers the **pure** campaign logic, campaign data validity, unit-content
  completeness, and bot-difficulty math. New logic should come with a test here.
- After editing any `src/models/*.ts`, run `npx tsc` (the runtime imports the compiled
  `.js`, which is gitignored and rebuilt in the container — but tsc catches type errors).
- `npm run build` (webpack) technically works but is slow and not needed for logic work;
  the human's `docker compose restart app` rebuilds the client bundle anyway.

**Do NOT run** (unless you actually have Docker and are told to): `docker compose *`,
`npm start`, `npm run watch`, `npm run dist`. Deleting `src/data/ddb/` wipes local
save/progress — never do it without explicit instruction.

---

## 3. Architecture map

**Campaign layer (ours — safe to change, well-bounded):**
- `src/server/campaign/logic.js` — pure rules: mission graph, availability, loadout
  validation, rewards. **Import-free. Fully unit-tested.** The ideal Codex surface.
- `src/data/files/game/campaign.json` — mission definitions (the tutorial arc). Validated
  at server boot by `indexCampaign`; a malformed file **crashes boot**. Covered by tests.
- `src/tactics/unitContent.js` — per-unit teaching copy (lore/mechanics/tips/counters),
  import-free, consumed by the campaign briefing AND the in-game unit-info overlay.
- `src/models/PlayerCampaign.ts` — per-player progress model (mirrors `PlayerAvatars.ts`).
- `src/server/GameService.js` — the `getCampaign` / `completeCampaignMission` handlers
  (added to the existing `game` service; the rest of the file is upstream).
- `src/data/DynamoDBAdapter/GameAdapter.js` — campaign load + `PlayerCampaign` persistence
  (our additions mirror the `PlayerAvatars` pair; the rest is upstream).
- `src/client/GameClient.js` — two campaign request wrappers (rest upstream).
- `src/campaign-app.js` + `static/campaign.html` + `src/campaign.scss` — the campaign page
  (map, briefing, battle launch, scrimmage). Client-side; needs a rebuild to see.
- `src/tactics/campaignClientLogic.js` — pure client squad seeding (auto-loadout,
  random squads). Import-free, tested.
- `src/components/Modal/UnitInfo.js` + `.scss`, `src/tactics/unitInfoButton.js` — the
  in-game unit-guide overlay (all game modes).
- `game_types.json` fork additions: `campaign` AND `campaignScrimmage` (both
  `archived:true`, internal-only). Each keeps Knight `included:1` + one valid default
  set — that is what keeps boot-time set validation alive (see §5).
- `scripts/mirror-assets.mjs` (CDN asset mirror + `--dry-run`/`--verify`; network runs
  are Claude's lane) and `scripts/dev-doctor.mjs` (`npm run doctor` — one-command
  diagnosis of the dead-server/stale-cache failure chain).
- `test/*.test.js` — the node:test suite. Data guards: map-layout lint, player-copy
  dash lint, campaign-data cross-check vs unitData, full-progression simulation,
  boot-parity for both fork game types. Plus a HEADLESS battle harness
  (`test/headless-bot.test.js`): GameState + Bot run under plain node with seeded
  randomness — use it for bot/engine regression tests.

**Upstream engine (shared, fragile — surgical edits only, human-verified):**
- `src/tactics/Game.js`, `GameState.js`, `Board.js`, `Unit.js`, `Unit/*.js`, `Bot.js`,
  `botFactory.js` — core game loop, rendering, unit behavior, AI. Our only edits here are
  tiny and marked (e.g. `ATTACK_SPEED_CAP` in `Game.js`, difficulty in `botFactory.js`,
  aAll attack fix + turn safety net in `Bot.js`).
- **Local battles run in a WEB WORKER** (`src/ww.js` entry → `LocalTransport._worker`).
  A page's `game.state` is a transport facade; the authoritative GameState AND the Bot
  live inside the worker. Errors there are invisible to the page (see the bot-freeze
  diagnosis in docs/known-bugs.md — this fact cost a debugging session to discover).
- `src/components/Modal/SetBuilder.js`, `UnitPicker.js`, `Modal.js` — shared UI used by
  the lobby too; changes here can break the lobby. Verify both paths.

---

## 4. Coding conventions

- **Match the surrounding file.** Indentation, naming, idioms. Do not introduce new
  libraries, formatters, or build steps.
- **Tests are the contract.** Add/adjust `test/*.test.js` for logic changes; keep all
  green before committing.
- **TS lives in `src/models/` only.** Author `.ts`; the compiled `.js` is gitignored.
- **Player-facing copy voice** (unit guides, briefings): short, plain, a comedic edge,
  and **no em-dashes** (Charles considers em-dashes an AI tell). See `unitContent.js` for
  the target voice. Lore fields are placeholders Charles will rewrite.
- **Server is the security boundary.** Client validation is UX only; never relax a
  server-side check to make the client happy. `completeCampaignMission` already enforces
  the real rules.

---

## 5. Known crash traps (do not rediscover these)

- **`included:0` on every unit of a game type crashes boot.** Server set-validation
  rejects every default set at zero grants ("No sets remain") and fail-fasts. This blocked
  the "unlocked-only squad builder" (see §7). A game type needs at least one valid default
  set.
- **jQuery 1.12 treats `$(asyncFunction)` as a CSS selector** — it silently never runs.
  Use a sync ready callback that calls your async init.
- **Server-connected pages need `window.AUTO_CONNECT = true`** before `tactics.min.js` in
  the HTML, or the websocket never opens and the page hangs pre-auth.
- **Constructing `GameSettingsModal` overwrites `game.speed`** via its `restore()`. Set any
  custom default speed AFTER the modal is built, gated on `gameConfig.gameSpeed === 'auto'`.
- **A malformed `campaign.json` crashes server boot** (fail-fast by design). If boot dies,
  suspect the last data edit.

---

## 6. Branch & commit convention (two agents, one repo)

- **SEPARATE WORKING TREES — the iron rule.** Codex works ONLY in its own clone at
  `C:\Users\charl\code\tactics-codex` (origin = the primary repo). NEVER in
  `Desktop\claudecoding\tactics` — that tree belongs to Claude/Charles and the Docker
  mount; switching its HEAD broke a whole session's commits once already. Codex flow:
  `git pull origin master` → branch → work → `git push origin codex/<slug>`. Claude
  reviews and merges those branches in the primary tree (and runs
  `git branch --show-current` before every merge/commit — assume nothing).
- **Do not commit directly to `master` for anything nontrivial.** Use a short-lived branch:
  `codex/<topic>` or `claude/<topic>`. Keep `master` buildable and test-green at all times.
- **Small, focused commits.** One logical change each. Run `npm test` before every commit.
- **Avoid editing the same file as the other agent in parallel.** Check `git log`/branches
  first. Coordinate through `docs/SESSION-LOG.md`.
- Commit message: imperative subject line; body explains the why. Charles reviews/merges.
- **Never** commit real secrets. `.env` holds dummy dev keys only.

---

## 7. Where the truth lives + current open work

- `docs/DECISIONS.md` — locked decisions + engine truths. Read before designing.
- `docs/SESSION-LOG.md` — dated log of what was done / what's open. **Update it** when you
  finish meaningful work.
- `docs/superpowers/specs/` and `docs/superpowers/plans/` — the campaign design specs and
  task-by-task implementation plans (how the current code came to be).

**Open work:**
- Milestone ladder: `docs/PLAN.md`.
- Active defects: `docs/known-bugs.md`.

---

## 8. Codex runtime facts (self-report, 2026-07-17 — spec against these, don't guess)

- **No real subagents.** Parallel tool calls for independent reads only; no concurrent
  workers, no shared persistent shell. Worktrees untested. → Batches run SEQUENTIALLY,
  one branch at a time; do not ask Codex to parallelize.
- **Shell = Windows PowerShell.** `npm test` fails (execution policy on npm.ps1);
  **`npm.cmd test`** works. Task specs and handoffs must say `npm.cmd test`.
- **Git writes in the clone require sandbox escalation** + a safe-directory fix (origin
  is the Desktop repo path). Both are in place; pushes of `codex/*` work.
- **Shell network is restricted.** Never assign download/network-execution tasks
  (e.g. running mirror-assets download mode). Writing network CODE is fine.
- **Can run:** node scripts, `node --check`, `npm.cmd test`, `npx tsc`. **Cannot/must
  not:** Docker, browsers, server-and-curl "verification" for this repo.
- **Context compaction is real** (hit it mid-batch once). Hence: fresh conversation per
  batch, full protocol restated, 3-4 task batches.
- **Best spec elements** (its words): exact task order, branch names, files
  allowed/forbidden, verification commands, prerequisite guards, TDD test cases,
  evidence-in-commit-body rules. **Worst:** stale statuses/counts, README-index edit
  collisions, `npm test` wording, unstated environment quirks.
- **Its top NEEDS_CONTEXT trigger:** durable state that contradicts the spec (task file
  vs repo reality). Keep the docs truthful; truth sweeps are load-bearing.
- **Account:** ChatGPT Teams seat (Charles's; Vitor's seat is separate, no collab).

**Handoff rule (both directions):** every copy-paste prompt between Claude and Codex is
written through the `prompt-engineering-advisor` skill on the Claude side. No ad-hoc
handoff prompts.
