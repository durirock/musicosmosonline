// La puerta de la Orquesta como app: solo guarda esta página. Lo demás lo guarda public/universos-sw.js
const C = 'orquesta-puerta-v1', L = ['./', './manifest.webmanifest'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(L))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put('./', k)); } return r; }).catch(() => caches.match('./', { ignoreSearch: true })));
});
