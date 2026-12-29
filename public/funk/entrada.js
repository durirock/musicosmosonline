/* ============================================================================
   LA ENTRADA · por dónde se llega y qué mapas se abren
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   El planeta sigue siendo uno solo e igual para todos (los lugares salen de tintaHash), así que
   entrar por mapas distintos no separa a nadie: solo cambia el punto de partida.

     1. ENTRAR AL AZAR: un dibujo cualquiera, en una de sus islas; nunca el mismo dos veces seguidas.
     2. ABRIR LO QUE VIENE: para partir basta el dibujo de la entrada. Después se preparan, en los
        ratos libres, los que quedan a la vista, primero los que están hacia donde vas. Los que
        no se ven no se piden.
     3. EL ÁLBUM: ir a cualquiera de los dibujos cuando uno quiera (lo muestra encuentro.js).
     4. LA DEDICATORIA, en el idioma del ecosistema (cml_idioma).

   Reemplaza funciones de aerocosmos.html (tintaInit, tintaSpawn, tintaNextWanted…). Si este
   archivo no carga, quedan las de allá y se entra como antes.
   ========================================================================== */
const Entrada = window.Entrada = (function () {
'use strict';
const espera = ms => new Promise(r => setTimeout(r, ms));
const lee = (k, d) => { try { return localStorage.getItem(k) || d; } catch (_) { return d; } }, pon = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
const idioma = () => lee('cml_idioma', '') || ((navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en');

/* ══ 1 · ENTRAR AL AZAR ════════════════════════════════════════════════════ */
const LEJOS = 6;                       // la entrada cae a menos de 6 celdas (18 km) del centro
let celda = null, suelto = null;       // suelto: el punto de partida cuando el mundo no lleva dibujos
function sortea(menos) {
  const files = TINTA.FILES.filter(f => !menos.has(f));
  while (files.length) {
    const file = files.splice(Math.floor(Math.random() * files.length), 1)[0], c = [];
    for (let i = -LEJOS; i <= LEJOS; i++) for (let j = -LEJOS; j <= LEJOS; j++) if (tintaCellFile(i, j) === file) c.push({ i, j, file });
    if (c.length) return c[Math.floor(Math.random() * c.length)];
  }
  return null;
}
tintaInit = async function () {
  const label = document.querySelector('#loading p'); tintaInstallNoise();
  if (TINTA.MODE === 'procedural') suelto = [(Math.random() - .5) * 30000, (Math.random() - .5) * 30000];
  else {
    if (label) label.textContent = idioma() === 'en' ? 'Opening the world' : 'Abriendo el mundo';
    const menos = new Set([lee('planetafunk.entrada', '')]);
    for (let n = 0; n < 3 && !celda; n++) { const c = sortea(menos); if (!c) break; menos.add(c.file); await tintaAdd(c.file); if (TINTA.byFile.has(c.file)) celda = c; }
    if (celda) pon('planetafunk.entrada', celda.file);
  }
  TINTA.ready = true; setTimeout(tintaBackgroundLoader, 400);
};
/* sobre la orilla del dibujo, mirando hacia adentro, con la hoja derecha */
function mirador(s) {
  const l = s.d.H / s.k * .3, x = s.cx - Math.sin(s.ang) * l, z = s.cz + Math.cos(s.ang) * l;
  return { x, z, y: Math.max(480, noise.get(x, z) + 260), yaw: -s.ang };
}
const spawnDeAntes = tintaSpawn;
tintaSpawn = function () {
  const s = celda && tintaIsland(celda.i, celda.j); if (!s && !suelto) return spawnDeAntes();
  VIEW.b = 2; VIEW.target = 2; VIEW.eagle = false; VIEW.panned = false;
  const m = s ? mirador(s) : { x: suelto[0], z: suelto[1], y: Math.max(420, noise.get(suelto[0], suelto[1]) + 260), yaw: Math.random() * 6.283 };
  camera.position.set(m.x, m.y, m.z); cameraRotY = m.yaw; cameraRotX = -.32; VIEW.focusX = m.x; VIEW.focusZ = m.z;
};

/* ══ 2 · ABRIR LO QUE VIENE ════════════════════════════════════════════════ */
const pendiente = f => !TINTA.byFile.has(f) && !TINTA.failed.has(f), enCamino = new Map(), agrega = tintaAdd;
tintaAdd = function (f) { if (!enCamino.has(f)) enCamino.set(f, agrega(f).then(() => retrata(f)).finally(() => enCamino.delete(f))); return enCamino.get(f); };
tintaNextWanted = function () {
  if (TINTA.MODE === 'procedural' || typeof camera === 'undefined' || !camera) return null;
  const C = TINTA.CELL, R = TINTA.WARM_CELLS, x = VIEW.focusX, z = VIEW.focusZ, V = window.Caudal ? Caudal.VE : { x: 0, y: 0 }, v = Math.hypot(V.x, V.y), a = v > 1 ? Math.min(v * 30, C * 1.5) / v : 0;
  const ci = Math.round(x / C), cj = Math.round(z / C); let mejor = null, md = Infinity;
  for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) {
    const f = tintaCellFile(i, j); if (!f || !pendiente(f)) continue;
    const d = (Math.hypot(i * C - x, j * C - z) + Math.hypot(i * C - x - V.x * a, j * C - z - V.y * a)) / 2; if (d < md) { md = d; mejor = f; }
  }
  return mejor && { file: mejor, warm: md < C * 1.7 };
};
const calma = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 60));
tintaBackgroundLoader = async function () {
  while (TINTA.FILES.some(pendiente)) {
    const n = document.hidden && !document.prerendering ? null : tintaNextWanted(); if (!n) { await espera(1200); continue; }
    await calma(); await tintaAdd(n.file); await espera(n.warm ? 150 : 1500);
  }
};
tintaLoadHUD = function () { const el = document.getElementById('tinta-load'); if (el) el.textContent = ''; };   // lo que se prepara no se anuncia

/* las mismas alturas de siempre, con las potencias en tabla: el tirón al abrir un mapa baja a unos pocos ms */
const POT = Float64Array.from({ length: 65536 }, (_, i) => Math.pow(i / 65535, 1.25)), RAIZ = Float64Array.from({ length: 65536 }, (_, i) => Math.sqrt(i / 65535));   // alturas de 16 bits, como tintaProcess
tintaBuildHeight = function (d) {
  const N = d.W * d.H, out = d.height || (d.height = new Float32Array(N)), K = d.P.massK * d.cfg.mass, ter = d.cfg.terrace, A = d.mass8, B = d.strata8;
  for (let i = 0; i < N; i++) { const m = A[i], s = B[i] / 65535; let h = K * POT[m] + 34 * s * RAIZ[m] - 14 * m / 65535 * (1 - s); if (ter > 0) { const f = Math.floor(h / 24) * 24; h += (f + 24 * tintaSS(.75, 1, (h % 24) / 24) - h) * ter; } out[i] = h; }
};

/* ══ 3 · EL ÁLBUM ══════════════════════════════════════════════════════════ */
let album = {}; try { album = JSON.parse(lee('planetafunk.album', '{}')) || {}; } catch (_) {}
function retrata(f) {                  // una miniatura del trazo, para reconocerlo después
  const d = TINTA.byFile.get(f); if (!d || album[f]) return; const n = 88, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), L = Math.max(d.SW, d.SH), p = L / n, q = Math.max(1, Math.floor(p / 5));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, m = 0; const x0 = Math.floor(x * p - (L - d.SW) / 2), y0 = Math.floor(y * p - (L - d.SH) / 2); for (let b = 0; b < p; b += q) for (let a = 0; a < p; a += q) { const u = x0 + a, w = y0 + b; m++; if (u >= 0 && w >= 0 && u < d.SW && w < d.SH) s += d.sharp[w * d.SW + u]; } const k = Math.min(1, s / m / 255 * 1.5), i = (y * n + x) * 4; im.data[i] = 244 - 214 * k; im.data[i + 1] = 236 - 212 * k; im.data[i + 2] = 216 - 186 * k; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); album[f] = c.toDataURL('image/jpeg', .7); pon('planetafunk.album', JSON.stringify(album));
}
const velo = document.createElement('div'); velo.id = 'pf-velo'; document.body.appendChild(velo);
const encima = m => { m.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;'; return m; };
encima(velo).style.cssText += 'z-index:15;background:#05080f;transition:opacity .35s';
let yendo = false;
/* cambiar de lugar sin ver cómo se teje: se cierra el párpado, se llega y se abre */
async function viaja(llega) {
  if (yendo || (window.Hondo && Hondo.dentro)) return false; yendo = true;
  try {
    velo.style.opacity = 1; await espera(380); const m = await llega(); if (!m) return false;
    camera.position.set(m.x, isWalking ? Math.max(noise.get(m.x, m.z), SEA_LEVEL - 1.3) + 1.7 : m.y, m.z); cameraRotY = m.yaw; if (!isWalking) cameraRotX = m.pitch == null ? -.32 : m.pitch;
    VIEW.centerReady = false; VIEW.eagle = false; VIEW.panned = false; if (VIEW.target < 1) VIEW.target = 2; if (isWalking && window.PF) PF.despierta(); cameraRotY = m.yaw;
    const t = performance.now(); await espera(350); while (window.Caudal && Caudal.activo && Caudal.radio < 480 && performance.now() - t < 3500) await espera(80);
    return true;
  } finally { velo.style.opacity = 0; yendo = false; }
}
function irAMapa(f) {
  if (!f) { const o = TINTA.FILES.filter(x => !TINTA.failed.has(x)); f = o[Math.floor(Math.random() * o.length)]; }
  return viaja(async () => {
    if (TINTA.MODE === 'procedural') { tintaSetMode('dibujos'); const s = document.getElementById('cfg-mundo'); if (s) s.value = 'dibujos'; }
    TINTA.failed.delete(f); await tintaAdd(f); if (!TINTA.byFile.has(f)) { pkToast(...(idioma() === 'en' ? ['Map', 'It could not be opened now.'] : ['Mapa', 'No se pudo abrir ahora.']), '#a78bfa'); return null; }
    const C = TINTA.CELL, x = camera.position.x, z = camera.position.z, ci = Math.round(x / C), cj = Math.round(z / C); let mejor = null, md = Infinity;
    for (let i = ci - 14; i <= ci + 14; i++) for (let j = cj - 14; j <= cj + 14; j++) { if (tintaCellFile(i, j) !== f) continue; const s = tintaIsland(i, j); if (!s) continue; const d = Math.hypot(s.cx - x, s.cz - z); if (d > 1600 && d < md) { md = d; mejor = s; } }   // si ya estás en él, la siguiente isla
    return mejor && (isWalking ? { x: mejor.cx, z: mejor.cz, yaw: -mejor.ang } : mirador(mejor));
  });
}

/* ══ 4 · LA DEDICATORIA ════════════════════════════════════════════════════ */
const FRASE = { es: 'Para la familia Chilenita del funk', en: 'For the Chilenita family of funk' };
(async function dedica() {
  const l = document.getElementById('loading'); while (document.prerendering || document.hidden || (l && l.style.display !== 'none')) await espera(250);
  const d = encima(document.createElement('div')); d.id = 'pf-dedica'; d.lang = idioma(); d.textContent = FRASE[d.lang] || FRASE.en;
  d.style.cssText += "z-index:16;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 max(9vw,62px);font:italic 500 clamp(22px,4.2vw,46px)/1.3 Georgia,'Times New Roman',serif;letter-spacing:.02em;color:#fff4d6;text-shadow:0 2px 6px rgba(0,0,0,.75),0 0 34px rgba(0,0,0,.65);transition:opacity 1.6s ease";
  document.body.appendChild(d); await espera(500); d.style.opacity = 1; await espera(5600); d.style.opacity = 0; await espera(1800); d.remove();
})();
return { idioma, irAMapa, viaja, get album() { return album; }, get celda() { return celda; } };
})();
