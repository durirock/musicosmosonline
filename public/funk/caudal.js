/* ============================================================================
   EL CAUDAL · un solo planeta que se adelanta a quien lo recorre
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   El mundo es uno: el relieve sale de los dibujos (Tinta Viva) y no tiene borde. Aquí se decide
   qué parte se teje, cuándo y con cuánto detalle, para que nunca se vea aparecer.

     1. EL TELAR trabaja aparte (Worker): alturas, normales, color, tinta y árboles se calculan
        fuera del hilo que dibuja. Si el navegador no lo permite, teje de a poco en el mismo hilo.
     2. SE ADELANTA: mide hacia dónde y qué tan rápido vas y teje primero lo que vas a ver.
     3. NADA APARECE: cada nivel de detalle nace con la forma exacta del anterior y se transforma
        con la distancia. En la orilla de lo tejido, el terreno fino ya coincide con el horizonte
        y se funde con él. Si algo falta, la orilla se acerca un poco; no hay hoyos.
     4. LOS DIBUJOS EMERGEN: cuando termina de leerse un dibujo, su isla sube del mar.
     5. EL EQUIPO: reconoce teléfono, computador, tarjeta gráfica, pantalla y touchpad; parte cerca
        de lo que el equipo puede y se afina midiendo los cuadros reales.
   ========================================================================== */
