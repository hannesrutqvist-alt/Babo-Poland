// !! Bump CACHE_VERSION on every deploy to force phones to update !!
const CACHE_VERSION = 'poland-v7';
const SHELL_CACHE   = `poland-shell-${CACHE_VERSION}`;
const TILE_CACHE    = 'poland-tiles-v1';
const WIKI_CACHE    = 'poland-wiki-v1';

const SHELL_ASSETS = [
  '/',
  '/app.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k.startsWith('poland-shell-') && k !== SHELL_CACHE)
            .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  if (url.hostname.endsWith('tile.openstreetmap.org') ||
      url.hostname.endsWith('openstreetmap.org')) {
    event.respondWith(
      caches.open(TILE_CACHE).then(cache =>
        cache.match(event.request).then(hit => {
          if (hit) return hit;
          return fetch(event.request).then(res => {
            if (res.ok) cache.put(event.request, res.clone());
            return res;
          }).catch(() => new Response('', {status: 503}));
        })
      )
    );
    return;
  }

  if (url.hostname === 'en.wikipedia.org' || url.hostname.endsWith('.wikipedia.org') ||
      url.hostname === 'upload.wikimedia.org') {
    event.respondWith(
      caches.open(WIKI_CACHE).then(cache =>
        cache.match(event.request).then(hit => {
          if (hit) return hit;
          return fetch(event.request).then(res => {
            if (res.ok) cache.put(event.request, res.clone());
            return res;
          }).catch(() => new Response('', {status: 503}));
        })
      )
    );
    return;
  }

  if (SHELL_ASSETS.some(a => url.pathname === a) ||
      url.pathname === '/app.html' || url.pathname === '/') {
    event.respondWith(
      caches.open(SHELL_CACHE).then(cache =>
        cache.match(event.request).then(hit => hit || fetch(event.request))
      )
    );
    return;
  }
});
