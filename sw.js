/* FAMILY FIRST — Service Worker
   - Met en cache UNIQUEMENT les fichiers statiques de l'application (jamais les réponses de l'API).
   - Mise à jour : nouvelle version installée en attente, activée quand l'utilisateur clique « Mettre à jour ».
   Pensez à incrémenter VERSION à chaque publication. */
var VERSION = 'ff-1.0.0';
var ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'css/themes.css', 'css/app.css', 'js/config.js', 'js/data.js', 'js/core.js',
  'js/views-main.js', 'js/views-events.js', 'js/views-votes.js', 'js/views-tribu.js', 'js/views-settings.js', 'js/main.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ASSETS); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;     // API Google : jamais interceptée
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(function () { return caches.match('index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req); }));
});
