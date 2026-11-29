// kp2-celular.js — Killer Pendiente 2 en el celular: pantalla completa y horizontal.
// Los navegadores solo permiten pantalla completa después de un toque, así que en
// pantallas táctiles aparece un velo «Toca para jugar» que la pide y gira a horizontal.
(function () {
  'use strict';
  const tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (!tactil) return;
  function pedirPantallaCompleta() {
    const el = document.documentElement;
    const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' })
      : (el.webkitRequestFullscreen ? el.webkitRequestFullscreen() : null);
    Promise.resolve(p).then(() => {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { });
    }).catch(() => { });
  }
  function velo() {
    const v = document.createElement('div');
    v.id = 'kp2-velo';
    v.style.cssText = 'position:fixed;inset:0;z-index:30;background:#0d0d12;color:#f2f2f6;display:flex;' +
      'flex-direction:column;align-items:center;justify-content:center;gap:14px;font:16px system-ui,sans-serif;text-align:center;padding:16px';
    v.innerHTML = '<div style="font-size:22px;color:#f5c842;letter-spacing:.04em">Killer Pendiente 2</div>' +
      '<div>Toca para jugar en pantalla completa</div>' +
      '<div id="kp2-girar" style="color:#9a9aa8;font-size:14px">Gira el teléfono a horizontal</div>';
    const quitar = () => { pedirPantallaCompleta(); v.remove(); };
    v.addEventListener('pointerup', quitar, { once: true });
    document.body.appendChild(v);
    const girar = () => {
      const g = document.getElementById('kp2-girar');
      if (g) g.style.display = window.innerHeight > window.innerWidth ? 'block' : 'none';
    };
    girar();
    window.addEventListener('resize', girar);
  }
  // si salió de pantalla completa (botón atrás), un toque la vuelve a pedir
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
      document.addEventListener('pointerup', pedirPantallaCompleta, { once: true });
    }
  });
  if (document.body) velo(); else document.addEventListener('DOMContentLoaded', velo);
})();
