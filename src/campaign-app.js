import './campaign.scss';

import { gameConfig } from 'config/client.js';
import popup from 'components/popup.js';
import GameSettingsModal from 'components/Modal/GameSettings.js';
import { indexCampaign, availableMissionIds, validateLoadout, rewardsFor } from 'server/campaign/logic.js';
import { buildAutoLoadout, buildRandomSquad } from 'tactics/campaignClientLogic.js';
import unitContent from 'tactics/unitContent.js';
import attachUnitInfoButton from 'tactics/unitInfoButton.js';

var campaign;        // { missionsById:Map, cleared:Map, units:Map }
var currentMission;
var game;
var settings;
var progress;
var pointer;
var readySpecial;
var gameEnded;
var isScrimmage;     // true while a scrimmage battle is in progress; page reload (backToMap) resets it

const PLAYER_TEAM_ID = 1;  // bot is slot 0, player slot 1 (shared by campaign missions and scrimmages)

var buttons = {
  home: () => {
    location.href = '/';
  },
  settings: () => {
    settings.show();
  },
  swapbar: function () {
    var $active = $('#game > .buttons.active');
    var $next = $active.next('.buttons');

    if (!$next.length)
      $next = $('#game > .buttons').first();

    $active.removeClass('active');
    $next.addClass('active');
  },
  movebar: function ($button) {
    $('#app').toggleClass('left right');
    $button.toggleClass('fa-rotate-270 fa-rotate-90');
  },
  rotate: function ($button) {
    game.rotateBoard(90);

    updateRotateButton();
  },
  undo: function () {
    game.undo();
  },
  select: function ($button) {
    let mode = $button.val();

    if (mode == 'turn' && $button.hasClass('ready')) {
      $('BUTTON[name=select][value=turn]').removeClass('ready');
      return game.zoomToTurnOptions();
    }

    game.selectMode = mode;
  },
  pass: function () {
    game.pass();
  },
  surrender: function () {
    let resetPopup = popup({
      message: 'Restart the mission, or return to the campaign map?',
      buttons: [
        {
          label: 'Restart',
          onClick: () => {
            let momentPopup = popup({
              message: 'One moment...',
              buttons: [],
            });

            game.restart().then(() => {
              gameEnded = false;
              momentPopup.close();
              $('BUTTON[name=surrender]').removeClass('ready');

              game.play(0);
            });
          },
        },
        {
          label: 'Back to map',
          onClick: () => backToMap(),
        },
        {
          label: 'Keep playing',
        },
      ],
    });
  }
};

/*
 * Battle hotkeys: A cycles the phase ring (move > attack > turn > end turn),
 * Space confirms (executes a painted attack target, or the armed end turn).
 * End turn is a virtual phase: A arms the pass button, Space fires it.
 */
let passArmed = false;
function disarmPass() {
  if (!passArmed) return;
  passArmed = false;
  $('BUTTON[name=pass]').removeClass('ready');
}

$(document).on('keydown', event => {
  if (!game || gameEnded || !game.isMyTurn) return;
  if ($(event.target).is('INPUT, TEXTAREA, SELECT')) return;
  if (document.querySelector('.popup')) return;

  // aAll units auto-transition 'attack' into a 'target*' mode; treat those as
  // the attack phase so the A-ring still advances to turn / end turn.
  const normalizeMode = mode =>
    typeof mode === 'string' && mode.startsWith('target') ? 'attack' : mode;

  const key = event.key;
  if (key === ' ') {
    event.preventDefault();
    if (passArmed) {
      disarmPass();
      game.pass();
      return;
    }
    // Confirm a painted attack: the chosen tile, or (aAll) the unit's own tile.
    const target = game.board.target
      ?? (game.selected && game.selected.assignment);
    if (target && typeof target.action === 'string' && target.action.startsWith('target'))
      game.board.onTargetSelect(target);
  } else if (key === 'a' || key === 'A') {
    if (!game.selected) return;
    event.preventDefault();
    if (passArmed) {
      disarmPass();
      game.selectMode = 'move';
      return;
    }
    const phases = [
      [ 'move', game.canSelectMove() ],
      [ 'attack', game.canSelectAttack() ],
      [ 'turn', game.canSelectTurn() ],
    ].filter(([ , can ]) => can).map(([ mode ]) => mode);
    const current = phases.indexOf(normalizeMode(game.selectMode));
    if (current >= 0 && current === phases.length - 1) {
      passArmed = true;
      $('BUTTON[name=pass]').addClass('ready');
    } else
      game.selectMode = phases[current + 1] ?? phases[0] ?? 'move';
  }
});