const Caudal = window.Caudal = (function () {
'use strict';
const S = CHUNK_SIZE, lim = THREE.MathUtils.clamp, U = { uPil: { value: new THREE.Vector2() }, uRad: { value: 0 }, uNace: { value: 1 }, uLi: { value: null }, uLiC: { value: new THREE.Vector4(0, 0, 1, 0) }, uFino: { value: new THREE.Vector4(60, 190, 650, 895) }, uLejo: { value: new THREE.Vector2(400, 600) }, uArb: { value: 0 } };
let activo = false;

/* ══ 5 · EL EQUIPO ═════════════════════════════════════════════════════════ */
/* pr: nitidez máxima · vd: radio en trozos · fino/medio: hasta dónde llega cada detalle · arb: bosque · pasto, pelo, som */
const NIV = [      // lejo: hasta dónde llega la malla de 5 m (después, 10 m) · bos: hasta dónde se ven los árboles
  { pr: 1.0,  vd: 6, fino: 1.5, medio: 1.9, lejo: 3.4, bos: 700,  arb: .45, pasto: .50, pelo: 2, som: 0 },
  { pr: 1.25, vd: 7, fino: 1.5, medio: 2.1, lejo: 3.8, bos: 820,  arb: .60, pasto: .70, pelo: 3, som: 0 },
  { pr: 1.5,  vd: 8, fino: 1.5, medio: 2.3, lejo: 4.4, bos: 950,  arb: .80, pasto: .85, pelo: 5, som: 1024 },
  { pr: 2.0,  vd: 9, fino: 1.6, medio: 2.7, lejo: 5.2, bos: 1100, arb: 1,   pasto: 1,   pelo: 7, som: 2048 },
  { pr: 2.0,  vd: 11, fino: 2.0, medio: 3.6, lejo: 7, bos: 1400, arb: 1,   pasto: 1,   pelo: 7, som: 2048 }
];
const EQ = { movil: IS_MOBILE, touchpad: false, gpu: '', nivel: 2, vista: 'v', de: { v: 2, a: 1 }, pr: 1, hz: 60, ms: 16 };
function reconocer(gl) {
  try { const x = gl.getExtension('WEBGL_debug_renderer_info'); EQ.gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (_) {}
  const g = EQ.gpu.toLowerCase(), nu = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || (EQ.movil ? 4 : 8); let n = EQ.movil ? 1 : 2, na;
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) n = 0;
  else if (EQ.movil) { if (/adreno \(tm\) (7[3-9]|8)\d|apple gpu|mali-g(7[1-9]|6[15]\d|[89]\d\d|7\d\d)|xclipse|immortalis/.test(g) && nu >= 6) n = 2; if (/adreno \(tm\) [345]\d\d|mali-(4|t)|mali-g5[127]|powervr/.test(g) || mem <= 2) n = 0; }
  else { if (/rtx|radeon rx|geforce gtx 1[0-9]|apple m\d|arc\b/.test(g) && nu >= 6) n = 3; if (/hd graphics|gma|mali|geforce (gt|8|9)\b/.test(g) || nu <= 2 || mem <= 2) n = 1; }
  try { const v = JSON.parse(localStorage.getItem('planetafunk.equipo5') || 'null'); if (v && v.g === EQ.gpu && NIV[v.v] && NIV[v.a]) { n = v.v; na = v.a; } } catch (_) {}
  if (!EQ.movil && /adreno/.test(g)) { M.techo.v = 4; n = Math.min(n, 3); }           // lo aprendido la última vez en este equipo
  EQ.de = { v: n, a: na === undefined ? Math.min(n, 1) : na }; EQ.nivel = n; EQ.pr = Math.min(devicePixelRatio || 1, NIV[n].pr);
}
const niv = () => NIV[EQ.nivel];
function aplica() {
  const n = niv(), d = devicePixelRatio || 1; EQ.pr = lim(EQ.pr, Math.min(1, d), Math.min(d, n.pr)); if (Math.abs(renderer.getPixelRatio() - EQ.pr) > .01) renderer.setPixelRatio(EQ.pr); anillos(); if (window.PF && PF.equipo) PF.equipo(n);
}
/* desde lo alto cada metro ocupa menos pantalla: los anillos de detalle se achican con la altura de la mirada */
let alta = 0; const cerca = r => Math.sqrt(Math.max(0, r * r - alta * alta));
function anillos() {
  const n = niv(), a = Math.max(VIEW.birdness > .4 ? (VIEW.aD || 0) : 0, (VIEW.eT || 0) * VIEW.eR) / S * .8; alta = Math.abs(a - alta) > .4 || !a ? a : alta;
  const m = Math.max(0, cerca(n.medio) - 1.42) * S, l = Math.max(0, cerca(n.lejo) - 1.42) * S; U.uFino.value.set(Math.max(20, (n.fino - 1.42) * S * .4), Math.max(40, (n.fino - 1.42) * S), m * .6, Math.max(1, m)); U.uLejo.value.set(l * .75, Math.max(1, l)); U.uArb.value = Math.min(U.uRad.value, n.bos * (a > 3 ? 2 : 1));
}
/* mide y afina. Lo que pesa es la malla, no los píxeles: primero suelta terreno y solo al final nitidez, nunca bajo 1.
   Un navegador que se queda en 30 parejos (batería, ahorro) no es un equipo lento: ahí no se rebaja nada */
const M = { v: [], calma: 0, espera: 12, prueba: 0, quieto: 4, sonda: null, largos: 0, techo: { v: 9, a: 9 } }, GP = { x: null, q: null, corre: false, v: [], n: 0 };
/* el tiempo real de la tarjeta gráfica, cuando el navegador lo cuenta: un cuadro de cada cuatro */
function reloj(abre) {
  const gl = renderer.getContext(); if (GP.x === null) { GP.x = (renderer.capabilities.isWebGL2 && gl.getExtension('EXT_disjoint_timer_query_webgl2')) || false; }
  if (!GP.x) return false; if (!abre) { if (GP.corre) { gl.endQuery(GP.x.TIME_ELAPSED_EXT); GP.corre = false; } return false; }
  if (GP.q) { if (!gl.getQueryParameter(GP.q, gl.QUERY_RESULT_AVAILABLE)) return false; const roto = gl.getParameter(GP.x.GPU_DISJOINT_EXT), ns = gl.getQueryParameter(GP.q, gl.QUERY_RESULT); gl.deleteQuery(GP.q); GP.q = null; if (!roto && ns > 0) { GP.v.push(ns / 1e6); if (GP.v.length > 15) GP.v.shift(); } }
  if (++GP.n % 4) return false; GP.q = gl.createQuery(); gl.beginQuery(GP.x.TIME_ELAPSED_EXT, GP.q); return GP.corre = true;
}
const gpu = () => GP.v.length < 8 ? null : GP.v.slice().sort((a, b) => a - b)[GP.v.length >> 1];
function baja(pasos) {
  const n = Math.max(0, EQ.nivel - pasos), un = Math.min(1, devicePixelRatio || 1); if (n !== EQ.nivel) EQ.nivel = n; else if (EQ.pr > un + .01) EQ.pr = un; else return false;
  M.quieto = 3; M.calma = 0; GP.v.length = 0; aplica(); return true;
}
function gobierna(ms) {
  const vista = VIEW.target === 0 || VIEW.eagle ? 'a' : 'v';      // volar y mirar desde lo alto pesan distinto: cada uno recuerda su nivel
  if (vista !== EQ.vista) { if (M.sonda !== null) EQ.nivel = M.sonda; M.sonda = null; EQ.de[EQ.vista] = EQ.nivel; EQ.vista = vista; EQ.nivel = EQ.de[vista]; EQ.pr = Math.min(devicePixelRatio || 1, niv().pr); M.v.length = GP.v.length = M.calma = M.prueba = M.largos = 0; M.quieto = 3; aplica(); return; }
  if (document.hidden || ms > 250) { M.v.length = 0; return; } M.quieto -= ms / 1000; if (M.quieto > 0) return; if (pend.n > 40) { M.v.length = 0; return; }      // mientras el mundo se teje no se juzga
  M.v.push(ms); if (M.v.length < 80) return; const o = M.v.slice().sort((a, b) => a - b), bajo = o[10], med = o[40], alto = o[66], g = gpu(); M.v.length = 0; EQ.ms = med; EQ.gpuMs = g; if (med < 9.5) EQ.hz = 120; else if (med < 12.5 && EQ.hz < 90) EQ.hz = 90;
  const nat = Math.min(devicePixelRatio || 1, niv().pr), treinta = Math.abs(med - 33.3) < 1.7 && bajo > 30.5;      // casi todos los cuadros a 33 ms: huele a tope
  const anda = VE.length() > 6 && !(window.Hondo && Hondo.dentro), tierra = anda && noise.get(FO.x, FO.y) > SEA_LEVEL, piso = vista === 'a' ? 0 : EQ.movil ? 1 : 2; M.largos = (anda || vista === 'a') && med < 22 && o.filter(x => x > 26).length >= 4 ? M.largos + 1 : 0;
  if (med < 24) EQ.tope = false;
  if (M.sonda !== null) { const n = M.sonda; M.sonda = null; if (treinta) { EQ.tope = true; EQ.nivel = n; EQ.pr = Math.min(devicePixelRatio || 1, NIV[n].pr); M.quieto = 3; aplica(); return; } recuerda(); return; }      // con mucho menos trabajo siguió igual: era un tope. Se devuelve todo
  if (treinta && (EQ.tope || (g !== null && g < 26))) { EQ.tope = true; return; }
  if (alto > 21.5) {
    if (M.prueba) M.espera = Math.min(120, M.espera * 2); M.prueba = 0; if (treinta && g === null && EQ.nivel > 0) { const n = EQ.nivel; baja(2); M.sonda = n; return; }
    if (baja(med > 45 ? 2 : 1)) recuerda();
  } else if (M.largos >= 2 && EQ.nivel > piso) { M.techo[vista] = EQ.nivel; M.prueba = M.largos = 0; baja(1); recuerda();      // va a 60 pero a tirones: ese nivel no es para este equipo
  } else if (tierra && EQ.nivel + 1 < M.techo[vista] && alto < 18.5 && (g === null || g < (EQ.nivel > 2 ? 6 : 9))) {      // quieto o sobre el mar todo parece liviano: solo se sube andando sobre tierra
    M.calma += med * 80 / 1000; M.prueba = 0;
    if (M.calma > M.espera) { M.calma = 0; if (EQ.pr < nat - .02) EQ.pr = nat; else if (EQ.nivel < NIV.length - 1 && !(EQ.movil && EQ.nivel >= 3)) { EQ.nivel++; EQ.pr = Math.max(EQ.pr, Math.min(devicePixelRatio || 1, niv().pr)); } else return; M.prueba = 1; M.quieto = 3; GP.v.length = 0; aplica(); recuerda(); } }
}
function recuerda() { EQ.de[EQ.vista] = EQ.nivel; try { localStorage.setItem('planetafunk.equipo5', JSON.stringify({ g: EQ.gpu, ...EQ.de })); } catch (_) {} }
/* touchpad: dos dedos miran alrededor (o arrastran el mapa) y pellizcar acerca. La rueda de un mouse sigue como siempre */
function manos() {
  let pista = 0; window.addEventListener('wheel', e => {
    if (MAP.open || (e.target.closest && e.target.closest('#settings-panel, #music-panel, #radio-panel, #terrain-editor, #map2d'))) return;
    const y = Math.abs(e.deltaY), rueda = e.deltaMode !== 0 || (e.deltaX === 0 && y >= 50 && (y % 100 < .01 || y % 120 < .01 || y % 53 < .01));
    pista = lim(pista + (e.ctrlKey ? 0 : rueda ? -3 : e.deltaX !== 0 || y < 40 ? 1 : 0), -6, 12); if (!EQ.touchpad && pista >= 5) { EQ.touchpad = true; setModeUI(document.body.dataset.mode || 'free'); } else if (EQ.touchpad && pista <= -5) EQ.touchpad = false;
    if (e.ctrlKey) { e.preventDefault(); e.stopPropagation(); uiWake(); viewAcerca(e.deltaY * .01); return; }
    if (EQ.touchpad && !rueda) { e.preventDefault(); e.stopPropagation(); const d = isMouseDown, l = lastMousePos; isMouseDown = true; lastMousePos = { x: 0, y: 0 }; onMouseMove({ clientX: -e.deltaX * .9, clientY: -e.deltaY * .9, shiftKey: e.shiftKey }); isMouseDown = d; lastMousePos = l; }
  }, { capture: true, passive: false });
}

/* ══ 1 · EL TELAR ══════════════════════════════════════════════════════════ */
/* Se copia entero dentro del Worker: solo puede usar lo que se le pasa en telarFuente() */
function telar(q) {
  const S = 160, tri = (a, b, c, d, x, z) => x + z <= 1 ? a + (d - a) * x + (b - a) * z : c + (b - c) * (1 - x) + (d - c) * (1 - z);     // misma diagonal que la malla
  const col = new THREE.Color(), L = TOPO.LIGHT, pinta = (h, isl, m, nx, ny, nz) => { topoColorAt(h, isl, m, col); const k = Math.min(1.25, Math.max(.35, .3 + nx * L.x + ny * L.y + nz * L.z)); col.multiplyScalar(1 + (k - 1) * TOPO.HILLSHADE * (h > SEA_LEVEL ? 1 : .4)); col.r = Math.min(1, col.r); col.g = Math.min(1, col.g); col.b = Math.min(1, col.b); };      // sin tope, un punto muy claro daba la vuelta y salía una mancha verde agua
  /* en un acantilado la costa salta de vértice en vértice: ahí la altura pasa a decir cuánta tierra hay alrededor, y la orilla sale pareja */
  const mixta = (H, j, W) => { const a = H[j] > SEA_LEVEL; return (H[j - 1] > SEA_LEVEL) !== a || (H[j + 1] > SEA_LEVEL) !== a || (H[j - W] > SEA_LEVEL) !== a || (H[j + W] > SEA_LEVEL) !== a; };
  const costa = (x, z, p) => { let t = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) t += Math.min(2, Math.max(-2, noise.get(x + a * p / 3, z + b * p / 3) - SEA_LEVEL)); return t / 9; };
  const E = S / 2;                                                 // paso del horizonte
  if (q.tipo === 'hz') {                                            // el horizonte: los mismos puntos que las esquinas y los medios de los trozos
    const n = q.N + 1, W = n + 2, H = new Float32Array(W * W), I = new Array(n * n), K = new Float32Array(n * n), R = new Float32Array(n * n), x0 = q.cx - q.N * E / 2, z0 = q.cz - q.N * E / 2, h = new Float32Array(n * n), nor = new Float32Array(n * n * 3), c = new Uint8Array(n * n * 3);
    for (let r = -1; r <= n; r++) for (let k = -1; k <= n; k++) { H[(r + 1) * W + k + 1] = noise.get(x0 + k * E, z0 + r * E); if (r >= 0 && r < n && k >= 0 && k < n) { I[r * n + k] = TINTA.lastIsland; R[r * n + k] = TINTA.lastCre; K[r * n + k] = TINTA.lastMask; } }
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const i = r * n + k, j = (r + 1) * W + k + 1; h[i] = H[j]; let nx = H[j - 1] - H[j + 1], ny = 2 * E, nz = H[j - W] - H[j + W]; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; nor[i * 3] = nx; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = nz; pinta(H[j] - R[i] * .7, I[i], K[i], nx, ny, nz); c[i * 3] = col.r * 255; c[i * 3 + 1] = col.g * 255; c[i * 3 + 2] = col.b * 255; }
    return { h, nor, c };
  }
  if (q.tipo === 'lienzo') {                                        // los trazos vistos desde lejos: color y tinta cada pocos metros, por franjas
    const n = q.n, p = q.p, W = n + 2, f = q.r1 - q.r0, H = new Float32Array(W * (f + 2)), c = new Uint8Array(n * f * 4), I = new Array(n * f), K = new Float32Array(n * f), R = new Float32Array(n * f), tin = new Float32Array(n * f);
    for (let r = -1; r <= f; r++) for (let k = -1; k <= n; k++) { H[(r + 1) * W + k + 1] = noise.get(q.x0 + k * p, q.z0 + (q.r0 + r) * p); if (r >= 0 && r < f && k >= 0 && k < n) { const i = r * n + k; I[i] = TINTA.lastIsland; R[i] = TINTA.lastCre; K[i] = TINTA.lastMask; tin[i] = Math.min(1, TINTA.lastInk); } }
    for (let r = 0; r < f; r++) for (let k = 0; k < n; k++) { const i = r * n + k, j = (r + 1) * W + k + 1; let nx = H[j - 1] - H[j + 1], ny = 2 * p, nz = H[j - W] - H[j + W]; const l = Math.hypot(nx, ny, nz); pinta(H[j] - R[i] * .7, I[i], K[i], nx / l, ny / l, nz / l); c[i * 4] = col.r * 255; c[i * 4 + 1] = col.g * 255; c[i * 4 + 2] = col.b * 255; const e = mixta(H, j, W) ? costa(q.x0 + k * p, q.z0 + (q.r0 + r) * p, p) : Math.min(2, Math.max(-2, H[j] - SEA_LEVEL)); c[i * 4 + 3] = 64 * (.5 + e / 4) + (e > 0 ? 190 * tin[i] : 0);      /* el cuarto canal: primero la costa, después la tinta */ }
    return { c };
  }
  const n = q.res, V = n + 1, W = V + 2, p = S / n, x0 = q.cx * S - S / 2, z0 = q.cz * S - S / 2, H = new Float32Array(W * W), pos = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), c = new Uint8Array(V * V * 3), ink = new Uint8Array(V * V), mo = new Float32Array(V * V * 4), cre = new Float32Array(V * V), isl = new Array(V * V), mk = new Float32Array(V * V);
  let mn = 1e9, mx = -1e9, tin = false;
  for (let r = -1; r <= V; r++) for (let k = -1; k <= V; k++) { const h = H[(r + 1) * W + k + 1] = noise.get(x0 + k * p, z0 + r * p); if (r < 0 || k < 0 || r >= V || k >= V) continue; const i = r * V + k; ink[i] = Math.min(255, TINTA.lastInk * 255); isl[i] = TINTA.lastIsland; cre[i] = TINTA.lastCre;      /* el color sale de la montaña, no del trazo: sin franjas anchas */ mk[i] = TINTA.lastMask; if (TINTA.lastMask > .05) tin = true; if (h < mn) mn = h; if (h > mx) mx = h; }
  const at = (r, k) => H[(r + 1) * W + k + 1], m = n / 2;
  /* la forma y la luz que tendrá este mismo suelo cuando sea horizonte: 3 × 3 puntos por trozo */
  const le = new Int8Array(V * V * 4), Q = [], NQ = []; for (let a = -1; a < 4; a++) for (let b = -1; b < 4; b++) Q.push((a < 0 || a > 2) && (b < 0 || b > 2) ? 0 : a >= 0 && a < 3 && b >= 0 && b < 3 ? at(a * m, b * m) : noise.get(x0 + b * E, z0 + a * E));
  for (let a = 1; a < 4; a++) for (let b = 1; b < 4; b++) { const x = Q[a * 5 + b - 1] - Q[a * 5 + b + 1], y = 2 * E, z = Q[a * 5 + b - 5] - Q[a * 5 + b + 5], l = Math.hypot(x, y, z); NQ.push([x / l, y / l, z / l]); }
  const celda = (f, r, k) => { const a = r >= m ? 1 : 0, b = k >= m ? 1 : 0; return tri(f(a, b), f(a + 1, b), f(a + 1, b + 1), f(a, b + 1), (k - b * m) / m, (r - a * m) / m); };
  for (let r = 0; r < V; r++) for (let k = 0; k < V; k++) {
    const i = r * V + k, h = n < 32 && mixta(H, (r + 1) * W + k + 1, W) ? SEA_LEVEL + costa(x0 + k * p, z0 + r * p, p) : at(r, k); for (let e = 0; e < 3; e++) le[i * 4 + e] = 127 * celda((a, b) => NQ[a * 3 + b][e], r, k); pos[i * 3] = k * p - S / 2; pos[i * 3 + 1] = h; pos[i * 3 + 2] = r * p - S / 2;
    let nx = at(r, k - 1) - at(r, k + 1), ny = 2 * p, nz = at(r - 1, k) - at(r + 1, k); if (n < 32) { nx = nx * .5 + (at(r - 1, k - 1) - at(r - 1, k + 1) + at(r + 1, k - 1) - at(r + 1, k + 1)) * .25; nz = nz * .5 + (at(r - 1, k - 1) - at(r + 1, k - 1) + at(r - 1, k + 1) - at(r + 1, k + 1)) * .25; }      /* luz más pareja en la malla gruesa: sin zigzag en las laderas */ const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; nor[i * 3] = nx; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = nz; pinta(h - cre[i] * .7, isl[i], mk[i], nx, ny, nz); c[i * 3] = col.r * 255; c[i * 3 + 1] = col.g * 255; c[i * 3 + 2] = col.b * 255;
    const r0 = r & ~1, k0 = k & ~1, pad = (r & 1) || (k & 1) ? tri(at(r0, k0), at(Math.min(n, r0 + 2), k0), at(Math.min(n, r0 + 2), Math.min(n, k0 + 2)), at(r0, Math.min(n, k0 + 2)), (k - k0) / 2, (r - r0) / 2) : h;
    mo[i * 4] = pad; mo[i * 4 + 1] = celda((a, b) => at(a * m, b * m), r, k); mo[i * 4 + 2] = n; mo[i * 4 + 3] = h;
  }
  let arb = null;                                                  // el bosque es siempre el mismo: cada sitio tiene su turno
  if (q.arb) { const o = []; for (let r = 0; r < 32; r++) for (let k = 0; k < 32; k++) { const a = q.cx * 32 + k, b = q.cz * 32 + r, x = (k + tintaHash(a, b, 11)) * 5, z = (r + tintaHash(a, b, 12)) * 5, wx = x0 + x, wz = z0 + z, ra = tintaHash(a, b, 13) * (1.75 - ecoForest(wx, wz)) * (Math.sin(wx * .021 + Math.sin(wz * .013) * 2) * Math.cos(wz * .019 + Math.sin(wx * .011) * 2) > .3 ? .32 : 1.35);      /* en arboledas, con claros entre medio */ if (ra >= q.tope * 4) continue; const i = Math.round(z / p) * V + Math.round(x / p), e = pos[i * 3 + 1] - SEA_LEVEL; if (e < 3 || e > 150 || nor[i * 3 + 1] < .85) continue; o.push([ra, x - S / 2, noise.get(wx, wz), z - S / 2, .7 + tintaHash(a, b, 14) * .6]); } o.sort((a, b) => a[0] - b[0]); arb = new Float32Array(o.length * 5); o.forEach((t, i) => arb.set(t, i * 5)); }
  return { pos, nor, c, ink, mo, le, mn, mx, tin, arb };
}
function telarFuente() {
  const col = t => t.map(([h, c]) => [h, [c.r, c.g, c.b]]);
  return `const THREE={Color:class{constructor(r,g,b){this.r=r||0;this.g=g||0;this.b=b||0}copy(c){this.r=c.r;this.g=c.g;this.b=c.b;return this}lerp(c,t){this.r+=(c.r-this.r)*t;this.g+=(c.g-this.g)*t;this.b+=(c.b-this.b)*t;return this}multiplyScalar(k){this.r*=k;this.g*=k;this.b*=k;return this}},MathUtils:{clamp:(x,a,b)=>x<a?a:x>b?b:x}};
const tab=t=>t.map(([h,c])=>[h,new THREE.Color(c[0],c[1],c[2])]);const SEA_LEVEL=${SEA_LEVEL};const TOPO={MAX_DEPTH:${TOPO.MAX_DEPTH},HILLSHADE:${TOPO.HILLSHADE},LIGHT:${JSON.stringify(TOPO.LIGHT)},LAND:tab(${JSON.stringify(col(TOPO.LAND))}),SEA:tab(${JSON.stringify(col(TOPO.SEA))})};
const TINTA=${JSON.stringify({ FILES: TINTA.FILES, SPAWN_FILE: TINTA.SPAWN_FILE, CELL: TINTA.CELL, SIZE_MIN: TINTA.SIZE_MIN, SIZE_MAX: TINTA.SIZE_MAX, PROB: TINTA.PROB, PROB_MIXTO: TINTA.PROB_MIXTO, EDGE: TINTA.EDGE, BASE_KEEP: TINTA.BASE_KEEP, WARP: TINTA.WARP, MODE: TINTA.MODE, lastInk: 0, lastMask: 0, drawings: [] })};TINTA.islands=new Map();TINTA.byFile=new Map();TINTA.failed=new Set();
const tintaSS=${tintaSS.toString()};${[tintaBilinear, tintaHash, tintaCellFile, tintaIsland, tintaSample, tintaPaperHeight, topoColor, topoColorTbl, smoothstep, topoColorAt, ecoForest, telar].map(f => f.toString()).join(';\n')};
const _terrC=new THREE.Color();const noise={seed:${noise.seed}};noise.base=${noise.base.toString()};noise.get=${noise.get.toString()};
onmessage=e=>{const m=e.data;if(m.tipo==='dibujo'){const d=m.d;d.cfg.landC=tab(d.cfg.landC);d.cfg.seaC=tab(d.cfg.seaC);const v=TINTA.byFile.get(d.file);if(v)TINTA.drawings.splice(TINTA.drawings.indexOf(v),1);TINTA.byFile.set(d.file,d);TINTA.drawings.push(d);TINTA.islands.clear();return}
if(m.tipo==='carta'){const d=TINTA.byFile.get(m.file);if(d){d.height=m.height;d.cfg=m.cfg;d.cfg.landC=tab(d.cfg.landC);d.cfg.seaC=tab(d.cfg.seaC);TINTA.islands.clear()}return}
if(m.tipo==='mar'){TOPO.SEA=tab(m.sea);return}
if(m.tipo==='modo'){TINTA.MODE=m.modo;TINTA.failed=new Set(m.falta);TINTA.islands.clear();return}
let r;try{r=telar(m)}catch(x){postMessage({id:m.id,err:String(x&&x.stack||x)});return}postMessage({id:m.id,r},Object.values(r).filter(a=>a&&a.buffer).map(a=>a.buffer))};`;
}
let ver = 0, obreros = [], nid = 0, enCurso = new Map(), modoEnv = '', enviados = new Map();
function contrata() {
  try { const u = URL.createObjectURL(new Blob([telarFuente()], { type: 'text/javascript' })), n = !EQ.movil && (navigator.hardwareConcurrency || 4) >= 6 && (navigator.deviceMemory || 8) >= 8 ? 2 : 1;
    for (let i = 0; i < n; i++) { const w = new Worker(u); w.carga = 0; w.onmessage = e => { const j = enCurso.get(e.data.id); enCurso.delete(e.data.id); if (!j) return; w.carga--; if (e.data.err) { console.warn('El telar', e.data.err); despide(); return; } j.fin(e.data.r); }; w.onerror = e => { e.preventDefault && e.preventDefault(); console.warn('El telar', e.message); despide(); }; obreros.push(w); } } catch (_) { obreros = []; }
}
function despide() { obreros.forEach(w => { try { w.terminate(); } catch (_) {} }); obreros = []; enCurso.clear(); pedidos.clear(); llegados.length = 0; lote = null; hzPide = false; hzViejo = true; }      // sin Worker, el mismo telar trabaja aquí, de a un trozo
const plano = c => Object.assign(terrSerialize(c), { landC: c.landC.map(([h, x]) => [h, [x.r, x.g, x.b]]), seaC: c.seaC.map(([h, x]) => [h, [x.r, x.g, x.b]]) });
function alDia() {                                                 // el telar lee los mismos dibujos que el vuelo; uno por cuadro
  if (!obreros.length) return true; const mo = TINTA.MODE + TINTA.failed.size; if (mo !== modoEnv) { modoEnv = mo; ver++; obreros.forEach(w => w.postMessage({ tipo: 'modo', modo: TINTA.MODE, falta: [...TINTA.failed] })); }
  for (const d of TINTA.drawings) { const v = enviados.get(d.file); if (v === d) continue; enviados.set(d.file, d); ver++; const m = { tipo: 'dibujo', d: { file: d.file, W: d.W, H: d.H, D: d.D, SW: d.SW, SH: d.SH, sk: d.sk, P: d.P, sharp: d.sharp, broad: d.broad, height: d.height, cfg: plano(d.cfg) } }; obreros.forEach(w => w.postMessage(m)); return false; } return true;
}
function cartaNueva(file) { const d = TINTA.byFile.get(file); if (!d || enviados.get(file) !== d) return; ver++; obreros.forEach(w => w.postMessage({ tipo: 'carta', file, height: d.height, cfg: plano(d.cfg) })); }
function mar() { ver++; obreros.forEach(w => w.postMessage({ tipo: 'mar', sea: TOPO.SEA.map(([h, c]) => [h, [c.r, c.g, c.b]]) })); chunks.forEach((c, k) => { if (!regenQueue.includes(k)) regenQueue.push(k); }); hzViejo = true; }      // otra carta para el mar: se teje de nuevo sin cortes
let turnoLocal = [];
function encarga(m, fin) {
  if (!obreros.length) { turnoLocal.push([m, fin]); return; } const w = obreros.reduce((a, b) => b.carga < a.carga ? b : a); m.id = ++nid; w.carga++; enCurso.set(m.id, { fin }); w.postMessage(m);
}

