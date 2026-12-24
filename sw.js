// Hors ligne : tout est mis en cache à l'installation. Changer VERSION à chaque mise à jour du jeu.
const VERSION = 'lutins-v1';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png',
  'lib/three.module.min.js',
  'src/game.js', 'src/track.js', 'src/kart.js', 'src/race.js', 'src/ai.js', 'src/items.js',
  'src/input.js', 'src/audio.js', 'src/level.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
