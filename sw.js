/* Family Game Night service worker: caches every file on install so the app
   runs with no internet. Bump CACHE when files change. */
const CACHE = 'fgn-v2';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/home.js',
  './js/data/words.js',
  './js/data/trivia.js',
  './js/data/wyr.js',
  './js/games/actout.js',
  './js/games/draw.js',
  './js/games/trivia.js',
  './js/games/wyr.js',
  './js/games/bingo.js',
  './js/games/tictactoe.js',
  './js/games/connect4.js',
  './js/games/memory.js',
  './js/tools/spinner.js',
  './js/tools/teams.js',
  './js/tools/scoreboard.js',
  './js/tools/timer.js',
  './js/tools/dice.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((res) => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
