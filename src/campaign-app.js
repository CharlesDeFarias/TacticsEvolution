import './campaign.scss';

import popup from 'components/popup.js';
import ctx from './campaign/context.js';
import { connectAndLoad } from './campaign/connection.js';
import { renderMap } from './campaign/mapView.js';
import { bindBriefing } from './campaign/briefingView.js';
import { bindScrimmage } from './campaign/squadFlow.js';
import { battleButtons } from './campaign/battle.js';

/*
 * Entry point only: page bootstrap, shared DOM event delegation, and init
 * orchestration. Everything else lives in src/campaign/ (M1 refactor):
 *   context.js      shared page state
 *   connection.js   auth + campaign load + offline error
 *   mapView.js      mission map rendering
 *   briefingView.js briefing panel + its buttons
 *   squadFlow.js    squad builder + scrimmage panel
 *   battle.js       resource load, game launch/wiring, hotkeys, game over
 */

var readySpecial;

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
  ctx.progress = new Tactics.Progress({ autoShow: false });

  if ('ontouchstart' in window) {
    $('body').addClass(ctx.pointer = 'touch');
  }
  else {
    $('body').addClass(ctx.pointer = 'mouse');
  }

  $('BODY')
    /*
     * Under these conditions a special attack can be triggered:
     *   1) The unit is enraged and selected in attack mode. (selector)
     *   2) The attack button is pressed for 2 seconds and released.
     */
    .on('mousedown touchstart', '#app BUTTON:enabled[name=select][value=attack].ready', event => {
      // Ignore mouse events on touch devices
      if (ctx.pointer === 'touch' && event.type === 'mousedown')
        return;
      // Ignore repeated mousedown/touchstart before mouseup/touchend
      if (readySpecial)
        return;
      readySpecial = ctx.game.readySpecial();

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
      // Ignore disabled buttons
      if (window.getComputedStyle(event.target).cursor !== 'pointer')
        return;

      Tactics.playSound('focus');
    })
    .on('click','#app BUTTON:enabled', event => {
      var $button = $(event.target);
      var handler = $button.data('handler') || battleButtons[$button.attr('name')];

      // Ignore disabled buttons
      if (window.getComputedStyle(event.target).cursor !== 'pointer')
        return;

      // Buttons without a mapped handler (e.g. the unit-info button, which
      // manages its own listener) must not crash the shared click handler.
      if (!handler) return;

      handler($button);

      Tactics.playSound('select');
    });

  const loaded = await connectAndLoad().catch(error => {
    popup(`Failed to load the campaign: ${error.message ?? error}`);
    return false;
  });
  if (!loaded)
    return;   // offline error (or load failure) already rendered

  renderMap();
  bindBriefing();
  bindScrimmage();
}

$(window).on('resize', () => {
  if (ctx.game) ctx.game.resize();
});