/* ══ 3 · LA PIEL QUE SE TRANSFORMA ═════════════════════════════════════════ */
const GLD = `uniform vec3 uBoca; uniform vec2 uPil; uniform float uRad,uNace; varying vec2 vXZ; float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }\n`;
const LIE = 'uniform sampler2D uLi; uniform vec4 uLiC; vec4 lienzo(vec2 p){ vec2 l=(p-uLiC.xy)/uLiC.z, o=abs(l-.5); float w=uLiC.w*(1.-smoothstep(.44,.495,max(o.x,o.y))); return w>0.?vec4(texture2D(uLi,l).rgb,w):vec4(0.); }\n';
function fino(s) {
  Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec4 aMorf; attribute vec4 aNorL; float gY=0.; uniform vec2 uPil; uniform float uRad,uNace; uniform vec4 uFino; uniform vec2 uLejo; varying vec2 vXZ;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
    objectNormal=normalize(mix(objectNormal,aNorL.xyz,smoothstep(uRad-460.,uRad-185.,distance((modelMatrix*vec4(position,1.)).xz,uPil))));`).replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec2 w=(modelMatrix*vec4(position,1.)).xz; vXZ=w; float d=distance(w,uPil), k=0.; if(aMorf.z>100.) k=smoothstep(uFino.x,uFino.y,d); else if(aMorf.z>50.) k=smoothstep(uFino.z,uFino.w,d); else if(aMorf.z>25.) k=smoothstep(uLejo.x,uLejo.y,d);
      float cae=position.y; float y=mix(cae,aMorf.x,k); float mar=${SEA_LEVEL.toFixed(2)}, e=y-mar; y=mix(y,mix(y,aMorf.y,smoothstep(uRad-460.,uRad-185.,d)),smoothstep(3.,14.,abs(e))); y=e<0.?min(y,mar+max(e,-1.)):max(y,mar+min(e,1.)); gY=y-cae; if(e<0.) y+=max((y-mar)*min(d*.005,12.),-14.)*(1.-smoothstep(uRad-420.,uRad-170.,d));      // de lejos el fondo baja un poco: agua y arena no se disputan la orilla
      transformed.y+=(y-cae)+(aMorf.w-cae)*(1.-uNace); }`);
  s.fragmentShader = GLD + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(1.-smoothstep(uRad-160.,uRad-20.,distance(vXZ,uPil))<=ign(gl_FragCoord.xy)) discard; if(distance(vXZ,uBoca.xy)<uBoca.z) discard;');
  s.fragmentShader = LIE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 { float kL=smoothstep(uRad-460.,uRad-185.,distance(vXZ,uPil)); if(kL>0.){ vec4 t=lienzo(vXZ); diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,t.a*kL); } }`);
}
function orilla(s) {       // el agua de cerca se funde en la misma orilla
  Object.assign(s.uniforms, U); s.vertexShader = 'varying vec2 vXZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vXZ=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader = GLD + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(1.-smoothstep(uRad-160.,uRad-20.,distance(vXZ,uPil))<=ign(gl_FragCoord.xy)) discard;');
}
function lejos(s, agua) {        // el horizonte ocupa justo lo que el terreno fino deja, con los trazos pintados encima
  Object.assign(s.uniforms, U); s.vertexShader = 'attribute float aAntes; varying vec2 vXZ; uniform float uNace;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vXZ=(modelMatrix*vec4(position,1.)).xz; transformed.y+=(aAntes-position.y)*(1.-uNace)${agua ? '' : '-.45'};`);
  s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n ' + (agua ? 'if(1.-smoothstep(uRad-160.,uRad-20.,distance(vXZ,uPil))>ign(gl_FragCoord.xy)) discard;' : 'if(distance(vXZ,uPil)<uRad-163.||distance(vXZ,uBoca.xy)<uBoca.z) discard;'));
  if (agua) { s.fragmentShader = GLD + LIE + s.fragmentShader.replace('#include <fog_fragment>', `{ vec4 t=lienzo(vXZ); gl_FragColor.a*=mix(1.,1.-smoothstep(.115,.135,texture2D(uLi,(vXZ-uLiC.xy)/uLiC.z).a),t.a); }      // la costa lejana la dibuja el lienzo, no la malla: sin dientes
      #include <fog_fragment>`); if (window.PF) PF.agua(s, true); }
  else { s.fragmentShader = GLD + 'uniform sampler2D uLi; uniform vec4 uLiC; uniform float uTopoInk;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float vInk=0., mojado=0.; { vec2 l=(vXZ-uLiC.xy)/uLiC.z; vec2 o=abs(l-.5); float w=uLiC.w*(1.-smoothstep(.44,.495,max(o.x,o.y))); if(w>0.){ vec4 t=texture2D(uLi,l); diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,w); vInk=clamp((t.a-.251)/.745,0.,1.)*w; mojado=w*(1.-smoothstep(.115,.135,t.a)); } }
      #include <suelo>
      
#ifdef ENERGIA
 tintaPinta(diffuseColor.rgb,vMu.xz,vInk,uTopoInk);
#else
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.055,.045),min(1.,vInk)*uTopoInk);
#endif
`).replace('#include <logdepthbuf_fragment>', `#include <logdepthbuf_fragment>
 gl_FragDepthEXT=gl_FragCoord.z;`).replace('#include <fog_fragment>', `if(mojado>.5) gl_FragDepthEXT=1.-(1.-gl_FragCoord.z)/(1.+70./max(1.,vViewPosition.z));      // donde el lienzo dice mar, el suelo se hunde y el agua lo cubre entero
 #include <fog_fragment>`); s.uniforms.uTopoInk = TOPO_U.uTopoInk; if (window.PF) PF.terreno(s, true); }
  worldCurvatureShader.onBeforeCompile(s);
}
function hoja(s) {         // los árboles brotan con la distancia, cada uno a su turno
  Object.assign(s.uniforms, U); s.vertexShader = 'uniform vec3 uBoca; uniform vec2 uPil; uniform float uArb;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec2 w=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz; float t=fract(sin(dot(w,vec2(12.9898,78.233)))*43758.5453)*170.; float k=1.-smoothstep(uArb-560.+t,uArb-300.+t,distance(w,uPil)); if(distance(w,uBoca.xy)<uBoca.z+9.) k=0.; transformed*=k; if(k<=0.) transformed.y-=2000.; }`);
}