/*
 * jQuery 1.12 does not recognize async functions as functions ($.isFunction
 * fails on them), so $(asyncFn) is silently treated as a selector and never
 * runs. Register a sync ready callback that invokes the async init instead.
 */
$(() => {
  init().catch(error => popup(`Failed to load the campaign: ${error.message ?? error}`));
});

async function init() {
  // Unlike faceoff, the map screen comes first — keep the progress modal
  // hidden until a mission launch starts loading resources.
  progress = new Tactics.Progress({ autoShow: false });

  if ('ontouchstart' in window) {
    $('body').addClass(pointer = 'touch');
  }
  else {
    $('body').addClass(pointer = 'mouse');
  }

  $('BODY')
    /*
     * Under these conditions a special attack can be triggered:
     *   1) The unit is enraged and selected in attack mode. (selector)
     *   2) The attack button is pressed for 2 seconds and released.
     */
    .on('mousedown touchstart', '#app BUTTON:enabled[name=select][value=attack].ready', event => {
      // Ignore mouse events on touch devices
      if (pointer === 'touch' && event.type === 'mousedown')
        return;
      // Ignore repeated mousedown/touchstart before mouseup/touchend
      if (readySpecial)
        return;
      readySpecial = game.readySpecial();

      let button = event.target;
      let eventType = event.type === 'touchstart' ? 'touchend' : 'mouseup';

      $(document).one(eventType, event => {
        if (event.target === button)
          readySpecial.release();
        else
          readySpecial.cancel();

        readySpecial = null;
      });
    })
    .on('mouseover','#app BUTTON:enabled', event => {
      var $button = $(event.target);

      // Ignore disabled buttons
      if (window.getComputedStyle(event.target).cursor !== 'pointer')
        return;

      Tactics.playSound('focus');
    })
    .on('click','#app BUTTON:enabled', event => {
      var $button = $(event.target);
      var handler = $button.data('handler') || buttons[$button.attr('name')];

      // Ignore disabled buttons
      if (window.getComputedStyle(event.target).cursor !== 'pointer')
        return;

      // Buttons without a mapped handler (e.g. the unit-info button, which
      // manages its own listener) must not crash the shared click handler.
      if (!handler) return;

      handler($button);

      Tactics.playSound('select');
    });

  const authClient = Tactics.authClient;
  const CONNECT_TIMEOUT_MS = 8000;
  const connected = await Promise.race([
    authClient.whenReady.then(() => true),
    new Promise(resolve => setTimeout(() => resolve(false), CONNECT_TIMEOUT_MS)),
  ]);
  if (!connected)
    return void renderConnectionError();

  await authClient.requireAuth();

  try {
    await refreshCampaign();
  } catch (error) {
    return void popup(`Failed to load the campaign: ${error.message ?? error}`);
  }
  renderMap();
  bindBriefing();
  bindScrimmage();
}

function renderConnectionError() {
  const $error = $('<div>')
    .addClass('connection-error')
    .append($('<p>').text("Can't reach the game server. It may be offline (is Docker running?)."))
    .append($('<button>')
      .attr('type', 'button')
      .text('Retry')
      .on('click', () => location.reload()));

  $('#campaign-map').empty().append($error);
}

