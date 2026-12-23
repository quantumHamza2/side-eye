// Keeps a copy of the game so a booth can lose its Wi-Fi and carry on. New files are used when there is a connection.
const NAME = 'side-eye-v1';
const FILES = ['./', 'index.html', 'board.html', 'style.css', 'icon.svg', 'js/main.js', 'js/engine.js', 'js/board.js', 'js/draw.js', 'js/sound.js', 'js/demo.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('side-eye-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then((c) => c.put(e.request, copy))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