/* ══ 2 · ADELANTARSE ═══════════════════════════════════════════════════════ */
const pedidos = new Map(), llegados = [], FO = new THREE.Vector2(), PR = new THREE.Vector2(), VE = new THREE.Vector2(), ANT = new THREE.Vector2(1e9, 0); let tP = 0, radio = 0, lote = null, IDXS = {}, FALDA = {}, POZO = { 16: [], 32: [], 64: [], 128: [] };
let abajo = false;                                                  // el tejido más fino solo sirve cerca del suelo: volando alto no se teje ni se dibuja
function altura() { const P = camera.position, h = P.y - Math.max(SEA_LEVEL, noise.get(P.x, P.z)); abajo = isWalking || h < (abajo ? 95 : 65); }
const resPara = d => { const n = niv(); return abajo && !alta && d <= n.fino ? 128 : d <= cerca(n.medio) ? 64 : d <= cerca(n.lejo) ? 32 : 16; };
function pide(cx, cz, res, por) { const k = cx + ',' + cz; const vr = ver; pedidos.set(k, res); encarga({ tipo: 'trozo', cx, cz, res, arb: !chunks.has(k) || por === 'dibujo', tope: ECO_RANK_MAX }, r => { if (vr !== ver) { pedidos.delete(k); if (por === 'dibujo' && lote) { if (chunks.has(k)) pide(cx, cz, res, por); else faltan.delete(k); } return; } llegados.push({ k, cx, cz, res, r, por, vr }); }); }
function mallaIdx(n) { if (IDXS[n]) return IDXS[n]; const V = n + 1, a = new Uint16Array(n * n * 6); let q = 0; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const i = r * V + c; a[q++] = i; a[q++] = i + V; a[q++] = i + 1; a[q++] = i + V; a[q++] = i + V + 1; a[q++] = i + 1; } return IDXS[n] = a; }
function bordes(n) { if (FALDA[n]) return FALDA[n]; const V = n + 1, e = []; for (let k = 0; k <= n; k++) e.push(k); for (let k = 0; k <= n; k++) e.push(n * V + k); for (let k = 0; k <= n; k++) e.push(k * V); for (let k = 0; k <= n; k++) e.push(k * V + n); const x = []; for (let b = 0; b < 4; b++) for (let k = 0; k < n; k++) { const i = (b * V + k) * 2; x.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); } return FALDA[n] = { e, x: new Uint16Array(x) }; }
function nuevoTejido(n) {
  const V = n + 1, f = bordes(n), m = f.e.length * 2, A = (N, t, k, no) => new THREE.BufferAttribute(new t(N * k), k, no), g = new THREE.BufferGeometry(), s = new THREE.BufferGeometry();
  [[g, V * V], [s, m]].forEach(([x, N]) => { x.setAttribute('position', A(N, Float32Array, 3)); x.setAttribute('normal', A(N, Float32Array, 3)); x.setAttribute('color', A(N, Uint8Array, 3, true)); x.setAttribute('aMorf', A(N, Float32Array, 4)); x.setAttribute('aNorL', A(N, Int8Array, 4, true)); x.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 300); }); g.setAttribute('aInk', A(V * V, Uint8Array, 1, true)); g.setIndex(new THREE.BufferAttribute(mallaIdx(n), 1)); s.setIndex(new THREE.BufferAttribute(f.x, 1));
  const gr = new THREE.Group(), t = new THREE.Mesh(g, globalTerrainMat), sk = new THREE.Mesh(s, globalSkirtMat), w = new THREE.Mesh(globalWaterGeo, globalWaterMat); w.position.y = SEA_LEVEL; gr.add(t, sk, w); return { gr, g, s, t, w, sk, n };
}
function viste(T, r) {
  const A = T.g.attributes, B = T.s.attributes; A.position.array = r.pos; A.normal.array = r.nor; A.color.array = r.c; A.aInk.array = r.ink; A.aMorf.array = r.mo; A.aNorL.array = r.le; for (const k in A) A[k].needsUpdate = true;
  const e = bordes(T.n).e; for (let j = 0; j < e.length; j++) { const i = e[j]; for (let b = 0; b < 2; b++) { const q = j * 2 + b; for (let c = 0; c < 3; c++) { B.position.array[q * 3 + c] = r.pos[i * 3 + c]; B.normal.array[q * 3 + c] = r.nor[i * 3 + c]; B.color.array[q * 3 + c] = r.c[i * 3 + c]; B.aNorL.array[q * 4 + c] = r.le[i * 4 + c]; } B.position.array[q * 3 + 1] -= b * 26; for (let c = 0; c < 4; c++) B.aMorf.array[q * 4 + c] = r.mo[i * 4 + c] - (c === 2 ? 0 : b * 26); } } for (const k in B) B[k].needsUpdate = true;
  const cy = (r.mn + r.mx) / 2, ra = Math.hypot(114, (r.mx - r.mn) / 2 + 26) + 150; [T.g, T.s].forEach(x => { x.boundingSphere.center.set(0, cy - 60, 0); x.boundingSphere.radius = ra; }); T.w.visible = r.mn < SEA_LEVEL + 1.5;
}
function bosque(a) {
  const n = a.length / 5; if (!n) return null; const T = { trunk: null, leaf: null, lod: niv().arb, areaK: 4, count: 0, ranks: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n), pz: new Float32Array(n), sc: new Float32Array(n) };
  for (let i = 0; i < n; i++) { T.ranks[i] = a[i * 5]; T.px[i] = a[i * 5 + 1]; T.py[i] = a[i * 5 + 2]; T.pz[i] = a[i * 5 + 3]; T.sc[i] = a[i * 5 + 4]; }
  PF.bosque(T, n); const m = ecoTreeThreshold(ECO.shown) * T.lod * 4; while (T.count < n && T.ranks[T.count] < m) T.count++; T.cuenta(T.count); return T;
}
function guarda(c) { scene.remove(c.mesh); if (c.trees) { c.mesh.remove(c.trees.trunk, c.trees.leaf); } if (POZO[c.res].length < 40) POZO[c.res].push(c.tej); else { c.tej.g.dispose(); c.tej.s.dispose(); } }
function instala(p) {
  const v = chunks.get(p.k), T = POZO[p.res].pop() || nuevoTejido(p.res); if (p.por === 'dibujo' && v) antesDe(p.r, p.res, v); viste(T, p.r); T.gr.position.set(p.cx * S, 0, p.cz * S); T.t.receiveShadow = false; let ar = v && v.trees;
  if (p.r.arb) { if (ar) suelta(ar); ar = bosque(p.r.arb); } if (v) guarda(v); if (ar) T.gr.add(ar.trunk, ar.leaf); T.sube = p.por === 'dibujo' && !!v; scene.add(T.gr); chunks.set(p.k, { mesh: T.gr, terrainGeo: T.g, ready: true, key: p.k, res: p.res, ink: p.r.tin, trees: ar, tej: T, cx: p.cx, cz: p.cz, h: p.r.pos });
  if (!v && Math.random() > .55) { const n = activeClouds.length; createCloud(p.cx, p.cz, p.k, Math.hypot(p.cx * S - FO.x, p.cz * S - FO.y) > 1100); for (let i = n; i < activeClouds.length; i++) activeClouds[i].edad = 0; }
}
function suelta(t) { ECO.growth = ECO.growth.filter(g => g.T !== t); [t.trunk, t.leaf].forEach(m => { m.parent && m.parent.remove(m); m.dispose(); }); }
function antesDe(r, n, v) { const m = v.res, o = v.h, V = n + 1, W = m + 1; for (let a = 0; a < V; a++) for (let b = 0; b < V; b++) { const i = Math.round(a * m / n) * W + Math.round(b * m / n); r.mo[(a * V + b) * 4 + 3] = o[i * 3 + 1]; } }
function olvida(k, c) {
  const f = activeClouds.filter(x => x.chunkKey === k); f.forEach(x => { cloudsRoot.remove(x.mesh); x.mesh.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); x.mat.dispose(); x.rainMat.dispose(); }); if (f.length) activeClouds = activeClouds.filter(x => x.chunkKey !== k);
  if (c.trees) suelta(c.trees); c.trees = null; guarda(c); chunks.delete(k); huecos = null;
}
const pend = { n: 0 };
function cuadro(dt) {
  if (!activo) return; FO.set(VIEW.focusX, VIEW.focusZ); const salto = FO.distanceTo(ANT) > 700; if (dt > 0 && !salto) { VE.x += ((FO.x - ANT.x) / dt - VE.x) * Math.min(1, dt * 2.5); VE.y += ((FO.y - ANT.y) / dt - VE.y) * Math.min(1, dt * 2.5); } else if (salto) VE.set(0, 0); ANT.copy(FO);
  const v = VE.length(), ade = Math.min(v * 5, S * 5); PR.copy(FO); if (v > 1) PR.addScaledVector(VE, ade / v); U.uPil.value.copy(FO);
  /* ponerse lo que ya llegó: poco por cuadro, para no tironear */
  const t0 = performance.now(), tope = chunks.size < 60 ? 9 : 3.2, cupo = chunks.size < 60 ? 1e6 : llegados.length > 24 ? 9000 : 4000; let carga = 0; llegados.sort((a, b) => (a.cx * S - FO.x) ** 2 + (a.cz * S - FO.y) ** 2 - (b.cx * S - FO.x) ** 2 - (b.cz * S - FO.y) ** 2);
  while (llegados.length && performance.now() - t0 < tope && carga < cupo) { const p = llegados.shift(); carga += p.res * p.res; pedidos.delete(p.k); if (p.vr !== ver) { if (p.por === 'dibujo' && lote && chunks.has(p.k)) pide(p.cx, p.cz, p.res, p.por); continue; } if (p.por === 'dibujo') { lote && lote.push(p); continue; } instala(p); huecos = null; }
  if (!obreros.length && turnoLocal.length) { const [m, fin] = turnoLocal.shift(); if (window.Hondo) Hondo.crudo = true; const r = telar(m); if (window.Hondo) Hondo.crudo = false; fin(r); }
  tP -= dt; const libre = obreros.length ? obreros.length * 3 - enCurso.size : turnoLocal.length ? 0 : 1; if (!alDia()) { orillaNueva(dt); return; }
  horizontePide();
  if (libre > 0 && (tP <= 0 || pend.n)) {
    tP = .12; altura(); anillos(); const VD = VIEW_DISTANCE, fx = Math.round(FO.x / S), fz = Math.round(FO.y / S), qx = Math.round(PR.x / S), qz = Math.round(PR.y / S), q = [], mx = Math.max(fx, qx) + VD, mz = Math.max(fz, qz) + VD, ex = v > 1 ? VE.x / v : 0, ez = v > 1 ? VE.y / v : 0, mix = -Math.sin(cameraRotY), miz = -Math.cos(cameraRotY);
    for (let x = Math.min(fx, qx) - VD; x <= mx; x++) for (let z = Math.min(fz, qz) - VD; z <= mz; z++) { const da = Math.hypot(x - fx, z - fz), db = Math.hypot(x - qx, z - qz); if (da > VD && db > VD) continue; const k = x + ',' + z, c = chunks.get(k), quiero = resPara(Math.min(da, db + 1)); if (pedidos.has(k)) continue; if (c && (c.res === quiero || (c.res > quiero && resPara(da - 1.5) >= c.res))) continue;
      const rx = (x * S - FO.x) / S, rz = (z * S - FO.y) / S; q.push([da - (rx * ex + rz * ez) * Math.min(.55, v / 60) - (rx * mix + rz * miz) * .22 + (c ? (c.res > quiero ? 14 : 3) : 0), x, z, quiero]); }
    q.sort((a, b) => a[0] - b[0]); pend.n = q.length; for (let i = 0; i < Math.min(libre, q.length); i++) pide(q[i][1], q[i][2], q[i][3]);
    for (const [k, c] of chunks) if (Math.hypot(c.cx - fx, c.cz - fz) > VD + 1.6 && Math.hypot(c.cx - qx, c.cz - qz) > VD + 1.6) olvida(k, c);
  }
  if (!pend.n && !lote && enCurso.size + turnoLocal.length < 2) lienzo(); if (liTex) U.uLiC.value.w = Math.min(1, U.uLiC.value.w + dt / 2.5);
  renace(dt); orillaNueva(dt); losasMira(); poda();
}
let huecos = null, hk = '';
/* la orilla: hasta donde lo tejido está completo. Avanza suave y nunca deja un hoyo */
function orillaNueva(dt) {
  const fx = Math.round(FO.x / S), fz = Math.round(FO.y / S), VD = VIEW_DISTANCE, kk = fx + ',' + fz + ',' + VD; let m = (VD - .75) * S;
  if (!huecos || hk !== kk) { hk = kk; huecos = []; for (let x = fx - VD; x <= fx + VD; x++) for (let z = fz - VD; z <= fz + VD; z++) if (Math.hypot(x - fx, z - fz) <= VD && !chunks.has(x + ',' + z)) huecos.push(x, z); }
  for (let i = 0; i < huecos.length; i += 2) { const a = Math.max(0, Math.abs(huecos[i] * S - FO.x) - S / 2), b = Math.max(0, Math.abs(huecos[i + 1] * S - FO.y) - S / 2), d = Math.hypot(a, b); if (d < m) m = d; }
  radio = m < radio ? m : Math.min(m, radio + Math.max(260, radio * .9) * dt); U.uRad.value = HZlisto ? radio : 1e6; if (window.PF) PF.W.uNubR.value = (VD - .5) * S;
}