$(window).on('resize', () => {
  if (game) game.resize();
});

async function refreshCampaign() {
  const data = await Tactics.gameClient.getCampaign();
  campaign = {
    missionsById: indexCampaign(data.missions),
    cleared: new Map(data.cleared),
    units: new Map(data.units),
    devMode: data.devMode === true,
  };
}

function renderMap() {
  const clearedIds = new Set(campaign.cleared.keys());
  const available = availableMissionIds(campaign.missionsById, clearedIds);
  const $map = $('#campaign-map').empty();

  for (const mission of campaign.missionsById.values()) {
    const state = clearedIds.has(mission.id) ? 'cleared'
      : available.has(mission.id) ? 'available' : 'locked';

    $('<button>')
      .attr('type', 'button')
      .addClass(`node ${state} ${mission.type}`)
      .css({ left:mission.map.x, top:mission.map.y })
      .text(clearedIds.has(mission.id) ? '✓ ' + mission.title : mission.title)
      .on('click', () => {
        // Dev bypass: locked missions are playable out of order in development.
        if (state === 'locked' && !campaign.devMode)
          return void popup(`Clear ${(mission.requires ?? []).join(' or ')} first.`);
        showBriefing(mission);
      })
      .appendTo($map);
  }
}

function bindBriefing() {
  $('#campaign-briefing BUTTON[name=fight]').on('click', () => {
    if (!currentMission) return;

    const playerUnits = currentMission.loadout.mode === 'scripted'
      ? currentMission.loadout.units.map(u => ({ ...u }))
      : buildAutoLoadout(currentMission, campaign.units);

    launchMission(playerUnits).catch(error => {
      // Restore a usable map view if the launch fails part-way.
      progress.hide();
      $('#campaign').removeClass('hide');
      popup(`Failed to launch the mission: ${error.message ?? error}`);
    });
  });
  $('#campaign-briefing BUTTON[name=squad]').on('click', () => {
    if (!currentMission) return;

    buildSquad().catch(error => {
      // Restore a usable map view if this fails part-way, mirroring the
      // Fight button's recovery path below.
      progress.hide();
      $('#campaign').removeClass('hide');
      popup(`Failed to launch the mission: ${error.message ?? error}`);
    });
  });
  $('#campaign-briefing BUTTON[name=back]').on('click', () => {
    currentMission = null;
    $('#campaign-briefing').hide();
  });
}

function bindScrimmage() {
  $('#campaign-scrimmage-entry BUTTON[name=scrimmage]').on('click', () => {
    if (![ ...campaign.units.values() ].some(count => count > 0))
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
      // the campaign Fight/Build squad recovery paths above.
      progress.hide();
      $('#campaign').removeClass('hide');
      popup(`Failed to launch the scrimmage: ${error.message ?? error}`);
    });
  });
}

function showBriefing(mission) {
  currentMission = mission;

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

  const rewards = rewardsFor(mission, !campaign.cleared.has(mission.id));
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
async function buildSquad() {
  const loadout = currentMission.loadout;
  const seedUnits = buildAutoLoadout(currentMission, campaign.units);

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
    validateLoadout(currentMission, units, campaign.units);
  } catch (error) {
    return void popup(error.message);   // missing required unit / not enough owned copies / too many
  }

  return launchMission(units);
}

const SCRIM_SLOTS = 10;

/*
 * Anytime bot scrimmage from the player's unlocked pool. Reuses the same
 * SetBuilder flow as buildSquad(), validated against a synthetic free-mode
 * mission so the shared validateLoadout() logic (required/free/owned-count
 * checks) applies unchanged. Purely local — never touches campaign progress.
 */
