import whenDOMReady from 'components/whenDOMReady.js';
import popup from 'components/popup.js';

// Local dev: the versioned app cache serves stale bundles between manual rebuilds
// (webpack watch is dead on the bind mount), which repeatedly cost debugging sessions.
// Skip the service worker entirely and clean up any previously installed one.
const isLocalDev = [ 'localhost', '127.0.0.1' ].includes(location.hostname);

if ('serviceWorker' in navigator && isLocalDev) {
  navigator.serviceWorker.getRegistrations().then(async regs => {
    if (!regs.length) return;
    await Promise.all(regs.map(reg => reg.unregister()));
    const keys = await caches.keys();
    await Promise.all(keys.map(key => caches.delete(key)));
    console.log('Local dev: service worker unregistered and caches cleared. Reload once to leave the old bundle.');
  });
} else if ('serviceWorker' in navigator) {
  let sw = navigator.serviceWorker;
  if (!sw.controller)
    sw.register('/sw.js').catch(async error => {
      if (
        navigator.userAgent.indexOf('Firefox') > -1 &&
        error.message === 'The operation is insecure.'
      ) {
        let isWarned = sessionStorage.getItem('isWarnedInsecure');
        if (!isWarned) {
          await whenDOMReady;
          popup({
            title: 'Warning',
            message: `
              Firefox is configured to clear cookies when it is closed.
              This means your account will be lost every time you close Firefox.
              So you will not be able to complete games-in-progress if you close Firefox.
              Consider disabling this setting.
            `,
            maxWidth: '300px',
          });
          sessionStorage.setItem('isWarnedInsecure', true);
        }
      }
      else {
        console.log('throwing error');
        throw error;
      }
    });
}
