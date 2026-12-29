/* ============================================================================
   PLANETA FUNK 2 · el planeta que baila y el felino que lo corre
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   Se carga después del código de aerocosmos.html y usa su mundo (scene, noise, TINTA…).
   La versión anterior queda entera en aerocosmos-v1.html.

     1. la banda       el núcleo funk nuevo en lugar del sintetizador; si no llega, suena el antiguo
     2. la tierra      detalle del suelo, pasto y árboles; cada nota del bajo corre por la tinta de los trazos
     3. el cielo       degradado, resplandor del sol, vía láctea y auroras que siguen a la música; nubes blandas
     4. el felino      al tocar tierra: pantera de noche, puma en lo alto, jaguar en lo verde (F cambia)
   ========================================================================== */
const PF = window.PF = (function () {
'use strict';
const M = THREE.MathUtils, lim = M.clamp, MOV = IS_MOBILE, V3 = (x, y, z) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id);
const leer = (k, d) => { try { return localStorage.getItem(k) || d; } catch (_) { return d; } }, guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };

/* ══ 1 · LA BANDA ══════════════════════════════════════════════════════════ */
const RITMOS = {        // nombre en los dos idiomas, dos colores y un dibujo de trazo
  raiz:   { n: 'Raíz · Roots', c: [0xffb347, 0x7b4dff], d: 'M12 3v8M12 11c-3 2-5 4-6 10M12 11c3 2 5 4 6 10M12 11c0 4 0 6 0 10M12 6c-2-2-4-2-5-1M12 6c2-2 4-2 5-1' },
  uno:    { n: 'El Uno · The One', c: [0xff3d6e, 0xffc23d], d: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M12 3v4' },
  pulgar: { n: 'El pulgar · The thumb', c: [0xff7a1a, 0x18e0d0], d: 'M4 4v16M20 4v16M4 12c3-7 5-7 8 0s5 7 8 0' },
  nave:   { n: 'La nave · The ship', c: [0xb14dff, 0x4dffb8], d: 'M3 14c0-2 4-3.4 9-3.4s9 1.400 9 3.400s-4 3.400-9 3.400S3 16 3 14zM7.500 10.800C8 7.500 9.800 6 12 6s4 1.500 4.500 4.800M9 18l-2 3M15 18l2 3' },
  caza:   { n: 'La caza · The hunt', c: [0x3dc8ff, 0xff9a3d], d: 'M5 19C16 18 19 11 19 4M5 19L19 5M19 5h-5M19 5v5M5 19L4 13M5 19l6 1' },
  tambor: { n: 'El tambor · The drum', c: [0x3dff8a, 0xffd23d], d: 'M4 7c0-1.700 3.600-3 8-3s8 1.300 8 3-3.600 3-8 3-8-1.300-8-3zM4 7v9c0 1.700 3.600 3 8 3s8-1.300 8-3V7M4 8l5 10M20 8l-5 10M12 10v9' },
  espejo: { n: 'El espejo · The mirror', c: [0xff6bd6, 0x8ad8ff], d: 'M12 14m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 7V2M5 14h14M12 7c-3 2-4 4.500-4 7s1 5 4 7c3-2 4-4.500 4-7s-1-5-4-7' },
  felino: { n: 'El felino · The feline', c: [0xff4fd8, 0x9dff3d], d: 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7zM12 6.500c-2 3-2 8 0 11c2-3 2-8 0-11' },
  paquidermo: { n: 'Paquidermo Funk · Pachyderm Funk', c: [0xff8a2b, 0x5b7cff], d: 'M3 20v-7c0-5 3-8 8-8h2c4 0 6 2.500 6 6v4c0 2 .5 3 2 3M7 20v-4h6v4M16 20v-6M10 7c-3 1-3 6 0 6.500c2 0 3-1.500 3-3.500M16 11v.1M16 14c0 2-1 3-2.500 3' }
};
let N = null, falla = false, colA = new THREE.Color(0xff3d6e), colB = new THREE.Color(0xffc23d), ritmo = '', metaA = colA.clone(), metaB = colB.clone();
const nivel = { bajo: 0, golpe: 0, brillo: 0, solo: 0 };                    // lo que la música mueve en el mundo, de 0 a 1
const QUIEN = { bombo: ['kick', 0xff0055, 1], caja: ['snare', 0x00ffff, .6], aro: ['snare', 0x00ffff, .7], bajo: ['bass', 0xffaa00, .55], clav: ['keys', 0x00ff66, .35], rhodes: ['keys', 0x00ff66, .45], organo: ['keys', 0x44ffaa, .5],
  g1: ['scratch', 0xffcc00, .28], g2: ['scratch', 0xffcc00, .25], g3: ['scratch', 0xffcc00, .25], bronces: ['horns', 0xffffff, .9], barrito: ['horns', 0xffa25c, 1], solo: ['horns', 0xff9ae0, .5] };
function golpe(q, v, e) {
  const k = QUIEN[q]; if (k && !(e.a === 'x' && q !== 'bajo')) pulseCosmos(v * k[2], k[1], k[2], k[0]);
  if (q === 'bajo') { if (e.a !== 'x') { nivel.bajo = Math.max(nivel.bajo, v); onda(v, e.m); } }
  else if (q === 'bombo') nivel.golpe = Math.max(nivel.golpe, v); else if (q === 'solo') nivel.solo = Math.max(nivel.solo, v); else if (v > .3) nivel.brillo = Math.max(nivel.brillo, v * .8);
  rueda.toca(q, e);
}
function sonar() {           // reemplaza al secuenciador antiguo; si el nuevo no llega, vuelve el antiguo
  if (falla || !window.NucleoFunk) { runDirectorLogic(); scheduler(); return; }
  arma(); $('phase-val').textContent = '…';
  N.cargar().then(() => { if (isAudioPlaying) N.iniciar(); }, () => { falla = true; if (isAudioPlaying) { runDirectorLogic(); scheduler(); } });
}
function arma() {            // la banda, lista para sonar aunque el groove esté apagado (el taller la usa así)
  if (N || falla || !window.NucleoFunk) return N; ensureAudioCtx();
  { N = NucleoFunk.crear(audioCtx, masterGain, { semilla: (Date.now() ^ (Math.random() * 1e9)) & 0x7fffffff, ritmo: leer('planetafunk.ritmo', 'uno'), ligero: MOV }); N.alGolpe = golpe; N.tempo(parseFloat($('tempo-slider').value) / 100); rueda.manda(); if (window.TallerFunk) TallerFunk.aplica(N); }
  N.cargar().catch(() => {}); return N;
}
function callar() { if (N) N.parar(); }

/* la rueda: cada anillo es un músico y arriba está el Uno. Tocar un anillo lo calla o lo despierta */
const rueda = (function () {
  const CAL = '#4fdcd6', MOR = '#a78bfa';      // calipso y morado: los colores del panel
  const AN = [['bajo', 'Bajo · Bass', '#4fdcd6'], ['bat', 'Batería · Drums', '#a78bfa'], ['perc', 'Percusión · Percussion', '#c4b5fd'], ['guit', 'Guitarras · Guitars', '#38bdf8'], ['teclas', 'Teclas · Keys', '#5eead4'], ['bronces', 'Bronces · Horns', '#ffffff'], ['solo', 'Solo', '#f0abfc']];
  const DE = { g1: 'guit', g2: 'guit', g3: 'guit', clav: 'teclas', rhodes: 'teclas', organo: 'teclas', bajo: 'bajo', perc: 'perc', bronces: 'bronces', barrito: 'bronces', solo: 'solo' }, vivo = {}, luz = {}; AN.forEach(a => { vivo[a[0]] = true; luz[a[0]] = 0; });
  let cv = null, g = null, pad = null, pg2 = null;
  /* el groove de quien escucha: vaivén (recto ↔ balanceado), peso (empuja ↔ se recuesta), carne (pocas ↔ muchas notas) y quedarse en un ritmo */
  const GR = Object.assign({ swing: 0, peso: 0, carne: 1, quedar: false }, (() => { try { return JSON.parse(leer('planetafunk.groove', '{}')); } catch (_) { return {}; } })());
  const manda = () => { if (N) N.groove(GR); guardar('planetafunk.groove', JSON.stringify(GR)); };
  function mandos(caja) {
    const v = $('tempo-slider').closest('.control-group'), ic = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`; v.querySelector('label').innerHTML = '<span id="bpm-val">88</span>% · <span id="pf-bpm">—</span>'; const sl = $('tempo-slider'); sl.min = 50; sl.max = 120;
    v.classList.add('pf-fila'); v.title = 'Velocidad · Speed (doble clic: normal)'; sl.insertAdjacentHTML('beforebegin', ic('M3 18h15c2 0 3-1 3-3V9M8 18a5 5 0 1 1 5-5a3 3 0 1 1-3-3M21 9l-1-3M21 9l1.500-2.500')); sl.insertAdjacentHTML('afterend', ic('M4 17c2-5 6-6 10-5l4-1c2 0 3 1 3 2.500c0 1-1 1.500-3 1.500l-3 1l3 3M8 13l-4 5M15 11L11 4c3 0 5 3 6 7M9 16l-2 4')); sl.setAttribute('aria-label', 'Velocidad · Speed'); sl.ondblclick = () => { sl.value = 88; sl.dispatchEvent(new Event('input', { bubbles: true })); };
    const d = document.createElement('div'); d.id = 'pf-groove'; d.innerHTML = `<canvas width="480" height="250" tabindex="0" role="slider" aria-label="Groove: vaivén y peso · swing and weight" title="Groove · izquierda recto, derecha con vaivén; arriba empuja, abajo se recuesta (doble clic: natural) · left straight, right swung; up pushes, down lays back"></canvas>
      <div class="pf-fila" title="Pocas o muchas notas · Sparse or busy">${ic('M12 12h.1')}<input type="range" min="40" max="170" value="${GR.carne * 100}" aria-label="Pocas o muchas notas · Sparse or busy">${ic('M5 6h.1M12 5h.1M19 7h.1M6 12h.1M12 12h.1M18 13h.1M5 18h.1M11 19h.1M18 19h.1')}<button class="${GR.quedar ? 'es' : ''}" aria-pressed="${GR.quedar}" aria-label="Quedarse en este ritmo · Stay on this rhythm" title="Quedarse en este ritmo · Stay on this rhythm">${ic('M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5')}</button></div>`;
    caja.after(d); d.after(v); pad = d.firstChild; pg2 = pad.getContext('2d'); const den = d.querySelector('input'), q = d.querySelector('button');
    const pon = e => { const r = pad.getBoundingClientRect(); GR.swing = lim((e.clientX - r.left) / r.width * 2 - 1, -1, 1); GR.peso = lim((e.clientY - r.top) / r.height * 2 - 1, -1, 1); if (Math.hypot(GR.swing, GR.peso) < .10) GR.swing = GR.peso = 0; if (N) N.groove(GR); };
    pad.addEventListener('pointerdown', e => { try { pad.setPointerCapture(e.pointerId); } catch (_) {} pad.dataset.m = 1; pon(e); }); pad.addEventListener('pointermove', e => { if (pad.dataset.m) pon(e); }); ['pointerup', 'pointercancel'].forEach(n => pad.addEventListener(n, () => { delete pad.dataset.m; manda(); })); pad.addEventListener('dblclick', () => { GR.swing = GR.peso = 0; manda(); });
    pad.addEventListener('keydown', e => { const k = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); GR.swing = lim(GR.swing + k[0], -1, 1); GR.peso = lim(GR.peso + k[1], -1, 1); manda(); });
    den.oninput = () => { GR.carne = den.value / 100; manda(); }; den.ondblclick = () => { den.value = 100; den.oninput(); }; q.onclick = e => { e.stopPropagation(); GR.quedar = !GR.quedar; q.classList.toggle('es', GR.quedar); q.setAttribute('aria-pressed', GR.quedar); manda(); };
  }
  function pintaPad(f) {        // dieciséis pisadas: se corren y se hunden igual que las notas
    const c = pg2, w = 480, h = 250; c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1; c.beginPath(); c.moveTo(w / 2, 14); c.lineTo(w / 2, h - 14); c.moveTo(14, h / 2); c.lineTo(w - 14, h / 2); c.stroke();
    const A = CAL, B = MOR, p = f ? f.paso % 16 : -9; for (let i = 0; i < 16; i++) { const vi = i % 2 ? GR.swing * 11 : 0, x = 30 + i * 28 + vi, y = h / 2 + (i % 8 === 4 ? 1 : i % 4 ? .5 : .12) * GR.peso * 46, l = Math.max(0, 1 - Math.abs(p - i) / 1.5); c.fillStyle = i % 4 ? B : A; c.globalAlpha = .35 + l * .65; c.beginPath(); c.arc(x, y, (i % 4 ? 5 : 8) + l * 7, 0, 7); c.fill(); }
    c.globalAlpha = 1; const x = w / 2 + GR.swing * (w / 2 - 22), y = h / 2 + GR.peso * (h / 2 - 22); c.strokeStyle = A; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 15 + nivel.bajo * 6, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); if (f) $('pf-bpm').textContent = Math.round(f.bpm) + ' bpm';
  }
  function monta() {
    const caja = document.createElement('div'); caja.id = 'pf-rueda'; caja.innerHTML = '<canvas width="440" height="440" title="Cada anillo es un músico: toca uno para callarlo o despertarlo · Each ring is a player: tap to mute or wake"></canvas><div class="pf-t"></div>'; $('music-controls').prepend(caja);
    cv = caja.firstChild; g = cv.getContext('2d'); const T = caja.lastChild;
    for (const k in RITMOS) { const b = document.createElement('button'); b.title = RITMOS[k].n; b.setAttribute('aria-label', RITMOS[k].n); b.dataset.t = k; b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${RITMOS[k].d}"/></svg>`; b.onclick = ev => { ev.stopPropagation(); if (N) { if (N.propia) N.pieza(null); N.ir(k); T.querySelectorAll('button').forEach(x => x.classList.toggle('va', x === b)); } guardar('planetafunk.ritmo', k); }; T.append(b); }
    mandos(caja); if (window.TallerFunk) TallerFunk.monta($('music-controls'));
    cv.onclick = ev => { const r = cv.getBoundingClientRect(), d = Math.hypot(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2) / (r.width / 2) * 220; const i = Math.round((d - 62) / 22); if (i < 0 || i >= AN.length) return; const k = AN[i][0]; vivo[k] = !vivo[k]; if (N) { N.abre(k, vivo[k]); if (k === 'bat') N.abre('perc', vivo.perc); } };
    cv.onmousemove = ev => { const r = cv.getBoundingClientRect(), d = Math.hypot(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2) / (r.width / 2) * 220, i = Math.round((d - 62) / 22); cv.title = AN[i] ? AN[i][1] : ''; };
  }
  function pinta() {
    if (!cv || $('music-panel').style.display !== 'block') return; const f = N && N.fase(); if (pad) pintaPad(f); g.clearRect(0, 0, 440, 440); g.save(); g.translate(220, 220); g.rotate(-Math.PI / 2);
    const n = f ? f.c.pasos : 16, p = f ? f.paso : 0;
    for (let s = 0; s < n; s += 4) { const a = s / n * Math.PI * 2; g.strokeStyle = s ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.5)'; g.lineWidth = s ? 1 : 3; g.beginPath(); g.moveTo(Math.cos(a) * 50, Math.sin(a) * 50); g.lineTo(Math.cos(a) * 208, Math.sin(a) * 208); g.stroke(); }
    AN.forEach(([k, , c], i) => { const R = 62 + i * 22; luz[k] *= .88; g.strokeStyle = vivo[k] ? `rgba(255,255,255,${.10 + luz[k] * .5})` : 'rgba(255,255,255,.04)'; g.lineWidth = 1.5 + luz[k] * 4; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); if (!f) return;
      g.fillStyle = c; f.c.ev.forEach(e => { const q = e.i === 'bat' ? 'bat' : DE[e.i]; if (q !== k) return; const a = e.s / n * Math.PI * 2, ya = Math.max(0, 1 - Math.abs(((p - e.s) % n + n) % n) / 1.6), x = e.a === 'x'; g.globalAlpha = vivo[k] ? (x ? .28 : .34 + e.v * .4) + ya * .5 : .08; const fu = e.i === 'bat' ? (e.k === 'bombo' ? 1.3 : e.k === 'caja' || e.k === 'aro' ? 1.1 : .45) : 1; g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, (x ? 2 : 2.5 + e.v * 5) * fu + ya * 5, 0, 7); g.fill(); }); g.globalAlpha = 1; });
    if (f) { const a = p / n * Math.PI * 2; g.strokeStyle = CAL; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * 46, Math.sin(a) * 46); g.lineTo(Math.cos(a) * 212, Math.sin(a) * 212); g.stroke();
      g.fillStyle = CAL; const r = 24 + nivel.bajo * 15; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = MOR; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 42, 0, (f.k + p / n) / f.de * Math.PI * 2); g.stroke(); }
    g.restore();
  }
  return { monta, pinta, manda, despiertaA(k) { if (vivo[k]) return; vivo[k] = true; if (N) N.abre(k, true); }, toca(q) { const k = DE[q] || 'bat'; luz[k] = 1; } };
})();
function alCambiar(t) { ritmo = t; const T = RITMOS[t]; if (!T) return; metaA.setHex(T.c[0]); metaB.setHex(T.c[1]); const b = $('pf-rueda'); if (b) b.querySelectorAll('button').forEach(x => { x.classList.toggle('es', x.dataset.t === t); x.classList.remove('va'); }); $('phase-val').textContent = T.n; }

