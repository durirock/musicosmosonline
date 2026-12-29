/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
/* ═══════════════════════════════════════════════════════════════════════════
   mando.js · la mirada libre de todos los universos 3D de Chamalnquimyst
   ───────────────────────────────────────────────────────────────────────────
   Cada universo sigue moviéndose como siempre (sus joypads, su teclado, su mando).
   Este módulo suma, encima, hacia dónde mira la cabeza:
     · celular: el giroscopio del teléfono (mirar alrededor moviéndolo) y,
       mientras un dedo maneja el joypad de la pantalla, otro dedo arrastra la vista;
     · mando PS4 / PS5 (WebHID, Chrome de escritorio): su giroscopio apunta la vista,
       el touchpad del mando la arrastra y apretarlo la recentra;
     · teclado: mientras una tecla de avance está apretada, mover el mouse (sin clic) gira la cámara,
       en los universos que prestan su giro con window.miradaGirar (sección 5);
     · notebook: mientras el mando mueve, arrastrar en el touchpad (o con el mouse) gira la vista.
   La mirada se aplica solo a la matriz de la cámara al dibujar y al apuntar: la posición
   y la rotación que guarda cada universo no se tocan, así nada se acumula ni se desvía.
   Sin entradas activas no hace nada (cero costo).
   Uso: <script src="mando.js"></script>  ·  data-tactil="propia" si el universo ya
   gira la cámara con el segundo dedo (entonces el módulo no toma ese dedo).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  if (window.Mirada) return;
  // la firma, para quien abra la consola: de dónde viene esto y cómo nutrirlo
  try { console.info('%c✦ Chamalnquimyst Labs%c  universos de Andrés Daniel Prado Ceroni · https://chamalnquimyst.com · autoría: AUTORIA.md · nutrir: https://durirock.github.io/musicosmosonline/public/nutrir/',
    'color:#c9a6ff;font:600 13px Georgia,serif', 'color:#9fb3c2;font:12px Georgia,serif'); } catch (_) {}
  const yo = document.currentScript, TACTIL_PROPIO = !!(yo && yo.dataset.tactil === 'propia');
  const TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const leer = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };

  // ── estado de la mirada ──
  const M = window.Mirada = {
    yaw: 0, pitch: 0,             // arrastre (dedo, touchpad) y giroscopio del mando, en radianes
    gY: 0, gP: 0,                 // giroscopio del teléfono (relativo a la calibración, ya escalado por la sensibilidad)
    gYr: 0, gPr: 0,               // ángulo crudo del giroscopio, sin escalar
    giro: false, mando: null, t: 0, ultimo: 0,
    recentrar() { M.yaw = M.pitch = 0; M.ref = null; M.hY = M.hP = 0; },
    activa() { return M.yaw !== 0 || M.pitch !== 0 || M.gY !== 0 || M.gP !== 0; }
  };
  M.hY = 0; M.hP = 0;
  const LIM = 1.35, lim = (p) => Math.max(-LIM, Math.min(LIM, p));
  const tocar = () => { M.ultimo = performance.now(); };

  // ── parche de cámara por cada instancia de THREE (global r128 o módulo r145/r165) ──
  function parchar(T) {
    if (!T || !T.PerspectiveCamera || T.__mirada) return; T.__mirada = true;
    const P = T.PerspectiveCamera.prototype, q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), m = new T.Matrix4();
    const aplicar = (cam) => {
      if (!M.activa() || cam.userData.sinMirada || (cam.parent && cam.parent.isCubeCamera)) return;
      e.set(lim(M.pitch + M.gP), M.yaw + M.gY, 0, 'YXZ'); q.setFromEuler(e); m.makeRotationFromQuaternion(q);
      cam.matrixWorld.multiply(m); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    };
    const umw = P.updateMatrixWorld;
    P.updateMatrixWorld = function (f) { const recalcula = this.matrixAutoUpdate || this.matrixWorldNeedsUpdate || f; umw.call(this, f); if (recalcula) aplicar(this); };
    const uwm = P.updateWorldMatrix;
    if (uwm) P.updateWorldMatrix = function (a, b) { uwm.call(this, a, b); aplicar(this); };
  }
  M.instalar = parchar;
  if (window.THREE) parchar(window.THREE);
  // páginas con módulos: se importa la misma dirección que usa la página (misma instancia de THREE)
  function buscarModulo() {
    let url = null;
    const im = document.querySelector('script[type="importmap"]');
    if (im) { try { url = JSON.parse(im.textContent).imports.three; } catch (_) {} if (url) return 'three'; }
    for (const s of document.querySelectorAll('script[type="module"]')) {
      const r = (s.textContent || '').match(/from\s*['"]([^'"]*three(?:\.module)?(?:\.min)?\.js)['"]/);
      if (r) return new URL(r[1], location.href).href;
    }
    return null;
  }
  function conModulo() { const u = buscarModulo(); if (u) import(u).then(parchar).catch(() => {}); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', conModulo); else conModulo();
  addEventListener('load', () => { if (window.THREE) parchar(window.THREE); conModulo(); });

  // ── botón ◐ (sin texto): giroscopio del teléfono, o conectar el mando en el PC ──
  const HID = !TOUCH && 'hid' in navigator;
  const ORI = TOUCH && 'DeviceOrientationEvent' in window;
  let btn = null;
  function boton() {
    if (btn || !(ORI || HID)) return;
    btn = document.createElement('button'); btn.type = 'button'; btn.id = 'mirada-btn'; btn.textContent = '◐';
    btn.setAttribute('aria-label', ORI ? 'Mirar moviendo el teléfono' : 'Conectar el mando (giroscopio y touchpad)');
    btn.title = btn.getAttribute('aria-label');
    btn.style.cssText = 'position:fixed;left:10px;top:50%;transform:translateY(-50%);z-index:2147483000;width:34px;height:34px;border-radius:50%;' +
      'border:1px solid rgba(180,220,255,.35);background:rgba(10,14,30,.25);color:rgba(220,235,255,.8);font:16px/1 sans-serif;padding:0;cursor:pointer;' +
      'backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:opacity .4s,box-shadow .4s;opacity:.55;touch-action:manipulation';
    ['pointerdown', 'touchstart', 'mousedown'].forEach(ev => btn.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    let toque = 0, pulsado = null, largo = false;
    btn.addEventListener('pointerdown', () => { largo = false; pulsado = setTimeout(() => { largo = true; panel(); }, 600); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => clearTimeout(pulsado)));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (largo) { largo = false; return; }
      const ahora = performance.now(), doble = ahora - toque < 350; toque = ahora;
      if (doble) { M.recentrar(); brillo(); return; }   // doble toque: recentrar
      if (ORI) M.giro ? giroApagar() : giroEncender(true); else conectarMando(true);
    });
    document.body.appendChild(btn); pintar();
  }
  function panel() {
    const viejo = document.getElementById('mirada-panel'); if (viejo) { viejo.remove(); return; }
    const p = document.createElement('div'); p.id = 'mirada-panel';
    p.style.cssText = 'position:fixed;left:52px;top:50%;transform:translateY(-50%);z-index:2147483001;width:220px;padding:12px;border-radius:12px;' +
      'background:rgba(10,14,30,.9);border:1px solid rgba(180,220,255,.35);color:#dbe9ff;font:13px/1.3 sans-serif;backdrop-filter:blur(8px)';
    p.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>Mirada con el teléfono</b><span id="mp-x" style="cursor:pointer;padding:0 4px">×</span></div>' +
      '<button id="mp-on" style="width:100%;padding:6px;margin-bottom:10px;border-radius:8px;border:1px solid rgba(180,220,255,.5);background:transparent;color:inherit;cursor:pointer"></button>' +
      '<label style="display:block;margin-bottom:8px">Sensibilidad <span id="mp-sv"></span><input id="mp-s" type="range" min="0.1" max="1.5" step="0.05" style="width:100%"></label>' +
      '<label style="display:block;margin-bottom:10px">Quietud (en auto) <span id="mp-qv"></span><input id="mp-q" type="range" min="0" max="0.03" step="0.001" style="width:100%"></label>' +
      '<button id="mp-r" style="width:100%;padding:6px;border-radius:8px;border:1px solid rgba(180,220,255,.5);background:transparent;color:inherit;cursor:pointer">Recentrar</button>';
    document.body.appendChild(p);
    const on = p.querySelector('#mp-on'), s = p.querySelector('#mp-s'), q = p.querySelector('#mp-q');
    const sv = p.querySelector('#mp-sv'), qv = p.querySelector('#mp-qv');
    const pintarPanel = () => {
      on.textContent = M.giro ? 'Giroscopio: encendido (apagar)' : 'Giroscopio: apagado (encender)';
      s.value = SENS(); q.value = QUIETUD(); sv.textContent = SENS().toFixed(2); qv.textContent = QUIETUD().toFixed(3);
    };
    pintarPanel();
    on.onclick = () => { M.giro ? giroApagar() : giroEncender(true); setTimeout(pintarPanel, 60); };
    s.oninput = () => { guardar('mirada_sens', s.value); pintarPanel(); };
    q.oninput = () => { guardar('mirada_quietud', q.value); pintarPanel(); };
    p.querySelector('#mp-r').onclick = () => { M.recentrar(); brillo(); };
    p.querySelector('#mp-x').onclick = () => p.remove();
  }
  function pintar() {
    if (!btn) return; const on = M.giro || !!M.mando;
    btn.style.opacity = on ? '.9' : '.55'; btn.style.boxShadow = on ? '0 0 14px rgba(120,200,255,.55)' : 'none';
    btn.style.borderColor = on ? 'rgba(140,215,255,.8)' : 'rgba(180,220,255,.35)';
  }
  function brillo() { if (!btn) return; btn.style.boxShadow = '0 0 22px rgba(255,255,255,.8)'; setTimeout(pintar, 300); }
  if (document.body) boton(); else document.addEventListener('DOMContentLoaded', boton);

  // ── 1 · giroscopio del teléfono ──
  const R2 = Math.SQRT1_2;
  function qMul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
  function qEulerYXZ(x, y, z) {   // como THREE.Quaternion.setFromEuler(…,'YXZ')
    const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
    return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3];
  }
  function orientar(a, b, g, o) {   // la fórmula de DeviceOrientationControls
    const D = Math.PI / 180; let q = qEulerYXZ(b * D, a * D, -g * D);
    q = qMul(q, [-R2, 0, 0, R2]); const h = -o * D / 2; return qMul(q, [0, 0, Math.sin(h), Math.cos(h)]);
  }
  const orient = () => (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  // sensibilidad (0,1–1,5) y quietud (zona muerta en radianes), configurables desde el panel ◐ (mantener pulsado)
  const SENS = () => { const v = parseFloat(leer('mirada_sens', '0.5')); return isFinite(v) ? Math.min(1.5, Math.max(0.1, v)) : 0.5; };
  const QUIETUD = () => { const v = parseFloat(leer('mirada_quietud', '0.008')); return isFinite(v) ? Math.min(0.03, Math.max(0, v)) : 0.008; };
  function alGirar(ev) {
    if (!M.giro || ev.alpha === null) return;
    const q = orientar(ev.alpha, ev.beta, ev.gamma, orient());
    if (!M.ref) { M.ref = q; return; }
    const r = qMul([-M.ref[0], -M.ref[1], -M.ref[2], M.ref[3]], q);             // relativo a la calibración
    const [x, y, z, w] = r, m13 = 2 * (x * z + w * y), m33 = 1 - 2 * (x * x + y * y), m23 = 2 * (y * z - w * x);
    const pitch = Math.asin(Math.max(-1, Math.min(1, -m23))), yaw = Math.atan2(m13, m33);   // euler YXZ, sin balanceo
    let dy = yaw - M.gYr; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI;
    let dp = pitch - M.gPr;
    const z0 = QUIETUD();                                                       // zona muerta: el temblor del auto no mueve la vista
    if (Math.abs(dy) < z0) dy = 0; if (Math.abs(dp) < z0) dp = 0;
    M.gYr += dy * .2; M.gPr += dp * .2;                                         // suavizado (antes .5: dejaba pasar el temblor)
    M.gY = M.gYr * SENS(); M.gP = M.gPr * SENS();                               // sensibilidad: cuánto se mueve la vista por cada grado
  }
  async function giroEncender(pedido) {
    if (M.giro) return;
    try { if (pedido && typeof DeviceOrientationEvent.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch (_) { return; }
    M.giro = true; M.ref = null; M.gYr = M.gPr = 0; addEventListener('deviceorientation', alGirar); guardar('mirada_giro', '1'); pintar();
  }
  function giroApagar() { M.giro = false; removeEventListener('deviceorientation', alGirar); M.gY = M.gP = M.gYr = M.gPr = 0; M.ref = null; guardar('mirada_giro', '0'); pintar(); }
  addEventListener('orientationchange', () => { M.ref = null; });
  // encendido por defecto en el celular (en iPhone espera el primer toque, que es cuando el sistema deja pedir permiso)
  if (ORI && leer('mirada_giro', '0') === '1') {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const una = () => { removeEventListener('touchend', una, true); giroEncender(true); };
      addEventListener('touchend', una, true);
    } else giroEncender(false);
  }

  // ── 2 · segundo dedo: mientras un dedo maneja el joypad de la pantalla, otro arrastra la vista ──
  const ES_JOY = '.joy,.joy-zone,.joy-base,.joystick-zone,.joypad,.kp-stick,.stick,[id^="joy"],[id*="joystick"],[class*="joystick"],[data-joy]';
  const ES_UI = 'button,a,input,select,textarea,label,[role="button"],.swf-mini-btn,#mirada-btn';
  const dedos = { joy: new Set(), mira: null, x: 0, y: 0 };
  // el universo puede prestar su propio giro de cámara: window.miradaGirar(dx, dy, tactil), en píxeles.
  // Así la vista gira de verdad (y con ella el rumbo) en vez de volver sola al frente.
  const girarMundo = (dx, dy, tactil) => { if (typeof window.miradaGirar !== 'function') return false; if (dx || dy) window.miradaGirar(dx, dy, tactil); return true; };
  const sens = () => 3.2 / Math.max(320, Math.min(innerWidth, innerHeight));
  if (!TACTIL_PROPIO) {
    addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      const t = e.target && e.target.closest ? e.target : null;
      if (t && t.closest(ES_JOY)) { dedos.joy.add(e.pointerId); return; }
      if (dedos.joy.size && dedos.mira === null && !(t && t.closest(ES_UI))) {
        dedos.mira = e.pointerId; dedos.x = e.clientX; dedos.y = e.clientY; e.stopImmediatePropagation();
      }
    }, true);
    addEventListener('pointermove', (e) => {
      if (e.pointerId !== dedos.mira) return;
      const dx = e.clientX - dedos.x, dy = e.clientY - dedos.y;
      if (!girarMundo(dx, dy, true)) { const s = sens(); M.yaw -= dx * s; M.pitch = lim(M.pitch - dy * s); }
      dedos.x = e.clientX; dedos.y = e.clientY; tocar(); e.stopImmediatePropagation();
    }, true);
    const soltar = (e) => { dedos.joy.delete(e.pointerId); if (e.pointerId === dedos.mira) { dedos.mira = null; e.stopImmediatePropagation(); } };
    addEventListener('pointerup', soltar, true); addEventListener('pointercancel', soltar, true);
  }

  // ── 3 · notebook: mientras el mando mueve, arrastrar en el touchpad (o con el mouse) gira la vista ──
  let padMueve = 0;
  function leerPads() {
    const ps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of ps) { if (!p) continue; if (Math.hypot(p.axes[0] || 0, p.axes[1] || 0) > .22 || Math.hypot(p.axes[2] || 0, p.axes[3] || 0) > .22) padMueve = performance.now();
      if (p.buttons[17] && p.buttons[17].pressed && !M._clic17) { M.recentrar(); brillo(); } M._clic17 = !!(p.buttons[17] && p.buttons[17].pressed); }   // apretar el touchpad: recentrar
  }
  const padActivo = () => performance.now() - padMueve < 450;
  let raton = null;
  const tomarRaton = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (!e.buttons || !padActivo()) { raton = null; return; }
    if (raton) { const s = .0042; M.yaw -= (e.clientX - raton.x) * s; M.pitch = lim(M.pitch - (e.clientY - raton.y) * s); tocar(); }
    raton = { x: e.clientX, y: e.clientY }; e.stopImmediatePropagation();
  };
  addEventListener('pointermove', tomarRaton, true);
  addEventListener('mousemove', (e) => { if (e.buttons && padActivo()) e.stopImmediatePropagation(); }, true);
  addEventListener('pointerup', () => { raton = null; }, true);

  // ── 4 · mando PS4 / PS5 por WebHID: giroscopio y touchpad del propio mando ──
  const SONY = 0x054c, DUALSENSE = [0x0ce6, 0x0df2];
  async function conectarMando(pedido) {
    if (!HID) return;
    try {
      let devs = await navigator.hid.getDevices();
      devs = devs.filter(d => d.vendorId === SONY);
      if (!devs.length && pedido) devs = await navigator.hid.requestDevice({ filters: [{ vendorId: SONY }] });
      const d = devs[0]; if (!d) return;
      if (!d.opened) await d.open();
      if (!DUALSENSE.includes(d.productId)) { try { await d.receiveFeatureReport(0x02); } catch (_) {} }   // DS4 por Bluetooth: pide el reporte completo (con giroscopio)
      M.mando = d; M.bias = null; M.bN = 0; M.bS = [0, 0, 0]; M.tAnt = performance.now();
      d.addEventListener('inputreport', alReporte); pintar(); brillo();
    } catch (_) {}
  }
  function alReporte(e) {
    const d = e.data, ds = DUALSENSE.includes(e.device.productId);
    // posiciones del giroscopio y del primer toque, sin el id del reporte
    let g, t;
    if (ds) { if (e.reportId === 0x01) { g = 15; t = 32; } else if (e.reportId === 0x31) { g = 16; t = 33; } else return; }
    else { if (e.reportId === 0x01) { g = 12; t = 34; } else if (e.reportId === 0x11) { g = 14; t = 36; } else return; }
    if (d.byteLength < t + 4) return;
    const gx = d.getInt16(g, true), gy = d.getInt16(g + 2, true), gz = d.getInt16(g + 4, true);
    const ahora = performance.now(), dt = Math.min(.05, (ahora - M.tAnt) / 1000); M.tAnt = ahora;
    if (!M.bias) {                                       // primer medio segundo quieto: se mide el cero del sensor
      M.bS[0] += gx; M.bS[1] += gy; M.bS[2] += gz;
      if (++M.bN >= 60) M.bias = M.bS.map(v => v / M.bN); return;
    }
    const k = Math.PI / 180 / 16.4;                      // ±2000 °/s
    const vx = (gx - M.bias[0]) * k, vy = (gy - M.bias[1]) * k;
    if (Math.abs(vx) < .015 && Math.abs(vy) < .015) { M.bias[0] += (gx - M.bias[0]) * .01; M.bias[1] += (gy - M.bias[1]) * .01; }   // el cero se ajusta solo cuando está quieto
    else { M.yaw += vy * dt; M.pitch = lim(M.pitch + vx * dt); }
    // touchpad del mando: arrastrar mueve la vista
    const b0 = d.getUint8(t), libre = b0 & 0x80;
    if (!libre) {
      const x = d.getUint8(t + 1) | ((d.getUint8(t + 2) & 0x0f) << 8), y = (d.getUint8(t + 2) >> 4) | (d.getUint8(t + 3) << 4);
      if (M.tp) { const s = .0028; M.yaw -= (x - M.tp.x) * s; M.pitch = lim(M.pitch - (y - M.tp.y) * s); tocar(); }
      M.tp = { x, y };
    } else M.tp = null;
  }
  if (HID) {
    conectarMando(false);
    navigator.hid.addEventListener('connect', () => conectarMando(false));
    navigator.hid.addEventListener('disconnect', (e) => { if (M.mando === e.device) { M.mando = null; pintar(); } });
  }

  // ── 5 · teclas + mouse: con una tecla de avance apretada, mover el mouse sin clic gira la cámara ──
  // (arrastrar sigue igual que siempre: con un botón apretado manda el arrastre de cada universo)
  const AVANCE = /^(Key[WASDQEZX]|Arrow(Up|Down|Left|Right))$/, apretadas = new Map();
  const ESCRIBE = 'input,textarea,select,[contenteditable]:not([contenteditable="false"])';
  let previo = null;
  addEventListener('keydown', (e) => {
    if (!AVANCE.test(e.code) || e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest(ESCRIBE))) return;
    if (!apretadas.has(e.code)) apretadas.set(e.code, performance.now());
  }, true);
  addEventListener('keyup', (e) => { if (e.key === 'Meta') apretadas.clear(); else apretadas.delete(e.code); }, true);
  addEventListener('blur', () => { apretadas.clear(); previo = null; });
  document.addEventListener('mouseleave', () => { previo = null; });
  addEventListener('mousemove', (e) => {
    const p = previo; previo = { x: e.clientX, y: e.clientY };
    if (!p || e.buttons || !apretadas.size || !e.isTrusted) return;
    if (e.target.closest && e.target.closest(ES_UI)) return;
    const ahora = performance.now();
    for (const t of apretadas.values()) if (ahora - t > 120) { girarMundo(e.clientX - p.x, e.clientY - p.y, false); return; }   // un toque breve de tecla no gira nada
  }, true);

  // ── reloj: lee los mandos y, al soltar, la mirada arrastrada vuelve sola al frente ──
  let ant = performance.now();
  (function paso() {
    const ahora = performance.now(), dt = Math.min(.1, (ahora - ant) / 1000); ant = ahora;
    leerPads();
    const quieto = ahora - M.ultimo > 1400 && dedos.mira === null && !raton && !M.mando;
    if (quieto && (M.yaw !== 0 || M.pitch !== 0)) {
      const k = 1 - Math.exp(-dt / .9); M.yaw -= M.yaw * k; M.pitch -= M.pitch * k;
      if (Math.abs(M.yaw) < 1e-3 && Math.abs(M.pitch) < 1e-3) M.yaw = M.pitch = 0;
    }
    requestAnimationFrame(paso);
  })();
})();
