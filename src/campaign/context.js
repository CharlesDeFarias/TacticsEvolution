/*
 * Shared mutable state for the campaign page (M1 refactor of campaign-app.js).
 * One plain object, imported by every campaign module; the entry point owns
 * initialization order. Keep this file free of logic.
 */
export const PLAYER_TEAM_ID = 1;  // bot is team 0 and moves first; player is team 1
export const SCRIM_SLOTS = 10;

export default {
  campaign: null,       // { missionsById:Map, cleared:Map, units:Map, devMode }
  currentMission: null,
  game: null,
  settings: null,       // GameSettingsModal
  progress: null,       // Tactics.Progress
  pointer: null,        // 'mouse' | 'touch'
  gameEnded: false,
  isScrimmage: false,   // true while a scrimmage battle is in progress
};
