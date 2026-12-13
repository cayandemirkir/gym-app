// Service worker: makes the app work offline in the gym.
// Bump VERSION whenever you change app files so phones pick up the update.
const VERSION = 'v2';
const APP = 'gym-app-' + VERSION;
const IMG = 'gym-img-v1';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/db.js', './js/engine.js', './js/musclemap.js', './js/chart.js',
  './js/data/exercises.js', './js/data/program.js', './js/data/anatomy.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== APP && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Exercise images: cache-first, stored once seen (so they work offline afterwards).
  if (url.hostname === 'raw.githubusercontent.com' || url.hostname === 'static.exercisedb.dev') {
    e.respondWith(caches.open(IMG).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      try { const res = await fetch(e.request, { mode: 'no-cors' }); c.put(e.request, res.clone()); return res; }
      catch (_) { return new Response('', { status: 404 }); }
    }));
    return;
  }
  // App files: network-first (so updates arrive), fall back to cache offline.
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(APP).then(c => c.put(e.request, copy)); return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
  }
});
