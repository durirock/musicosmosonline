// mando-vivo.js — teclado y joypad para mover a los organismos.
//   MandoVivo.leer() → {x, y, z, az, el, salto, activo}   cada valor entre -1 y 1, una lectura por cuadro
//   Teclado:  A/D izquierda y derecha · W/S sube y baja · Z/X profundidad (Z hacia adentro)
//   Joypad (Gamepad API, también en el celular con un mando por bluetooth):
//     palanca izquierda = x e y · gatillos o botones superiores = profundidad · palanca derecha = girar la vista · botón A = salto
(function () {
  'use strict';
  if (window.MandoVivo) return;
  const teclas = new Set(), CODIGOS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyX'];
  const enCampo = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || enCampo(e) || !CODIGOS.includes(e.code)) return; teclas.add(e.code); });
  addEventListener('keyup', (e) => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());

  const zona = (v) => (Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84);
  const est = { x: 0, y: 0, z: 0, az: 0, el: 0, salto: false, activo: false };

  function leer() {
    const k = (c) => (teclas.has(c) ? 1 : 0);
    let x = k('KeyD') - k('KeyA'), y = k('KeyW') - k('KeyS'), z = k('KeyZ') - k('KeyX'), az = 0, el = 0, salto = !!(k('KeyW'));
    let mando = false;
    const lista = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const g of lista) {
      if (!g || !g.connected) continue;
      const ax = g.axes, b = (i) => (g.buttons[i] ? g.buttons[i].value || (g.buttons[i].pressed ? 1 : 0) : 0);
      const gx = zona(ax[0] || 0), gy = -zona(ax[1] || 0), gz = Math.max(b(7), b(5)) - Math.max(b(6), b(4));
      const rx = zona(ax[2] || 0), ry = zona(ax[3] || 0);
      if (gx || gy || gz || rx || ry || b(0)) mando = true;
      x += gx; y += gy; z += gz; az += rx; el += ry; if (b(0) > .5 || gy > .5) salto = true;
    }
    est.x = Math.max(-1, Math.min(1, x)); est.y = Math.max(-1, Math.min(1, y)); est.z = Math.max(-1, Math.min(1, z));
    est.az = Math.max(-1, Math.min(1, az)); est.el = Math.max(-1, Math.min(1, el)); est.salto = salto;
    est.activo = !!(est.x || est.y || est.z || est.az || est.el || teclas.size || mando);
    return est;
  }
  window.MandoVivo = { leer };
})();
