// Service worker común de los universos (Musicosmos, Sol, Mundo Interior, Planeta Funk, Guardianes).
// Hace que cada uno se pueda instalar como app. Es liviano a propósito:
//   · solo atiende la carga de las páginas (navegación): primero la red, y si no hay señal, la última copia;
//   · todo lo demás (audios, texturas, el juego) pasa directo, sin copias extra que gasten espacio ni batería.
const CACHE = 'universos-paginas-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r && r.ok) { const c = await caches.open(CACHE); c.put(e.request, r.clone()); }
      return r;
    } catch (err) {
      const copia = await caches.match(e.request, { ignoreSearch: true });
      return copia || new Response('<meta charset="utf-8"><body style="background:#05070a;color:#9db0a7;font:16px system-ui;display:grid;place-items:center;height:100vh">Sin señal. Vuelve a intentarlo cuando tengas conexión.</body>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
  })());
});
