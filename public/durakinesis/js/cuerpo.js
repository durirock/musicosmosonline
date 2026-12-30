/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// cuerpo.js: cuerpos nacidos de campos de distancia (sin archivos). Persona de pie y sentada, lobo, ave y delfín.
import { THREE, sin, cos, PI, TAU, abs, min, max, floor, hypot, exp, sqrt, pow, atan2, cl, mix, ss, damp, angd, V, lin, pn, CAL, U, mat, esc, malla } from './base.js';

/* ── campos ── */
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const caps = (x, y, z, a, b, r0, r1 = r0) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = cl((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return hypot(px - bx * t, py - by * t, pz - bz * t) - mix(r0, r1, t); };
const elip = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = hypot(a, b, d), q = hypot(a / r[0], b / r[1], d / r[2]); return k * (k - 1) / max(q, 1e-5); };

/* redes de superficie: del campo a la malla, con normales del propio campo */
function redes(f, lo, hi, s) {
  const nx = Math.ceil((hi[0] - lo[0]) / s) + 1, ny = Math.ceil((hi[1] - lo[1]) / s) + 1, nz = Math.ceil((hi[2] - lo[2]) / s) + 1, G = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) G[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const A = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0; for (let q = 0; q < 8; q++) { v[q] = G[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of A) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); n++; }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * s, lo[1] + (j + y / n) * s, lo[2] + (k + z / n) * s);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const g = G[at(i, j, k)] < 0;
    if (g !== G[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], g);
    if (g !== G[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], g);
    if (g !== G[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], g); }
  const N = []; const e = s * .6; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = hypot(a, b, c) || 1; const d = f(x, y, z); a /= l; b /= l; c /= l; P[i] -= a * d; P[i + 1] -= b * d; P[i + 2] -= c * d; N.push(a, b, c); }
  return { P, N, I };
}

/* ── esqueleto de persona (metros, mirando a +z) ── */
const AB = .40, HS = [.172, 1.415, -.005], L1 = .285, L2 = .255;     // brazo en reposo, abierto
const codo = [HS[0] + sin(AB) * L1, HS[1] - cos(AB) * L1, 0], mun = [codo[0] + sin(AB) * L2, codo[1] - cos(AB) * L2, .01];
export const HUE = { cad: 0, col: 1, pec: 2, cue: 3, cab: 4, bI: 5, aI: 6, mI: 7, bD: 8, aD: 9, mD: 10, mI2: 11, pI: 12, eI: 13, mD2: 14, pD: 15, eD: 16 };
const esp = (p) => [-p[0], p[1], p[2]], CAD = [.092, .93, 0], ROD = [.105, .50, .012], TOB = [.105, .075, -.012];
const REP = [[0, .96, 0], [0, 1.08, 0], [0, 1.24, 0], [0, 1.475, -.01], [0, 1.555, .005], HS, codo, mun, esp(HS), esp(codo), esp(mun), CAD, ROD, TOB, esp(CAD), esp(ROD), esp(TOB)];
const NB = 17;
const LL = .055, FL = 1 + LL / .853, AL = .4303 * FL, BL = .4259 * FL;       // piernas un poco más largas que en el molde

const mano = (x, y, z) => { // mano izquierda en su lugar de reposo
  const ex = sin(AB), ey = -cos(AB), px = x - mun[0], py = y - mun[1], pz = z - mun[2], l = px * ex + py * ey, n = px * ey - py * ex; // l: a lo largo; n: grosor; pz: ancho
  let d = elip(n, l, pz, [0, .052, 0], [.0165, .058, .041]); for (let i = 0; i < 4; i++) { const w = (i - 1.5) * .0185, L = [.150, .166, .160, .138][i]; d = smin(d, caps(n, l, pz, [0, .07, w], [-.006, L, w * 1.12], .0100, .0072), .012); } d = smin(d, caps(n, l, pz, [0, .02, .03], [-.012, .088, .067], .0125, .0085), .018); d = smin(d, caps(n, l, pz, [0, -.06, 0], [0, .02, 0], .026, .022), .02); return d;
};
const pie = (x, y, z) => { const c = TOB; let d = caps(x, y, z, [c[0], .10, c[2]], [c[0], .30, .0], .036, .048); d = smin(d, caps(x, y, z, [c[0], .038, -.045], [c[0] + .004, .030, .115], .034, .030), .05); d = smin(d, elip(x, y, z, [c[0] - .006, .018, .165], [.043, .018, .05]), .03); return d; };
/* cabeza de trazo suave, con algo de anime: cráneo amplio, mentón chico, nariz apenas; los ojos se pintan y se eligen */
function cabeza(x, y, z) {
  const a = abs(x); let d = elip(x, y, z, [0, 1.668, -.010], [.087, .096, .097]); d = smin(d, elip(x, y, z, [0, 1.612, .022], [.066, .058, .064]), .055); d = smin(d, elip(x, y, z, [0, 1.572, .048], [.026, .020, .026]), .045);
  d = smin(d, elip(x, y, z, [0, 1.612, .0905], [.0065, .008, .0095]), .016); d = smin(d, elip(a, y, z, [.044, 1.606, .052], [.020, .018, .020]), .03); d = smin(d, elip(a, y, z, [.088, 1.638, -.006], [.010, .026, .017]), .012);
  return smin(d, caps(x, y, z, [0, 1.40, -.020], [0, 1.590, -.010], .058, .043), .035);
}
const cas = (x, y, z, g, li) => max(cabeza(x, y, z) - g, li);                                  // casquete de pelo de grosor g hasta la línea li
const lin0 = (y, z, k, f) => max(z - (y - 1.70) * k - f, 1.585 - y + z * .5);
const mech = (x, y, z) => .004 * sin(atan2(x, z + .02) * 17 + y * 30) + .003 * sin(x * 150 + y * 60);
const PELOS = [
  (x, y, z) => { let d = cas(x, y, z, .015 + mech(x, y, z), lin0(y, z, .9, .060)); for (let i = 0; i < 6; i++) { const t = (i - 2.5) * .40; d = smin(d, caps(x, y, z, [sin(t) * .060, 1.735, .045 + cos(t) * .02], [sin(t) * .088 + .010, 1.690 + (i % 2) * .010, .070 + cos(t) * .028], .018, .003), .016); } return d; },   // corto con flequillo
  (x, y, z) => { let d = cas(x, y, z, .012 + mech(x, y, z) * .5, lin0(y, z, .9, .056)); return smin(d, elip(x, y, z, [0, 1.800, -.035], [.040, .038, .040]), .018); },                                                                             // moño
  (x, y, z) => { let d = cas(x, y, z, .017 + mech(x, y, z), lin0(y, z, .85, .056)); d = smin(d, max(caps(x, y, z, [0, 1.62, -.060], [0, 1.20, -.135], .088, .060), -z - .24) + mech(x, y, z), .05); d = smin(d, caps(abs(x), y, z, [.078, 1.68, .035], [.090, 1.48, .030], .018, .007), .02); return d; }, // largo
  (x, y, z) => cas(x, y, z, .050 + .016 * pn(x * 30 + 40, y * 30 + z * 26 + 40, 4096, 4), max(z - (y - 1.70) * .8 - .055, 1.60 - y)),                                                                                                                  // rizado
  (x, y, z) => cas(x, y, z, .0040, max(z - (y - 1.70) - .050, 1.600 - y + z * .4)),                                                                                                                                                                         // rapado
  (x, y, z) => { let d = cas(x, y, z, .013 + mech(x, y, z) * .5, lin0(y, z, .85, .054)); for (let i = 0; i < 6; i++) { const q = 1.60 - i * .062; d = smin(d, elip(x, y, z, [0, q, -.100 - i * .008], [.032 - i * .0025, .042, .028]), .008); } return d; },                 // trenza
  (x, y, z) => { let d = cas(x, y, z, .022 + mech(x, y, z), max(z - (y - 1.695) * .75 - .062, 1.555 - y)); return smin(d, max(elip(x, y, z, [0, 1.610, -.022], [.108, .085, .100]), max(z - .052, 1.545 - y)), .02); },                              // melena corta
  (x, y, z) => { let d = cas(x, y, z, .013 + mech(x, y, z) * .5, lin0(y, z, .9, .056)); return smin(d, elip(abs(x), y, z, [.062, 1.768, -.030], [.032, .032, .032]), .015); },                                                                       // dos moños
];
const GORRO = (x, y, z) => { const r = hypot(x, z + .012), t = cl((y - 1.700) / .150); return max(r - mix(.103, .052, pow(t, 1.5)) - .002 * sin(y * 260), max(1.700 - y - z * .10, y - 1.850 + r * r * 3)); };   // gorro blanco tejido
const torso = (x, y, z) => { let d = elip(x, y, z, [0, 1.30, -.004], [.150, .180, .100]); d = smin(d, elip(x, y, z, [0, 1.06, .004], [.128, .16, .094]), .10); d = smin(d, elip(x, y, z, [0, .93, -.004], [.146, .125, .106]), .08); return smin(d, caps(abs(x), y, z, [.03, 1.440, -.012], [.140, 1.405, -.008], .042, .044), .05); };
/* lino: túnica suelta de cuello redondo, sin cinturón ni solapas */
const cuello = (x, y, z) => hypot(x, (y - 1.500) * 1.0, (z - .020) * .8) - .092;
const pliegue = (x, y, z, k) => .0055 * sin(atan2(x, z) * 7 + y * 6) * k + .003 * sin(atan2(x, z) * 17 - y * 13) * k;
function tunica(x, y, z, vu = .040, ba = .84) {
  const a = abs(x), k = ss(1.34, .80, y); let d = torso(x, y, z) - .016 - k * vu - pliegue(x, y, z, k); const q = [codo[0] + sin(AB) * .20, codo[1] - cos(AB) * .20, .004]; let m = caps(a, y, z, [.130, 1.385, -.006], q, .046, .066); m += .004 * sin(y * 40 + z * 26) * cl((1.44 - y) * 3); d = smin(d, m, .05);
  const l = (a - q[0]) * sin(AB) - (y - q[1]) * cos(AB); d = max(d, l); d = max(d, -caps(a, y, z, [q[0] - sin(AB) * .03, q[1] + cos(AB) * .03, q[2]], [mun[0], mun[1], .01], .040, .050)); return max(max(d, ba - y), -cuello(x, y, z));
}
const corta = (x, y, z, vu = .034, ba = .84) => { const a = abs(x), k = ss(1.34, .80, y); let d = torso(x, y, z) - .015 - k * vu - pliegue(x, y, z, k); d = smin(d, max(caps(a, y, z, [.120, 1.395, -.006], [.205, 1.320, 0], .050, .058), a - .196), .03); return max(max(d, ba - y), -cuello(x, y, z)); };
/* faldón que cae sobre las piernas: hasta medio muslo o hasta el tobillo */
const faldon = (lg) => (x, y, z) => { const t = cl((.95 - y) / (.95 - lg)), e_ = max(0, y - .88), en = e_ * e_ / (e_ + .12) * .62, R = mix(.186, lg < .3 ? .275 : .232, t) - en, D = mix(.146, lg < .3 ? .225 : .182, t) - en, an = atan2(x, z); const r = hypot(x / R, z / D); return max(max((r - 1) * min(R, D) - .010 * t * sin(an * 9 + 1) - .006 * t * sin(an * 5), y - 1.18), lg - y + .010 * sin(an * 4)); };
/* de pie, blusa y faldón son una sola pieza; sentado queda solo la blusa */
const traje = (T, F, lg) => (x, y, z) => { const t = y > .78 ? T(x, y, z, .008, .70) : 9, f = y < 1.24 ? F(x, y, z) : 9; return max(smin(t, f, .003 + .097 * (1 - ss(.98, 1.14, y))), lg - y + .010 * sin(atan2(x, z) * 4)); };
function wTraje(larga) { const P = larga ? wFalda : wPierna(.94, .72, .13); return (x, y, z) => (y > .97 || (abs(x) > .275 && y > .84) ? wTorso(x, y, z) : P(x, y, z)); }
/* manta cruzada al hombro */
const manta = (x, y, z) => { const e = torso(x, y, z) - .034 - ss(1.34, .84, y) * .044, w = x * .74 - (y - 1.205) * .67; return max(max(abs(e) - .0135 - .003 * sin(w * 62), abs(w + .015) - .088 - .010 * sin(y * 9)), .86 - y); };
const pant = (x, y, z) => { const a = abs(x); let d = smin(elip(x, y, z, [0, .90, -.004], [.148, .13, .110]), caps(a, y, z, [.084, .88, 0], [.106, .16, .004], .090, .084), .05); d -= .005 * sin(atan2(a - .1, z) * 5 + y * 18) * ss(.8, .3, y); return max(d, .150 - y); };
const SEN = -.735;
const sentado = (x, y, z) => { const a = abs(x); let d = caps(a, y, z, [.085, .185, -.01], [.325, .105, .245], .100, .076); d = smin(d, caps(a, y, z, [.325, .098, .245], [-.02, .088, .355], .070, .060), .07); d = smin(d, elip(x, y, z, [0, .19, -.02], [.175, .155, .140]), .08); d = smin(d, elip(x, y, z, [0, .085, .16], [.24, .062, .20]), .09); d -= .006 * sin(atan2(x, z - .1) * 11 + y * 14) * ss(.30, .10, y); return max(d, .004 - y, y - .33); };
const zafu = (x, y, z) => { const r = hypot(x, z + .075); return hypot(max(r - .155, 0), (y - .060) * 1.0) - .058; };

