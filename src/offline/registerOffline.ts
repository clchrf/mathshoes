// Turns on the offline copy (src/offline/serviceWorker.js) in the published
// site. Not in development or tests. Nothing here talks to another host, and
// the page is never reloaded from here: a new version is used from the next
// visit or reload.

const HOUR = 60 * 60 * 1000;

export function registerOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const base = import.meta.env.BASE_URL;
  // after the page has loaded: the first visit's own downloads come first
  const start = () => {
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .then((registration) => {
        let checked = Date.now();
        // an app left open for days still finds a new version (used next time it opens)
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible' || Date.now() - checked < HOUR) return;
          checked = Date.now();
          registration.update().catch(() => {});
        });
        return navigator.serviceWorker.ready;
      })
      .then((registration) => keepLoadedFonts(registration.active))
      .catch(() => {
        // no offline copy (private mode, storage full…): the site works as before
      });
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

/** Font files this page downloaded before the worker was there: ask it to keep them too. */
function keepLoadedFonts(worker: ServiceWorker | null): void {
  if (!worker) return;
  const urls = performance
    .getEntriesByType('resource')
    .map((e) => e.name)
    .filter((name) => name.startsWith(location.origin) && /\.woff2$/.test(name));
  if (urls.length) worker.postMessage({ type: 'keep-fonts', urls });
}