async function buildScrimmage() {
  // Player squad: free pick from owned units (same rules as free missions),
  // seeded with a suggested full squad so the player edits from a start.
  // No extraGrants: scrimmages only ever use units the player owns.
  const suggested = buildAutoLoadout(
    { loadout: { required: [], freeSlots: SCRIM_SLOTS } },
    campaign.units,
  );
  const setBuilder = await Tactics.editSet({ gameType:'campaign', set:{ units:suggested } });
  if (setBuilder.isCancelled)
    return;   // user cancelled the builder - stay on the scrimmage panel

  const units = setBuilder.set?.units ?? [];
  if (units.length === 0)
    return;   // nothing built

  const scrimMission = { loadout:{ mode:'free', freeSlots:SCRIM_SLOTS } };
  try {
    validateLoadout(scrimMission, units, campaign.units);
  } catch (error) {
    return void popup(error.message);
  }

  const difficulty = $('INPUT[name=scrim-difficulty]:checked').val();
  const enemyMode = $('INPUT[name=scrim-enemy]:checked').val();
  const enemyUnits = enemyMode === 'mirror'
    ? units.map(u => ({ ...u }))
    : buildRandomSquad(units.length, campaign.units);

  return launchScrimmage(units, enemyUnits, difficulty);
}

async function launchScrimmage(playerUnits, enemyUnits, difficulty) {
  isScrimmage = true;

  const unitTypes = [ ...new Set([
    ...playerUnits.map(u => u.type),
    ...enemyUnits.map(u => u.type),
  ]) ];

  $('#campaign').addClass('hide');

  await loadResources(unitTypes);

  game = await Tactics.createLocalGame({
    // Same fixed-sides rule as launchMission; see the comment there.
    randomFirstTurn: false,
    teams: [
      {
        name: 'Sparring partner',
        bot: difficulty,
        set: { units:enemyUnits },
      },
      {
        name: null,
        bot: false,
        set: { units:playerUnits },
      },
    ],
  });
  settings = new GameSettingsModal(
    { game, gameType:{ name:'Scrimmage' } },
    {
      autoShow: false,
      hideOnCancel: true,
    },
  );

  // Same default-speed rule as campaign missions.
  if (gameConfig.gameSpeed === 'auto')
    game.speed = 2;

  await startGame(playerUnits);
}

async function launchMission(playerUnits) {
  // Campaign missions are never scrimmages. Reset explicitly rather than
  // trusting that a page reload happened since the last scrimmage — the
  // "Good practice" defeat text appearing on a mission win suggests a
  // no-reload path exists between the two flows.
  isScrimmage = false;

  try {
    validateLoadout(currentMission, playerUnits, campaign.units);
  } catch (error) {
    return void popup(error.message);
  }

  const unitTypes = [ ...new Set([
    ...playerUnits.map(u => u.type),
    ...currentMission.enemy.units.map(u => u.type),
  ]) ];

  $('#campaign').addClass('hide');

  await loadResources(unitTypes);

  game = await Tactics.createLocalGame({
    // randomFirstTurn ROTATES the team array (GameState.js), swapping sides in
    // half of all launches. Mission data and PLAYER_TEAM_ID assume fixed sides:
    // enemy is team 0 (moves first), player is team 1. Never randomize this.
    randomFirstTurn: false,
    teams: [
      {
        name: currentMission.enemy.name,
        bot: currentMission.enemy.ai.difficulty,
        set: { units:currentMission.enemy.units },
      },
      {
        name: null,
        bot: false,
        set: { units:playerUnits },
      },
    ],
  });
  settings = new GameSettingsModal(
    { game, gameType:{ name:'Campaign' } },
    {
      autoShow: false,
      hideOnCancel: true,
    },
  );

  // Campaign battles default to double speed; an explicit user choice
  // (gameConfig.gameSpeed !== 'auto') wins.
  if (gameConfig.gameSpeed === 'auto')
    game.speed = 2;

  await startGame(playerUnits);
}