/* la muñeca se dobla como piel: hacia el antebrazo la manda el antebrazo */
const wMano = (x, y) => { const g = x < 0 ? 3 : 0, l = (abs(x) - mun[0]) * sin(AB) - (y - mun[1]) * cos(AB), t = ss(-.050, .012, l); return [[7 + g, t], [6 + g, 1 - t]]; };
/* une partes en una sola geometría: position, normal, aP=(color, capa), huesos y pesos */
/* a qué hueso obedece cada punto. Cada función devuelve [hueso, peso]…: transiciones suaves en hombro, codo, cintura, cadera y rodilla,
   y la tela del torso no se cuelga del brazo (solo la manga lo sigue) */
const tronco = (y) => { const c = 1 - ss(.98, 1.13, y), p = ss(1.13, 1.33, y); return [[HUE.cad, c], [HUE.col, 1 - c - p], [HUE.pec, p]]; };
const largoB = (a, y) => (a - HS[0]) * sin(AB) - (y - HS[1]) * cos(AB);                                    // cuánto se ha bajado por el brazo desde el hombro
function wTorso(x, y, z) {
  const a = abs(x), u = largoB(a, y), b = ss(-.035, .035, torso(x, y, z) - caps(a, y, z, HS, mun, 0) + .056) * ss(-.075, .065, u), c = ss(-.06, .06, u - L1), h = x > 0 ? HUE.bI : HUE.bD;
  return [...tronco(y).map(([i, w]) => [i, w * (1 - b)]), [h, b * (1 - c)], [h + 1, b * c]];
}
const wBrazo = (x, y) => { const c = ss(-.05, .05, largoB(abs(x), y) - L1), h = x > 0 ? HUE.bI : HUE.bD; return [[h, 1 - c], [h + 1, c]]; };
const wPierna = (y0, y1, an) => (x, y) => { const k = ss(y0, y1, y), l = ss(-an, an, x), c = ss(.58, .42, y); return [[HUE.cad, 1 - k], [HUE.mI2, k * l * (1 - c)], [HUE.pI, k * l * c], [HUE.mD2, k * (1 - l) * (1 - c)], [HUE.pD, k * (1 - l) * c]]; };
/* la falda larga cae como una sola campana: reparte entre las dos piernas y apenas sigue a la rodilla */
const wFalda = (x, y) => { const k = ss(.95, .55, y) * .92, l = ss(-.18, .18, x), c = ss(.60, .30, y) * .8; return [[HUE.cad, 1 - k], [HUE.mI2, k * l * (1 - c)], [HUE.pI, k * l * c], [HUE.mD2, k * (1 - l) * (1 - c)], [HUE.pD, k * (1 - l) * c]]; };
const wPie = (x, y) => { const p = 1 - ss(.055, .135, y), h = x > 0 ? HUE.pI : HUE.pD; return [[h, 1 - p], [h + 1, p]]; };
const wCabeza = (x, y) => { const p = 1 - ss(1.41, 1.49, y), c = ss(1.515, 1.60, y); return [[HUE.pec, p], [HUE.cue, max(0, 1 - p - c)], [HUE.cab, c]]; };
const wPelo = (x, y) => { const c = ss(1.24, 1.56, y); return [[HUE.pec, 1 - c], [HUE.cab, c]]; };
function pesos(L) { const w = L.filter((q) => q[1] > .002).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, b) => a + b[1], 0); while (w.length < 4) w.push([0, 0]); return w.map(([i, q]) => [i, q / s]); }
function armar(partes) {
  const P = [], N = [], C = [], BI = [], BW = [], I = []; let n = 0;
  for (const { m, c, capa, h } of partes) { for (let i = 0; i < m.P.length; i += 3) { const x = m.P[i], y = m.P[i + 1], z = m.P[i + 2]; P.push(x, y, z); N.push(m.N[i], m.N[i + 1], m.N[i + 2]); C.push(c, capa); const w = typeof h === 'number' ? [[h, 1], [0, 0], [0, 0], [0, 0]] : pesos(h(x, y, z)); for (const [a, b] of w) { BI.push(a); BW.push(b); } } for (const i of m.I) I.push(i + n); n += m.P.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(C, 2)); g.setAttribute('sI', new THREE.Float32BufferAttribute(BI, 4)); g.setAttribute('sW', new THREE.Float32BufferAttribute(BW, 4)); g.setIndex(I); return g;
}
const lado = (m) => { const P = m.P.slice(), N = m.N.slice(), I = []; for (let i = 0; i < P.length; i += 3) { P[i] *= -1; N[i] *= -1; } for (let i = 0; i < m.I.length; i += 3) I.push(m.I[i], m.I[i + 2], m.I[i + 1]); return { P, N, I }; };
const cache = {};
export function geoPersona(pelo = 0, ropa = 0, fino = 1, gorro = 0) {   // ropa: 0 túnica · 1 túnica larga con manta · 2 corta y ágil · 3 túnica con manta
  const k = [pelo, ropa, fino, gorro].join(); if (cache[k]) return cache[k]; const s = fino ? .0125 : .026, H = HUE, B = cache['b' + fino] || (cache['b' + fino] = {}), de = (n, f) => B[n] || (B[n] = f());
  const cab = de('cab', () => redes(cabeza, [-.13, 1.40, -.14], [.13, 1.80, .13], fino ? .0082 : .0155)), ma = de('mano', () => redes(mano, [mun[0] - .09, mun[1] - .22, -.09], [mun[0] + .17, mun[1] + .09, .11], fino ? .0072 : .0135)), pi = de('pie', () => redes(pie, [.02, -.02, -.12], [.19, .34, .24], fino ? .0095 : .019)), sen = de('sen', () => redes(sentado, [-.46, -.02, -.24], [.46, .36, .48], s)), zaf = de('zaf', () => redes(zafu, [-.26, -.02, -.32], [.26, .14, .17], .02)), pa = de('pan', () => redes(pant, [-.30, .10, -.22], [.30, 1.06, .22], s));
  const cor = ropa === 2, tu = cor ? de('cor', () => redes(corta, [-.30, .80, -.24], [.30, 1.50, .24], s)) : de('tun', () => redes(tunica, [-.46, .80, -.24], [.46, 1.50, .24], s)), fa = ropa === 1 ? de('fal', () => redes(traje(tunica, faldon(.17), .17), [-.46, .12, -.30], [.46, 1.50, .30], s * 1.1)) : cor ? de('faC', () => redes(traje(corta, faldon(.76), .76), [-.30, .70, -.24], [.30, 1.50, .24], s)) : de('fac', () => redes(traje(tunica, faldon(.60), .60), [-.46, .54, -.25], [.46, 1.50, .25], s)), mt = ropa & 1 ? de('man', () => redes(manta, [-.28, .82, -.24], [.28, 1.52, .26], fino ? .0105 : .017)) : null;
  const pe = de('pe' + pelo, () => redes(PELOS[pelo], [-.17, pelo === 2 ? 1.12 : pelo === 5 ? 1.18 : 1.48, -.26], [.17, 1.88, .15], fino ? .0085 : .017)); const brazo = (r0) => redes((x, y, z) => caps(x, y, z, HS, codo, .043, .035) < caps(x, y, z, codo, mun, .036, .025) ? caps(x, y, z, HS, codo, .043, .035) : caps(x, y, z, codo, mun, .036, .025), [.10, mun[1] - .05, -.08], [mun[0] + .06, 1.48, .08], fino ? .011 : .017);
  const P = [
    { m: cab, c: 0, capa: 0, h: wCabeza }, { m: ma, c: 0, capa: 0, h: wMano }, { m: lado(ma), c: 0, capa: 0, h: wMano }, { m: pi, c: 0, capa: 1, h: wPie }, { m: lado(pi), c: 0, capa: 1, h: wPie },
    { m: tu, c: 2, capa: 3, h: wTorso }, { m: pe, c: 1, capa: 0, h: wPelo }, { m: pa, c: 2.5, capa: 1, h: wPierna(.95, .80, .035) },
    { m: fa, c: 2, capa: 1, h: wTraje(ropa === 1) }, { m: sen, c: 2.5, capa: 2, h: 0 }, { m: zaf, c: 6, capa: 2, h: 0 } ];
  if (cor) { const b = de('bra', brazo); P.push({ m: b, c: 0, capa: 0, h: wBrazo }, { m: lado(b), c: 0, capa: 0, h: wBrazo }); } if (mt) P.push({ m: mt, c: 3, capa: 0, h: wTorso }); if (gorro) P.push({ m: de('gor', () => redes(GORRO, [-.13, 1.67, -.14], [.13, 1.88, .12], .009)), c: 4, capa: 0, h: H.cab });
  return cache[k] = armar(P);
}
/* parado y sentado comparten torso; capa 1 solo de pie, capa 2 solo sentado (fija al suelo) */
const CUE_V = `in vec2 aP;in vec4 sI,sW;uniform mat4 B[${NB}];uniform mat4 RA;uniform float sen,inf;uniform vec3 ond;out vec3 vn_;out vec3 vr;out float vc;uniform vec2 cur,ded;
#define MUX ${mun[0].toFixed(5)}
#define MUY ${mun[1].toFixed(5)}
#define EX ${sin(AB).toFixed(5)}
#define EY ${(-cos(AB)).toFixed(5)}
void dobla(inout vec3 p,inout vec3 n,bool iz){float g=iz?1.:-1.;vec3 q=vec3((p.x*g-MUX),p.y-MUY,p.z-.01);vec2 e=vec2(EX,EY);float l=dot(q.xy,e),h=q.x*e.y-q.y*e.x;float t=iz?cur.x:cur.y;float s=l-.060;if(s<=0.)return;p.z-=q.z*.30*smoothstep(0.,.05,s)*(1.-smoothstep(.04,.25,t));if(t<.02)return;float pul=smoothstep(.030,.046,q.z)*smoothstep(.115,.085,l);t*=mix(1.,.8,pul);float R=.105/t,a=s/R;float l2=.060+(R-h)*sin(a),h2=R-(R-h)*cos(a);p.xy=vec2(MUX,MUY)+e*l2+vec2(e.y,-e.x)*h2;p.x*=g;p.z-=pul*.020*min(1.,t*.45);p.z-=(q.z)*.14*min(1.,t)*smoothstep(0.,.05,s)*(1.-pul);
 vec2 m=vec2(n.x*g,n.y);float nl=dot(m,e),nh=m.x*e.y-m.y*e.x;float nl2=nl*cos(a)-nh*sin(a),nh2=nl*sin(a)+nh*cos(a);m=e*nl2+vec2(e.y,-e.x)*nh2;n.x=m.x*g;n.y=m.y;}
void main(){float k=aP.y;vec3 po=position,no_=normal;if(aP.x<.5&&k<.5&&sW.x>.99&&(sI.x==7.||sI.x==10.))dobla(po,no_,sI.x==7.);
 if(aP.x<.5&&k>.5&&k<1.5&&po.y<.12&&po.z>.103){float t=po.x>0.?ded.x:ded.y,c=cos(t),z=sin(t);vec2 q=vec2(po.y-.012,po.z-.103);po.yz=vec2(q.x*c+q.y*z,q.y*c-q.x*z)+vec2(.012,.103);no_.yz=vec2(no_.y*c+no_.z*z,no_.z*c-no_.y*z);}
 bool no=(k>.5&&k<1.5&&sen>.5)||(k>1.5&&sen<.5);mat4 M=k>1.5&&k<2.5?RA:B[int(sI.x)]*sW.x+B[int(sI.y)]*sW.y+B[int(sI.z)]*sW.z+B[int(sI.w)]*sW.w;vr=position;vc=aP.x;vec3 n=normalize(mat3(M)*no_);vn_=n;vec3 w=(M*vec4(po,1.)).xyz;
float te=k>.5&&k<1.5&&vc>1.9&&vc<2.1?smoothstep(.95,.30,vr.y):vc>.9&&vc<1.1?smoothstep(1.52,1.15,vr.y)*.8:0.;if(te>0.)w+=ond*te*(.3+.7*smoothstep(-.4,.8,dot(n,normalize(ond+1e-5))))*(1.+.18*sin(T*7.+vr.y*9.+vr.x*8.));`;
const pal = () => ({ pal: { value: [0, 1, 2, 3, 4, 5, 6].map(() => V(.5, .5, .5)) }, sen: { value: 0 }, inf: { value: 0 }, B: { value: Array.from({ length: NB }, () => new THREE.Matrix4()) }, RA: { value: new THREE.Matrix4() }, ki: { value: 0 }, ond: { value: V() }, cur: { value: new THREE.Vector2() }, ded: { value: new THREE.Vector2() }, fan: { value: 0 }, ojo: { value: 1 }, can: { value: 0 }, rosA: { value: new THREE.Vector2() }, rosB: { value: V(.1, .05, .02) } });
const CUE_F = `in vec3 vn_;in vec3 vr;in float vc;uniform vec3 pal[7];uniform float ki,ojo,sen,can,fan;uniform vec2 rosA;uniform vec3 rosB;`;
let mC, mA;
function mats() {
  mC = mat({ u: pal(), som: 'void main(){sal=vec4(1.);}', v: CUE_V + `if(no)w=vec3(0.,-9999.,0.);fin(w);}`,
    f: CUE_F + `void main(){if(fan>.001&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<fan)discard;vec3 n=normalize(vn_),w=vw,c;if(!gl_FrontFacing&&vc>1.5)n=-n;int i=int(vc+.25);float am=.95,tr=.12;
     if(vc<.5){c=pal[0];if(vr.y>1.5){float a=abs(vr.x),fr=smoothstep(.035,.055,vr.z);vec2 q=vec2(a-.0365,vr.y-1.6375);
       /* mirada en calma: ojo almendrado, párpado a media altura, iris apoyado en el borde de abajo y apenas un brillo */
       float fo=rosA.x,W_=.0188,H_=fo<.5?.0092:fo<1.5?.0102:fo<2.5?.0060:fo<3.5?.0088:.0080,inc=fo<.5?.05:fo<1.5?.02:fo<2.5?.03:fo<3.5?-.13:.20;q.y-=q.x*inc;float ab=ojo,u_=clamp(abs(q.x)/W_,0.,1.);
       float up=mix(-.0040,H_,ab)*(1.-pow(u_,2.3))-.0010*u_*u_,dn=-.0052*(1.-pow(u_,2.))-.0010*u_*u_;up=max(up,dn);float in_=smoothstep(-.0004,.0006,up-q.y)*smoothstep(-.0004,.0006,q.y-dn)*step(abs(q.x),W_)*fr*smoothstep(.10,.35,ojo);
       c=mix(c,c*vec3(.80,.72,.70),smoothstep(.0105,.001,abs(q.y-up-.0050))*smoothstep(1.25,.5,abs(q.x)/W_)*fr*.55);
       c=mix(c,mix(vec3(.62,.58,.54),c,.12)*(.50+.50*smoothstep(up,up-.0065,q.y))*(1.-.35*u_*u_),in_);vec2 ir=vec2((q.x+.0008)/.0088,(q.y-.0014)/.0094);float rr=length(ir);vec3 cI=rosB*(.40+1.15*smoothstep(.6,-.9,ir.y))+rosB*.4*smoothstep(.30,.0,abs(rr-.62));cI*=.45+.55*smoothstep(up,up-.0060,q.y);c=mix(c,cI,in_*smoothstep(1.06,.86,rr));c=mix(c,vec3(.010,.007,.006),in_*smoothstep(.50,.38,rr));
       c=mix(c,vec3(.95,.93,.88),in_*.85*smoothstep(.0021,.0010,length(q-vec2(vr.x>0.?.0026:-.0026,.0032))));
       float lp=smoothstep(.0021,.0007,abs(q.y-up-.0004))*smoothstep(W_+.0018,W_-.0030,abs(q.x))*mix(.55,.95,smoothstep(-W_,W_,q.x));c=mix(c,pal[1]*.35+vec3(.020,.012,.010),lp*fr*.92);c=mix(c,pal[0]*.60,smoothstep(.0012,.0003,abs(q.y-up-.0058-.0010*u_))*smoothstep(1.,.55,u_)*fr*.45*ab);c=mix(c,pal[0]*.62,smoothstep(.0011,.0003,abs(q.y-dn))*smoothstep(1.,.5,u_)*fr*.55);
       float bx=(a-.0385)/.0215,ba=rosA.y<.5?.0046:rosA.y<1.5?.0022:rosA.y<2.5?.0062:.0010,be=rosA.y>2.5?.0028:-.0008,gr=rosA.y>.5&&rosA.y<1.5?.0027:.0018;float by=vr.y-1.6640-ba*(1.-bx*bx)-be*bx;c=mix(c,mix(pal[1],vec3(.5),can)*.6+pal[0]*.10,smoothstep(gr,gr*.30,abs(by)*(1.+.45*bx))*smoothstep(1.,.70,abs(bx))*fr*.95);
       float mx=vr.x/.0185,my=vr.y-1.5880-.0044*mx*mx;c=mix(c,vec3(.30,.085,.075)*.6+pal[0]*.25,smoothstep(.0013,.0004,abs(my))*smoothstep(1.,.72,abs(mx))*fr*.92);c=mix(c,pal[0]*vec3(1.05,.72,.66),smoothstep(.0060,.001,abs(vr.y-1.5838-.0030*mx*mx))*smoothstep(.013,.004,abs(vr.x))*fr*.5);
       c=mix(c,c*vec3(1.16,.80,.76),smoothstep(.024,.004,length(vec2((a-.052),(vr.y-1.6065)*1.3)))*fr*.55);c=mix(c,c*vec3(1.05,.80,.74),smoothstep(.009,.002,length(vec2(vr.x,vr.y-1.6075)))*fr*.4);
       }c*=mix(1.,.74,smoothstep(1.585,1.545,vr.y)*smoothstep(1.46,1.50,vr.y)*smoothstep(.05,-.02,abs(vr.x)-.07));tr=.35;am=1.05;}
     else if(vc<1.5){float h=vn(vec2(atan(vr.x,vr.z+.02)*30.,vr.y*22.));c=mix(pal[1],vec3(.55,.54,.52),can)*(.55+.9*h);n=normalize(n+vec3(h-.5,0.,h-.5)*.5);}
     else{c=vc<2.75?pal[2]:vc<3.5?pal[3]:vc<4.5?pal[4]:vc<5.5?pal[5]:pal[6];float pl=vn(vec2(atan(vr.x,vr.z)*7.,vr.y*3.5))+.5*vn(vec2(vr.x*22.+vr.z*17.,vr.y*13.));n=normalize(n+vec3(pl-.75,(pl-.75)*.4,.75-pl)*.20);c*=.76+.20*pl;tr=.42;am=mix(.62,1.,smoothstep(.2,.9,pl));
       if(vc>2.75&&vc<3.5){float w=vr.x*.74-(vr.y-1.205)*.67+.015;c=mix(c,pal[5],smoothstep(.0045,.0025,abs(abs(w)-.058))+smoothstep(.0025,.0012,abs(abs(w)-.070)));}if(vc>3.5&&vc<4.5)c*=.86+.14*sin(vr.y*420.);}
     if(vc<.5&&vr.y>1.5)n=normalize(mix(n,normalize(n+vec3(0.,.35,0.)),.5));if(!gl_FrontFacing&&vc>1.5)c*=.55;vec3 r=luz(c,n,w,am*(.80+.20*n.y),tr);if(vc<.5)r+=c*A1*.22;vec3 v=normalize(cameraPosition-w);float f=pow(clamp(1.-dot(n,v),0.,1.),3.);r+=c*(A1*.5+SC*.18*solT(w))*f*1.4;r+=vec3(.02,.62,.85)*ki*(f*1.1+.05);pon(r,w);}` });
  mA = mat({ u: pal(), op: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide }, v: CUE_V + `float y=w.y;float f=vn(vec2(w.x*5.+w.z*5.,w.y*3.2-T*3.4));w+=n*(.012+.15*f*f*f)*inf;w.y+=.16*f*f*inf*(1.+.6*smoothstep(1.2,1.9,vr.y));if(no)w=vec3(0.,-9999.,0.);fin(w);}`,
    f: `in vec3 vn_;in vec3 vr;in float vc;uniform float inf;uniform vec3 pal[7];void main(){vec3 n=normalize(vn_),v=normalize(cameraPosition-vw);float f=clamp(1.-abs(dot(n,v)),0.,1.);float h=vn(vec2(vw.x*7.+vw.z*7.,vw.y*4.-T*4.2)),k=vn(vec2(vw.x*17.-vw.z*13.,vw.y*8.-T*7.));float a=pow(f,1.6)*(.25+1.1*h*h+.5*k*h);sal=vec4(mix(vec3(.02,.55,.95),vec3(.35,1.,.98),h*f)*a*inf*1.25,1.);}` });
}
const Q = () => new THREE.Quaternion(), q1 = Q(), q2 = Q(), q3 = Q(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4().makeScale(1, FL, 1), UM = new THREE.Matrix4(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), UNO = V(1, 1, 1);
const eu = new THREE.Euler();
const dirR = (i, j) => V(...REP[j]).sub(V(...REP[i])).normalize();
/* gasshō: las palmas miran la una a la otra, los dedos arriba y apenas adelante, los pulgares hacia el pecho */
const GAS = [1, -1].map((g) => { const base = (l, n) => new THREE.Matrix4().makeBasis(l, n, l.clone().cross(n)), l0 = V(g * sin(AB), -cos(AB), 0), n0 = V(-g * cos(AB), -sin(AB), 0), l1 = V(-g * .125, cos(.22), sin(.22)).normalize(), n1 = V(-g, 0, 0); n1.addScaledVector(l1, -n1.dot(l1)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(base(l1, n1).multiply(base(l0, n0).transpose())); });
const DB = [dirR(5, 6), dirR(8, 9)], DP = dirR(11, 12), DE = dirR(12, 13);

/* ── marcha ── curvas de un ciclo humano (0: el talón toca el suelo), en grados: muslo respecto de la vertical, flexión de rodilla
   y giro del pie en el mundo (positivo: talón arriba). De ellas sale por dónde pasa el tobillo; la zancada y la altura de la cadera se deducen. */
const NC = 96, curva = (K) => { const T = new Float32Array(NC + 1), n = K.length - 1, D = K.map((k, i) => { const a = i ? K[i - 1] : [K[n - 1][0] - 100, K[n - 1][1]], b = i < n ? K[i + 1] : [K[1][0] + 100, K[1][1]]; return (b[1] - a[1]) / (b[0] - a[0]); }); for (let q = 0; q <= NC; q++) { const x = q / NC * 100; let i = 0; while (i < n - 1 && x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, t2 = t * t, t3 = t2 * t; T[q] = ((2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * D[i] + (3 * t2 - 2 * t3) * K[i + 1][1] + (t3 - t2) * h * D[i + 1]) * PI / 180; } return T; };
const lee = (T, u) => { u = (u - floor(u)) * NC; const i = floor(u); return mix(T[i], T[min(i + 1, NC)], u - i); };
const AND = { be: .61, mu: curva([[0, 25], [12, 20], [30, 5], [48, -12], [54, -13], [61, -5], [72, 14], [84, 26], [92, 28], [100, 25]]), ro: curva([[0, 3], [8, 12], [15, 15], [28, 8], [40, 4], [50, 9], [61, 36], [72, 61], [82, 46], [92, 12], [97, 2], [100, 3]]), pi: curva([[0, -24], [9, -3], [15, 0], [36, 0], [48, 18], [61, 58], [70, 52], [80, 16], [89, -12], [96, -23], [100, -24]]) };
const COR = { be: .34, mu: curva([[0, 33], [8, 27], [17, 13], [27, -7], [34, -19], [42, -18], [54, 4], [66, 30], [77, 45], [86, 43], [94, 36], [100, 33]]), ro: curva([[0, 15], [8, 32], [16, 39], [26, 26], [34, 17], [42, 38], [54, 86], [64, 103], [75, 86], [87, 36], [95, 14], [100, 15]]), pi: curva([[0, -5], [6, 0], [17, 0], [25, 22], [34, 62], [44, 80], [56, 88], [68, 62], [80, 24], [90, 0], [100, -5]]) };
const TA = .055, PU = .115;                                              // del tobillo al talón y a la bola del pie
/* tobillo respecto de la cadera [z, y] y giro del pie, con amplitud a */
const paso_ = (M, u, a) => { const m = lee(M.mu, u) * a, k = lee(M.ro, u) * (.35 + .65 * a), g = lee(M.pi, u) * min(1.15, a); return [AL * sin(m) + BL * sin(m - k), -AL * cos(m) - BL * cos(m - k), g]; };
const suelo_ = (q) => { const g = q[2], c = cos(g), sn = sin(g); return min(q[1] - .075 * c + TA * sn, q[1] - .075 * c - PU * sn); };   // el punto más bajo de la planta
const apoyo = (q) => { const g = q[2], c = cos(g), sn = sin(g); return g > 0 ? q[0] - .075 * sn + PU * c : q[0] - .075 * sn - TA * c; }; // dónde está la parte que toca: punta o talón
const plano = (z, g) => (g > 0 ? z - PU : z + TA);                       // la misma parte, llevada a un tobillo de pie plano
const _a = [0, 0, 0], ciclo = { be: 0, D: 0, z0: 0 };
function pie_(u, co, a, be) { u -= floor(u); const A = AND, C = COR, ua = u < be ? u / be * A.be : A.be + (u - be) / (1 - be) * (1 - A.be), uc = u < be ? u / be * C.be : C.be + (u - be) / (1 - be) * (1 - C.be); if (co < .001) return paso_(A, ua, a); const q = paso_(C, uc, a); if (co > .999) return q; const p = paso_(A, ua, a); return [mix(p[0], q[0], co), mix(p[1], q[1], co), mix(p[2], q[2], co)]; }
const contacto = (q) => plano(apoyo(q), q[2]);
/* zancada de este ciclo: lo que retrocede el apoyo entre que llega y que se va */
function medida(co, a, be) { const i = contacto(pie_(1e-4, co, a, be)), f = contacto(pie_(be - 1e-4, co, a, be)); ciclo.be = be; ciclo.z0 = i; ciclo.D = i - f; return ciclo; }
/* pie con su apoyo clavado al suelo: se corrige lo poco que la curva se aparta de una velocidad pareja */
function pata(u, co, a, M) { u -= floor(u); const q = pie_(u, co, a, M.be); if (u < M.be) q[0] += M.z0 - M.D * u / M.be - contacto(q); return q; }

/* Persona: huesos resueltos con objetivos de manos y pies (el cuerpo sigue al gesto) */
export class Persona {
  constructor(o = {}) {
    if (!mC) mats(); this.o = { piel: '#b98a68', pelo: '#1b1410', camisa: '#d9d5ca', solapa: '#cdc7b8', faja: '#dcd8cc', hakama: '#8a7458', peloT: 0, ropa: 0, fino: 1, alto: 1, canas: 0, gorro: 0, ojoF: 0, ojoC: '#4a2a18', ceja: 0, edad: 1, ...o };
    this.root = new THREE.Group(); this.mat = mC.clone(); Object.assign(this.mat.uniforms, U, pal()); this.mat.userData.som = mC.userData.som.clone(); Object.assign(this.mat.userData.som.uniforms, U); this.aur = mA.clone(); Object.assign(this.aur.uniforms, U, pal());
    this.un = this.mat.uniforms; for (const k in pal()) { this.aur.uniforms[k] = this.un[k]; this.mat.userData.som.uniforms[k] = this.un[k]; }
    this.m = new THREE.Mesh(geoPersona(this.o.peloT, this.o.ropa, this.o.fino, this.o.gorro), this.mat); this.a = new THREE.Mesh(this.m.geometry, this.aur); this.m.frustumCulled = this.a.frustumCulled = false; this.a.renderOrder = 6; this.a.visible = false; this.root.add(this.m, this.a); esc.add(this.root); this.vestir();
    this.pos = V(); this.yaw = 0; this.t = Math.random() * 20; this.fase = Math.random() * TAU; this.p = {}; this.sen = 0; this.ki = 0; this.par = 2 + Math.random() * 4;
    // postura actual, que persigue a la pedida
    this.clave = ''; this.s = {}; this.vs = 0; this.gi = 0; this.mira = 0; this.sT = 9; this.uT = 9; this.baj = 1; this.suel = [0, 0]; this.on = V(); this.onV = V(); this.p0 = null; this.y1 = 0; this.vy = 0;
    this.c = { cuI: .9, cuD: .9, dI: 0, dD: 0, lx: 0, pel: 0, ped: 0, ab: 1, hy: 0, inc: 0, lad: 0, tw: 0, pi: 0, py: 0, ci: 0, cy: 0, mI: V(.25, .85, .05), mD: V(-.25, .85, .05), pI: V(.1, .075, 0), pD: V(-.1, .075, 0), roll: 0, pit: 0, wI: 0, wD: 0, palI: 0, palD: 0, gas: 0, kI: V(.2, 0, 1), kD: V(-.2, 0, 1) };
    this.W = Array.from({ length: NB }, () => ({ p: V(), q: Q() }));
  }
  vestir(o) { if (o) { Object.assign(this.o, o); this.m.geometry = this.a.geometry = geoPersona(this.o.peloT, this.o.ropa, this.o.fino, this.o.gorro); } const u = this.un, c = this.o;['piel', 'pelo', 'camisa', 'solapa', 'faja', 'hakama'].forEach((k, i) => u.pal.value[i].copy(lin(c[k]))); u.pal.value[6].copy(lin('#5a4a3a')); u.can.value = c.canas; u.rosA.value.set(c.ojoF, c.ceja); u.rosB.value.copy(lin(c.ojoC)); if (this.edad === undefined) this.edad = c.edad; }
  /* Cada articulación es un resorte críticamente amortiguado que mide su distancia al gesto pedido. Dentro de un gesto no hay retraso
     (el pie que pisa no patina); al cambiar de gesto la distancia y la velocidad se heredan, y el cuerpo pasa de uno a otro sin saltos. */
  uno(id, obj, dt, k, cambia, ya) {
    const s = this.s[id] || (this.s[id] = { e: 0, v: 0, c: obj, vc: 0 }); if (cambia) { s.e = s.c - obj; s.v = cl(s.vc, -9, 9); }
    const a = s.v + k * s.e, x = exp(-k * dt); s.e = ya ? 0 : (s.e + a * dt) * x; s.v = ya ? 0 : (s.v - k * a * dt) * x; const c = obj + s.e; s.vc = dt > 0 && !ya ? (c - s.c) / dt : 0; return s.c = c;
  }
  seguir(q, dt, k, cambia, ya, vec) { const c = this.c; for (const n in q) { const v = q[n]; if (vec && v && v.isVector3) c[n].set(this.uno(n + 'x', v.x, dt, k, cambia, ya), this.uno(n + 'y', v.y, dt, k, cambia, ya), this.uno(n + 'z', v.z, dt, k, cambia, ya)); else if (!vec && typeof v === 'number') c[n] = this.uno(n, v, dt, k, cambia, ya); } }
  /* de la cadera a la cabeza; la cadera gira con la pierna que avanza y los hombros la compensan */
  columna() {
    const c = this.c, W = this.W, E = this.edad, set = (i, p, q) => { W[i].p.copy(p); W[i].q.copy(q); };
    set(0, v1.set(c.lx, REP[0][1] + (c.hy > -.70 ? LL : LL * ss(-.735, -.70, c.hy)) + c.hy, 0), q1.setFromEuler(eu.set(c.inc * .3, c.tw * .35 + c.pel, c.lad * .5 + c.ped, 'YXZ')));
    const hijo = (i, p, x, y, z) => { v2.set(REP[i][0] - REP[p][0], REP[i][1] - REP[p][1], REP[i][2] - REP[p][2]).applyQuaternion(W[p].q).add(W[p].p); q2.setFromEuler(eu.set(x, y, z, 'YXZ')); q3.copy(W[p].q).multiply(q2); set(i, v2, q3); };
    hijo(1, 0, c.inc * .35 + c.pi * .3, c.tw * .3 + c.py * .4 - c.pel * .7, c.lad * .25 - c.ped * .7); hijo(2, 1, c.inc * .35 + c.pi * .7, c.tw * .35 + c.py * .6 - c.pel, c.lad * .25 - c.ped * .5); hijo(3, 2, c.ci * .4 - c.inc * .3, c.cy * .4 - c.tw * .3 + c.pel * .35, c.ped * .1); hijo(4, 3, c.ci * .6 - c.inc * .35, c.cy * .6 - c.tw * .3 + c.pel * .35, c.ped * .1 - c.lad * .6); W[4].p.y -= mix(.058, .052, E);
  }
  hombro(l, out) { const b = l ? 8 : 5; return out.set(REP[b][0], REP[b][1] - REP[2][1], REP[b][2]).applyQuaternion(this.W[2].q).add(this.W[2].p); }
  /* brazo por ángulos: hombro (A, adelante es positivo), codo (B) y apertura; devuelve dónde queda la mano */
  brazo(l, A, B, ap, cr, out) { const g = l ? -1 : 1; this.hombro(l, out); v3.set(g * ap, -cos(A), sin(A)).normalize().multiplyScalar(L1).applyQuaternion(this.W[2].q); out.add(v3); v3.set(g * (ap - cr), -cos(A + B), sin(A + B)).normalize().multiplyScalar(L2).applyQuaternion(this.W[2].q); return out.add(v3); }
  resolver() {
    const c = this.c, W = this.W, s = this.sen > .5, E = this.edad, S = this.o.alto * mix(.60, 1, E), KC_ = mix(1.52, 1.17, E); this.root.updateMatrix();
    const R = m1.compose(v1.copy(this.pos), q1.setFromAxisAngle(v2.set(0, 1, 0), this.yaw), v3.set(S, S, S)); this.un.RA.value.copy(R);
    if (!s && (c.pit || c.roll)) { m2.makeTranslation(0, .95, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(eu.set(c.pit, 0, c.roll, 'YXZ'))).multiply(new THREE.Matrix4().makeTranslation(0, -.95, 0)); R.multiply(m2); }
    const RR = new THREE.Matrix4().copy(R);
    const set = (i, p, q) => { W[i].p.copy(p); W[i].q.copy(q); };
    /* hueso que gira respecto de su padre con la menor torsión: la manga y el pantalón no se retuercen */
    const hacia = (out, padre, rep, dir) => out.copy(padre).multiply(q3.setFromUnitVectors(rep, v1.copy(dir).applyQuaternion(q2.copy(padre).invert()).normalize()));
    for (const l of [0, 1]) { const g = l ? -1 : 1, b = l ? 8 : 5, T = l ? c.mD : c.mI, o = this.hombro(l, V()), t = v3.copy(T).sub(o); let d = cl(t.length(), .08, L1 + L2 - .004); t.normalize(); const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = sqrt(max(0, L1 * L1 - a * a)); const polo = v4.set(g * mix(.10, .55, c.ab), mix(-.35, -.75, c.ab), mix(-.90, -.45, c.ab)).applyQuaternion(W[2].q); polo.addScaledVector(t, -polo.dot(t)).normalize(); const e = v5.copy(o).addScaledVector(t, a).addScaledVector(polo, h), mp = o.clone().addScaledVector(t, d), an = mp.clone().sub(e).normalize();
      set(b, o, hacia(q1, W[2].q, DB[l], e.clone().sub(o))); set(b + 1, e, hacia(q1, W[b].q, DB[l], an)); q3.setFromUnitVectors(DB[l], an); const pl = l ? c.palD : c.palI; if (pl) q3.premultiply(q1.setFromAxisAngle(an, pl)); if (c.gas > .001) q3.slerp(q1.copy(W[2].q).multiply(GAS[l]), c.gas); set(b + 2, mp, q3); }
    for (const l of [0, 1]) { const b = l ? 14 : 11, T = l ? c.pD : c.pI, K = l ? c.kD : c.kI; v2.set(REP[b][0], REP[b][1] - REP[0][1], 0).applyQuaternion(W[0].q).add(W[0].p); const o = v2.clone(), t = v3.copy(T).sub(o), A = AL, B = BL, d = cl(t.length(), .2, A + B - .003); t.normalize(); const a = (A * A - B * B + d * d) / (2 * d), h = sqrt(max(0, A * A - a * a)), po = v4.copy(K); po.addScaledVector(t, -po.dot(t)).normalize(); const e = v5.copy(o).addScaledVector(t, a).addScaledVector(po, h), an = o.clone().addScaledVector(t, d); const dp = l ? V(-DP.x, DP.y, DP.z) : DP, de = l ? V(-DE.x, DE.y, DE.z) : DE;
      set(b, o, hacia(q1, W[0].q, dp, e.clone().sub(o))); set(b + 1, e, hacia(q1, W[b].q, de, an.clone().sub(e))); set(b + 2, an, q3.setFromEuler(eu.set(l ? c.wD : c.wI, l ? -.10 : .10, 0, 'YXZ'))); }
    for (let i = 0; i < NB; i++) this.un.B.value[i].copy(RR).multiply(m2.compose(W[i].p, W[i].q, i === 4 ? v1.setScalar(KC_) : i === 7 || i === 10 || i === 13 || i === 16 ? v1.setScalar(mix(1.22, 1, E)) : UNO)).multiply(i === 11 || i === 12 || i === 14 || i === 15 ? m3 : UM).multiply(new THREE.Matrix4().makeTranslation(-REP[i][0], -REP[i][1], -REP[i][2]));
    this.R = RR; this.un.cur.value.set(max(0, c.cuI), max(0, c.cuD)); this.un.ded.value.set(cl(c.dI), cl(c.dD)); this.un.sen.value = s ? 1 : 0; this.un.ki.value = this.ki * .5; this.un.inf.value = this.ki; this.a.visible = this.ki > .02;
  }
  punto(i, out = V()) { return out.copy(this.W[i].p).applyMatrix4(this.R); }
  local(x, y, z) { return V(x, y, z).applyMatrix4(this.R); }
  parpadeo(dt, cerr) { this.edad = damp(this.edad, this.o.edad, 3.2, dt); this.par -= dt; if (this.par < 0) this.par = 2.5 + Math.random() * 4; this.un.ojo.value = damp(this.un.ojo.value, cerr ? 0 : this.par < .13 ? 0 : 1, cerr ? 2 : 40, dt); }
  ver(v) { this.root.visible = v; }
  quitar() { esc.remove(this.root); this.mat.dispose(); this.aur.dispose(); }

  /* ── gestos ── modo: quieto, anda, vuela, zazen, carga, lanza, reverencia, mover, bo… */
  gesto(dt, m, v = 0, x = {}) {
    this.t += dt; const t = this.t, c = this.c, q = this.p, resp = sin(t * 1.15), S = this.o.alto * mix(.60, 1, this.edad), ya = !this.clave; let k = 9, bz = null;
    /* lo que el cuerpo siente de su propio movimiento: rapidez, giro y caída */
    this.vs = ya ? v : damp(this.vs, v, 12, dt); this.mira = damp(this.mira, x.mira || 0, 4, dt); if (dt > 0) { this.gi = damp(this.gi, cl(angd(this.y1, this.yaw) / dt, -6, 6), 6, dt); this.y1 = this.yaw; } if (ya) this.gi = 0;
    const eraS = this.sen; if (m === 'zazen') { this.uT = 9; if (this.sen || ya) this.sT = 9; else if (this.sT > 8) this.sT = 0; this.sT += dt; this.baj = x.lento || 1.9; if (this.sT < this.baj) m = 'baja'; } else { this.sT = 9; if (eraS) this.uT = 0; if (this.uT < 9) { this.uT += dt; const d = m === 'anda' || m === 'vuela' ? .55 : 1.5; if (this.uT < d) { this.baj = d; m = 'sube'; } else this.uT = 9; } }
    Object.assign(q, { cuI: .55, cuD: .55, dI: 0, dD: 0, lx: 0, pel: 0, ped: 0, ab: 1, hy: -.012 + resp * .003, inc: 0, lad: 0, tw: 0, pi: resp * .012, py: 0, ci: .04, cy: 0, roll: 0, pit: 0, wI: 0, wD: 0, palI: 0, palD: 0, gas: 0 }); q.mI = (q.mI || V()).set(.235, .86, .055); q.mD = (q.mD || V()).set(-.235, .86, .055); q.pI = (q.pI || V()).set(.115, .075, .03); q.pD = (q.pD || V()).set(-.115, .075, -.02); q.kI = (q.kI || V()).set(.22, 0, 1); q.kD = (q.kD || V()).set(-.22, 0, 1);
    this.sen = m === 'zazen' ? 1 : 0;
    let cl_ = m; if (m === 'anda' && v <= .15) cl_ = 'quieto';
    if (cl_ === 'anda') {
      /* un ciclo = dos pasos. f=0: el talón izquierdo toca el suelo. El pie que pisa retrocede exactamente lo que el cuerpo avanza */
      const w = max(.2, this.vs / S), co = ss(2.5, 3.5, w), ru = ss(3.2, 7, w), a_ = mix(cl(.42 + .42 * w, .5, 1.28), mix(.94, 1.16, ru), co), M = medida(co, a_, mix(AND.be, mix(COR.be, .27, ru), co));
      const la = M.D / M.be, f = this.fase += dt * v / S / la * TAU, u = f / TAU, a = pata(u, co, a_, M), b = pata(u + .5, co, a_, M), c1 = cos(f), s1 = sin(f), am = min(1, a_);
      /* la cadera va a la altura que deja la planta en el suelo; al correr, entre apoyo y apoyo, vuela */
      let H; { const x = ((u * 2) % 1 + 1) % 1 / 2, k = M.be, h1 = -suelo_(a), h2 = -suelo_(b), hA = max(h1, h2) + .006 * exp(-abs(h1 - h2) * 60); let hC = hA; if (k < .5) { const e = pie_(k - 1e-4, co, a_, k), i0 = pie_(1e-4, co, a_, k), hf = -suelo_(e), hi = -suelo_(i0); if (x < k) hC = -suelo_(((u % 1) + 1) % 1 < .5 ? a : b); else { const t = (x - k) / (.5 - k), T = (.5 - k) * la / w; hC = mix(hf, hi, t) + (9.8 * T * T / 2 + .028 * co) * t * (1 - t) * 1.4; } } H = mix(hA, hC, k < .5 ? 1 : 0); }
      const y0 = CAD[1], by = H - y0 - LL; q.hy = by; q.pI.set(mix(.070, .045, co), a[1] + H, a[0]); q.wI = a[2]; q.pD.set(-mix(.070, .045, co), b[1] + H, b[0]); q.wD = b[2]; q.kI.set(.08, 0, 1); q.kD.set(-.08, 0, 1);
      const pun = (g, u_) => ((u_ - floor(u_)) < M.be + .06 ? max(0, g) * .75 : 0); q.dI = pun(a[2], u); q.dD = pun(b[2], u + .5);
      q.lx = s1 * mix(.020, .008, co) * am; q.pel = -c1 * mix(.10, .16, co) * am; q.ped = s1 * mix(.040, .030, co) * am;
      q.inc = .015 + .10 * co + .12 * ru; q.ci = -.02 - .05 * co + .015 * cos(2 * f); q.lad = -cl(this.gi * w * .012, -.16, .16); q.cy = cl(this.gi * .05, -.25, .25); q.ab = 0;
      const ang = (e) => [mix(-.04, -.36, co) + mix(.34, .66 + .12 * ru, co) * am * e, mix(.20 + .13 * e, 1.62 + .24 * e, co)]; bz = [ang(-cos(f - .25)), ang(cos(f - .25)), mix(.17, .24, co), mix(.06, .46, co)]; q.cuI = q.cuD = mix(.95, 2.7, co); k = 13;
    } else if (m === 'salta') { /* en el aire: se recoge al subir y busca el suelo al bajar */
      const h = cl((x.vy || 0) / 5, -1, 1), e = h * .5 + .5; q.hy = -.02; q.inc = .10 + .06 * e; q.ci = .05 - .15 * e; q.pI.set(.09, mix(.12, .34, e), mix(.12, .20, e)); q.pD.set(-.09, mix(.09, .16, e), mix(-.04, -.24, e)); q.wI = mix(.15, .45, e); q.wD = mix(.25, .9, e); q.kI.set(.12, 0, 1); q.kD.set(-.12, 0, 1); q.ab = .5; bz = [[mix(-.25, .75, e), .75], [mix(-.35, -.65, e), .85], mix(.65, .40, e), .15]; k = 11;
    } else if (m === 'baja' || m === 'sube') { /* dobla las rodillas, las abre, cruza los pies y se posa; para levantarse, el camino inverso */
      const w = cl((m === 'baja' ? this.sT : this.baj - this.uT) / this.baj), p = ss(0, .92, w), cz = ss(.55, .95, w), ab = ss(.05, .6, w); q.hy = mix(-.018, -.715, p); q.inc = .42 * sin(PI * cl(w * 1.05)) + .02; q.ci = mix(.05, .14, p); q.ab = 1;
      q.pI.set(mix(mix(.105, .15, ab), -.07, cz), .075 - .02 * cz + .05 * sin(PI * cz), mix(mix(.025, .10, ab), .30, cz)); q.pD.set(-mix(mix(.105, .15, ab), -.07, cz), .075 - .02 * cz, mix(mix(-.02, .06, ab), .20, cz)); q.kI.set(mix(.2, 1.6, ab), 0, mix(1, .5, cz)); q.kD.set(-mix(.2, 1.6, ab), 0, mix(1, .5, cz)); q.wI = q.wD = .5 * cz;
      const mu = ss(.70, 1, w); q.mI.set(mix(mix(.22, .20, ab), .112, mu), mix(mix(.84, .52, p), .32 - LL, mu), mix(mix(.06, .36, ab), .185, mu)); q.mD.set(-q.mI.x, q.mI.y - .018 * mu, q.mI.z + .01 * mu); q.palI = -1.1 * mu; q.palD = 1.1 * mu; k = 9;
    } else if (m === 'vuela') { /* detenido, flota con una rodilla recogida; al avanzar se tiende y lleva los dos brazos atrás, junto al cuerpo */
      const h = ss(1.5, 13, this.vs), z = ss(26, 40, this.vs), o = sin(t * 1.4), o2 = sin(t * 1.4 - .9); q.pit = h * mix(1.10, 1.32, z); q.roll = -(x.giro || 0) * .6 * h; q.hy = o * .022 * (1 - h); q.pi = -.10 * h; q.ci = mix(.02, -.62, h); q.cy = cl(x.giro || 0, -1, 1) * .25 * h; q.ped = .04 * h * (1 - z); q.ab = .5;
      q.pI.set(.075, mix(.20 + .02 * o2, .075, h), mix(.02, -.06, h) + .012 * o2 * h); q.pD.set(-.075, mix(.055, .19 - .10 * z, h), mix(-.10, -.20 + .10 * z, h) - .012 * o2 * h); q.wI = mix(.55, 1.05, h); q.wD = mix(.75, 1.15, h); q.kI.set(.14, 0, 1); q.kD.set(-.14, 0, 1);
      const A = mix(-.05 + .04 * o, -.50 + .16 * z + .03 * o2, h), B = mix(.45, .10, h), ap = mix(.55 + .04 * o2, .26 - .08 * z, h); bz = [[A, B], [A, B], ap, .10]; q.cuI = q.cuD = mix(.7, 1.7, h); k = 6;
    } else if (m === 'crol') { /* brazada larga: un brazo entra mientras el otro empuja, las piernas baten, el tronco rueda */
      const w = 1.7 + this.vs * .42, f = this.fase += dt * w, br = (a) => { const c = cos(a), s = sin(a); return [1.32 + .56 * c, s > 0 ? .50 * s : .30 * s, .17 + .13 * max(0, -s)]; }, a = br(f), b = br(f + PI), p = sin(f * 3) * .13; q.pit = 1.45; q.roll = sin(f) * .42; q.mI.set(a[2], a[0], a[1]); q.mD.set(-b[2], b[0], b[1]); q.pI.set(.085, .07, -.05 + p); q.pD.set(-.085, .07, -.05 - p); q.wI = q.wD = .95; q.ci = -.62 + .2 * max(0, sin(f)); q.cy = max(0, sin(f)) * .5; k = 14;
    } else if (m === 'flota') { const f = t * 1.7, p = sin(f * 1.3); q.hy = sin(t * 1.1) * .02; q.pI.set(.12, .10 + .05 * p, .10 * p); q.pD.set(-.12, .10 - .05 * p, -.10 * p); q.wI = q.wD = .5; q.mI.set(.46 + .10 * sin(f), 1.16 + .03 * cos(f), .24 + .10 * cos(f)); q.mD.set(-.46 - .10 * sin(f), 1.16 + .03 * cos(f), .24 + .10 * cos(f)); q.palI = .4; q.palD = -.4; q.ci = -.06; k = 6;
    } else if (m === 'bucea') { /* brazada de rana bajo el agua: junta, abre, y se deja llevar */
      const f = (this.br = ((this.br || 0) + dt * (.42 + v * .055)) % 1), ab = f < .32 ? ss(0, .32, f) : f < .62 ? 1 - ss(.32, .62, f) : 0, re = ss(.45, .62, f) * (1 - ss(.62, .74, f)); q.pit = 1.35 + (x.pit || 0); q.roll = -(x.giro || 0) * .4; q.mI.set(.07 + .44 * ab, 1.92 - .72 * ab - .35 * re, .10 + .12 * ab); q.mD.set(-.07 - .44 * ab, 1.92 - .72 * ab - .35 * re, .10 + .12 * ab); q.pI.set(.08 + .20 * re, .06 + .30 * re, -.04); q.pD.set(-.08 - .20 * re, .06 + .30 * re, -.04); q.kI.set(.22 + .9 * re, 0, 1); q.kD.set(-.22 - .9 * re, 0, 1); q.wI = q.wD = .95; q.ci = -.55; k = 9;
    } else if (m === 'nada') { const f = t * 2.2; q.pit = 1.2; q.pI.set(.09, .1, -.1 + .16 * sin(f * 2)); q.pD.set(-.09, .1, -.1 - .16 * sin(f * 2)); q.wI = q.wD = .9; q.ci = -.9; const r = cl(.5 + .5 * sin(f)); q.mI.set(.16 + .34 * sin(r * PI), mix(1.85, 1.2, r), .18); q.mD.set(-.16 - .34 * sin(r * PI), mix(1.85, 1.2, r), .18); k = 7;
    } else if (m === 'zazen') { const r = x.resp ?? resp * .5 + .5; q.hy = SEN; q.inc = .0; q.pi = -.02 + r * .022; q.ci = .17; q.mI.set(.112, .318 + r * .004, .185); q.mD.set(-.112, .300 + r * .004, .195); q.palI = -1.1; q.palD = 1.1; k = 4; if (x.gas) { const g = x.gas, e = .55 * ss(.35, 1, g), j = ss(0, .45, g), c_ = cos(e * .9), s_ = sin(e * .9); q.inc = e; q.ci += .10 * e; q.mI.lerp(v1.set(.0195, .215 + .335 * c_ - .25 * s_, .335 * s_ + .25 * c_), j); q.mD.lerp(v1.set(-.0195, .215 + .335 * c_ - .25 * s_, .335 * s_ + .25 * c_), j); q.palI *= 1 - j; q.palD *= 1 - j; q.gas = j; q.ab = 1 + .5 * j; k = 7; } 
    } else if (m === 'kinhin') { /* medio paso por respiración; manos en shashu, mirada baja */
      const A = .2, w = max(v / S, .02), f = this.fase += dt * PI * w / (2 * A), pa = (a) => { a = ((a % TAU) + TAU) % TAU; return a < PI ? [-A * cos(a), .075 + sin(a) * .05, .22 * sin(a)] : [A - 2 * A * (a - PI) / PI, .075, 0]; }, a = pa(f), b = pa(f + PI); q.pI.set(.085, a[1], a[0]); q.wI = a[2]; q.pD.set(-.085, b[1], b[0]); q.wD = b[2]; q.lad = -cos(f) * .014; q.hy = -.012; q.lx = sin(f) * -.016; q.ped = sin(f) * -.02; q.kI.set(.10, 0, 1); q.kD.set(-.10, 0, 1); q.ci = .17; q.mI.set(.030, 1.150, .185); q.mD.set(-.022, 1.165, .205); q.palI = .5; q.palD = -.5; k = 9;
    } else if (m === 'carga') { const w = x.w || .1, j = sin(t * 30) * .002; q.hy = -.13; q.pI.set(.21, .075, .16); q.pD.set(-.21, .075, -.18); q.tw = -.10; q.inc = .05; q.mI.set(.075 + w, 1.17 + j, .34); q.mD.set(-.075 - w, 1.17 - j, .34); q.palI = .2; q.palD = -.2; k = 10;
    } else if (m === 'lanza') { q.hy = -.17; q.pI.set(.15, .075, .36); q.pD.set(-.17, .075, -.34); q.wD = .25; q.inc = .13; q.mI.set(.055, 1.30, .60); q.mD.set(-.055, 1.27, .60); k = 24;
    } else if (m === 'mover') { q.hy = -.06; q.pI.set(.16, .075, .12); q.pD.set(-.16, .075, -.10); q.mI.set(.20 + .02 * sin(t * 1.7), 1.42 + .02 * sin(t * 2.1), .47); q.mD.set(-.21, 1.02 + .015 * sin(t * 1.9), .27); q.ci = -.05; k = 7;
    } else if (m === 'reverencia') { { const e = .62, c_ = cos(e * .9), s_ = sin(e * .9); q.inc = e; q.ci = .25; q.gas = 1; q.ab = 1.5; q.mI.set(.0195, .95 + .335 * c_ - .25 * s_, .335 * s_ + .25 * c_ - .02); q.mD.set(-.0195, q.mI.y, q.mI.z); } k = 6;
    } else if (m === 'gassho') { /* x.inc: cuánto se inclina, de 0 a 1; las manos van con el pecho */
      const e = (x.inc || 0) * .80, c_ = cos(e * .9), s_ = sin(e * .9); q.inc = e; q.ci = .08 + .10 * (x.inc || 0); q.hy = -.012 - .02 * (x.inc || 0); q.gas = 1; q.ab = 1.5; q.mI.set(.0195, .95 + .335 * c_ - .25 * s_, .335 * s_ + .25 * c_ - .03 * e); q.mD.set(-.0195, q.mI.y, q.mI.z); q.pI.set(.07, .075, .01); q.pD.set(-.07, .075, .01); q.cuI = q.cuD = .02; k = 7;
    } else if (m === 'ruge') { q.hy = -.10; q.pI.set(.24, .075, .05); q.pD.set(-.24, .075, -.05); q.pi = -.22; q.ci = -.34; q.mI.set(.46, 1.02, .02); q.mD.set(-.46, 1.02, .02); k = 14;
    } else if (m === 'gira') { q.hy = -.10; q.pI.set(.12, .075, .20); q.pD.set(-.13, .075, -.16); q.tw = -.25; q.mI.set(.32, 1.18, .34); q.mD.set(-.18, 1.05, .34); k = 14;
    } else if (m === 'sol') { q.hy = -.04; q.pi = -.12; q.ci = -.45; q.mI.set(.34, 1.86, .10); q.mD.set(-.34, 1.86, .10); k = 6;
    } else if (m === 'raiz') { q.hy = -.27; q.pI.set(.30, .075, .06); q.pD.set(-.30, .075, -.04); q.inc = .22; q.mI.set(.20, .82, .34); q.mD.set(-.20, .82, .34); k = 15;
    } else if (m === 'brote') { q.hy = -.10; q.inc = .20; q.ci = .1; q.mI.set(.30, .98, .42); q.mD.set(-.30, .98, .42); q.palI = 1.2; q.palD = -1.2; k = 7;
    } else if (m === 'saluda') { q.mD.set(-.34, 1.66 + .02 * sin(t * 6), .16 + .05 * sin(t * 6)); q.cy = .1;
    } else if (m === 'barre') { const s = sin(t * 1.5); q.inc = .20; q.tw = s * .35; q.mI.set(.10 + s * .1, 1.02, .30); q.mD.set(-.10 + s * .16, 1.24, .22); q.ci = .2; k = 5;
    } else if (m === 'baila') { const f = t * 1.7; q.hy = -.03 + abs(sin(f)) * .05; q.tw = sin(f) * .3; q.lad = sin(f) * .08; q.pI.set(.13, .075 + max(0, sin(f)) * .14, .04); q.pD.set(-.13, .075 + max(0, -sin(f)) * .14, .04); q.mI.set(.42 + .1 * sin(f), 1.36 + .22 * cos(f), .12); q.mD.set(-.42 + .1 * sin(f), 1.36 - .22 * cos(f), .12); q.ci = -.12; k = 7;
    } else if (m === 'bo' && x.bo) { Object.assign(q, { hy: x.bo.hy, tw: x.bo.tw, inc: x.bo.inc || .03 }); q.pI.set(...x.bo.pI); q.pD.set(...x.bo.pD); q.mI.copy(x.bo.a); q.mD.copy(x.bo.b); q.kI.set(.35, 0, 1); q.kD.set(-.35, 0, 1); k = 13;
    } else { /* quieto no es inmóvil: el peso pasa de una pierna a la otra, los hombros respiran y la cabeza acompaña */
      const o = sin(t * .43) + .35 * sin(t * .71 + 1), o2 = sin(t * .37 + 2); q.lx = .016 * o; q.ped = .022 * o; q.hy = -.018 + resp * .003; q.lad = -.012 * o; q.pel = .03 * o2; q.cy = .07 * o2; q.ci = .04 + .02 * sin(t * .29); q.pI.set(.105, .075, .025); q.pD.set(-.105, .075, -.02); q.ab = .15; bz = [[-.02 + .025 * o, .24 + resp * .02], [-.02 - .025 * o, .24 + resp * .02], .19 + resp * .006, .08]; k = 8; }
    const bac_ = x.bac && (cl_ === 'quieto' || cl_ === 'anda' || cl_ === 'mira');
    { const n = { zazen: q.gas ? .02 : .35, carga: .5, lanza: .15, mover: .3, reverencia: .02, sol: .15, brote: .1, saluda: .05, crol: .15, bucea: .1, bo: 2.9, baja: .5, sube: .5, ruge: 1.6, kinhin: 1.5 }[cl_]; if (n !== undefined) q.cuI = q.cuD = n; if (bac_) q.cuD = 2.9; }
    if (!bz) { const e = this.sen ? 0 : LL; q.mI.y += e; q.mD.y += e; }
    const bac = bac_; if (bac) { q.mD.set(-.30, 1.10 + LL, .24 + (cl_ === 'anda' ? .07 * cos(this.fase) : 0)); q.palD = -.4; } q.cy += cl(this.mira, -.9, .9);
    const clave = cl_ + (bac ? '+' : ''), cambia = !ya && clave !== this.clave; if (cambia && this.clave.startsWith('salta')) { const h = this.s.hy; h && (h.vc = min(h.vc, max(-4, (this.vy || 0) * .32))); } if (m === 'salta') this.vy = x.vy || 0; this.clave = clave;
    /* los pies buscan el suelo de verdad: en una ladera cada uno pisa a su altura y la cadera baja con el más bajo */
    if (dt > 0) { const F = Persona.piso, L = this.suel, ok = F && (cl_ === 'anda' || cl_ === 'quieto') && !this.m.userData.lejos && abs(F(this.pos.x, this.pos.z, this.pos.y + .5) - this.pos.y) < .12, sy = sin(this.yaw), cy = cos(this.yaw); for (const l of [0, 1]) { const p = l ? q.pD : q.pI; let h = 0; if (ok) { const X = p.x * S, Z = (p.z + .04) * S; h = cl((F(this.pos.x + X * cy + Z * sy, this.pos.z - X * sy + Z * cy, this.pos.y + .5) - this.pos.y) / S, -.30, .30); } L[l] = damp(L[l], h, 18, dt); } }
    { const e = cl_ === 'anda' || cl_ === 'quieto' ? .0165 * (1 - this.edad) : 0; q.pI.y += e; q.pD.y += e; } q.pI.y += this.suel[0]; q.pD.y += this.suel[1]; q.hy += min(this.suel[0], this.suel[1], 0) * .85;
    this.seguir(q, dt, k, cambia, ya, false); this.columna(); if (bz) { this.brazo(0, ...bz[0], bz[2], bz[3], q.mI); if (!bac) this.brazo(1, ...bz[1], bz[2], bz[3], q.mD); } this.seguir(q, dt, k, cambia, ya, true);
    /* falda y pelo largo se quedan un poco atrás y vuelven */
    if (dt > 0) { if (!this.p0) this.p0 = this.pos.clone(); v1.copy(this.pos).sub(this.p0).divideScalar(dt); this.p0.copy(this.pos); if (v1.lengthSq() > 3600) v1.set(0, 0, 0); v1.multiplyScalar(-.022).clampLength(0, .13); for (let n = min(6, Math.ceil(dt / .017)), h = dt / n; n > 0; n--) { this.onV.addScaledVector(v2.copy(v1).sub(this.on), 90 * h).multiplyScalar(exp(-9 * h)); this.on.addScaledVector(this.onV, h); } this.on.clampLength(0, .2); this.un.ond.value.copy(this.on); }
    this.parpadeo(dt, m === 'zazen' || m === 'kinhin'); this.resolver();
  }
}

/* ═══ CUERPOS DE ANIMAL ═══ mismos huesos simples: cada cuerpo trae su lista */
const LOB = { rep: [[0, .62, -.28], [0, .66, .22], [0, .80, .44], [0, .87, .56], [0, .66, -.44], [0, .52, -.68], [.10, .62, .27], [.105, .36, .24], [.105, .08, .27], [.095, .60, -.30], [.11, .36, -.22], [.11, .10, -.40]] }; LOB.rep.push(...LOB.rep.slice(6).map((p) => [-p[0], p[1], p[2]]));
const lobo = (x, y, z) => { const a = abs(x); let d = caps(x, y, z, [0, .62, .20], [0, .60, -.30], .165, .118); d = smin(d, elip(x, y, z, [0, .58, .24], [.135, .19, .17]), .08); d = smin(d, caps(x, y, z, [0, .68, .30], [0, .86, .50], .135, .092), .09); d = smin(d, elip(x, y, z, [0, .885, .565], [.082, .076, .098]), .05); d = smin(d, caps(x, y, z, [0, .862, .63], [0, .832, .775], .046, .026), .035); d = smin(d, max(caps(a, y, z, [.050, .93, .53], [.066, 1.045, .515], .034, .006), abs(z - .522) - .022), .012);
  d = smin(d, caps(a, y, z, [.095, .60, .26], [.105, .36, .235], .070, .034), .06); d = smin(d, caps(a, y, z, [.105, .36, .235], [.105, .09, .265], .032, .024), .02); d = smin(d, elip(a, y, z, [.105, .035, .30], [.034, .032, .055]), .03); d = smin(d, caps(a, y, z, [.085, .58, -.32], [.11, .37, -.23], .092, .044), .06); d = smin(d, caps(a, y, z, [.11, .37, -.23], [.11, .20, -.40], .040, .023), .03); d = smin(d, caps(a, y, z, [.11, .20, -.40], [.11, .07, -.375], .023, .022), .02); d = smin(d, elip(a, y, z, [.11, .035, -.345], [.034, .032, .055]), .03);
  d = smin(d, caps(x, y, z, [0, .64, -.42], [0, .47, -.70], .045, .070), .05); d = smin(d, caps(x, y, z, [0, .47, -.70], [0, .36, -.86], .068, .012), .05); return d - .004 * pn(x * 30 + 50, y * 26 + z * 12 + 50, 4096, 3) * ss(.2, .5, y); };
const delf = (x, y, z) => { const a = abs(x); let d = caps(x, y, z, [0, .02, .35], [0, .02, -.45], .215, .125); d = smin(d, caps(x, y, z, [0, .02, -.40], [0, .03, -1.05], .125, .035), .12); d = smin(d, elip(x, y, z, [0, .02, .62], [.165, .165, .22]), .10); d = smin(d, caps(x, y, z, [0, -.045, .78], [0, -.05, 1.02], .058, .030), .05); d = smin(d, max(caps(x, y, z, [0, .20, .02], [0, .44, -.20], .10, .015), a - .018 - max(0, .3 - y) * .09), .03); d = smin(d, max(caps(a, y, z, [.15, -.08, .30], [.46, -.20, .06], .075, .015), abs(y + .08 + (a - .15) * .38) - .016), .03); return smin(d, max(caps(a, y, z, [.02, .03, -1.02], [.33, .03, -1.20], .085, .012), abs(y - .03) - .014), .03); };
const condor = (x, y, z) => { const a = abs(x); let d = caps(x, y, z, [0, 0, .16], [0, 0, -.20], .115, .080); d = smin(d, caps(x, y, z, [0, .02, .22], [0, .055, .36], .055, .042), .05); d = smin(d, caps(x, y, z, [0, .055, .37], [0, .035, .455], .026, .010), .02); d = smin(d, max(caps(x, y, z, [0, .0, -.22], [0, .0, -.52], .05, .15), abs(y) - .012), .04);
  const t = cl((a - .08) / 1.35), ch = mix(.23, .135, t) * (a > 1.02 ? 1 - .30 * abs(sin((z * 1.1 + a * .5) * 24)) : 1), cz = .06 + .10 * sin(t * 2.4) - .10 * t * t - .02; return smin(d, max(hypot(max(abs(z - cz) - ch * .72, 0), max(a - 1.42, 0)) - ch * .28, abs(y - .035 * sin(t * PI)) - mix(.030, .008, t), -a), .035); };
/* piel del lobo: [hueso, vecino, cuánto del vecino], para que lomo, codos y rodillas se doblen sin quebrarse */
function wLobo(x, y, z) {
  const s = x < 0 ? 6 : 0; if (z < -.40 && y > .44 - (z + .40) * -.9) return z < -.56 ? [4, 5, ss(-.62, -.74, z)] : [0, 4, ss(-.40, -.50, z)]; if (z > .30 && y > .62) return z > .46 ? [2, 3, ss(.48, .58, z) * ss(.76, .84, y)] : [1, 2, ss(.30, .46, z)];
  if (z > .08 && y < .60) return y > .42 ? [1, 6 + s, ss(.60, .47, y) * ss(.17, .09, abs(z - .25)) * ss(.02, .06, abs(x))] : y > .20 ? [6 + s, 7 + s, ss(.41, .31, y)] : [7 + s, 8 + s, ss(.11, .06, y)]; if (z < -.10 && y < .62) return y > .43 ? [0, 9 + s, ss(.62, .48, y) * ss(.19, .10, abs(z + .29)) * ss(.02, .06, abs(x))] : y > .24 ? [9 + s, 10 + s, ss(.42, .32, y)] : [10 + s, 11 + s, ss(.14, .07, y)]; return [0, 1, ss(-.24, .22, z)];
}
let mZ, gZ = {};
const ANI_V = `in vec3 aH;uniform mat4 B[18];uniform float fz,tp,inf;out vec3 vn_;out vec3 vr;
void main(){vr=position;vec3 p=position,n=normal;mat4 M=modelMatrix;if(tp<.5)M=modelMatrix*(B[int(aH.x)]*(1.-aH.z)+B[int(aH.y)]*aH.z);
 else if(tp<1.5){float a=max(abs(p.x)-.08,0.),k=sin(fz-a*1.1)*.62*a+.10*a,g=(cos(fz-a*1.1)*-1.1*.62*a+sin(fz-a*1.1)*.62)*.8;p.y+=k;p.x*=1.-.10*abs(k);n=normalize(vec3(n.x-g*sign(p.x)*n.y,n.y,n.z));}
 else{float s=sin(fz+p.z*1.9)*.13*smoothstep(.5,-1.1,p.z);p.y+=s;}
 vn_=normalize(mat3(M)*n);vec3 w=(M*vec4(p,1.)).xyz;w+=vn_*inf;fin(w);}`;
export class Animal {
  constructor(tipo, c = {}) {
    this.tipo = tipo; if (!mZ) mZ = mat({ u: { B: { value: [] }, fz: { value: 0 }, tp: { value: 0 }, inf: { value: 0 }, C1: { value: V() }, C2: { value: V() }, ki: { value: 0 } }, som: 'void main(){sal=vec4(1.);}', v: ANI_V, f: `in vec3 vn_;in vec3 vr;uniform vec3 C1,C2;uniform float tp,ki;void main(){vec3 n=normalize(vn_),w=vw;float f=vn(vec2(vr.x*90.+vr.y*70.,vr.z*34.+vr.y*24.))*.6+.4*vn(vec2(vr.y*160.,vr.z*70.)),g=smoothstep(-.35,.45,normalize(vn_).y+f*.3);vec3 c=mix(C2,C1,g)*(.62+.6*f);
      if(tp<.5){c=mix(c,C2*1.1,smoothstep(.78,.70,vr.y)*smoothstep(.35,.5,vr.z));if(length(vec3(abs(vr.x)-.040,vr.y-.900,vr.z-.635))<.0135)c=vec3(.55,.36,.08);if(length(vr-vec3(0.,.838,.795))<.020)c=vec3(.01);}
      else if(tp<1.5){c=mix(C1,vec3(.55,.55,.54),smoothstep(.25,.4,abs(vr.x))*step(.02,vr.z-.02*f)*smoothstep(1.1,.9,abs(vr.x))*.75);c=mix(c,vec3(.72,.70,.66),smoothstep(.215,.235,vr.z)*smoothstep(.275,.25,vr.z));c=mix(c,vec3(.30,.13,.10),smoothstep(.27,.29,vr.z));c*=.7+.5*vn(vec2(abs(vr.x)*34.,vr.z*5.));}
      else{c=mix(C2,C1,smoothstep(-.06,.05,vr.y+.03*sin(vr.z*5.)));if(length(vec3(abs(vr.x)-.135,vr.y-.02,vr.z-.70))<.02)c=vec3(.01);}
      vec3 r=luz(c,n,w,.9,.15);vec3 v=normalize(cameraPosition-w);float fr=pow(clamp(1.-dot(n,v),0.,1.),2.6);r+=c*(A1*.6+SC*.2)*fr;if(tp>1.5)r+=(A1+SC*.4)*pow(max(dot(reflect(-v,n),S),0.),30.)*.6;r+=vec3(.02,.62,.88)*ki*fr*1.5;pon(r,w);}` });
    this.root = new THREE.Group(); const cfg = { lobo: [lobo, [-.22, -.02, -.92], [.22, 1.08, .84], .0155], ave: [condor, [-1.5, -.2, -.6], [1.5, .2, .5], .017], mar: [delf, [-.55, -.35, -1.3], [.55, .5, 1.1], .022] }[tipo];
    if (!gZ[tipo]) { const m = redes(...cfg), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.N, 3)); const h = new Float32Array(m.P.length); if (tipo === 'lobo') for (let i = 0; i < h.length; i += 3) h.set(wLobo(m.P[i], m.P[i + 1], m.P[i + 2]), i); g.setAttribute('aH', new THREE.BufferAttribute(h, 3)); g.setIndex(m.I); gZ[tipo] = g; }
    this.mat = mZ.clone(); this.mat.userData.som = mZ.userData.som.clone(); const pr = { B: { value: Array.from({ length: 18 }, () => new THREE.Matrix4()) }, fz: { value: 0 }, tp: { value: { lobo: 0, ave: 1, mar: 2 }[tipo] }, inf: { value: 0 }, ki: { value: 0 }, C1: { value: lin(c.a || { lobo: '#8b8378', ave: '#1d1b1c', mar: '#5f7c8c' }[tipo]) }, C2: { value: lin(c.b || { lobo: '#d8cfc0', ave: '#121112', mar: '#dfe6e6' }[tipo]) } }; Object.assign(this.mat.uniforms, U, pr); Object.assign(this.mat.userData.som.uniforms, U, pr); this.un = pr;
    this.m = new THREE.Mesh(gZ[tipo], this.mat); this.m.frustumCulled = false; this.root.add(this.m); esc.add(this.root); this.t = Math.random() * 9; this.f = 0; this.ab = 0;
  }
  poner(p, yaw, pit = 0, roll = 0, e = 1) { this.root.position.copy(p); this.root.rotation.set(pit, yaw, roll, 'YXZ'); this.root.scale.setScalar(e); this.root.updateMatrixWorld(); }
  mover(dt, v, x = {}) {
    this.t += dt; if (this.tipo === 'ave') { const b = x.plan ? .25 : 1; this.ab = damp(this.ab, b, 3, dt); this.f += dt * mix(1.2, 7.5, this.ab); this.un.fz.value = this.f; return; } if (this.tipo === 'mar') { this.f += dt * (2 + v * .7); this.un.fz.value = this.f; return; }
    const B = this.un.B.value, r = LOB.rep, g = ss(4, 8, v), an = cl(v / 1.2); this.f += dt * (v > .1 ? TAU * v / (.62 + .24 * v) : 0); const f = this.f, R = (i, ax, ay = 0, dy = 0) => { const p = r[i]; return new THREE.Matrix4().makeTranslation(p[0], p[1] + dy, p[2]).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ax, ay, 0))).multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])); };
    const bob = an * (sin(f * 2) * .012 * (1 - g) + sin(f) * .06 * g), sp = g * sin(f) * .16, T = new THREE.Matrix4().makeTranslation(0, bob, 0); B[0].copy(T).multiply(R(0, -sp)); B[1].copy(T).multiply(R(1, sp)); const cab = x.aulla ? -1.0 : 0; B[2].copy(B[1]).multiply(R(2, cab * .45 + .05 * sin(f * 2) * an - g * .1 + .02 * sin(this.t), .06 * sin(this.t * .5) * (1 - an))); B[3].copy(B[2]).multiply(R(3, cab * .6 + g * .1)); B[4].copy(B[0]).multiply(R(4, .22 * g + .06 * sin(this.t * 1.3), .10 * sin(this.t * 1.7 + f))); B[5].copy(B[4]).multiply(R(5, .2 * g, .14 * sin(this.t * 1.7 + f - .6)));
    for (const s of [0, 1]) { const d = 6 + s * 6, h = 9 + s * 6, ph = s * PI, a = mix(ph, s * .5 + 2.6, g) + f, b = mix(ph + PI, s * .5, g) + f, w = mix(.42, .80, g) * an; const sw = (p) => [sin(p) * w, max(0, -cos(p)) * w * 1.7]; const [u, k] = sw(a), [u2, k2] = sw(b); B[d].copy(B[1]).multiply(R(d, u)); B[d + 1].copy(B[d]).multiply(R(d + 1, k)); B[d + 2].copy(B[d + 1]).multiply(R(d + 2, -k * .3)); B[h].copy(B[0]).multiply(R(h, u2)); B[h + 1].copy(B[h]).multiply(R(h + 1, k2 * .8)); B[h + 2].copy(B[h + 1]).multiply(R(h + 2, -k2 * .5)); }
  }
  ver(v) { this.root.visible = v; }
  quitar() { esc.remove(this.root); this.mat.dispose(); }
}
/* bo: un palo de madera y sus agarres */
/* el cojín suelto, igual al que lleva puesto quien se sienta: mismo sitio respecto del cuerpo */
let gCoj; export function cojinMalla() { if (!gCoj) { const q = redes(zafu, [-.26, -.02, -.32], [.26, .14, .17], .016); gCoj = new THREE.BufferGeometry(); gCoj.setAttribute('position', new THREE.Float32BufferAttribute(q.P, 3)); gCoj.setAttribute('normal', new THREE.Float32BufferAttribute(q.N, 3)); gCoj.setIndex(q.I); } return malla(gCoj, mat({ som: '', u: { br: { value: 0 } }, v: 'out vec3 vn_;out vec3 vr;void main(){vr=position-vec3(0.,.06,-.075);vn_=normalize(mat3(modelMatrix)*normal);fin((modelMatrix*vec4(position,1.)).xyz);}', f: 'in vec3 vn_;in vec3 vr;uniform float br;void main(){vec3 n=normalize(vn_);float a=atan(vr.x,vr.z),r=length(vr.xz),p=sin(a*22.)*smoothstep(.03,.12,r);n=normalize(n+vec3(cos(a),0.,-sin(a))*p*.22);float g=vn(vr.xz*90.);vec3 c=luz(vec3(.022,.026,.05)*(.8+.3*p+.4*g),n,vw,1.,.1);c+=mix(vec3(.05,.75,1.),vec3(.4,1.,.9),br*.5)*br*(.05+.5*pow(1.-clamp(dot(n,normalize(cameraPosition-vw)),0.,1.),2.2));pon(c,vw);}' })); }
export function bastonGeo(l = 1.82) { const g = new THREE.CylinderGeometry(.0125, .0135, l, 10, 12); g.deleteAttribute('uv'); return g; }
export const matBo = () => mat({ som: '', v: `out vec3 vn_;out vec3 vr;void main(){vr=position;vn_=normalize(mat3(modelMatrix)*normal);fin((modelMatrix*vec4(position,1.)).xyz);}`, u: { ki: { value: 0 } }, f: `in vec3 vn_;in vec3 vr;uniform float ki;void main(){vec3 n=normalize(vn_);float g=vn(vec2(atan(n.x,n.z)*4.,vr.y*3.))*.6+.4*vn(vr.xy*60.);vec3 r=luz(mix(vec3(.16,.085,.04),vec3(.36,.21,.11),g),n,vw,1.,0.);r+=vec3(.05,.75,1.)*ki*smoothstep(.5,.9,abs(vr.y)/.91);pon(r,vw);}` });
