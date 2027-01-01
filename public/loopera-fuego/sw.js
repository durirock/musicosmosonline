// La Loopera del Fuego, sin señal: cuatro archivos guardados en el teléfono. Red primero con paciencia corta, después la copia.
const CAJA = 'loopera-fuego-v1', COSAS = ['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then((c) => c.addAll(COSAS))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('loopera-fuego-') && n !== CAJA).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CAJA), copia = () => c.match(r, { ignoreSearch: true });
    const red = fetch(r).then((x) => { if (x.ok) c.put(r.url.split(/[?#]/)[0], x.clone()); return x; });
    try { return (await Promise.race([red, new Promise((k) => setTimeout(k, 2500, null))])) || (await copia()) || (await red); } catch (_) { return (await copia()) || Response.error(); }
  })());
});