/* ══ 4 · LOS DIBUJOS EMERGEN ═══════════════════════════════════════════════ */
let HZlisto = false, hzPide = false, hzViejo = true, hzNuevo = null, hzSube = false, hzC = [1e9, 1e9];
function horizontePide() {
  if (hzPide || U.uNace.value < 1 || hzNuevo) return; const cx = Math.round(FO.x / S) * S + S / 2, cz = Math.round(FO.y / S) * S + S / 2; if (!hzViejo && Math.hypot(PR.x - hzC[0], PR.y - hzC[1]) < 1300) return;
  hzPide = true; const sube = hzViejo && HZlisto; hzViejo = false; const px = Math.round((FO.x * .4 + PR.x * .6) / S) * S + S / 2, pz = Math.round((FO.y * .4 + PR.y * .6) / S) * S + S / 2; const vr = ver; encarga({ tipo: 'hz', N: HZ.N, cx: px, cz: pz }, r => { hzPide = false; if (vr !== ver) { hzViejo = true; return; } hzNuevo = { r, cx: px, cz: pz, sube }; if (!lote) { ponHorizonte(sube); } });
}
function ponHorizonte(sube) {
  const q = hzNuevo; if (!q) return; hzNuevo = null; const g = HZ.mesh.geometry, A = g.attributes, n = HZ.N + 1, v = A.position.array, an = A.aAntes.array, dx = (q.cx - hzC[0]) / (S / 2), dz = (q.cz - hzC[1]) / (S / 2), vh = sube ? Float32Array.from({ length: n * n }, (_, i) => v[i * 3 + 1]) : null;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const i = r * n + c, a = r + dz, b = c + dx; an[i] = sube && a >= 0 && b >= 0 && a < n && b < n ? vh[a * n + b] : q.r.h[i]; v[i * 3 + 1] = q.r.h[i]; }
  A.normal.array = q.r.nor; A.color.array = q.r.c; for (const k in A) A[k].needsUpdate = true; if (!sube) A.aAntes.version--; HZ.mesh.position.set(q.cx, 0, q.cz); HZ.water.position.set(q.cx, SEA_LEVEL - .35, q.cz); hzC = [q.cx, q.cz]; HZ.cx = q.cx; HZ.cz = q.cz; HZ.mesh.visible = HZ.water.visible = true; HZlisto = true; if (sube && U.uNace.value >= 1) U.uNace.value = 0;
}
let faltan = new Set();
function renace(dt) {
  if (regenQueue.length && !lote && U.uNace.value >= 1 && !hzPide && !hzNuevo) { lote = []; faltan = new Set(regenQueue.filter(k => chunks.has(k))); regenQueue.length = 0; hzViejo = true; [...faltan].forEach(k => { const c = chunks.get(k); pide(c.cx, c.cz, c.res, 'dibujo'); }); }
  if (lote && lote.length >= [...faltan].filter(k => chunks.has(k)).length && hzNuevo) { const l = lote; lote = null; l.filter(p => chunks.has(p.k)).forEach(instala); ponHorizonte(true); U.uNace.value = 0; }
  if (U.uNace.value < 1) { U.uNace.value = Math.min(1, U.uNace.value + dt / 3.2); if (U.uNace.value >= 1) chunks.forEach(c => { if (c.tej.sube) { c.tej.sube = false; asienta(c.tej); } }); }
}
function asienta(T) { [T.g, T.s].forEach(g => { const m = g.attributes.aMorf, p = g.attributes.position.array; for (let i = 0; i < m.count; i++) m.array[i * 4 + 3] = p[i * 3 + 1]; m.needsUpdate = true; }); }
/* el horizonte en losas que comparten los mismos puntos: se dibujan solo las que miras y las que el terreno fino no tapa */
const LOSA = [];
function losas(g) {
  const N = HZ.N, L = 8, k = N / L, V = N + 1, p = HZ.span / L; g.setDrawRange(0, 0);
  for (let a = 0; a < L; a++) for (let b = 0; b < L; b++) { const ix = new Uint32Array(k * k * 6); let q = 0; for (let r = a * k; r < (a + 1) * k; r++) for (let c = b * k; c < (b + 1) * k; c++) { const i = r * V + c; ix[q++] = i; ix[q++] = i + V; ix[q++] = i + 1; ix[q++] = i + V; ix[q++] = i + V + 1; ix[q++] = i + 1; }
    const h = new THREE.BufferGeometry(); h.setIndex(new THREE.BufferAttribute(ix, 1)); for (const n in g.attributes) h.setAttribute(n, g.attributes[n]); const x = (b + .5) * p - HZ.span / 2, z = (a + .5) * p - HZ.span / 2, d = Math.hypot(x, z) + p, cae = d * d * CURVATURE; h.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 150 - cae / 2, z), p * .71 + 450 + cae / 2);
    const m = new THREE.Mesh(h, HZ.mesh.material); m.renderOrder = 1; HZ.mesh.add(m); LOSA.push({ m, x, z, p: p / 2 }); }
}
function losasMira() { const R = U.uRad.value - 175; for (const l of LOSA) l.m.visible = Math.hypot(Math.abs(HZ.mesh.position.x + l.x - FO.x) + l.p, Math.abs(HZ.mesh.position.z + l.z - FO.y) + l.p) > R; }
/* árboles que ya se encogieron del todo y agua o faldas que no se ven: ni se le piden a la tarjeta */
function poda() {
  const R = U.uArb.value - 130 + 114, alto = alta > 6; for (const c of chunks.values()) { if (c.trees) { const d = Math.hypot(c.cx * S - FO.x, c.cz * S - FO.y), v = d < R; if (v) c.trees.lejos(alta > 3 || d > (c.trees.lo ? 330 : 370)); c.trees.trunk.visible = v && c.trees.trunk.count > 0; c.trees.leaf.visible = v && c.trees.leaf.count > 0; } if (c.tej) c.tej.sk.visible = !alto; }
}
/* el terreno fino también sube: la altura de antes viaja en el mismo tejido mientras dura */
function hzInicia() {
  HZ.span = HZ.N * S; HZ.N *= 2; [HZ.mesh, HZ.water].forEach(m => { m.geometry.dispose(); }); const g = new THREE.PlaneGeometry(HZ.span, HZ.span, HZ.N, HZ.N); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv'); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(n * 3), 3, true)); g.setAttribute('aAntes', new THREE.BufferAttribute(new Float32Array(n), 1)); HZ.mesh.geometry = g; losas(g);
  const w = new THREE.PlaneGeometry(HZ.span, HZ.span, 96, 96); w.rotateX(-Math.PI / 2); w.setAttribute('aAntes', new THREE.BufferAttribute(new Float32Array(w.attributes.position.count), 1)); HZ.mesh.renderOrder = 1; HZ.water.geometry = w; const wm = HZ.water.material; wm.roughness = globalWaterMat.roughness; wm.metalness = globalWaterMat.metalness; wm.opacity = globalWaterMat.opacity; wm.onBeforeCompile = s => lejos(s, true);
}
/* el lienzo se pinta por franjas, solo cuando no hay nada más urgente que tejer */
let li = null, liC = [1e9, 1e9], liVer = -1, liTex = null; const LIB = [];
/* dos telas que se turnan: la que no se ve recibe una franja a la vez, y la imagen entera nunca sube de golpe */
function tela(n) {
  for (let i = LIB.length; i--;) if (LIB[i].image.width === n) return LIB.splice(i, 1)[0]; const x = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n, THREE.RGBAFormat); x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearFilter;
  if (renderer.capabilities.isWebGL2) { x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); } x.needsUpdate = true; renderer.initTexture(x); return x;
}
function lienzo() {
  if (li) { if (li.ver !== ver) { LIB.push(li.tx); li = null; return; } if (li.r < li.n && !li.en) { const r0 = li.r, r1 = Math.min(li.n, r0 + 48), t = li; li.en = true; encarga({ tipo: 'lienzo', n: li.n, p: li.p, x0: li.x, z0: li.z, r0, r1 }, r => { t.en = false; if (t !== li || t.ver !== ver) return; t.tx.generateMipmaps = r1 === t.n && renderer.capabilities.isWebGL2; renderer.copyTextureToTexture({ x: 0, y: r0 }, { isDataTexture: true, image: { width: t.n, height: r1 - r0, data: r.c } }, t.tx); t.r = r1; if (r1 === t.n) cuelga(t); }); } return; }
  if (liVer === ver && Math.hypot(PR.x - liC[0], PR.y - liC[1]) < 900) return; const n = EQ.movil || EQ.nivel < 2 ? 768 : 1024, p = EQ.movil || EQ.nivel < 2 ? 10 : 8, cx = Math.round((FO.x + PR.x) / 2 / 80) * 80, cz = Math.round((FO.y + PR.y) / 2 / 80) * 80; li = { n, p, x: cx - n * p / 2, z: cz - n * p / 2, cx, cz, r: 0, tx: tela(n), ver };
}
function cuelga(t) {
  const x = t.tx; const v = liTex; liTex = x; U.uLi.value = x; U.uLiC.value.set(t.x - t.p / 2, t.z - t.p / 2, t.n * t.p, U.uLiC.value.w); liC = [t.cx, t.cz]; liVer = t.ver; li = null; if (v) LIB.push(v);
}
function abre() {            // llamado una vez, con la escena ya armada
  hzInicia(); contrata(); activo = true; globalLeafGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 40, 0), 330); globalTrunkGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 40, 0), 330); aplica(); manos();
}
return { reloj, U, EQ, NIV, reconocer, abre, cuadro, gobierna, fino, orilla, lejos, hoja, cartaNueva, mar, get activo() { return activo; }, get radio() { return radio; }, get pendientes() { return pend.n + pedidos.size + llegados.length; }, get obreros() { return obreros.length; }, VE, telar, invalida() { hzViejo = true; }, get vd() { return niv().vd; }, aplica };
})();
