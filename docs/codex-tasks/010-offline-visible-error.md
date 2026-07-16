# 010 — Visible "can't reach the game server" state on the campaign page

**Status:** Done (needs review) - Added an 8s campaign connection timeout with an inline retry error state.
**Branch:** `codex/offline-visible-error`
**Verifiable without a browser:** partially (syntax + logic reading; the visual is a
Charles handoff — this failure mode has no automated harness)

## Problem (has burned the owner FOUR times)
When the game server is down, the campaign page loads from the PWA cache and then hangs
silently: `init()` awaits `Tactics.authClient.whenReady`, which only resolves when the
websocket opens — so with the server dead, the map area stays empty forever. The user
sees the "Campaign" heading and a working Home link and nothing else, with zero
indication anything is wrong. Diagnosing this repeatedly has wasted hours.

## Goal
If the server is unreachable (or the socket takes too long), the campaign page must SAY
so, visibly, with a retry — never a silent empty map.

## Read first
- `src/campaign-app.js` — `init()` (the `await authClient.whenReady` is the hang point),
  `renderMap()`, the existing recovery patterns (`popup(...)` usage), and the
  `#campaign-map` container.
- `src/campaign.scss` — where a `.connection-error` style belongs (match the theme
  palette: text #DED8D5, gold #b08d57 border, like `#campaign-briefing`).
- `src/components/popup.js` — existing popup API (`popup({ message, buttons })`).

## Do exactly this
1. In `init()`, race the connection instead of awaiting it blind:
```js
const CONNECT_TIMEOUT_MS = 8000;
const connected = await Promise.race([
  authClient.whenReady.then(() => true),
  new Promise(resolve => setTimeout(() => resolve(false), CONNECT_TIMEOUT_MS)),
]);
if (!connected)
  return void renderConnectionError();
```
2. Add `renderConnectionError()`: renders a themed message INTO `#campaign-map` (not a
   popup — popups can be dismissed and then the page is silent again):
   - Text: `Can't reach the game server. It may be offline (is Docker running?).`
   - A `Retry` button (theme-styled like the other campaign buttons) whose click does
     `location.reload()`.
   - Style in `campaign.scss` under `#campaign-map .connection-error`.
3. IMPORTANT: if `whenReady` resolves AFTER the timeout already fired (slow but alive
   server), a reload via Retry recovers — that is acceptable; do NOT build a resume path.
   Keep it dumb and reliable.
4. `node --check src/campaign-app.js`; `npm test` stays green (no test touches init).

## Do NOT
- Touch anything below `init()`'s connection gate (renderMap, briefing, launch flows,
  onGameEnd — an active bug hunt lives there; your diff must not collide with it).
  ONLY: the `whenReady` await site, the new function, and the scss addition.
- Change AuthClient, ServerSocket, or any engine file.
- Add a service-worker/cache change (out of scope).

## Handoff note to end with
"Claude/Charles: rebuild + hard-reload with the server STOPPED (docker compose stop app)
to see the error state; then start it and hit Retry to confirm recovery."
