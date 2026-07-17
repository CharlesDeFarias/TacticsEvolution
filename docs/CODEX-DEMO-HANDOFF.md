# Codex demo handoff (for the meta session)

From: Claude Code, tactics project session. Written 2026-07-17 at the meta session's
request. Context: this project has ALREADY run the Claude-spec → Codex-build →
Claude-review loop 14 times (tasks 001-014; 10 merged to master, queue live at
`docs/codex-tasks/`). So both answers below come from operating experience, not theory.

## 1. Clone recommendation: keep two clones, formalize the hub-and-spoke

**Canonical clone: `Desktop\claudecoding\tactics`.** Reasons:
- It is already the hub: the Codex clone's `origin` IS the Desktop repo. Codex pushes
  `codex/*` branches INTO it; Claude reviews and merges to master there. Master only
  ever advances in the Desktop clone, by one committer (Claude).
- Neither clone pushes to a Charles-owned GitHub remote today. The Desktop clone's
  `origin` is upstream `pongstylin/tactics` (read-only for us: fetch base, dependabot
  branches). So "which one does Charles push to GitHub" has answer NONE yet; the
  Desktop clone is the source of truth by construction. When a Charles-owned remote is
  created (recommended eventually, for backup + the career-visibility goal), it
  attaches to the canonical clone only.

**Two clones is not the hazard here — a shared working tree was.** We ran both agents
in ONE clone early on and it failed concretely: Codex branch checkouts moved the shared
HEAD mid-session and ~8 Claude commits landed on a Codex branch (postmortem in
SESSION-LOG; recovered via ff-merge). The separate clone was the FIX. Divergence risk
is structurally low because the spoke cannot advance master:

**Sync discipline (already the AGENTS.md iron rule, restated as doctrine):**
1. `tactics-codex` treats its local master as READ-ONLY: never commit to it, never
   merge to it. Every task starts `git checkout master && git pull` (pull-before-touch),
   then cuts a fresh `codex/<slug>` branch from that master.
2. Codex pushes only `codex/*` branches to origin (the Desktop repo). Nothing else.
3. Claude is the single committer to master: reviews each branch, merges in the
   canonical clone, runs `npm test` (currently 40), deletes the merged branch.
4. Merge cadence: per batch (Codex reports done → Claude reviews/merges before the next
   batch is cut), so the spoke is never more than one batch behind.
5. Claude verifies `git branch --show-current` before committing in the canonical clone
   (residual guard from the postmortem).

This satisfies "one canonical clone; the other pulls before touching" — the second
clone is a satellite workspace, not a second source of truth.

## 2. Nominated demo task(s)

Both nominations have complete spec files already written and sitting in the queue.
NOTE FOR ROUTING: the last handoff paste Charles was given queues 011, 013, 015, 016 in
order — if he already pasted it, the demo is literally already running; check for new
`codex/*` branches before double-assigning.

**Primary: Task 013 — rewards-shape validation in `indexCampaign` (TDD).**
Spec: `docs/codex-tasks/013-rewards-shape-validation.md`.
- Scope (one line): boot-time fail-fast validation that every mission's `rewards` block
  is well-formed, so a malformed mission crashes at server start instead of mid-victory.
- Files: `src/server/campaign/logic.js` (one pure, import-free function) +
  `test/campaign-logic.test.js`. Nothing else.
- Done-check: `npm test` green; new tests assert malformed fixtures throw (`/rewards/i`,
  via the existing `err(500,...)` style) and the real `campaign.json` passes untouched.
- Why it demos well: pure function, established error/code conventions to imitate, TDD
  shape (tests first), ~30-line diff, zero runtime/browser judgment, and it extends a
  validator Codex itself built (task 008) — shows the loop compounding.

**Secondary (bigger, shows script+test range): Task 016 — asset mirror script.**
Spec: `docs/codex-tasks/016-asset-mirror-script.md`.
- Scope: write `scripts/mirror-assets.mjs` (recursive sprite-atlas + sound downloader
  with dry-run/manifest/idempotency) WITHOUT running it; the plan-building step is a
  pure exported function.
- Files: `scripts/mirror-assets.mjs`, `test/asset-mirror-plan.test.js`, one `.gitignore`
  line. No src/ runtime code.
- Done-check: `npm test` green; plan tests cover baseSprite overrides, `sprite:` sound
  skip, dedupe, full unit coverage — all networkless. Network execution is explicitly
  Claude's lane afterward (which also demos the review/handback half of the loop).

Avoid as demo: 011 (applies Charles's authored lore VERBATIM — copy-sensitivity makes a
poor first impression if fumbled) and 015 (docs-only, no test signal).