async function onGameEnd(playerUnits) {
  // DEV DIAGNOSTIC (devMode only): capture exactly what the win-check sees.
  // Embedded in the defeat popups (NOT window.alert — Chrome silently
  // suppresses repeat alerts, which already ate two captures).
  // Remove once the Defeat-on-win bug is resolved.
  let diag = '';
  if (campaign?.devMode) {
    const state = game.state;
    const lastAction = state.currentTurn?.actions?.last;
    const survivors = state.teams.map(t =>
      `${t.id}:${t.name ?? 'player'}=${t.units.filter(u => (u.mHealth ?? 0) > -u.health).length}`
    ).join(' ');
    diag =
      `DIAG end: winnerId=${JSON.stringify(state.winnerId)} expected=${PLAYER_TEAM_ID} ` +
      `lastAction=${lastAction?.type ?? 'none'} lastWinnerId=${JSON.stringify(lastAction?.winnerId)} ` +
      `notice=${JSON.stringify(game.notice)} survivors[${survivors}] scrim=${!!isScrimmage}`;
    console.error(diag);
  }

  // Scrimmages never touch campaign progress: no completeCampaignMission
  // call on this path, ever. Branch out before any completion logic below.
  if (isScrimmage) {
    const won = game.state.winnerId === PLAYER_TEAM_ID;
    return void popup({
      message: (won ? 'Victory! (Scrimmages grant no rewards.)' : 'Defeat. Good practice.')
        + (diag ? `  [${diag}]` : ''),
      buttons: [ { label:'Back to map', onClick:backToMap } ],
    });
  }

  if (game.state.winnerId !== PLAYER_TEAM_ID)
    return void popup({
      message: 'Defeat.' + (diag ? `  [${diag}]` : ''),
      buttons: [ { label:'Back to map', onClick:backToMap } ],
    });

  try {
    const result = await Tactics.gameClient.completeCampaignMission(
      currentMission.id,
      playerUnits.map(u => ({ type:u.type })),
    );
    const grantText = result.granted.length
      ? 'Unlocked: ' + result.granted.map(g => `${g.unit} ×${g.count}`).join(', ')
      : 'No new rewards.';

    popup({
      message: `Victory!  ${grantText}`,
      buttons: [ { label:'Back to map', onClick:backToMap } ],
    });
  } catch (error) {
    popup({
      message: `Victory, but the result could not be saved: ${error.message ?? error}`,
      buttons: [ { label:'Back to map', onClick:backToMap } ],
    });
  }
}

function backToMap() {
  // MVP: a reload re-fetches campaign state and tears down the game cleanly.
  location.reload();
}

async function loadResources(unitTypes) {
  progress.show();
  progress.message = 'Loading game...';

  return new Promise((resolve, reject) => {
    progress
      .on('complete', () => {
        let core = Tactics.getSprite('core');

        $('BUTTON[name=select][value=move]')
          .css({ backgroundImage:`url('${core.getImage('move').src}')` });
        $('BUTTON[name=select][value=attack]')
          .css({ backgroundImage:`url('${core.getImage('attack').src}')` });
        $('BUTTON[name=select][value=turn]')
          .css({ backgroundImage:`url('${core.getImage('turn').src}')` });
        $('BUTTON[name=pass]')
          .css({ backgroundImage:`url('${core.getImage('pass').src}')` });
        $('BUTTON[name=surrender]')
          .css({ backgroundImage:`url('${core.getImage('surrender').src}')` });

        let tapHandler = () => {
          progress.disableButtonMode(tapHandler);
          progress.message = 'One moment...';
          resolve();
        };
        progress.enableButtonMode(tapHandler);

        let action = pointer === 'mouse' ? 'Click' : 'Tap';
        progress.message = `${action} here to play!`;
      })
      .show();

    return Tactics.load(unitTypes, (percent, label) => {
      progress.message = label;
      progress.percent = percent;
    }).catch(error => {
      progress.message = 'Loading failed!';
      reject(error);
    });
  });
}

