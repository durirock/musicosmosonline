// Instalar el universo como app (Android, tablet, PC con Chrome/Edge).
// Registra el service worker común y, cuando el navegador lo permite, muestra un botón discreto «◈ Instalar».
(function () {
  'use strict';
  const yo = document.currentScript;
  const base = new URL('..', yo.src);                       // carpeta public/
  const nombre = (yo.dataset && yo.dataset.nombre) || document.title || 'este universo';
  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register(new URL('universos-sw.js', base), { scope: base.pathname }).catch(() => { }));
  }
  const instalada = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  const CLAVE = 'app-instalar-no-' + location.pathname;
  let evento = null;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); evento = e;
    if (instalada) return;
    try { if (localStorage.getItem(CLAVE)) return; } catch (x) { }
    mostrar();
  });
  function mostrar() {
    if (document.getElementById('app-instalar')) return;
    const b = document.createElement('div');
    b.id = 'app-instalar';
    b.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:99999;display:flex;gap:6px;align-items:center;' +
      'font:13px system-ui,sans-serif;background:rgba(5,7,10,.86);border:1px solid rgba(125,255,176,.45);color:#7dffb0;' +
      'padding:8px 10px 8px 14px;border-radius:999px;backdrop-filter:blur(8px);box-shadow:0 6px 24px rgba(0,0,0,.4)';
    b.innerHTML = '<span style="cursor:pointer">◈ Instalar ' + nombre.replace(/</g, '&lt;') + '</span>' +
      '<span title="no volver a mostrar" style="cursor:pointer;opacity:.6;padding:0 4px">✕</span>';
    b.children[0].onclick = async () => { if (!evento) return; evento.prompt(); await evento.userChoice.catch(() => { }); evento = null; b.remove(); };
    b.children[1].onclick = () => { try { localStorage.setItem(CLAVE, '1'); } catch (x) { } b.remove(); };
    document.body.appendChild(b);
  }
  addEventListener('appinstalled', () => { const b = document.getElementById('app-instalar'); if (b) b.remove(); });
})();
