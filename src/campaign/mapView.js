/*
 * Campaign map screen: mission node rendering with cleared/available/locked
 * states and the dev bypass for locked nodes.
 */
import popup from 'components/popup.js';
import { availableMissionIds } from 'server/campaign/logic.js';
import ctx from './context.js';
import { showBriefing } from './briefingView.js';

export function renderMap() {
  const clearedIds = new Set(ctx.campaign.cleared.keys());
  const available = availableMissionIds(ctx.campaign.missionsById, clearedIds);
  const $map = $('#campaign-map').empty();

  for (const mission of ctx.campaign.missionsById.values()) {
    const state = clearedIds.has(mission.id) ? 'cleared'
      : available.has(mission.id) ? 'available' : 'locked';

    $('<button>')
      .attr('type', 'button')
      .addClass(`node ${state} ${mission.type}`)
      .css({ left:mission.map.x, top:mission.map.y })
      .text(clearedIds.has(mission.id) ? '✓ ' + mission.title : mission.title)
      .on('click', () => {
        // Dev bypass: locked missions are playable out of order in development.
        if (state === 'locked' && !ctx.campaign.devMode)
          return void popup(`Clear ${(mission.requires ?? []).join(' or ')} first.`);
        showBriefing(mission);
      })
      .appendTo($map);
  }
}
