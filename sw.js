// Service worker: makes the app work offline in the gym.
// It only caches app files and images. Your workout data lives in IndexedDB and is never touched here.
// Bump VERSION whenever you change app files so phones pick up the update.
const VERSION = 'v33';
const APP = 'gym-app-' + VERSION;
const IMG = 'gym-img-v1';
const PREVIEW = 'gym-preview-v1'; // small 3D pictures for the lists (img/moves), stored by js/player3d.js. Same name there; change both when a picture changes
const IMG_MAX = 300; // keep the image cache from growing forever

// Only real responses are cached: an error page must never replace a working file.
const cacheable = (res) => res && (res.ok || res.type === 'opaque');
async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - IMG_MAX; i++) await cache.delete(keys[i]);
}
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/db.js', './js/engine.js', './js/body.js', './js/focus.js', './js/bodyimport.js', './js/musclemap.js', './js/chart.js', './js/gifplayer.js', './js/player3d.js', './js/theme.js', './js/i18n.js', './js/sound.js',
  ...['inter', 'plus-jakarta-sans', 'dm-sans'].flatMap(f => [`./fonts/${f}-latin.woff2`, `./fonts/${f}-latin-ext.woff2`]),
  './js/data/exercises.js', './js/data/program.js', './js/data/anatomy.js', './js/data/joints.js',
  // 3D exercise figure
  ...['stage.js', 'figure.js', 'moves.js', 'kit.js', 'moves-legs.js', 'moves-upper.js', 'moves-core.js', 'moves-cardio.js', 'moves-stretch.js', 'RoundedBoxGeometry.js', 'three.module.min.js', 'three.core.min.js', 'body.json'].map(f => './js/3d/' + f),
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's HTTP cache, so a new version never stores an older copy of a file.
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== APP && k !== IMG && k !== PREVIEW).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Exercise images: cache-first, stored once seen (so they work offline afterwards).
  if (url.hostname === 'raw.githubusercontent.com' || url.hostname === 'static.exercisedb.dev') {
    e.respondWith(caches.open(IMG).then(async c => {
      const hit = await c.match(e.request);
      // An opaque copy can't be read by the smooth player (a CORS request), so fetch a readable one in that case.
      if (hit && !(hit.type === 'opaque' && e.request.mode === 'cors')) return hit;
      try {
        const res = await fetch(e.request); // keeps the page's mode: cors for animations, no-cors for photos
        if (cacheable(res)) c.put(e.request, res.clone()).then(() => trim(c)).catch(() => {});
        return res;
      }
      catch (_) { return new Response('', { status: 404 }); }
    }));
    return;
  }
  // Small list pictures: cache-first, so long lists open at once.
  if (url.origin === location.origin && url.pathname.includes('/img/moves/')) {
    e.respondWith(caches.open(PREVIEW).then(async c => {
      const hit = await c.match(e.request); if (hit) return hit;
      try { const res = await fetch(e.request); if (res.ok) c.put(e.request, res.clone()).catch(() => {}); return res; }
      catch (_) { return new Response('', { status: 404 }); }
    }));
    return;
  }
  // App files: network-first (so updates arrive), fall back to cache offline.
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => { // always ask the server if the file changed
      if (res.ok) { const copy = res.clone(); caches.open(APP).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
  }
});
