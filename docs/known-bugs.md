# Known bugs (open, with repro notes)

## Stuck turn / frozen board after passing turns
- **Status:** open, deferred until repro is reliable. Claude's lane (engine/turn logic).
- **Repro (2026-07-16, Charles):** Mission c1-m4 "Hold still" (Enchantress). Passed/skipped
  own turn multiple times in a row to lure the enemy closer. At some point the banner said
  something like "go to champion", after which no moves or attacks were possible and the
  enemy never progressed. Full freeze, no recovery.
- **Related earlier report:** enemy turns sometimes seem to skip for no reason.
- **Notes:** NOT caused by Codex working in parallel — Codex edits a separate clone
  (`code\tactics-codex`) and webpack watch is dead on the bind mount, so the running
  container's bundle only changes on `docker compose restart app`. Whatever froze was
  already in the running build.
- **Investigation leads:** repeated endTurn actions and bot turn scheduling; what notice
  renders "champion" text (search notice strings); whether the freeze is client-side
  (render lock) or server-side (state machine) — next occurrence, capture
  `game.state.currentTurnId`, `game.state.actions`, and any console errors before reload.

## Fire in the Ranks shows "Defeat. Good practice." on a win
- **Status:** open; "Good practice" wording = the SCRIMMAGE branch of onGameEnd, so
  isScrimmage leaked or winnerId mismatched. `launchMission` now resets `isScrimmage`;
  awaiting the popup-embedded `[DIAG ...]` line from the next replay to confirm.
- **Update 2026-07-16:** campaign progress itself is saving correctly now (clears
  register, unlocks grant). The bug is the popup verdict, not persistence.
