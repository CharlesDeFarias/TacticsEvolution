/*
 * Squad building flows: the real SetBuilder for semi/free missions, and the
 * anytime scrimmage panel.
 */
import popup from 'components/popup.js';
import { validateLoadout } from 'server/campaign/logic.js';
import { buildAutoLoadout, buildRandomSquad } from 'tactics/campaignClientLogic.js';
import ctx, { SCRIM_SLOTS } from './context.js';
import { launchMission, launchScrimmage } from './battle.js';

/*
 * Opens the real squad builder for semi/free missions, seeded with the
 * SUGGESTED team (mission-required hero + owned units, the same squad the
 * Fight button quick-starts with) so the player edits from a sensible start.
 * The builder's Reset button restores this suggestion.
 *
 * The 'campaign' game type keeps availability tied to units the player owns
 * (included:0 + one boot-valid Knight); the mission's featured hero, which
 * the player does not own yet, is threaded through as extraGrants so the
 * picker and the save path both treat it as available.
 */
export async function buildSquad() {
  const loadout = ctx.currentMission.loadout;
  const seedUnits = buildAutoLoadout(ctx.currentMission, ctx.campaign.units);

  const extraGrants = new Map();
  for (const u of (loadout.required ?? []))
    extraGrants.set(u.type, (extraGrants.get(u.type) ?? 0) + 1);

  const setBuilder = await Tactics.editSet({
    gameType: 'campaign',
    set: { units:seedUnits },
    extraGrants,
  });

  /*
   * editSet()'s promise always RESOLVES, whether the builder was saved or
   * cancelled - SetBuilder/Modal.hide() (called by both _emitSave/_emitDelete
   * and the cancel path) resolves the same whenHidden promise; there is no
   * reject path to distinguish them.  The reliable signal is isCancelled:
   * Modal.show() resets it to false on every open, and only the X-button /
   * overlay-click cancel path (Modal._emitCancel) sets it back to true again.
   * Save paths call hide() directly without touching it.
   *
   * A plain `units.length === 0` check (which is enough for free-mode, whose
   * seed is already empty) is NOT enough for semi-mode: cancelling there
   * resets the board back to the seeded required units, a non-empty loadout
   * that's indistinguishable by content alone from deliberately saving with
   * no additions.  So check isCancelled first.
   */
  if (setBuilder.isCancelled)
    return;   // user cancelled the builder - stay on the briefing

  const units = setBuilder.set?.units ?? [];
  if (units.length === 0)
    return;   // nothing built (e.g. an empty free-mode set saved as-is)

  try {
    validateLoadout(ctx.currentMission, units, ctx.campaign.units);
  } catch (error) {
    return void popup(error.message);   // missing required unit / not enough owned copies / too many
  }

  return launchMission(units);
}

/*
 * Anytime bot scrimmage from the player's unlocked pool. Reuses the same
 * SetBuilder flow as buildSquad(), validated against a synthetic free-mode
 * mission so the shared validateLoadout() logic (required/free/owned-count
 * checks) applies unchanged. Purely local — never touches campaign progress.
 */
export async function buildScrimmage() {
  // Player squad: free pick from owned units (same rules as free missions),
  // seeded with a suggested full squad so the player edits from a start.
  // No extraGrants: scrimmages only ever use units the player owns.
  const suggested = buildAutoLoadout(
    { loadout: { required: [], freeSlots: SCRIM_SLOTS } },
    ctx.campaign.units,
  );
  const setBuilder = await Tactics.editSet({ gameType:'campaign', set:{ units:suggested } });
  if (setBuilder.isCancelled)
    return;   // user cancelled the builder - stay on the scrimmage panel

  const units = setBuilder.set?.units ?? [];
  if (units.length === 0)
    return;   // nothing built

  const scrimMission = { loadout:{ mode:'free', freeSlots:SCRIM_SLOTS } };
  try {
    validateLoadout(scrimMission, units, ctx.campaign.units);
  } catch (error) {
    return void popup(error.message);
  }

  const difficulty = $('INPUT[name=scrim-difficulty]:checked').val();
  const enemyMode = $('INPUT[name=scrim-enemy]:checked').val();
  const enemyUnits = enemyMode === 'mirror'
    ? units.map(u => ({ ...u }))
    : buildRandomSquad(units.length, ctx.campaign.units);

  return launchScrimmage(units, enemyUnits, difficulty);
}

export function bindScrimmage() {
  $('#campaign-scrimmage-entry BUTTON[name=scrimmage]').on('click', () => {
    if (![ ...ctx.campaign.units.values() ].some(count => count > 0))
      return void popup('Clear Basic training first to unlock scrimmages.');
    $('#campaign-briefing').hide();
    $('#campaign-scrimmage').show();
  });
  $('#campaign-scrimmage BUTTON[name=scrim-back]').on('click', () => {
    $('#campaign-scrimmage').hide();
  });
  $('#campaign-scrimmage BUTTON[name=scrim-fight]').on('click', () => {
    buildScrimmage().catch(error => {
      // Restore a usable map view if the launch fails part-way, mirroring
      // the campaign Fight/Build squad recovery paths.
      ctx.progress.hide();
      $('#campaign').removeClass('hide');
      popup(`Failed to launch the scrimmage: ${error.message ?? error}`);
    });
  });
}
