// Service worker: makes the app work offline in the gym.
// It only caches app files and images. Your workout data lives in IndexedDB and is never touched here.
// Bump VERSION whenever you change app files so phones pick up the update.
const VERSION = 'v49';
const APP = 'gym-app-' + VERSION;
const PREVIEW = 'gym-preview-v2'; // ready-made 3D pictures (img/moves and img/moves/still), stored by js/player3d.js. Same name there; change both when a picture changes
const OCR = 'gym-ocr-v1'; // reads screenshots of body scans (js/ocr, ~7 MB), stored the first time it is used. New files there need a new name
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/db.js', './js/engine.js', './js/body.js', './js/focus.js', './js/progress.js', './js/finish.js', './js/extras.js', './js/extrasview.js', './js/coach.js', './js/outdoor.js', './js/outdoorview.js', './js/trackimport.js', './js/strava.js', './js/target.js', './js/bodyplan.js', './js/bodyimport.js', './js/musclemap.js', './js/chart.js', './js/player3d.js', './js/theme.js', './js/i18n.js', './js/sound.js',
  ...['inter', 'plus-jakarta-sans', 'dm-sans'].flatMap(f => [`./fonts/${f}-latin.woff2`, `./fonts/${f}-latin-ext.woff2`]),
  './js/data/exercises.js', './js/data/program.js', './js/data/anatomy.js', './js/data/joints.js', './js/data/guide.js', './js/data/guide-home.js', './js/data/extras.js',
  // 3D exercise figure
  ...['stage.js', 'figure.js', 'moves.js', 'kit.js', 'moves-legs.js', 'moves-upper.js', 'moves-core.js', 'moves-cardio.js', 'moves-stretch.js', 'moves-home.js', 'moves-yoga.js', 'RoundedBoxGeometry.js', 'three.module.min.js', 'three.core.min.js', 'body.json'].map(f => './js/3d/' + f),
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's HTTP cache, so a new version never stores an older copy of a file.
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== APP && k !== PREVIEW && k !== OCR).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Small list pictures and the big text reader: cache-first, so they open at once.
  const own = url.origin === location.origin && (url.pathname.includes('/img/moves/') ? PREVIEW : url.pathname.includes('/js/ocr/') ? OCR : null);
  if (own) {
    e.respondWith(caches.open(own).then(async c => {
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
