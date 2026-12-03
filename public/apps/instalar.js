// Instalar el universo como app (Android, tablet, PC con Chrome/Edge).
// Registra el service worker común y, cuando el navegador lo permite, muestra un botón discreto «◈ Instalar».
(function () {
  'use strict';
  const yo = document.currentScript;
  const base = new URL('..', yo.src);                       // carpeta public/
  const nombre = (yo.dataset && yo.dataset.nombre) || document.title || 'este universo';
  if ('serviceWorker' in navigator && window.top === window) {
    addEventListener('load', () => {
      navigator.serviceWorker.register(new URL('universos-sw.js', base), { scope: base.pathname }).then(offline).catch(() => { });
    });
  }

  // ── Universo offline ──────────────────────────────────────────────
  // La primera vez el núcleo (páginas + Three.js) se guarda solo. Con wifi se baja también lo pesado
  // (Guardianes y canciones). Se pide almacenamiento persistente para que el sistema no lo borre.
  function offline(reg) {
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (x) { }
    let pill = null, ocultar = null;
    const FASES = { nucleo: 'universo', guardianes: 'Guardianes', canciones: 'canciones' };
    function decir(t, fin) {
      if (!pill) {
        pill = document.createElement('div');
        pill.style.cssText = 'position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);max-width:92vw;text-align:center;z-index:2147483000;font:12px system-ui,sans-serif;color:#9db0a7;' +
          'background:rgba(5,7,10,.72);border:1px solid rgba(125,255,176,.25);padding:5px 11px;border-radius:999px;backdrop-filter:blur(6px);' +
          'pointer-events:none;transition:opacity 1.2s';
        document.body.appendChild(pill);
      }
      pill.style.opacity = '1'; pill.textContent = t;
      clearTimeout(ocultar);
      if (fin) ocultar = setTimeout(() => { if (pill) pill.style.opacity = '0'; }, 4000);
    }
    const YA = 'universo-offline-' + 'v2';
    let yaAvisado = false; try { yaAvisado = !!localStorage.getItem(YA); } catch (x) { }
    const sw = () => navigator.serviceWorker.ready.then((r) => r.active);
    const listo = () => { try { localStorage.setItem(YA, '1'); } catch (x) { } yaAvisado = true; };
    navigator.serviceWorker.addEventListener('message', (e) => {
      const d = e.data || {};
      if (d.tipo === 'offline-progreso') decir('◈ guardando ' + FASES[d.fase] + ' para viajar sin señal · ' + Math.round(100 * d.h / d.t) + '%');
      else if (d.tipo === 'offline-listo') {
        if (d.fase === 'nucleo') { decir('◈ el universo ya viaja contigo, sin señal', true); listo(); pedirPesado(); }
        if (d.fase === 'todo') decir('◈ todo guardado: Guardianes y canciones también', true);
      } else if (d.tipo === 'offline-estado') {
        // cada vez que entras: si falta algo del núcleo se completa; si está todo, se confirma
        if (d.faltaNucleo > 0) {
          if (!navigator.onLine) { decir('◈ sin señal · faltan ' + d.faltaNucleo + ' piezas por guardar', true); return; }
          decir('◈ guardando universo para viajar sin señal…');
          sw().then((a) => a && a.postMessage({ tipo: 'completar' }));
        } else {
          if (!navigator.onLine) decir('◈ sin señal · el universo viene contigo', true);
          else if (!yaAvisado || d.faltaPesado > 0) decir(d.faltaPesado > 0 ? '◈ el universo ya viaja contigo · guardando lo pesado con wifi' : '◈ el universo ya viaja contigo, sin señal', true);
          listo();
          if (d.faltaPesado > 0) pedirPesado();
        }
      }
    });
    function pedirPesado() {
      const c = navigator.connection || {};
      if (c.saveData || c.type === 'cellular' || !navigator.onLine) return;   // con datos móviles no se baja lo pesado
      sw().then((a) => a && a.postMessage({ tipo: 'llevar-todo' }));
    }
    sw().then((a) => a && a.postMessage({ tipo: 'estado' }));
    window.ChamalOffline = { llevarTodo: () => navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage({ tipo: 'llevar-todo' })) };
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
