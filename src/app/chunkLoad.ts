// Pages, games and tools are separate files that load the first time they are
// opened (so the pond home downloads little). On a flaky network, or right
// after a new version is published (the old file names are gone), such a file
// can fail to load. Then:
// - the first time in this browser session, Vite's `vite:preloadError` event
//   reloads the page once: the child just asked for a new page, so loading it
//   afresh is what they expect, and the offline copy (service worker) or the
//   new version answers;
// - after that, the error reaches the ErrorBoundary, which shows a calm note
//   whose 再試一次 reloads the page (see isChunkLoadError).
// Nothing is reported anywhere.
// The flag is tab-level, not a child's record (storage.ts TAB_KEYS). It reads
// sessionStorage itself on purpose: storage that throws must count as "already
// reloaded", so a blocked storage can never cause a reload loop.
import { PREFIX, TAB_KEYS } from '../engine/persistence/storage';

const RELOADED_KEY = PREFIX + TAB_KEYS.chunkReload;

/** True while the page is reloading itself because a file failed to load. */
let reloading = false;

function reloadedThisSession(): boolean {
  try {
    return sessionStorage.getItem(RELOADED_KEY) === '1';
  } catch {
    return true; // no sessionStorage: never risk a reload loop
  }
}

/** Call once at start-up (main.tsx). */
export function installChunkReload(): void {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloading) {
      event.preventDefault();
      return;
    }
    if (reloadedThisSession()) return; // let the ErrorBoundary show its note
    try {
      sessionStorage.setItem(RELOADED_KEY, '1');
    } catch {
      return;
    }
    event.preventDefault();
    reloading = true;
    window.location.reload();
  });
}

/** A failed `import()` of one of the site's own files (wording differs per browser). */
export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Failed to fetch/i.test(
      error.message,
    ) || error.name === 'ChunkLoadError'
  );
}
