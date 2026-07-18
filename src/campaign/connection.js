/*
 * Server connection + campaign state loading, with a visible offline error
 * instead of a silent empty page (codex-task 010).
 */
import { indexCampaign } from 'server/campaign/logic.js';
import ctx from './context.js';

const CONNECT_TIMEOUT_MS = 8000;

// Resolves true when connected and authed; false renders the offline error.
export async function connectAndLoad() {
  const authClient = Tactics.authClient;
  const connected = await Promise.race([
    authClient.whenReady.then(() => true),
    new Promise(resolve => setTimeout(() => resolve(false), CONNECT_TIMEOUT_MS)),
  ]);
  if (!connected) {
    renderConnectionError();
    return false;
  }

  await authClient.requireAuth();
  await refreshCampaign();
  return true;
}

async function refreshCampaign() {
  const data = await Tactics.gameClient.getCampaign();
  ctx.campaign = {
    missionsById: indexCampaign(data.missions),
    cleared: new Map(data.cleared),
    units: new Map(data.units),
    devMode: data.devMode === true,
  };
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
