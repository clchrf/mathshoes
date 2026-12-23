// mathshoes 數鞋 service worker: keeps the site on this device, so after one
// visit it also opens without a network (old phones, metered or no data).
//
// Built by vite-plugins/offline.ts, which fills in BUILD below with this
// build's file list. Registered only in production (src/offline/registerOffline.ts).
//
// Privacy: it only ever fetches this site's own files, from this site. It
// sends nothing anywhere, reads no learning records and counts nothing.
//
// What it keeps:
// - the site's pages, code, styles and pictures: all downloaded once in the
//   background (install), then served from this device first;
// - font files: only the ones this device has actually used (each font file
//   holds a slice of the characters; the whole set is many megabytes);
// - the grown-ups' PDF reader (pdf.js) is not downloaded ahead; it is kept
//   the first time a PDF is opened.
//
// Updates never surprise a child: a new version is downloaded in the
// background and used from the next visit or reload. The page is never
// reloaded by the worker, and the previous version's files stay available
// while a page of that version may still be open.
'use strict';

/* The next line is replaced at build time. */
const BUILD = { version: 'dev', fonts: 'dev', precache: [] }; // __MATHSHOES_BUILD__

const PREFIX = 'mathshoes-';
const SITE = PREFIX + 'site-' + BUILD.version;
const EXTRA = PREFIX + 'extra-' + BUILD.version;
const FONTS = PREFIX + 'fonts-' + BUILD.fonts;
const META = PREFIX + 'meta';

const SCOPE = new URL(self.registration.scope);
const href = (path) => new URL(path, SCOPE).href;
const INDEX = href('index.html');
const ACTIVE_KEY = href('__mathshoes/active-version');
const PRECACHED = new Set(BUILD.precache.map(href));
/** Vite puts a content hash in these names: the same name is the same file. */
const HASHED = /\/assets\/[^/]+-[\w-]{8,}\.\w+$/;
const FONT = /\/assets\/[^/]+\.woff2$/;

/** Static files: a stored answer fits any request for the same address (servers may add `Vary: Origin`). */
const MATCH = { ignoreVary: true };
const inScope = (url) => url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
const plain = (url) => url.origin + url.pathname;

/** Run `task` over `items`, a few at a time (old phones, one slow connection). */
async function pool(items, size, task) {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(size, queue.length) }, async () => {
    while (queue.length) await task(queue.shift());
  });
  await Promise.all(workers);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SITE);
      await pool(PRECACHED, 6, async (url) => {
        if (await cache.match(url, MATCH)) return;
        // a hashed file kept by an earlier version is the same file: no download
        const earlier = HASHED.test(url) ? await caches.match(url, MATCH) : undefined;
        if (earlier) return cache.put(url, earlier);
        const res = await fetch(url, { cache: HASHED.test(url) ? 'default' : 'no-cache' });
        // a failed file fails the install; the old version stays and it is tried again later
        if (!res.ok || res.type !== 'basic') throw new Error('mathshoes offline: could not keep ' + url);
        if (url === INDEX) await sameVersion(res.clone());
        await cache.put(url, res);
      });
      // Take over at once (no waiting for every tab to close): open pages keep
      // their own version's files (see activate), new visits get the new one.
      await self.skipWaiting();
    })(),
  );
});

/**
 * If the site was published again while this worker was being downloaded, the
 * page it got is from the newer version: then this worker gives up, and the
 * newer worker installs instead (the next time the browser checks).
 */
async function sameVersion(res) {
  const html = await res.text();
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = new URL(ref.replaceAll('&amp;', '&'), INDEX);
    if (inScope(url) && HASHED.test(url.pathname) && !PRECACHED.has(plain(url))) {
      throw new Error('mathshoes offline: the site changed meanwhile');
    }
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const meta = await caches.open(META);
      const before = await meta.match(ACTIVE_KEY);
      const previous = before ? await before.text() : '';
      await meta.put(ACTIVE_KEY, new Response(BUILD.version));
      // keep this version, the one before it (a page of it may still be open), and the fonts
      const keep = new Set([SITE, EXTRA, FONTS, META, PREFIX + 'site-' + previous]);
      for (const name of await caches.keys()) {
        if (name.startsWith(PREFIX) && !keep.has(name)) await caches.delete(name);
      }
      // the first visit's page uses the worker right away (same version: it was just built from it)
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!inScope(url)) return; // never touches other hosts (there are none)

  if (req.mode === 'navigate') {
    // a page of the site (any address: the site routes it); a file opened directly goes to the network
    const last = url.pathname.split('/').pop() || '';
    if (/\.\w+$/.test(last) && last !== 'index.html') return;
    event.respondWith(page(req));
    return;
  }
  if (PRECACHED.has(plain(url))) {
    event.respondWith(fromCache(req, SITE, true));
    return;
  }
  if (FONT.test(url.pathname)) {
    event.respondWith(fromCache(req, FONTS, false));
    return;
  }
  // anything else of the site's (pdf.js and its character maps, a file of the
  // previous version): kept the first time it is used
  event.respondWith(fromCache(req, EXTRA, false));
});

async function page(req) {
  const shell = (await caches.match(INDEX, { ...MATCH, cacheName: SITE })) || (await caches.match(INDEX, MATCH));
  if (shell) return shell;
  return fetch(req);
}

/** This device first (this version's copy before an older one); otherwise the network, keeping a good answer in `keepIn`. */
async function fromCache(req, keepIn, ignoreSearch) {
  const hit = (await caches.match(req, { ...MATCH, ignoreSearch, cacheName: keepIn })) || (await caches.match(req, { ...MATCH, ignoreSearch }));
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === 'basic' && !res.headers.has('content-range')) {
    const copy = res.clone();
    caches.open(keepIn).then((c) => c.put(req, copy)).catch(() => {});
  }
  return res;
}

// The page tells the worker which font files it has already downloaded (before
// the worker was there); they are kept too, usually from the browser's own cache.
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'keep-fonts' || !Array.isArray(data.urls)) return;
  event.waitUntil(keepFonts(data.urls.slice(0, 400)));
});

async function keepFonts(urls) {
  const cache = await caches.open(FONTS);
  const wanted = [];
  for (const u of urls) {
    if (typeof u !== 'string') continue;
    let url;
    try {
      url = new URL(u);
    } catch {
      continue;
    }
    if (inScope(url) && FONT.test(url.pathname) && !url.search) wanted.push(url.href);
  }
  await pool(wanted, 4, async (url) => {
    if (await cache.match(url, MATCH)) return;
    try {
      const res = await fetch(url);
      if (res.ok && res.type === 'basic') await cache.put(url, res);
    } catch {
      // offline or gone: nothing to keep
    }
  });
}
