// Service worker: makes Glow work offline.
//
// How it works ("stale-while-revalidate"):
//   1. The first visit saves every file listed below on the phone.
//   2. After that, each file is served instantly from the phone, so the app
//      opens even with no signal in the gym.
//   3. At the same time it quietly checks GitHub for a newer copy and saves
//      it for next time. So after you push a change, the NEXT time you open
//      the app you get it (open it twice to be sure).
//
// When you ADD or RENAME a file, add it to FILES below and change VERSION
// (any new text works, e.g. 'glow-v2'). That tells phones to start fresh.

const VERSION = 'glow-v7';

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
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES)));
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

  const fromNetwork = fetch(req)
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
