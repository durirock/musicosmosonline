// ingreso-vivo.js — el paso de un organismo (Alsinea, el felino) a uno de sus universos.
//
//   IngresoVivo.velo()                    → {color(hex), poner(0..1)}   el destello de luz que cubre la pantalla durante el vuelo
//   IngresoVivo.ir(organismo, id, url)    guarda desde dónde entraste (la ventana flotante lo usa para volver) y entra
//   IngresoVivo.enPip                     true si esta página es la ventana flotante dentro de un universo
//   IngresoVivo.desdeAqui()               al abrir un organismo ya volviste: se borra el recuerdo del viaje
(function () {
  'use strict';
  if (window.IngresoVivo) return;
  const CLAVE = 'pv-organismo';
  const enPip = /[?&]pip=1/.test(location.search);
  const cima = () => { try { void window.top.location.href; return window.top; } catch (e) { return window; } };

  function velo() {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:50;pointer-events:none;opacity:0;will-change:opacity';
    (document.body || document.documentElement).appendChild(d);
    const api = {
      color(hex) {
        const c = '#' + (hex >>> 0).toString(16).padStart(6, '0');
        d.style.background = 'radial-gradient(circle at 50% 50%,#fff 0,#fff 10%,' + c + ' 42%,' + c + '88 70%,#02040a 125%)';
      },
      poner(u) { d.style.opacity = Math.max(0, Math.min(1, u)); }
    };
    api.color(0xbfe6ff);
    return api;
  }

  function ir(organismo, id, url) {
    if (enPip) { try { parent.postMessage({ pv: 'ir', id, url }, location.origin); } catch (e) { } return; }
    const arriba = cima();
    try { sessionStorage.setItem(CLAVE, JSON.stringify({ o: organismo, volver: arriba.location.href, t: Date.now() })); } catch (e) { }
    arriba.location.href = url;
  }

  function desdeAqui() { if (!enPip) { try { sessionStorage.removeItem(CLAVE); } catch (e) { } } }

  window.IngresoVivo = { velo, ir, enPip, desdeAqui, CLAVE };
})();
