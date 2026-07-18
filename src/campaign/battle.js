/*
 * Battle runner: resource loading, game creation (missions AND scrimmages via
 * one launcher), in-game wiring, hotkeys, game-over handling.
 */
import { gameConfig } from 'config/client.js';
import popup from 'components/popup.js';
import GameSettingsModal from 'components/Modal/GameSettings.js';
import { validateLoadout } from 'server/campaign/logic.js';
import attachUnitInfoButton from 'tactics/unitInfoButton.js';
import ctx, { PLAYER_TEAM_ID } from './context.js';

/*
 * The in-game toolbar's named button handlers (consumed by the entry point's
 * delegated click handler).
 */
export const battleButtons = {
  home: () => {
    location.href = '/';
  },
  settings: () => {
    ctx.settings.show();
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
    ctx.game.rotateBoard(90);

    updateRotateButton();
  },
  undo: function () {
    ctx.game.undo();
  },
  select: function ($button) {
    let mode = $button.val();

    if (mode == 'turn' && $button.hasClass('ready')) {
      $('BUTTON[name=select][value=turn]').removeClass('ready');
      return ctx.game.zoomToTurnOptions();
    }

    ctx.game.selectMode = mode;
  },
  pass: function () {
    ctx.game.pass();
  },
  surrender: function () {
    popup({
      message: 'Restart the mission, or return to the campaign map?',
      buttons: [
        {
          label: 'Restart',
          onClick: () => {
            let momentPopup = popup({
              message: 'One moment...',
              buttons: [],
            });

            ctx.game.restart().then(() => {
              ctx.gameEnded = false;
              momentPopup.close();
              $('BUTTON[name=surrender]').removeClass('ready');

              ctx.game.play(0);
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
  const game = ctx.game;
  if (!game || ctx.gameEnded || !game.isMyTurn) return;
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
 * One launcher for missions and scrimmages (they differed only in team
 * metadata and the isScrimmage flag).
 * enemy: { name, bot, units }   gameTypeName: 'Campaign' | 'Scrimmage'
 */
async function launchBattle({ playerUnits, enemy, gameTypeName, isScrimmage }) {
  ctx.isScrimmage = isScrimmage;

  const unitTypes = [ ...new Set([
    ...playerUnits.map(u => u.type),
    ...enemy.units.map(u => u.type),
  ]) ];

  $('#campaign').addClass('hide');

  await loadResources(unitTypes);

  ctx.game = await Tactics.createLocalGame({
    // randomFirstTurn ROTATES the team array (GameState.js), swapping sides in
    // half of all launches. Mission data and PLAYER_TEAM_ID assume fixed sides:
    // enemy is team 0 (moves first), player is team 1. Never randomize this.
    randomFirstTurn: false,
    teams: [
      {
        name: enemy.name,
        bot: enemy.bot,
        set: { units:enemy.units },
      },
      {
        name: null,
        bot: false,
        set: { units:playerUnits },
      },
    ],
  });
  ctx.settings = new GameSettingsModal(
    { game:ctx.game, gameType:{ name:gameTypeName } },
    {
      autoShow: false,
      hideOnCancel: true,
    },
  );

  // Campaign battles default to double speed; an explicit user choice
  // (gameConfig.gameSpeed !== 'auto') wins.
  if (gameConfig.gameSpeed === 'auto')
    ctx.game.speed = 2;

  await startGame(playerUnits);
}

export async function launchMission(playerUnits) {
  try {
    validateLoadout(ctx.currentMission, playerUnits, ctx.campaign.units);
  } catch (error) {
    return void popup(error.message);
  }

  return launchBattle({
    playerUnits,
    enemy: {
      name: ctx.currentMission.enemy.name,
      bot: ctx.currentMission.enemy.ai.difficulty,
      units: ctx.currentMission.enemy.units,
    },
    gameTypeName: 'Campaign',
    isScrimmage: false,
  });
}

export async function launchScrimmage(playerUnits, enemyUnits, difficulty) {
  return launchBattle({
    playerUnits,
    enemy: { name:'Sparring partner', bot:difficulty, units:enemyUnits },
    gameTypeName: 'Scrimmage',
    isScrimmage: true,
  });
}

async function onGameEnd(playerUnits) {
  const game = ctx.game;

  // DEV DIAGNOSTIC (devMode only): capture exactly what the win-check sees.
  // Embedded in the defeat popups (NOT window.alert — Chrome silently
  // suppresses repeat alerts, which already ate two captures).
  // Remove once Charles confirms a clean win post side-pinning fix.
  let diag = '';
  if (ctx.campaign?.devMode) {
    const state = game.state;
    const lastAction = state.currentTurn?.actions?.last;
    const survivors = state.teams.map(t =>
      `${t.id}:${t.name ?? 'player'}=${t.units.filter(u => (u.mHealth ?? 0) > -u.health).length}`
    ).join(' ');
    diag =
      `DIAG end: winnerId=${JSON.stringify(state.winnerId)} expected=${PLAYER_TEAM_ID} ` +
      `lastAction=${lastAction?.type ?? 'none'} lastWinnerId=${JSON.stringify(lastAction?.winnerId)} ` +
      `notice=${JSON.stringify(game.notice)} survivors[${survivors}] scrim=${!!ctx.isScrimmage}`;
    console.error(diag);
  }

  // Scrimmages never touch campaign progress: no completeCampaignMission
  // call on this path, ever. Branch out before any completion logic below.
  if (ctx.isScrimmage) {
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
      ctx.currentMission.id,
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

export function backToMap() {
  // MVP: a reload re-fetches campaign state and tears down the game cleanly.
  location.reload();
}

async function loadResources(unitTypes) {
  const progress = ctx.progress;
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

        let action = ctx.pointer === 'mouse' ? 'Click' : 'Tap';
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
  const game = ctx.game;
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

function toggleUndoButton() {
  $('BUTTON[name=undo]').prop('disabled', !ctx.game.canUndo());
}

async function startGame(playerUnits) {
  const game = ctx.game;

  // Reset per-battle so a second game in the same page load still registers
  // its game-over (backToMap reloads, but be robust regardless).
  ctx.gameEnded = false;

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

        if (!ctx.gameEnded) {
          ctx.gameEnded = true;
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
  ctx.progress.hide();
  $('#app').addClass('show');

  game.play(0);
}
