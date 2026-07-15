# Roadmap — from Fable's deep review, 2026-07-11

Source: 12-question alignment interview with Charles + full project state. This is the
steering document; SESSION-LOG records what actually happened.

## Charles's goals (his words, distilled)
- **Ambition:** get it to where it could conceivably be an *official TAO game* that might
  even profit; failing that, a public career/portfolio piece. Then reuse the foundation in
  other projects — omnigame (still fuzzy, don't over-plan for it) and possibly a
  **reskinned standalone**.
- **Lore:** coming SOON and it's core to his vision — will be very different from the
  archetype placeholders. Wants a dedicated lore/world session.
- **Campaign scale:** FULL ROSTER eventually — every unit gets its intro/showcase mission.
- **His fun (protect this):** designing systems/missions, watching the build pipeline
  work, and the career story. Optimize for design sessions, delegate the grinding.
- **AI:** easy/normal/hard fine for now; personalities matter and must be WELL-made when
  they come.
- **Multiplayer:** someday, no rush; keep the server-authoritative path alive in design.
- **Assets:** plan replacement of TAO art/sounds (roadmap item, not urgent). Becomes
  load-bearing before any public release; profit on TAO IP would additionally need
  rights-holder contact.
- **Workflow:** 2 lanes (Claude + one Codex task), bursty/unpredictable session sizes →
  small tasks, master always playable, docs that make any session size productive.
- **Stuck-turns bug:** "kills the session" when it hits → instrument first, fix when a
  capture exists (can't fix without repro).

## Next 4 tasks (lanes + simultaneity)

1. **Codex 001 — extract campaign client logic** (`docs/codex-tasks/001`). QUEUED.
   Lane: Codex. Parallel-safe with #2 (no file overlap). Blocks #3 (both touch
   campaign-app.js) — merge 001 before starting #3.
2. **Lore & world foundation session.** Lane: Claude + Charles (design, docs/content
   only). Output: world-bible doc, rewritten unitContent lore, chapter framing +
   chapter-2 skeleton. Parallel-safe with #1.
3. **Unlocked-only squad builder + per-mission unlocked-only rosters** (Charles's #1).
   Lane: Claude (needs SetBuilder/UnitPicker integration + browser verify; prior attempt
   crash history in DECISIONS.md). Builds on 001's extracted module. Fold in: freeze-bug
   instrumentation (an on-demand battle-state dump Charles can trigger when the
   stuck-turns bug hits). Starts after 001 merges.
4. **Chapter 2 — wards + advanced tactics.** Design: Charles + Claude (his favorite
   part). Execution: mission data + ward teaching content are pure data+tests →
   **Codex-executable** (queue as codex-tasks 002/003) in parallel with #3.

## Standing sequence
Codex grinds a queued task ⟷ Charles+Claude design the next thing ⟷ Claude lands the
integration work Codex can't verify. Keep exactly one Codex task in flight; never two
tasks touching the same file.

## Longer horizon (order roughly)
- Chapter 3+ toward full roster (gold units; golems, DragonTyrant, ...)
- Bot personalities (well-made — design doc first) + real bosses with gimmicks
- Custom win conditions, terrain variety (spec'd in 2026-07-09 design doc phases)
- Asset replacement pipeline (prerequisite to public release)
- Server-authoritative multiplayer (prerequisite to hosting real players)
- Reskin/standalone evaluation + omnigame integration (when omnigame solidifies)
