/*
 * Mission briefing panel: rendering + the Fight / Build squad / Back buttons.
 */
import popup from 'components/popup.js';
import { rewardsFor } from 'server/campaign/logic.js';
import { buildAutoLoadout } from 'tactics/campaignClientLogic.js';
import unitContent from 'tactics/unitContent.js';
import ctx from './context.js';
import { launchMission } from './battle.js';
import { buildSquad } from './squadFlow.js';

export function showBriefing(mission) {
  ctx.currentMission = mission;

  const enemy = mission.enemy;
  const enemyUnits = enemy.units.map(u => u.type).join(', ');
  $('#briefing-title').text(mission.title);
  $('#briefing-enemy').text(`Enemy: ${enemy.name} (${enemy.ai.difficulty}) with ${enemyUnits}`);

  const loadout = mission.loadout;
  if (loadout.mode === 'scripted')
    $('#briefing-loadout').text(`Your team (fixed): ${loadout.units.map(u => u.type).join(', ')}`);
  else {
    const required = (loadout.required ?? []).map(u => u.type).join(', ');
    $('#briefing-loadout').text(required
      ? `You are handed: ${required}. Add up to ${loadout.freeSlots} of your own (auto-picked for now).`
      : `Bring up to ${loadout.freeSlots} of your units (auto-picked for now).`
    );
  }

  const rewards = rewardsFor(mission, !ctx.campaign.cleared.has(mission.id));
  $('#briefing-reward').text(rewards.length
    ? 'Reward: ' + rewards.map(r => `${r.unit} ×${r.count}`).join(', ')
    : 'Reward: none remaining');

  $('#campaign-briefing BUTTON[name=squad]').toggle(loadout.mode !== 'scripted');

  const $chars = $('#briefing-characters').empty();
  if (mission.intro) {
    $chars.append(renderCharacterSection(mission.intro));
    // Basic training introduces both starting units.
    if (mission.id === 'c1-m1')
      $chars.append(renderCharacterSection('Scout'));
  }

  $('#campaign-briefing').show();
}

function renderCharacterSection(type) {
  const content = unitContent.get(type);
  if (!content) return $();   // unknown type: omit silently, never block a mission

  const esc = s => $('<i>').text(s).html();
  return $(`
    <DIV class="character">
      <H3>${esc(type)}</H3>
      <DIV class="archetype">${esc(content.archetype)}</DIV>
      <P class="lore">${esc(content.lore)}</P>
      <DIV class="label">How it works</DIV>
      <P>${esc(content.mechanics)}</P>
      <DIV class="label">Tips</DIV>
      <UL>${content.tips.map(t => `<LI>${esc(t)}</LI>`).join('')}</UL>
      <DIV class="label">Watch out for</DIV>
      <UL>${content.counters.map(c => `<LI>${esc(c)}</LI>`).join('')}</UL>
    </DIV>
  `);
}

export function bindBriefing() {
  $('#campaign-briefing BUTTON[name=fight]').on('click', () => {
    if (!ctx.currentMission) return;

    const playerUnits = ctx.currentMission.loadout.mode === 'scripted'
      ? ctx.currentMission.loadout.units.map(u => ({ ...u }))
      : buildAutoLoadout(ctx.currentMission, ctx.campaign.units);

    launchMission(playerUnits).catch(error => {
      // Restore a usable map view if the launch fails part-way.
      ctx.progress.hide();
      $('#campaign').removeClass('hide');
      popup(`Failed to launch the mission: ${error.message ?? error}`);
    });
  });
  $('#campaign-briefing BUTTON[name=squad]').on('click', () => {
    if (!ctx.currentMission) return;

    buildSquad().catch(error => {
      // Restore a usable map view if this fails part-way, mirroring the
      // Fight button's recovery path.
      ctx.progress.hide();
      $('#campaign').removeClass('hide');
      popup(`Failed to launch the mission: ${error.message ?? error}`);
    });
  });
  $('#campaign-briefing BUTTON[name=back]').on('click', () => {
    ctx.currentMission = null;
    $('#campaign-briefing').hide();
  });
}
