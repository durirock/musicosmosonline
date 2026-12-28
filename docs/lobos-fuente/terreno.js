/* ══════════════════════════════════════════════════════════════════════════
   TERRENO · el planeta bosque (funciones puras, sin Three.js)
   Patagonia arquetípica: al oeste el mar, al este la cordillera con terrazas
   y nieve, al centro valles de bosque y lagos, estepas de coirón, y al sur
   el cerro donde vive la cabaña. Al norte, más allá del borde, la Bestia.
   +x = este · −z = norte · +z = sur
   ══════════════════════════════════════════════════════════════════════════ */
const T_HALF = 500;                         // el mundo mide 1000 × 1000
const CERRO = { x: 70, z: 335, r: 68, alto: 64 };   // el cerro de la cabaña, al sur
const INICIO = { x: -70, z: -235 };          // donde el bosque te da un cuerpo
const clampT = (v, a, b) => v < a ? a : v > b ? b : v;
const lerpT = (a, b, t) => a + (b - a) * t;
const sstT = (a, b, x) => { const t = clampT((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rngT(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashT(i, j) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnT(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hashT(i, j), b = hashT(i + 1, j), c = hashT(i, j + 1), d = hashT(i + 1, j + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbmT(x, z, o) { let s = 0, a = .5, f = 1, n = 0; for (let k = 0; k < o; k++) { s += a * vnT(x * f, z * f); n += a; a *= .5; f *= 2.03; x += 17.3; z -= 9.1; } return s / n; }

/* máscaras del paisaje (0..1) */
function costaX(z) { return -330 + 48 * fbmT(z * .004 + 20, 1.3, 3); }
function cordX(z) { return 300 + 45 * fbmT(z * .003 - 4, 2.2, 3); }
function mascaras(x, z) {
  const sea = sstT(costaX(z) + 35, costaX(z) - 55, x);
  const mt = sstT(cordX(z) - 90, cordX(z) + 110, x);
  const step = sstT(.02, .34, fbmT(x * .0032 + 70, z * .0032 + 20, 3) + .25 * sstT(-120, 260, x) - .15) * (1 - mt) * (1 - sea);   // estepa de coirón: más seca hacia la cordillera
  const lake = sstT(.16, .5, fbmT(x * .0042 - 30, z * .0042 + 12, 3)) * (1 - mt) * (1 - sea);
  return { sea, mt, step, lake };
}

/* altura cruda */
function Hcruda(x, z) {
  const M = mascaras(x, z);
  let h = 16 + 20 * fbmT(x * .0021 + 3.1, z * .0021 - 7.7, 5);          // colinas
  h += 8 * fbmT(x * .009 - 11, z * .009 + 5, 3);                        // detalle
  h -= M.step * 6 * (1 - .5 * fbmT(x * .02, z * .02, 2));                // la estepa es una meseta suave
  h -= M.lake * 36;                                                      // valles que el agua llena
  const r = 1 - Math.abs(fbmT(x * .0062 + 8, z * .0062 - 3, 4));          // crestas
  h += M.mt * (55 + 92 * r * r);                                         // la cordillera
  // el cerro de la cabaña: una colina con una cima amable
  const dc = Math.hypot(x - CERRO.x, z - CERRO.z);
  h += CERRO.alto * Math.exp(-(dc * dc) / (2 * CERRO.r * CERRO.r));
  // bordes: al sur y al norte el mundo se cierra con lomas; al este con cumbres
  const bS = sstT(400, 495, z), bN = sstT(-410, -495, z);
  h += bS * 70 * (.6 + .4 * r) + bN * 18;
  h = lerpT(h, -24 - 8 * vnT(x * .01, z * .01), M.sea);                  // el mar del oeste
  // terrazas en la montaña: escalones y acantilados por donde caen las cascadas
  if (M.mt > .04 || bS > .04) {
    const k = Math.max(M.mt, bS * .8), s = 12.5, q = h / s, i = Math.floor(q), f = q - i;
    h = lerpT(h, (i + sstT(.58, .97, f)) * s, k * .82);
  }
  return h;
}

/* la cima del cerro se aplana para que la cabaña se asiente */
function Hfinal(x, z) {
  let h = Hcruda(x, z);
  const dc = Math.hypot(x - CERRO.x, z - CERRO.z);
  if (dc < 26) { const top = Hcruda(CERRO.x, CERRO.z) - 1.2; h = lerpT(h, top, sstT(26, 12, dc)); }
  return h;
}

/* ── el mundo en una grilla: alturas, ríos tallados, densidades ── */
function construirMundo(N) {
  const S = T_HALF * 2, step = S / N, W = N + 1;
  const H = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) H[j * W + i] = Hfinal(-T_HALF + i * step, -T_HALF + j * step);
  const mundo = { N, W, step, H, rios: [], cascadas: [], pozas: [] };
  trazarRios(mundo);
  // tallar el cauce
  for (const rio of mundo.rios) for (const p of rio.pts) {
    const rad = p.w * .9 + step * .9, i0 = Math.floor((p.x - rad + T_HALF) / step), i1 = Math.ceil((p.x + rad + T_HALF) / step), j0 = Math.floor((p.z - rad + T_HALF) / step), j1 = Math.ceil((p.z + rad + T_HALF) / step);
    for (let j = Math.max(0, j0); j <= Math.min(N, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N, i1); i++) {
      const x = -T_HALF + i * step, z = -T_HALF + j * step, d = Math.hypot(x - p.x, z - p.z);
      if (d > rad) continue;
      const k = sstT(rad, rad * .35, d), bed = p.y - .9;
      const idx = j * W + i; if (H[idx] > bed) H[idx] = lerpT(H[idx], bed, k * .85);
    }
  }
  // densidades por vértice
  const dens = new Float32Array(W * W), dry = new Float32Array(W * W), roca = new Float32Array(W * W), nieve = new Float32Array(W * W), pasto = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const idx = j * W + i, x = -T_HALF + i * step, z = -T_HALF + j * step, h = H[idx];
    const hx = H[j * W + Math.min(N, i + 1)] - H[j * W + Math.max(0, i - 1)], hz = H[Math.min(N, j + 1) * W + i] - H[Math.max(0, j - 1) * W + i];
    const sl = Math.hypot(hx, hz) / (2 * step);
    const M = mascaras(x, z);
    const r = clampT(sstT(.62, 1.05, sl) + sstT(92, 118, h) * .7, 0, 1);
    const n = clampT(sstT(100, 120, h + 10 * fbmT(x * .03, z * .03, 2)) * (1 - sstT(1.1, 1.6, sl)), 0, 1);
    const st = M.step * (1 - r);
    const agua = sstT(.6, -.2, h);
    const bosque = clampT(sstT(-.62, .05, fbmT(x * .011 + 40, z * .011 - 60, 3)) * (1 - st * .92) * (1 - r) * (1 - n) * (1 - agua) * (1 - sstT(98, 112, h)), 0, 1);
    dens[idx] = bosque; dry[idx] = st; roca[idx] = r; nieve[idx] = n;
    pasto[idx] = clampT((1 - agua) * (1 - r) * (1 - n) * (.35 + .65 * (1 - bosque * .75)) * (st > .3 ? 1 : .8), 0, 1);
  }
  Object.assign(mundo, { dens, dry, roca, nieve, pasto });
  return mundo;
}

function hGrid(m, x, z) {
  const gx = clampT((x + T_HALF) / m.step, 0, m.N - 1e-4), gz = clampT((z + T_HALF) / m.step, 0, m.N - 1e-4), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, W = m.W, H = m.H;
  // la misma partición que el PlaneGeometry: (a,b,d) y (b,c,d) — a=(i,j) b=(i,j+1) c=(i+1,j+1) d=(i+1,j)
  const a = H[j * W + i], b = H[(j + 1) * W + i], c = H[(j + 1) * W + i + 1], d = H[j * W + i + 1];
  if (fx + fz < 1) return a + (d - a) * fx + (b - a) * fz;
  return c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
}
function campo(m, arr, x, z) {
  const gx = clampT((x + T_HALF) / m.step, 0, m.N - 1e-4), gz = clampT((z + T_HALF) / m.step, 0, m.N - 1e-4), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, W = m.W;
  return lerpT(lerpT(arr[j * W + i], arr[j * W + i + 1], fx), lerpT(arr[(j + 1) * W + i], arr[(j + 1) * W + i + 1], fx), fz);
}
function gradiente(m, x, z) { const e = m.step * .75; return [(hGrid(m, x + e, z) - hGrid(m, x - e, z)) / (2 * e), (hGrid(m, x, z + e) - hGrid(m, x, z - e)) / (2 * e)]; }

/* ríos: nacen en las alturas y bajan por el camino más empinado, con inercia; en los escalones se vuelven cascada */
function trazarRios(m) {
  const R = rngT(271828), cand = [];
  for (let k = 0; k < 2600; k++) {
    const x = -T_HALF + 40 + R() * (T_HALF * 2 - 80), z = -T_HALF + 40 + R() * (T_HALF * 2 - 80), h = hGrid(m, x, z), M = mascaras(x, z);
    if (h > 46 && h < 104 && (M.mt > .25 || Math.hypot(x - CERRO.x, z - CERRO.z) < 95 || z > 380)) cand.push({ x, z, h });
  }
  cand.sort((a, b) => b.h - a.h);
  const fuentes = [];
  // un manantial cerca del inicio, para que la primera cascada se vea pronto
  fuentes.push({ x: INICIO.x + 120, z: INICIO.z - 30, forzada: true });
  for (const c of cand) { if (fuentes.length >= 9) break; if (fuentes.every((f) => Math.hypot(f.x - c.x, f.z - c.z) > 120)) fuentes.push(c); }
  for (const f of fuentes) {
    let x = f.x, z = f.z, dx = 0, dz = 0, y = hGrid(m, x, z), pts = [], quieto = 0, minH = y;
    if (f.forzada) { // la colina del manantial cercano: si no es alta, se busca la más alta alrededor
      let best = null; for (let a = 0; a < 60; a++) { const ang = a / 60 * 6.283, rr = 20 + (a % 6) * 14, xx = f.x + Math.cos(ang) * rr, zz = f.z + Math.sin(ang) * rr, hh = hGrid(m, xx, zz); if (!best || hh > best.h) best = { x: xx, z: zz, h: hh }; }
      x = best.x; z = best.z; y = best.h;
    }
    for (let s = 0; s < 900; s++) {
      const g = gradiente(m, x, z), gl = Math.hypot(g[0], g[1]) + 1e-6;
      dx = dx * .62 - g[0] / gl * .38; dz = dz * .62 - g[1] / gl * .38; const dl = Math.hypot(dx, dz) + 1e-6; dx /= dl; dz /= dl;
      const paso = 2.4; x += dx * paso; z += dz * paso;
      if (Math.abs(x) > T_HALF - 4 || Math.abs(z) > T_HALF - 4) break;
      let ny = hGrid(m, x, z);
      if (ny > y + .05) { quieto++; ny = y; } else quieto = Math.max(0, quieto - 1);    // el agua no sube: se remansa
      const w = Math.min(5.8, 1.3 + s * .012);
      pts.push({ x, z, y: ny, w, pend: (y - ny) / paso });
      y = Math.min(y, ny); minH = Math.min(minH, y);
      if (y < .25 || quieto > 26) break;
    }
    if (pts.length < 25) continue;
    // suavizar la altura del agua hacia abajo (nunca sube)
    for (let k = 1; k < pts.length; k++) pts[k].y = Math.min(pts[k].y, pts[k - 1].y);
    const rio = { pts, fuente: f };
    m.rios.push(rio);
    // cascadas: tramos empinados
    for (let k = 2; k < pts.length - 2; k++) {
      const p = pts[k], pend = (pts[k - 2].y - pts[k + 2].y) / (4 * 2.4);
      p.casc = pend > .55 ? clampT((pend - .55) / .9, 0, 1) : 0;
      if (p.casc > .25 && (!m.cascadas.length || Math.hypot(m.cascadas[m.cascadas.length - 1].x - p.x, m.cascadas[m.cascadas.length - 1].z - p.z) > 14)) m.cascadas.push({ x: p.x, z: p.z, y: p.y, f: p.casc });
      if (p.casc < .1 && pts[k - 1].casc > .35) m.pozas.push({ x: p.x, z: p.z, y: p.y });
    }
  }
}

if (typeof module !== 'undefined') module.exports = { T_HALF, CERRO, INICIO, Hcruda, Hfinal, mascaras, construirMundo, hGrid, campo, gradiente, fbmT, vnT, rngT, sstT, clampT, lerpT, hashT };