/* ══ 2 · LA TIERRA ═════════════════════════════════════════════════════════ */
const NO = 5, W = { uT: { value: 0 }, uBajo: { value: 0 }, uNoche: { value: 0 }, uCA: { value: colA }, uCB: { value: colB }, uOndas: { value: Array.from({ length: NO }, () => new THREE.Vector4(0, 0, -99, 0)) }, uGato: { value: V3(0, -999, 0) }, uSol: { value: V3(0, 1, 0) }, uDet: { value: 1 }, uNubR: { value: 1500 }, uBoca: Caudal.U.uBoca || (Caudal.U.uBoca = { value: V3(0, 0, 0) }) };
let io = 0, tOnda = -9;
function onda(v) { if (window.Hondo) Hondo.pulso(v); if (W.uT.value - tOnda < .16) return; tOnda = W.uT.value; const P = camera.position; W.uOndas.value[io = (io + 1) % NO].set(P.x, P.z, W.uT.value, v); }
function telaRuido() {
  const N = 512, d = new Uint8Array(N * N * 4), capa = (n, s) => { const r = NucleoSem(s), g = Float32Array.from({ length: n * n }, () => r()), k = n / N, su = new Float32Array(N), ce = new Uint16Array(N); for (let i = 0; i < N; i++) { const f = i * k % 1; ce[i] = i * k | 0; su[i] = f * f * (3 - 2 * f); }
    return (x, y) => { const a = ce[x], b = a + 1 & n - 1, c = ce[y] * n, e = (ce[y] + 1 & n - 1) * n, f = su[x], p = g[c + a], q = g[e + a]; const u = p + (g[c + b] - p) * f, v = q + (g[e + b] - q) * f; return u + (v - u) * su[y]; }; };
  const A = capa(64, 31), B = capa(128, 32), C = capa(256, 33); for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) { const a = A(x, y), v = a * 255, w = (a * .55 + B(x, y) * .28 + C(x, y) * .17) * 255; d[o] = v; d[o + 1] = (v - (v | 0)) * 255; d[o + 2] = w; d[o + 3] = (w - (w | 0)) * 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
W.uRu = { value: telaRuido() };
const RUI = `
/* el azar no puede depender del último decimal: antes, en ciertas celdas cada tarjeta gráfica redondeaba distinto y el cielo se cortaba en líneas rectas */
/* y ya no se calcula en cada píxel: viene hecho en una textura (rg: una capa · ba: tres). A lo lejos se promedia solo, así el suelo no hierve */
uniform sampler2D uRu;
float vn(vec2 p){ vec2 t=texture2D(uRu,p*.015625).rg; return t.x+t.y*.00390625; }
float fb(vec2 p){ vec2 t=texture2D(uRu,p*.015625).ba; return t.x+t.y*.00390625; }
`;
function terreno(s, lejos) {
  const fin = () => lejos || Caudal.fino(s); if (lejos) { s.uniforms.uTopoSea = TOPO_U.uTopoSea; s.fragmentShader = 'uniform float uTopoSea;\n' + s.fragmentShader; }
  Object.assign(s.uniforms, W, Energia.U);
  s.vertexShader = 'varying vec3 vMu; varying vec3 vNm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMu=(modelMatrix*vec4(position,1.)).xyz; vNm=objectNormal;' + (lejos ? '' : ' vMu.y+=gY;'));
  s.fragmentShader = `varying vec3 vMu; varying vec3 vNm; uniform float uT,uBajo,uNoche,uDet; uniform vec3 uCA,uCB; uniform vec4 uOndas[${NO}];\n${RUI}${Energia.glsl()}` + s.fragmentShader
    .replace(lejos ? '#include <suelo>' : '#include <color_fragment>', `${lejos ? '' : '#include <color_fragment>'}
      { // el suelo de cerca: manchas grandes, grano fino, roca donde empina, brillo en la nieve
        float di=length(vViewPosition), ce=exp(-di*.0042)*uDet, e=vMu.y-uTopoSea; float pend=1.-normalize(vNm).y;
        float g1=fb(vMu.xz*.013), g2=fb(vMu.xz*.17+g1*3.);
        diffuseColor.rgb*=1.+(g1-.5)*.42*uDet; diffuseColor.rgb*=1.+(g2-.5)*.55*ce; ${lejos ? '' : `{ float g3=fb(mat2(.87,.5,-.5,.87)*vMu.xz*4.7+g2*2.); diffuseColor.rgb*=1.+(g3-.5)*(.62*exp(-di*.022)+.35*exp(-di*.07))*uDet; }`}
        float roca=smoothstep(.16,.42,pend+(g2-.5)*.16)*step(0.,e); float veta=.5+.5*sin(vMu.y*.55+g2*7.+g1*9.);
        vec3 ro=mix(mix(vec3(.30,.27,.26),vec3(.17,.23,.33),uViva),mix(vec3(.52,.46,.40),vec3(.34,.44,.58),uViva),veta)*(.72+.5*g2); diffuseColor.rgb=mix(diffuseColor.rgb,ro,roca*(.32+.38*ce)*uDet);
        float verde=smoothstep(2.,16.,e)*(1.-smoothstep(120.,210.,e))*(1.-roca); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,1.08,.72),verde*smoothstep(.42,.62,g2)*.6*uDet);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.83,.66)*(.86+.2*g2),(1.-smoothstep(1.,5.+g1*5.,e))*step(0.,e)*.75*uDet);
      }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { // la tinta de los trazos es una cuerda: cada nota del bajo la recorre desde donde estás
        float lu=0.;
        for(int i=0;i<${NO};i++){ vec4 o=uOndas[i]; float ed=uT-o.z; if(ed>=0.&&ed<5.){ float d=distance(vMu.xz,o.xy)-ed*190.; lu+=o.w*exp(-d*d*.0006)*exp(-ed*.5); } }
        ${Energia.luz}
      }`);
  fin();
}
function agua(s, lejos) {
  Object.assign(s.uniforms, W);
  s.vertexShader = 'varying vec3 vMu;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMu=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = `varying vec3 vMu; uniform float uT,uNoche,uBajo; uniform vec3 uCA;\n${RUI}` + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float dA=length(vViewPosition), kA=exp(-dA*.0016);
      vec2 pA=vMu.xz; float eA=.35; vec2 q1=pA*.11+vec2(uT*.21,uT*.13), q2=pA*.31-vec2(uT*.32,-uT*.25);
      float a0=vn(q1)+vn(q2)*.5, ax=vn(q1+vec2(eA,0.))+vn(q2+vec2(eA,0.))*.5, az=vn(q1+vec2(0.,eA))+vn(q2+vec2(0.,eA))*.5;
      vec3 nM=normalize(vec3((a0-ax)*.62*kA,1.,(a0-az)*.62*kA)); normal=normalize((viewMatrix*vec4(nM,0.)).xyz);
      { vec3 vd=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normal,vd),0.,1.),3.); diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.72,.95,.98),vec3(.70,.84,.95)*(1.-uNoche*.72),fr*.7); diffuseColor.a=clamp(diffuseColor.a+fr*.42,0.,.95); }`);
  if (!lejos) Caudal.orilla(s);
}
/* nubes: las mismas esferas, pero ahora de vapor */
function nube(m) {
  m.depthWrite = false; m.onBeforeCompile = s => {
    worldCurvatureShader.onBeforeCompile(s); Object.assign(s.uniforms, W);
    s.vertexShader = 'varying vec3 vMu; varying vec3 vNu;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n \n#ifdef USE_INSTANCING\n vMu=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vNu=normalize(mat3(instanceMatrix)*normal);\n#else\n vMu=(modelMatrix*vec4(position,1.)).xyz; vNu=normalize(mat3(modelMatrix)*normal);\n#endif\n');
    s.fragmentShader = `varying vec3 vMu; varying vec3 vNu; uniform float uT,uNoche,uBajo,uNubR; uniform vec3 uSol,uCA;\n${RUI}` + s.fragmentShader.replace('#include <fog_fragment>', `
      { float fa=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.); float er=fb(vMu.xz*.055+vMu.y*.045+uT*.012)*.62+fb(vMu.zy*.13)*.38;
        float al=smoothstep(.22,1.02,fa+(er-.5)*1.0); float lu=clamp(dot(vNu,uSol)*.5+.5,0.,1.), bor=pow(1.-fa,2.)*clamp(dot(normalize(vMu-cameraPosition),uSol),0.,1.);
        vec3 ba=diffuse*.74+vec3(.23,.24,.27)*(1.-.62*uNoche); vec3 co=mix(ba*vec3(.60,.66,.80),ba*vec3(1.10,1.06,1.0),lu*lu*(1.-uNoche)+.25*uNoche)+vec3(1.,.72,.42)*bor*.55*(1.-uNoche); co+=uCA*uNoche*.05*(.4+uBajo);
        al*=1.-smoothstep(uNubR-420.,uNubR,distance(vMu.xz,cameraPosition.xz)); gl_FragColor=vec4(co*(.86+.28*er),opacity*al*.82); }
      #include <fog_fragment>`);
  };
  m.customProgramCacheKey = () => 'nube-funk';
}
/* pasto alrededor de quien camina */
const pasto = (function () {
  let L = MOV ? 44 : 112; const PA = MOV ? .80 : .56, CU = 5; let m = null, ct = null, lx = 1e9, lz = 1e9, cola = [], vis = 0; const D = new THREE.Object3D(), C = new THREE.Color(), U = { uVis: { value: 0 } };
  function crea() {
    if (m) return; L = Math.round(L * Math.sqrt(Caudal.NIV[Caudal.EQ.nivel].pasto)) & ~1;
    const p = [], n = [], u = [], r = NucleoSem(9); for (let i = 0; i < 8; i++) { const a = r() * 6.283, R = r() * .36, x = Math.cos(a) * R, z = Math.sin(a) * R, h = .20 + r() * .30, w = .011 + r() * .008, b = r() * 6.283, dx = Math.cos(b) * w, dz = Math.sin(b) * w, cx = Math.cos(a) * h * .34, cz = Math.sin(a) * h * .34;
      p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + cx * .4 + dx * .7, h * .6, z + cz * .4 + dz * .7, x - dx, 0, z - dz, x + cx * .4 + dx * .7, h * .6, z + cz * .4 + dz * .7, x + cx * .4 - dx * .7, h * .6, z + cz * .4 - dz * .7, x + cx * .4 - dx * .7, h * .6, z + cz * .4 - dz * .7, x + cx * .4 + dx * .7, h * .6, z + cz * .4 + dz * .7, x + cx, h, z + cz); for (let k = 0; k < 9; k++) n.push(0, 1, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    const mt = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); mt.onBeforeCompile = s => { Object.assign(s.uniforms, W, U);
      s.vertexShader = 'uniform float uT,uBajo,uVis; uniform vec3 uGato; uniform vec3 uBoca; varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 b0=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float al=transformed.y; vH=al; vec2 dg=b0.xz-uGato.xz; float dc=length(b0.xz-cameraPosition.xz);
        float cr=(1.-smoothstep(${(L * PA * .5 * .72).toFixed(1)},${(L * PA * .5 * .98).toFixed(1)},length(b0.xz-uGato.xz)))*uVis*step(uBoca.z+1.,distance(b0.xz,uBoca.xy)); transformed*=vec3(cr,cr*(1.+uBajo*.16*sin(b0.x*3.+b0.z*2.)),cr);
        float vi=sin(uT*1.7+b0.x*.24+b0.z*.19)+.5*sin(uT*3.9+b0.x*.7); transformed.x+=vi*.16*al*al; transformed.z+=vi*.09*al*al;
        float pi=exp(-dot(dg,dg)*1.9); transformed.xz+=normalize(dg+.001)*pi*al*.8; transformed.y*=1.-pi*.55;`);
      s.fragmentShader = 'varying float vH;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.86+vH*1.15;'); };
    m = new THREE.InstancedMesh(g, mt, L * L); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ct = new Float32Array(L * L * 3); m.instanceColor = new THREE.InstancedBufferAttribute(ct, 3); m.frustumCulled = false; m.visible = false; D.scale.setScalar(0); D.updateMatrix(); for (let i = 0; i < L * L; i++) m.setMatrixAt(i, D.matrix); scene.add(m);
  }
  const H = (i, j, s) => { const h = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }, md = (a, n) => ((a % n) + n) % n;
  function planta(gx, gz) { const k = md(gx, L) + md(gz, L) * L, x = (gx + H(gx, gz, 1) - .5) * PA, z = (gz + H(gx, gz, 2) - .5) * PA, h = noise.get(x, z), isl = TINTA.lastIsland, mk = TINTA.lastMask, e = h - SEA_LEVEL, cre = TINTA.lastCre; let s = 0;
    if (e > 2.4 && e < 250) { const dx = noise.get(x + .8, z) - h, dz = noise.get(x, z + .8) - h, q = Math.hypot(dx, dz) / .8, man = .5 + .5 * Math.sin(x * .061 + Math.sin(z * .047) * 2) * Math.cos(z * .053); if (q < 1 && H(gx, gz, 3) < .66 + man * .5) { s = (.6 + H(gx, gz, 4) * .75) * (1 - q * .45) * (e > 170 ? .7 : 1); topoColorAt(h - cre * .7, isl, mk, C); C.offsetHSL((H(gx, gz, 5) - .5) * .05, .05, (H(gx, gz, 6) - .5) * .09); C.toArray(ct, k * 3); } }
    D.position.set(x, h - .04, z); D.rotation.set(0, H(gx, gz, 7) * 6.283, 0); D.scale.setScalar(s); D.updateMatrix(); m.setMatrixAt(k, D.matrix); }
  function cuadro(P, si, dt) {
    if (!m) { if (!si) return; crea(); } vis += ((si ? 1 : 0) - vis) * Math.min(1, dt * 2); U.uVis.value = vis; m.visible = vis > .02; if (!m.visible) { lx = 1e9; return; }
    const gx = Math.round(P.x / PA), gz = Math.round(P.z / PA), R = L >> 1;
    if (gx !== lx || gz !== lz) { if (Math.abs(gx - lx) > 12 || Math.abs(gz - lz) > 12) { cola = []; for (let r = 0; r < R; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) cola.push(gx + i, gz + j); }
      else for (let i = -R + 1; i < R; i++) for (let j = -R + 1; j < R; j++) { const ax = gx + i, az = gz + j; if (Math.abs(ax - lx) >= R || Math.abs(az - lz) >= R) cola.push(ax, az); } lx = gx; lz = gz; }
    let n = Math.min(cola.length / 2, MOV ? 110 : 420); if (n) { for (let k = 0; k < n; k++) planta(cola[k * 2], cola[k * 2 + 1]); cola.splice(0, n * 2); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  return { cuadro, crea };
})();
function NucleoSem(s) { return window.FunkCompositor ? FunkCompositor.Azar(s) : Math.random; }
/* el bosque: las cuatro especies del bosque de Lobos (coihue, ciprés, araucaria y lenga), con el tronco y la sombra de adentro en el mismo cuerpo */
const ESP = []; let matArbol = null;
function arboles() {
  const cuerpo = (partes, sem) => { const r = NucleoSem(sem), pos = [], col = [], ix = [], ya = new Map(), c = new THREE.Color();
    partes.forEach(([g, hex, ao, sac]) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, mu = new Map(); let y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); } c.set(hex);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = [x, y, z].map(v => v.toFixed(2)).join(); let m = mu.get(k); if (!m) mu.set(k, m = [(r() - .5) * sac, (r() - .5) * sac, (r() - .5) * sac]); const a = 1 - ao + ao * (y - y0) / Math.max(.001, y1 - y0), q = [x + m[0], y + m[1], z + m[2]], h = hex + k; let n = ya.get(h);
        if (n === undefined) { n = pos.length / 3; ya.set(h, n); pos.push(...q); col.push(c.r * a, c.g * a, c.b * a); } ix.push(n); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 40, 0), 330); return g; };
  const tr = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n, 1, true).translate(0, h / 2, 0), co = (R, h, y, n) => new THREE.ConeGeometry(R, h, n, 1, true).translate(0, y, 0), bo = (x, y, z, a, b) => new THREE.IcosahedronGeometry(1, 0).scale(a, b, a).translate(x, y, z), BL = '#ffffff';
  ESP.push(
    { g: cuerpo([[tr(.15, .3, 6.2, 6), '#3b2a1e', 0, 0], ...[[4.2, 2.7, .95, -.3, .2], [5.5, 2.3, .9, .35, -.25], [6.7, 1.8, .85, -.2, -.2], [7.8, 1.15, .8, .15, .25]].map(([y, R, s, x, z]) => [bo(x, y, z, R, R * .46 * s + .35), BL, .45, .22])], 7), c: ['#2c5a2a', '#356a30', '#2a4f2e', '#3f6f35', '#2f5e33'], e: 1.35 },
    { g: cuerpo([[tr(.12, .22, 3, 5), '#3a2a20', 0, 0], ...[[2.4, 1.5, 3.6], [4.3, 1.15, 3.2], [6.1, .75, 2.6]].map(([y, R, h]) => [co(R, h, y + h / 2, 7), BL, .5, .12])], 20), c: ['#21452f', '#1f3f2b', '#284d33'], e: 1.4 },
    { g: cuerpo([[tr(.16, .34, 9.6, 7), '#4a3a2c', 0, 0], [co(3.3, 1.5, 10, 10), BL, .25, .18], [new THREE.ConeGeometry(3.3, .7, 10, 1, true).rotateX(Math.PI).translate(0, 8.9, 0), '#b8c2b0', 0, 0], ...[[8, 2.5, .55], [6.8, 1.7, .5], [5.7, 1.15, .42], [4.8, .7, .36]].map(([y, R, h]) => [co(R, h, y, 9), '#e6ece0', .2, .15])], 31), c: ['#2a4a25', '#33572b', '#2e5229'], e: 1.25 },
    { g: cuerpo([[tr(.13, .26, 4.6, 6), '#3d2b22', 0, 0], ...[[0, 4.6, 0, 1.9], [1.1, 4.1, .4, 1.45], [-1, 4.3, -.5, 1.5], [.2, 5.6, -.2, 1.35], [-.4, 3.6, .8, 1.15]].map(([x, y, z, R]) => [bo(x, y, z, R, R * .8), BL, .4, .2])], 50), c: ['#7f8f3a', '#6a8a36', '#b9772f', '#8a9440', '#a3421f', '#5f7f35'], e: 1.45 });
  /* de lejos, el mismo árbol en una veintena de caras: a esa distancia mide unos pocos píxeles */
  const oc = (y, a, b) => [new THREE.OctahedronGeometry(1, 0).scale(a, b, a).translate(0, y, 0), BL, .45, 0];
  [[[tr(.2, .3, 5, 3), '#3b2a1e', 0, 0], oc(5, 2.6, 1.9), oc(7.3, 1.6, 1.3)], [[tr(.15, .22, 3, 3), '#3a2a20', 0, 0], [co(1.5, 4.4, 3.6, 4), BL, .5, 0], [co(1, 4, 6.4, 4), BL, .5, 0]],
    [[tr(.2, .34, 9.6, 3), '#4a3a2c', 0, 0], oc(9.7, 3.2, .9), oc(7.4, 2, .6)], [[tr(.16, .26, 4, 3), '#3d2b22', 0, 0], oc(4.4, 2.5, 1.6), oc(5.7, 1.5, 1.1)]].forEach((q, i) => { ESP[i].lo = cuerpo(q, 60 + i); });
  ESP.forEach(e => { e.c = e.c.map(h => new THREE.Color(h)); });
  ECO_LEAF_DRY.setRGB(1.12, 1.0, .74); ECO_LEAF_LUSH.setRGB(1, 1, 1);      // el florecer del mundo tiñe el bosque sin aplastar el color de cada árbol
  matArbol = new THREE.MeshLambertMaterial({ vertexColors: true }); matArbol.color = globalLeafMat.color;
  matArbol.onBeforeCompile = s => { worldCurvatureShader.onBeforeCompile(s); Object.assign(s.uniforms, W); s.vertexShader = 'uniform float uT,uBajo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 ip=instanceMatrix[3].xyz; float hy=max(position.y-1.,0.), w=sin(uT*1.15+ip.x*.07+ip.z*.05)*.6+sin(uT*2.3+ip.x*.21)*.25; hy*=hy*.0036*(1.+uBajo*1.6); transformed.x+=w*hy; transformed.z+=cos(uT*1.05+ip.z*.08)*hy*.6; vHo=vec4(position+ip*.13,smoothstep(.6,.9,color.r+color.g)); vNw=normal; vNo=normalize(normalMatrix*mat3(instanceMatrix)*normal); }`);
    /* el follaje: manchas de hojas y un borde deshilachado, por píxel y solo de cerca */
    s.vertexShader = 'varying vec4 vHo; varying vec3 vNo,vNw,vVi;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vVi=-mvPosition.xyz;');
    s.fragmentShader = 'varying vec4 vHo; varying vec3 vNo,vNw,vVi;\n' + RUI + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float di=length(vVi), ce=(1.-smoothstep(90.,260.,di))*vHo.w; vec3 q3=abs(vNw); q3*=q3; q3/=q3.x+q3.y+q3.z; float h1=vn(vHo.yz*1.7)*q3.x+vn(vHo.xz*1.7)*q3.y+vn(vHo.xy*1.7)*q3.z, h2=fb(vHo.zy*8.)*q3.x+fb(vHo.zx*8.)*q3.y+fb(vHo.yx*8.)*q3.z, ho=h1*.55+h2*.45;
      float bo=abs(dot(normalize(vNo),vVi/di)); if(ce>.02&&bo<(ho-.30)*1.15*ce) discard; diffuseColor.rgb*=mix(1.,.50+1.02*smoothstep(.22,.78,ho),ce); diffuseColor.rgb+=diffuseColor.rgb*vec3(.55,.60,.10)*smoothstep(.62,.85,h2)*ce; }`); Caudal.hoja(s); };
  globalSkirtMat.onBeforeCompile = s => { worldCurvatureShader.onBeforeCompile(s); Caudal.fino(s); };
}
/* cada trozo mezcla dos especies: las mismas dos llamadas de dibujo de antes. Arriba araucarias y lengas; abajo coihues y cipreses */
const D3 = new THREE.Object3D(), tA = new THREE.Color();
function bosque(T, n) {
  let y = 0; for (let i = 0; i < n; i++) y += T.py[i]; const az = i => { const h = Math.sin(T.px[i] * 12.9898 + T.pz[i] * 78.233) * 43758.5453; return h - Math.floor(h); }, alto = y / n - SEA_LEVEL > 62, u = az(0), par = alto ? (u < .5 ? [2, 1] : [3, 2]) : u < .55 ? [0, 1] : [0, 3];
  const cual = new Uint8Array(n), en = new Uint16Array(n), cu = new Uint16Array(n + 1); let a = 0; for (let i = 0; i < n; i++) { cu[i] = a; if (az(i) < .64) en[i] = a++; else { cual[i] = 1; en[i] = i - a; } } cu[n] = a;
  const M = par.map((e, k) => { const c = Math.max(1, k ? n - a : a), m = new THREE.InstancedMesh(ESP[e].g, matArbol, c); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3), 3); return m; }); T.trunk = M[0]; T.leaf = M[1];
  T.pon = (i, s) => { const k = cual[i], e = ESP[par[k]], h = az(i) * 97, v = T.sc[i] * e.e * s; D3.position.set(T.px[i], T.py[i] - .25, T.pz[i]); D3.rotation.set((h * 7 % 1 - .5) * .12, h * 13 % 6.283, (h * 3 % 1 - .5) * .12); D3.scale.set(v, v * (.9 + h * 5 % 1 * .25), v); D3.updateMatrix(); M[k].setMatrixAt(en[i], D3.matrix); };
  T.cuenta = c => { M[0].count = cu[c]; M[1].count = c - cu[c]; };
  T.lejos = v => { if (T.lo === v) return; T.lo = v; M.forEach((m, k) => { const e = ESP[par[k]]; m.geometry = v ? e.lo : e.g; }); };
  for (let i = 0; i < n; i++) { T.pon(i, 1); const k = cual[i], C = ESP[par[k]].c, h = az(i) * 53; M[k].setColorAt(en[i], tA.copy(C[Math.floor(h % 1 * C.length)]).multiplyScalar(.9 + h * 3 % 1 * .22)); }
}

/* ══ 3 · EL CIELO ══════════════════════════════════════════════════════════ */
let domo = null; const CU = { uFondo: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uElev: { value: 0 }, uVer: { value: 1 }, uGra: { value: 0 }, uMed: { value: 0 } };
function cielo() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: Object.assign(CU, W), vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uHor,uSol,uCA,uCB,uFondo; uniform float uElev,uVer,uGra,uMed,uT,uNoche;\n${RUI}
      void main(){ vec3 d=normalize(vD); float al=max(d.y,0.), s=max(dot(d,uSol),.0005); float dia=smoothstep(-.02,.30,uElev), oc=(1.-smoothstep(.0,.30,abs(uElev-.03)));
        vec3 ce=mix(vec3(.018,.028,.085),vec3(.16,.40,.78),dia); ce=mix(ce,vec3(.24,.19,.46),oc*.75);
        vec3 c=mix(uHor,ce,1.-exp(-al*3.6)); c=mix(c,mix(vec3(.86,.44,.56),vec3(1.,.62,.28),pow(s,1.5)),oc*exp(-al*5.)*smoothstep(0.,.10,al)*.85);
        c+=vec3(1.,.80,.52)*(pow(s,9.)*.16+pow(s,90.)*.30)*smoothstep(-.12,.10,uElev);
        ${MOV ? '' : `vec2 cp=mat2(.8,.6,-.6,.8)*d.xz/(al+.22)*1.5+uT*.006; cp+=vec2(fb(cp*.7+3.),fb(cp*.7+17.))*1.3; float ci=fb(cp)*.72+vn(mat2(.6,.8,-.8,.6)*cp*vec2(9.,5.))*.10+vn(mat2(.3,.954,-.954,.3)*cp*19.)*.05; c=mix(c,mix(vec3(1.),vec3(1.,.70,.56),oc),smoothstep(.56,.86,ci)*smoothstep(.05,.34,al)*.42*(dia*.8+oc*.5));`}
        if(uNoche>.02){ vec3 ej=normalize(vec3(.42,.36,-.83)); float ba=dot(d,ej); float v=fb(d.xy*5.+d.z*3.), v2=fb(d.zx*11.+4.); c+=(vec3(.30,.34,.56)*v+vec3(.42,.26,.40)*v2*v)*exp(-ba*ba*15.)*uNoche*.55*smoothstep(-.02,.25,d.y);
          // auroras: cortinas que ondulan; el bajo las enciende por abajo y las teclas por arriba
          vec2 r=normalize(d.xz+vec2(1e-4)); float on=vn(r*1.7+vec2(uT*.05,9.))*.30+vn(r*4.6-vec2(uT*.07,-20.))*.09; float h=d.y-.12-on; float ra=.55+.45*vn(r*24.+vec2(uT*.5,40.)); float cu=smoothstep(0.,.035,h)*exp(-h*mix(9.,4.4,uGra)); float seg=smoothstep(.34,.70,vn(r*1.1+vec2(uT*.03,60.)));
          c+=mix(uCB,uCA,clamp(h*3.2,0.,1.))*cu*ra*seg*uNoche*(.20+uGra*.62+uMed*.25); }
        gl_FragColor=vec4(mix(uFondo,c,uVer)+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.); }` });      // un grano invisible: sin escalones de color
  domo = new THREE.Mesh(new THREE.SphereGeometry(16500, 40, 24), m); domo.renderOrder = 100;      /* al final de lo sólido y en el fondo: solo pinta el cielo que de verdad se ve */ domo.frustumCulled = false; scene.add(domo);
  sunsetC.setHex(0xdf8a63); dayC.setHex(0xa9d0ee);
}
/* luciérnagas: cada una late con un músico distinto */
let luc = null;
function luciernagas() { const n = MOV ? 70 : 170, p = new Float32Array(n * 3), a = new Float32Array(n), r = NucleoSem(5); for (let i = 0; i < n; i++) { p[i * 3] = (r() - .5) * 60; p[i * 3 + 1] = r(); p[i * 3 + 2] = (r() - .5) * 60; a[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aF', new THREE.BufferAttribute(a, 1)); const u = Object.assign({ uC: { value: V3() }, uSu: { value: 0 }, uK: { value: 0 }, uGra: CU.uGra, uMed: CU.uMed }, W);
  luc = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aF; uniform vec3 uC; uniform float uT,uSu,uK,uGra,uMed; varying float vA; varying float vF; void main(){ vec3 q=position; q.x+=sin(uT*.31+aF*40.)*3.; q.z+=cos(uT*.27+aF*61.)*3.; q.xz=mod(q.xz-uC.xz+30.,60.)-30.+uC.xz; q.y=uSu+.5+position.y*4.2+sin(uT*.8+aF*30.)*.4; float b=aF<.5?uGra:uMed; float d=length(q.xz-uC.xz); vA=(.18+b*1.1)*(.6+.4*sin(uT*2.+aF*50.))*uK*(1.-smoothstep(20.,29.,d)); vF=aF; vec4 m=viewMatrix*vec4(q,1.); gl_PointSize=(34.+b*46.)/max(1.,-m.z)*(aF*.7+.6); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 uCA,uCB; varying float vA; varying float vF; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.2); gl_FragColor=vec4(mix(uCA,uCB,vF)+a*.4,a*vA); }' })); luc.frustumCulled = false; scene.add(luc); }

/* ══ 4 · EL FELINO ═════════════════════════════════════════════════════════ */
let G = null, sombra = null, anillo = null, quien = 'pantera', elegido = false; const GA = { yaw: 0, v: 0, vy: 0, y: 0, aire: false, giro: 0, tq: 0, camY: 0, yv: 0, cam: 5, yp: 0, coy: 0, ron: null };
fetch('funk/felino.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { GA.piel = b; if (GA.lista) nace(); }).catch(() => console.warn('Planeta Funk: el felino no llegó; se camina como antes'));
function nace() {
  if (G || !GA.piel || !window.Felino) return; G = Felino.crear(THREE, GA.piel, { ligero: MOV, flujo: Energia.F }); GA.piel = null; equipo(Caudal.NIV[Caudal.EQ.nivel]); G.grupo.visible = false; scene.add(G.grupo); G.alPisar((i, v, del) => { if (!GA.agua) pisada(v, del); });
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(.5, 'rgba(0,0,0,.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const pg = new THREE.PlaneGeometry(1.15, 2.1); pg.rotateX(-Math.PI / 2); sombra = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); sombra.visible = false; scene.add(sombra);
  const ag = new THREE.RingGeometry(.975, 1, 96); ag.rotateX(-Math.PI / 2); anillo = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); anillo.visible = false; scene.add(anillo);
  try { renderer.compile(scene, camera); } catch (_) {}      // todo listo antes de tocar tierra: sin tirón al transformarse
  if (isWalking) { despierta(); }
}
function equipo(n) { if (G) G.pelo(n.pelo); }
const segun = () => sunElevation < .02 ? 'pantera' : camera.position.y > 210 ? 'puma' : 'jaguar';
function viste(k) { quien = k; G.especie(k); destello(); }
function destello() { GA.des = 1; if (anillo) { anillo.visible = true; anillo.position.copy(camera.position); anillo.position.y = GA.y + .25; } }
function despierta() {           // tocar tierra: el vuelo se vuelve garras
  if (!G) return; GA.yaw = cameraRotY; GA.v = Math.min(9, LAND.v || 0); GA.vy = 0; GA.aire = false; GA.y = suelo(camera.position.x, camera.position.z); GA.camY = GA.y; GA.yp = GA.y; GA.yv = 0; G.S.y = null; elegido = false; viste(segun()); G.S.caeV = -1.6; G.grupo.visible = true; VIEW.target = 1; VIEW.oYaw = VIEW.oPitch = 0; cameraRotX = -.10; setTimeout(() => isWalking && voz(), 350);
}
const bajo = () => window.Hondo && Hondo.dentro, suelo = (x, z) => bajo() ? Hondo.suelo(x, z) : Math.max(noise.get(x, z), SEA_LEVEL - .52), alto = (x, z) => bajo() ? Hondo.suelo(x, z) : noise.get(x, z);
function cambia() { if (!G || !isWalking) return; elegido = true; const l = ['pantera', 'jaguar', 'puma']; viste(l[(l.indexOf(quien) + 1) % 3]); voz(); }
function andar(dt) {              // devuelve false si no hay felino: entonces camina la persona de siempre
  if (!G) return false; const P = camera.position; camera.rotation.order = 'YXZ'; camera.rotation.set(cameraRotX, cameraRotY, 0);
  if (Math.abs(P.y - GA.camY - 1) > 60 || Math.hypot(P.x - (GA.x === undefined ? P.x : GA.x), P.z - (GA.z === undefined ? P.z : GA.z)) > 60) { GA.y = suelo(P.x, P.z); GA.yp = GA.y; GA.camY = GA.y; GA.aire = false; GA.vy = 0; G.S.y = null; }
  let mx = 0, mz = 0; if (keys.KeyW || keys.ArrowUp) mz--; if (keys.KeyS || keys.ArrowDown) mz++; if (keys.KeyA || keys.ArrowLeft) mx--; if (keys.KeyD || keys.ArrowRight) mx++; if (JOY.la) { mx += JOY.lx; mz += JOY.ly; }
  const mag = Math.min(1, Math.hypot(mx, mz)), sigilo = !!keys.KeyX && !GA.aire, corre = keys.ShiftLeft || keys.ShiftRight || (JOY.la && Math.hypot(JOY.lx, JOY.ly) > .92), g = suelo(P.x, P.z), agua = GA.agua = !bajo() && noise.get(P.x, P.z) < SEA_LEVEL - .5;
  let meta = mag < .05 ? 0 : agua ? 3.4 * mag : sigilo ? 1.5 : corre ? 17 : 6.4 * Math.max(.3, mag);
  if (mag > .05) { const q = Math.atan2(-mx, -mz) + cameraRotY; let d = ((q - GA.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; const mxg = GA.aire ? 1.2 : M.lerp(6.5, 2.7, lim(GA.v / 15, 0, 1)); GA.tq = lim(d * 6, -mxg, mxg); if (Math.abs(d) > 1.9 && GA.v > 6) meta *= .35; } else GA.tq = 0;
  GA.giro += (GA.tq - GA.giro) * Math.min(1, dt * 10); GA.yaw += GA.giro * dt; const fx = -Math.sin(GA.yaw), fz = -Math.cos(GA.yaw);
  const gr = (suelo(P.x + fx * 1.2, P.z + fz * 1.2) - suelo(P.x - fx * .6, P.z - fz * .6)) / 1.8;                       // trepar cuesta, pero las garras agarran
  const k = gr > 0 ? lim(1 - gr * .26, .40, 1) : Math.min(1.12, 1 - gr * .12); if (!GA.aire) GA.v += (meta * k - GA.v) * Math.min(1, dt * (meta > GA.v ? 1.9 : 3.4)); if (GA.v < .04 && !meta) GA.v = 0;
  P.x += fx * GA.v * dt; P.z += fz * GA.v * dt; const g2 = suelo(P.x, P.z);
  if (!GA.aire) {
    const vg = (g2 - GA.yp) / Math.max(dt, .001); GA.yv += (lim(vg, -14, 9) - GA.yv) * Math.min(1, dt * 12); GA.yp = g2;
    if ((keys.Space || JOY.jump) && !GA.salto && !agua) { GA.salto = true; GA.aire = true; GA.y = g2; GA.vy = 5.9 + GA.v * .13 + Math.max(0, GA.yv) * .35; GA.v = Math.max(GA.v, mag > .05 ? 5 : 0) + (mag > .05 ? 2.2 : 0); pisada(9, 0); }
    else if (GA.v > 8 && GA.y + GA.yv * dt - 5.5 * dt * dt > g2 + .30 && GA.yv > -3) { GA.aire = true; GA.vy = Math.min(GA.yv, 6); }                 // a la carrera, la cresta te lanza
    else GA.y = g2;
  } else { GA.vy -= 12.5 * dt; GA.y += GA.vy * dt; if (GA.y <= g2) { GA.aire = false; GA.y = g2; GA.yp = g2; GA.yv = 0; G.S.y = g2; G.cuadro(1e-4, est({ cae: -GA.vy })); pisada(4 - GA.vy, 1); if (GA.vy < -11) onda(1); } }
  if (!keys.Space && !JOY.jump) GA.salto = false; GA.x = P.x; GA.z = P.z;
  GA.camY += (GA.y - GA.camY) * Math.min(1, dt * 9); P.y = GA.camY + 1.0;
  if (!elegido && !bajo()) { const q = segun(); if (q !== quien) { GA.duda = (GA.duda || 0) + dt; if (GA.duda > 3) { GA.duda = 0; viste(q); } } else GA.duda = 0; }
  WALK.checkT -= dt; if (WALK.checkT <= 0 && !bajo()) { WALK.checkT = .4; const L = WALK.launch = launchCheck(), el = $('launch-chip'); el.textContent = L.why; el.classList.toggle('ok', L.ok); el.style.display = L.ok || GA.v < .3 ? 'block' : 'none'; }
  G.cuadro(dt, est({ sigilo })); const p = G.grupo.position;
  sombra.visible = true; const no = bajo() ? V3(0, 1, 0) : getTerrainNormal(P.x, P.z), al = lim(1 - (GA.y - g2) / 5, .15, 1); sombra.position.set(P.x, g2 + .03, P.z); sombra.quaternion.setFromUnitVectors(V3(0, 1, 0), no).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), GA.yaw)); sombra.scale.setScalar(1.6 - al * .6); sombra.material.opacity = al * (agua ? 0 : .85);
  ronronea(quien === 'puma' && GA.v < .1); return true;
}
const est = o => Object.assign({ x: camera.position.x, z: camera.position.z, yaw: GA.yaw, v: GA.v, giro: GA.giro, suelo, y: GA.y, aire: GA.aire, vy: GA.vy, mira: lim((((cameraRotY - GA.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * .7, -1, 1), fase: N && N.fase(), cam: _vs.eye }, o);
/* la cámara va detrás, a la altura del lomo, y se aleja con la carrera */
function camara(P, yaw) {
  GA.cam += ((2.9 + GA.v * .085) * VIEW.d3 - GA.cam) * .06; const op = lim(.17 - cameraRotX * .95, -.10, 1.35), b = GA.cam, e = _vs.eye3; e.set(P.x + Math.sin(yaw) * Math.cos(op) * b, P.y + .05 + Math.sin(op) * b, P.z + Math.cos(yaw) * Math.cos(op) * b);
  for (let t = .35; t <= 1.01; t += .22) { const x = P.x + (e.x - P.x) * t, z = P.z + (e.z - P.z) * t, h = alto(x, z) + .45, y = P.y + (e.y - P.y) * t; if (y < h) e.y += (h - y) / t; } if (!bajo() && e.y < SEA_LEVEL + .4) e.y = SEA_LEVEL + .4;
  _vs.tgt.set(P.x - Math.sin(yaw) * .8, P.y - .12 + Math.min(.4, Math.max(0, cameraRotX) * .8), P.z - Math.cos(yaw) * .8);
}
/* voces: rugido de pantera y jaguar (serrucho grave que se abre), y ronroneo de puma */
const con = () => audioCtx && audioCtx.state === 'running';
function ruido(d) { const n = Math.floor(audioCtx.sampleRate * d), b = audioCtx.createBuffer(1, n, audioCtx.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1; const s = audioCtx.createBufferSource(); s.buffer = b; return s; }
function voz() {
  if (G) { G.rugir(); destello(); onda(1); nebulas.forEach(n => { n.pulse = 1; }); } if (!con()) return; const t = audioCtx.currentTime + .02, d = quien === 'puma' ? .9 : 1.7, sal = audioCtx.createGain(); sal.gain.value = .5; sal.connect(audioCtx.destination);
  const o = audioCtx.createOscillator(), o2 = audioCtx.createOscillator(), n = ruido(d + .2), am = audioCtx.createGain(), ao = audioCtx.createOscillator(), ag = audioCtx.createGain(), env = audioCtx.createGain(), f1 = audioCtx.createBiquadFilter(), f2 = audioCtx.createBiquadFilter(), ng = audioCtx.createGain(), w = audioCtx.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 3); w.curve = c;
  const F = quien === 'puma' ? 190 : quien === 'jaguar' ? 74 : 62; o.type = 'sawtooth'; o2.type = 'square'; [o, o2].forEach((x, i) => { x.frequency.setValueAtTime(F * (i ? .502 : 1), t); x.frequency.linearRampToValueAtTime(F * (i ? .502 : 1) * 1.35, t + d * .28); x.frequency.exponentialRampToValueAtTime(F * (i ? .502 : 1) * .72, t + d); }); ao.frequency.setValueAtTime(quien === 'puma' ? 34 : 27, t); ao.frequency.linearRampToValueAtTime(17, t + d); ag.gain.value = .42; am.gain.value = .58; ao.connect(ag); ag.connect(am.gain);
  f1.type = 'bandpass'; f1.Q.value = 1.3; f1.frequency.setValueAtTime(260, t); f1.frequency.linearRampToValueAtTime(quien === 'puma' ? 1300 : 640, t + d * .3); f1.frequency.linearRampToValueAtTime(240, t + d); f2.type = 'lowpass'; f2.frequency.value = 2600; ng.gain.value = .55; env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + d * .16); env.gain.linearRampToValueAtTime(.7, t + d * .5); env.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(w); o2.connect(w); n.connect(ng); ng.connect(w); w.connect(am); am.connect(f1); am.connect(f2); const g2 = audioCtx.createGain(); g2.gain.value = .22; f2.connect(g2); f1.connect(env); g2.connect(env); env.connect(sal); [o, o2, ao, n].forEach(x => { x.start(t); x.stop(t + d + .05); });
}
function ronronea(si) { if (!con()) return; if (!GA.ron) { if (!si) return; const s = ruido(2), f = audioCtx.createBiquadFilter(), a = audioCtx.createGain(), l = audioCtx.createOscillator(), lg = audioCtx.createGain(), g = audioCtx.createGain(); s.loop = true; f.type = 'lowpass'; f.frequency.value = 190; a.gain.value = .5; l.frequency.value = 25; lg.gain.value = .5; g.gain.value = 0; l.connect(lg); lg.connect(a.gain); s.connect(f); f.connect(a); a.connect(g); g.connect(audioCtx.destination); s.start(); l.start(); GA.ron = g; } if (GA.ronSi !== si) { GA.ronSi = si; GA.ron.gain.setTargetAtTime(si ? .5 : 0, audioCtx.currentTime, .5); } }
function pisada(v, del) { if (!con()) return; const t = audioCtx.currentTime, s = ruido(.09), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(); f.type = 'lowpass'; f.frequency.value = 170 + v * 26 + Math.random() * 60; g.gain.setValueAtTime(Math.min(.5, .05 + v * .022) * (del ? 1 : .75), t); g.gain.exponentialRampToValueAtTime(.001, t + .085); s.connect(f); f.connect(g); g.connect(audioCtx.destination); s.start(t); }

/* sombras del sol: solo cerca y solo cuando se camina */
let sombras = false;
function sombrasInit() { const px = Caudal.NIV[Caudal.EQ.nivel].som; if (!px) return; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; sunLight.castShadow = true; const s = sunLight.shadow, c = s.camera; s.mapSize.set(px, px); c.left = c.bottom = -34; c.right = c.top = 34; c.near = ORBIT_RADIUS - 260; c.far = ORBIT_RADIUS + 260; s.bias = -.0004; s.normalBias = .05; sombras = true; }
let tS = 0;
function sombrasCuadro(dt) { if (!sombras) return; const si = isWalking && G && sunElevation > .02; renderer.shadowMap.needsUpdate = si || GA.ultS; GA.ultS = si; tS -= dt; if (tS > 0) return; tS = .5; const cx = Math.round(camera.position.x / CHUNK_SIZE), cz = Math.round(camera.position.z / CHUNK_SIZE); chunks.forEach((c, k) => { const [x, z] = k.split(',').map(Number), ce = si && Math.abs(x - cx) < 2 && Math.abs(z - cz) < 2; if (c.som === ce && c.somT === c.trees) return; c.som = ce; c.somT = c.trees; c.mesh.children.forEach(o => { if (o.isInstancedMesh) o.castShadow = ce; else if (o.material === globalTerrainMat) o.receiveShadow = ce; }); }); }

/* ══ cuadro a cuadro ═══════════════════════════════════════════════════════ */
function lista() {
  GA.lista = true; arboles(); cielo(); luciernagas(); sombrasInit(); rueda.monta(); pasto.crea(); nace();
  window.addEventListener('keydown', e => { if (e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'KeyF') cambia(); if (e.code === 'KeyR') GA.tR = performance.now(); if (e.code === 'Space' && isWalking) e.preventDefault(); });
  window.addEventListener('keyup', e => { if (e.code === 'KeyR' && isWalking && G && performance.now() - (GA.tR || 0) < 230) voz(); });      // un toque ruge; mantenerla gira la cámara
  if (MOV) { holdBtn('mb-ruge', () => isWalking && G && voz(), null); holdBtn('mb-piel', cambia, null); }
}
let ultimoRitmo = ''; const antesP = V3(); let velP = 0;
function cuadro(dt) {
  { const v = camera.position.distanceTo(antesP) / Math.max(dt, .001); antesP.copy(camera.position); velP += (Math.min(v, 120) - velP) * Math.min(1, dt * 1.5); Energia.cuadro(dt, { t: W.uT.value, ritmo: N && isAudioPlaying ? ritmo : leer('planetafunk.ritmo', 'uno'), tempo: parseFloat($('tempo-slider').value) / 100, vel: velP / 90, ca: colA, cb: colB }); }
  W.uT.value += dt; if (N && isAudioPlaying) { N.cuadro(); const f = N.fase(); if (f && f.ritmo !== ultimoRitmo) { ultimoRitmo = f.ritmo; alCambiar(f.ritmo); }
    if (frameCounter % 12 === 0 && bajo()) N.mundo({ energia: .45 + .4 * (1 - Hondo.lejania), altura: Hondo.lejania * .75 }); else if (frameCounter % 12 === 0) { const h = isWalking ? 0 : Math.max(0, camera.position.y - noise.get(camera.position.x, camera.position.z)); N.mundo({ energia: isWalking ? .28 + GA.v / 22 + (GA.aire ? .2 : 0) : isParagliding ? .45 + Math.abs(PGX.vz) * .06 + PGX.spiral * .3 : .5, altura: (h - 150) / 900 }); } }
  for (const c of activeClouds) if (c.edad !== undefined && c.edad < 4) { c.edad += dt; c.mat.opacity *= Math.min(1, c.edad / 4); }
  const con_ = radioConnected; nivel.bajo = Math.max(nivel.bajo * Math.exp(-dt * 5), con_ ? radioBand.bass * .8 : 0); nivel.golpe *= Math.exp(-dt * 7); nivel.brillo = Math.max(nivel.brillo * Math.exp(-dt * 4), con_ ? radioBand.mid * .7 : 0); nivel.solo *= Math.exp(-dt * 2);
  if (con_ && radioBand.bass > .55) onda(radioBand.bass * .8);
  colA.lerp(metaA, Math.min(1, dt)); colB.lerp(metaB, Math.min(1, dt)); W.uBajo.value += (nivel.bajo - W.uBajo.value) * Math.min(1, dt * 18); W.uNoche.value = 1 - smoothstep(-.10, .14, sunElevation); W.uDet.value = 1 - VIEW.birdness * .85;
  const an = (dayTime % dayDuration) / dayDuration * Math.PI * 2; W.uSol.value.copy(orbitU).multiplyScalar(Math.cos(an)).addScaledVector(orbitV, Math.sin(an)); CU.uHor.value.copy(skyColor); CU.uElev.value = sunElevation; CU.uGra.value += (nivel.bajo - CU.uGra.value) * Math.min(1, dt * 9); CU.uMed.value += (Math.max(nivel.brillo, nivel.solo) - CU.uMed.value) * Math.min(1, dt * 7);
  moonLight.intensity *= .80; ambientLight.intensity *= 1 - .24 * W.uNoche.value;      // la noche, un poco más honda: así se ve la luz de la tinta
  const pie = isWalking && !!G; if (G) { G.grupo.visible = pie && (VIEW.b < 1.8 || VIEW.eT > .05); if (!pie) { sombra.visible = false; if (GA.ronSi) ronronea(false); }
    G.U.uLatido.value = nivel.bajo * (.25 + W.uNoche.value * .75); G.U.uLatC.value.copy(colA).lerp(Energia.U.uE2.value, .5); G.U.uFluK.value = .60 + nivel.bajo * 1.1 + W.uNoche.value * .35; G.ojoU.uBrillo.value = .12 + W.uNoche.value * .7; G.U.uRim.value.copy(skyColor).lerp(new THREE.Color(0x9fb8ff), W.uNoche.value); G.U.uRimK.value = .34 + W.uNoche.value * .12; W.uGato.value.set(camera.position.x, GA.y, camera.position.z); }
  if (GA.des > 0) { GA.des -= dt * 1.1; const k = 1 - Math.max(0, GA.des); anillo.scale.setScalar(1 + k * 26); anillo.material.opacity = Math.max(0, GA.des) * .45; anillo.material.color.copy(colA); if (GA.des <= 0) anillo.visible = false; }
  const cerca = pie || (!isParagliding && camera.position.y - noise.get(camera.position.x, camera.position.z) < 18); if (!cerca) W.uGato.value.set(camera.position.x, -999, camera.position.z); pasto.cuadro(camera.position, cerca && VIEW.birdness < .5, dt);
  luc.material.uniforms.uC.value.copy(camera.position); luc.material.uniforms.uSu.value += (noise.get(camera.position.x, camera.position.z) - luc.material.uniforms.uSu.value) * Math.min(1, dt * 3); luc.material.uniforms.uK.value = cerca ? W.uNoche.value : 0; luc.visible = cerca && W.uNoche.value > .03;
  sombrasCuadro(dt); rueda.pinta();
}
/* dentro de renderViewRig, con la cámara ya decidida */
function antesDeDibujar(ojo, mapa) { domo.position.copy(ojo); CU.uVer.value = 1 - mapa; CU.uFondo.value.copy(scene.background); domo.visible = mapa < .98; if (window.Hondo && !bajo()) Hondo.superficie(ojo); if (isWalking && G && mapa < .002) { const n = Math.min(.12, camera.near); if (camera.near !== n) { camera.near = n; camera.updateProjectionMatrix(); } } }
return { bosque, RITMOS, prepara: arma, despiertaA: k => rueda.despiertaA(k), gatoEnAire: dt => G.cuadro(dt, est({ aire: true })), alSuelo: () => [sombra, anillo], equipo, sonar, callar, terreno, agua, nube, lista, cuadro, andar, camara, antesDeDibujar, despierta, get gato() { return G; }, get nucleo() { return N; }, GA, nivel, W, cambia, voz, viste: k => { elegido = true; viste(k); }, tempo: f => N && N.tempo(f) };
})();
