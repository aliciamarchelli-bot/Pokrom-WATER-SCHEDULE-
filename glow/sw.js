// Service worker: makes Glow work offline.
//
// How it works ("stale-while-revalidate"):
//   1. The first visit saves every file listed below on the phone.
//   2. After that, each file is served instantly from the phone, so the app
//      opens even with no signal in the gym.
//   3. At the same time it quietly checks GitHub for a newer copy and saves
//      it for next time.
//   4. When VERSION below changes, the phone downloads every file again in
//      one go and the open app reloads itself once, so you see the update
//      a few seconds after opening the app.
//
// Change VERSION (any new text works, e.g. 'glow-v9') every time you
// publish a change. When you ADD or RENAME a file, also add it to FILES.
//
// Both downloads skip the browser's short-term memory (GitHub lets phones
// keep a file for 10 minutes), so a new version never mixes in old files.

const VERSION = 'glow-v8';

const FILES = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'js/app.js',
  'js/backup.js',
  'js/cycle.js',
  'js/dates.js',
  'js/habits.js',
  'js/library.js',
  'js/stats.js',
  'js/store.js',
  'js/tips.js',
  'js/moves.js',
  'js/ui.js',
  'js/weight.js',
  'js/screens/cycle.js',
  'js/screens/habits.js',
  'js/screens/library.js',
  'js/screens/more.js',
  'js/screens/pilates.js',
  'js/screens/progress.js',
  'js/screens/today.js',
  'js/screens/train.js',
  'js/screens/weight.js',
  'data/exercises.json',
  'data/daily-tips.json',
  'data/moves.json',
  'data/pilates-challenge.json',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' = always ask GitHub, never the browser's short-term copy.
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // no-cache = check with GitHub every time (cheap: unchanged files aren't
  // downloaded again), instead of trusting a copy up to 10 minutes old.
  const fromNetwork = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
    .then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((cache) => cache.put(req, copy));
      }
      return res;
    })
    .catch(() => null);

  // Keep the worker alive until the background update has been saved.
  event.waitUntil(fromNetwork);

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (cached) => cached || fromNetwork.then((res) => res || new Response('Offline and not saved yet', { status: 503 })),
    ),
  );
});