function updateRotateButton() {
  const board = game.board;
  const myColorId = gameConfig.myColorId;
  const myTeam = game.teams.find(t => t.colorId === myColorId);
  const degree = board.getDegree('N', board.rotation);
  const position = board.getRotation(myTeam.position, degree);

  $('#game BUTTON[name=rotate]')
    .toggleClass('fa-rotate-90', position === 'S')
    .toggleClass('fa-rotate-180', position === 'W')
    .toggleClass('fa-rotate-270', position === 'N');
}

async function startGame(playerUnits) {
  // Reset per-battle so a second game in the same page load still registers
  // its game-over (backToMap reloads, but be robust regardless).
  gameEnded = false;

  let $card = $(game.card.canvas)
    .attr('id', 'card')
    .on('transitionend', event => {
      // An invisible overlapping card should not intercept the pointer.
      let opacity = $card.css('opacity');
      let pointerEvents = opacity === '0' ? 'none' : '';

      $card.css({ pointerEvents:pointerEvents });
    })
    .appendTo('#field');

  $(game.canvas)
    .attr('id', 'board')
    .appendTo('#field');

  attachUnitInfoButton(game, document.getElementById('field'));

  $(window).trigger('resize');

  game
    .on('state-change', event => {
      disarmPass();
      $('BUTTON[name=pass]').prop('disabled', !game.isMyTurn);
      toggleUndoButton();
    })
    .on('selectMode-change', event => {
      disarmPass();
      const panzoom     = game.panzoom;
      const old_mode    = event.ovalue;
      const new_mode    = event.nvalue;
      const can_move    = game.canSelectMove();
      const can_attack  = game.canSelectAttack();
      const can_turn    = game.canSelectTurn();
      const can_special = game.canSelectSpecial();

      $('BUTTON[name=select]').removeClass('selected');
      $('BUTTON[name=select][value='+new_mode+']').addClass('selected');

      if (new_mode?.startsWith('target'))
        $('BUTTON[name=select][value=attack]').addClass('selected targeting');
      else if (old_mode?.startsWith('target'))
        $('BUTTON[name=select][value=attack]').removeClass('targeting');

      if (!$('#game-play').hasClass('active')) {
        $('.buttons').removeClass('active');
        $('#game-play').addClass('active');
      }

      $('BUTTON[name=select][value=move]').prop('disabled', !can_move);
      $('BUTTON[name=select][value=attack]').prop('disabled', !can_attack);
      $('BUTTON[name=select][value=turn]').prop('disabled', !can_turn);

      if (new_mode === 'attack' && can_special)
        $('BUTTON[name=select][value=attack]').addClass('ready');
      else
        $('BUTTON[name=select][value=attack]').removeClass('ready');

      if (new_mode === 'turn' && panzoom.canZoom() && game.selected && !game.viewed)
        $('BUTTON[name=select][value=turn]').addClass('ready');
      else
        $('BUTTON[name=select][value=turn]').removeClass('ready');

      if (new_mode === 'ready')
        $('BUTTON[name=pass]').addClass('ready');
      else
        $('BUTTON[name=pass]').removeClass('ready');
    })
    .on('card-change', event => {
      if (event.nvalue && event.ovalue === null)
        $card.addClass('show');
      else if (event.nvalue === null)
        $card.removeClass('show');
    })
    .on('lock-change', event => {
      if (event.nvalue === 'gameover') {
        $('#app').addClass('gameover');
        $('BUTTON[name=surrender]').addClass('ready');

        if (!gameEnded) {
          gameEnded = true;
          onGameEnd(playerUnits);
        }
      }
      else {
        $('#app').removeClass('gameover');
        $('BUTTON[name=surrender]').removeClass('ready');
      }

      if (event.nvalue)
        $('#app').addClass('locked');
      else
        $('#app').removeClass('locked');
    });

  await game.start();

  updateRotateButton();
  progress.hide();
  $('#app').addClass('show');

  game.play(0);
}

function toggleUndoButton() {
  const canUndo = game.canUndo();
  $('BUTTON[name=undo]').prop('disabled', !canUndo);
}
