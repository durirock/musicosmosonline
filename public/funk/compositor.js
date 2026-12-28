/* ============================================================================
   NÚCLEO FUNK · el compositor
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   Escribe funk compás por compás. No suena: entrega notas. (El que suena es nucleo.js)

   La idea, en una línea: el bajo se escribe primero y todos los demás le dejan sitio.

   1. EL BAJO se elige, no se sortea. Cada riff nace de muchos candidatos y se queda el que
      mejor cumple cuatro cosas: cae en el Uno, respira después del Uno, deja libre la caja
      (tiempos 2 y 4) y tiene síncopa MEDIA. Ni poca ni mucha: en los estudios de groove las
      ganas de moverse son una curva en forma de campana, y el punto alto está al medio
      (Witek y otros, PLoS ONE, 2014). La síncopa se mide con Longuet-Higgins y Lee.
   2. EL RIFF EVOLUCIONA: cada tanto tiene hijos con mutaciones pequeñas y sobrevive el mejor
      que todavía se le parece. Por eso cambia sin dejar de ser el mismo.
   3. EL ENTRETEJIDO: bombo desde los acentos del bajo; guitarra, clavinete y bronces ocupan
      los huecos que el bajo deja. Nadie toca encima de nadie.
   4. EL VIAJE: nueve ritmos sobre el mismo planeta. Siete recorren la historia del funk; el octavo va
      más allá, y el noveno es el Paquidermo Funk: el funk al paso y con el peso de un elefante.
   5. EL PAQUIDERMO: un elefante al paso apoya las cuatro patas de a una, repartidas parejo en la zancada
      (atrás, adelante, atrás, adelante). A unos 65 pulsos por minuto esas pisadas caen en las corcheas:
      ahí camina el tambor grave. La caja cae una sola vez por compás y el bajo suena doblado por una tuba.
   ========================================================================== */
(function (raiz) {
'use strict';

/* ── azar con semilla: la misma semilla da siempre la misma música ─────────── */
function Azar(s) {
  let a = (s >>> 0) || 1;
  const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.entre = (x, y) => x + (y - x) * r();
  r.ent = (x, y) => x + Math.floor(r() * (y - x + 1));
  r.uno = l => l[Math.floor(r() * l.length)];
  r.si = p => r() < p;
  r.peso = o => { let t = 0; for (const k in o) t += o[k]; let u = r() * t; for (const k in o) { u -= o[k]; if (u <= 0) return k; } return Object.keys(o)[0]; };
  return r;
}
const lim = (x, a, b) => x < a ? a : x > b ? b : x;

/* ── armonía ────────────────────────────────────────────────────────────────── */
const ACORDES = {            // voces = lo que tocan guitarra y teclas (sin la raíz: esa es del bajo)
  '9':    { voces: [4, 10, 14, 19], esc: [0, 2, 4, 5, 7, 9, 10] },
  '13':   { voces: [4, 10, 14, 21], esc: [0, 2, 4, 5, 7, 9, 10] },
  '7#9':  { voces: [4, 10, 15],     esc: [0, 3, 4, 5, 7, 10] },
  '9sus': { voces: [10, 14, 17],    esc: [0, 2, 5, 7, 9, 10] },
  'm9':   { voces: [3, 10, 14, 19], esc: [0, 2, 3, 5, 7, 9, 10] },
  'm7':   { voces: [3, 7, 10],      esc: [0, 3, 5, 7, 10] },
  'maj9': { voces: [4, 11, 14, 19], esc: [0, 2, 4, 7, 9, 11] },
  '7#11': { voces: [4, 10, 14, 18], esc: [0, 2, 4, 6, 7, 9, 10] }
};
const BLUES = [0, 3, 5, 6, 7, 10];

/* ── síncopa (Longuet-Higgins y Lee) ────────────────────────────────────────── */
const PESO16 = [0, -4, -3, -4, -2, -4, -3, -4, -1, -4, -3, -4, -2, -4, -3, -4];
function sincopa(golpes, n) {          // golpes: Set de pasos con ataque; n: pasos del ciclo
  let s = 0;
  for (let i = 0; i < n; i++) {
    if (golpes.has(i)) continue;
    let k = 1; while (k < n && !golpes.has((i - k + n) % n)) k++;
    const antes = PESO16[(i - k + n) % n % 16];
    if (PESO16[i % 16] > antes) s += PESO16[i % 16] - antes;
  }
  return s / (n / 16);
}

/* ── los nueve ritmos ───────────────────────────────────────────────────────────
   r  = probabilidad de ataque del bajo en cada semicorchea
   sin = síncopa buscada · den = ataques por compás · voz = quién lleva el bajo           */
const RITMOS = [
  { id: 'raiz', glifo: 'raiz', bpm: [88, 96], sw: .60, bajo: 'dedo', den: 7, sin: 6, fant: .30, tipos: ['9', '7#9'], puente: '9',
    r: [1, .1, .3, .75, .05, .1, .7, .3, .35, .1, .7, .3, .05, .3, .6, .3],
    bat: 'segunda', cap: { g2: 1, organo: .8, cencerro: .9, pandero: .6, conga: .3 }, solos: ['organo', 'solo'], tonos: [5, 7, 0] },
  { id: 'uno', glifo: 'uno', bpm: [106, 115], sw: .535, bajo: 'dedo', den: 8, sin: 7, fant: .42, tipos: ['9', '7#9', '9'], puente: '9',
    r: [1, .05, .35, .3, .05, .2, .55, .6, .35, .15, .75, .35, .08, .35, .8, .4],
    bat: 'uno', cap: { g1: 1, g2: .8, bronces: 1, conga: .5, pandero: .25 }, solos: ['alto', 'ten'], tonos: [2, 4, 9] },
  { id: 'pulgar', glifo: 'pulgar', bpm: [98, 107], sw: .56, bajo: 'slap', den: 9, sin: 7, fant: .55, tipos: ['7#9', '9'], puente: '13',
    r: [1, .1, .45, .5, .1, .3, .6, .55, .4, .25, .7, .5, .1, .4, .75, .5],
    bat: 'uno', cap: { clav: 1, g1: .6, bronces: .8, cencerro: .4, palmas: .6 }, solos: ['solo', 'clav'], tonos: [4, 9, 4] },
  { id: 'nave', glifo: 'nave', bpm: [94, 103], sw: .57, bajo: 'moog', den: 7, sin: 6, fant: .1, tipos: ['7#9', 'm7'], puente: 'm9',
    r: [1, .1, .35, .45, .1, .2, .7, .4, .4, .1, .6, .5, .15, .35, .7, .45],
    bat: 'nave', cap: { clav: .9, organo: .7, g1: .7, palmas: 1, bronces: .5 }, solos: ['silbo', 'solo'], tonos: [2, 5, 0] },
  { id: 'caza', glifo: 'caza', bpm: [90, 98], sw: .55, bajo: 'dedo', den: 7, sin: 8, fant: .3, tipos: ['m9', '9sus'], puente: '13',
    r: [1, .1, .3, .7, .05, .15, .6, .6, .2, .2, .75, .3, .1, .5, .6, .4],
    bat: 'lineal', cap: { rhodes: 1, clav: .9, conga: .9, cabasa: .7, g2: .3 }, solos: ['rhodes', 'alto'], tonos: [10, 5, 0] },
  { id: 'tambor', glifo: 'tambor', bpm: [108, 118], sw: .52, bajo: 'dedo', den: 7, sin: 7, fant: .15, tipos: ['m7', 'm9'], puente: 'm9',
    r: [1, 0, .5, .5, .1, .1, .8, .2, .3, 0, .7, .5, .4, .1, .7, .2],
    bat: 'tambor', cap: { g2: 1, g3: 1, shaker: 1, conga: 1, claves: .7, bronces: 1, organo: .6 }, solos: ['ten', 'organo'], tonos: [7, 2, 5] },
  { id: 'espejo', glifo: 'espejo', bpm: [110, 117], sw: .52, bajo: 'dedo', den: 9, sin: 6, fant: .25, tipos: ['m9'], puente: 'maj9',
    r: [1, .1, .4, .55, .3, .15, .75, .5, .45, .15, .65, .5, .3, .2, .8, .5],
    bat: 'espejo', cap: { g1: 1, rhodes: .8, palmas: .9, pandero: .7, conga: .6, bronces: .5 }, solos: ['solo', 'rhodes'], tonos: [9, 4, 11],
    vuelta: [['m9', 0], ['9', 5], ['m9', 0], ['9', 5], ['m9', 0], ['m9', 7], ['maj9', 8], ['9sus', 5]] },
  { id: 'felino', glifo: 'felino', bpm: [96, 104], sw: .555, bajo: 'slap', den: 9, sin: 8.5, fant: .5, tipos: ['7#9', '7#11'], puente: '7#11',
    r: [1, .1, .3, .7, .1, .3, .75, .3, .3, .75, .3, .3, .7, .3, .5, .6],
    bat: 'lineal', cap: { clav: 1, g1: .8, g2: .7, bronces: .9, conga: 1, rhodes: .6, triangulo: .3 }, solos: ['solo', 'alto'], tonos: [4, 6, 1],
    cruces: true },
  { id: 'paquidermo', glifo: 'paquidermo', bpm: [62, 69], sw: .60, bajo: 'tuba', den: 5, sin: 5, fant: .10, tipos: ['7#9', 'm7', '7#9'], puente: '9sus',
    r: [1, 0, .08, .35, .05, .1, .75, .15, .55, .05, .3, .5, .05, .12, .8, .3],
    bat: 'paso', cap: { bronces: 1, clav: .75, organo: .8, conga: .55, cabasa: .8, palmas: 1, g1: .5 }, solos: ['tbn', 'ten'], tonos: [4, 5, 7], grave: 1 }
];
/* secuencias para elegir: cuánto se mueve la raíz en cada compás (semitonos sobre el tono) */
const SECUENCIAS = [
  { id: 'quieta', n: 'Un solo acorde · One chord', g: [0] },
  { id: 'puente', n: 'Ida al puente · To the bridge', g: [0, 0, 0, 0, 0, 0, 5, 5] },
  { id: 'cuarta', n: 'Ida y vuelta · Back and forth', g: [0, 5] },
  { id: 'subida', n: 'Escalera arriba · Climbing', g: [0, 3, 5, 5] },
  { id: 'bajada', n: 'Escalera abajo · Descending', g: [0, -2, -4, -5] },
  { id: 'rueda', n: 'Rueda de cuartas · Circle of fourths', g: [0, 5, -2, 3] },
  { id: 'blues', n: 'Blues de doce · Twelve-bar blues', g: [0, 0, 0, 0, 5, 5, 0, 0, -5, 5, 0, -5] }
];
const IDX = {}; RITMOS.forEach((t, i) => IDX[t.id] = i);

/* La forma: quién entra, cuánto dura y cuánta fuerza lleva */
const FORMA = [
  { id: 'intro',   n: 4,  e: .35 }, { id: 'verso',  n: 8, e: .55 }, { id: 'coro',  n: 8, e: .8 },
  { id: 'verso',   n: 8,  e: .6 },  { id: 'puente', n: 8, e: .75 }, { id: 'solo',  n: 16, e: .85 },
  { id: 'quiebre', n: 4,  e: .3 },  { id: 'vamp',   n: 8, e: 1 },   { id: 'freno', n: 2, e: .9 }
];

/* ══ EL BAJO ═══════════════════════════════════════════════════════════════════ */
function gradosBajo(tipo) {       // peso de cada intervalo sobre la raíz, según el acorde
  const men = tipo[0] === 'm' && tipo !== 'maj9';
  const g = { 0: 7, 12: 3.2, 10: 4, 7: 3.2, 5: 1.6, '-2': 1.6, '-5': 1.8 };
  if (men) { g[3] = 2.4; g[9] = .8; g[2] = .5; }
  else if (tipo === 'maj9') { g[4] = 2; g[9] = 1.6; g[2] = 1; delete g[10]; delete g['-2']; g['-3'] = 1; }
  else if (tipo === '7#11') { g[4] = 1.8; g[6] = 1.6; g[9] = 1; }
  else { g[3] = 1.4; g[4] = 1.8; g[9] = 1.4; }
  return g;
}
function vecino(z, g, prev) {      // el siguiente grado: cerca del anterior, y del acorde
  const p = {}; for (const k in g) { const d = Math.abs(+k - prev); p[k] = g[k] * (d === 0 ? 1.1 : d <= 3 ? 1.5 : d <= 7 ? 1 : d === 12 ? 1.3 : .45); }
  return +z.peso(p);
}
function compasBajo(z, T, tipo, n, primero) {
  const g = gradosBajo(tipo), N = []; let prev = 0;
  for (let s = 0; s < n; s++) {
    const p = T.r[s % 16] * T.den / 8.2;
    if (s === 0 ? true : z.si(p * (s < 3 && primero ? .45 : .72))) {
      const h = s === 0 ? 0 : vecino(z, g, prev);
      N.push({ s, h, v: s === 0 ? 1 : z.entre(.66, .9), d: 1, a: 'n' }); prev = h;
    }
  }
  // la anacrusa: subir (o bajar) de a semitono hasta el próximo Uno
  if (z.si(.55)) {
    const fin = N.filter(x => x.s < n - 2), via = z.uno([[-2, -1], [10, 11], [7, 10], [-5, -2], [3, 4], [-2]]);
    via.forEach((h, i) => fin.push({ s: n - via.length + i, h, v: .74 + i * .08, d: .9, a: 'n' }));
    return fin;
  }
  return N;
}
function acabarBajo(z, T, N, n) {    // duraciones, fantasmas, octavas, articulación
  N = N.filter(x => x.a !== 'x').map(x => Object.assign({}, x)).sort((a, b) => a.s - b.s);
  for (let i = 0; i < N.length; i++) {
    const sig = i + 1 < N.length ? N[i + 1].s : n, hueco = sig - N[i].s;
    if (N[i].fijo) continue;
    N[i].d = N[i].s % 16 === 0 ? Math.min(hueco, z.uno([1.6, 2.4, 3])) * .96 : hueco === 1 ? .92 : z.si(.45) ? .55 : Math.min(hueco, 2) * .85;
    if (T.bajo === 'slap') N[i].a = N[i].h >= 9 || (N[i].s % 4 === 2 && z.si(.4)) ? 'pop' : 'pulgar';
    if (N[i].a === 'pop' && N[i].h < 7) N[i].h += 12;
    if (T.bajo === 'dedo' && N[i].d < .7) N[i].a = 'c';
    N[i].fijo = 1;
  }
  const oc = new Set(N.map(x => x.s)), out = N.slice();
  for (let s = 1; s < n; s++) if (!oc.has(s) && s % 16 !== 1 && s % 16 !== 4 && s % 16 !== 12) {
    const antes = oc.has(s + 1), p = T.fant * (antes ? 1.1 : .35);
    if (z.si(p)) out.push({ s, h: 0, v: z.entre(.3, .5), d: .4, a: 'x' });
  }
  return out.sort((a, b) => a.s - b.s);
}
function notaDe(T, N, n) {           // qué tan buen riff es: más alto, mejor
  const at = new Set(N.filter(x => x.a !== 'x').map(x => x.s)); let p = 0;
  p -= Math.abs(sincopa(at, n) - T.sin) * 1.1;
  p -= Math.abs(at.size / (n / 16) - T.den) * .8;
  for (let b = 0; b < n; b += 16) {
    if (at.has(b)) p += 2.2;
    if (!at.has(b + 1)) p += .8; if (!at.has(b + 2)) p += .5;        // el aire después del Uno
    if (!at.has(b + 4)) p += 1.1; if (!at.has(b + 12)) p += 1.1;     // la caja tiene su lugar
    if (at.has(b + 14) || at.has(b + 15)) p += .6;                   // algo que empuje al próximo Uno
  }
  const h = N.filter(x => x.a !== 'x').map(x => x.h), dif = new Set(h).size;
  p -= Math.max(0, dif - 6) * .8 + Math.max(0, 3 - dif) * 1.5;
  for (let i = 1; i < h.length; i++) { const d = Math.abs(h[i] - h[i - 1]); if (d > 12) p -= 1.6; if (d === 6) p -= .3; }
  const raices = h.filter(x => x % 12 === 0).length / Math.max(1, h.length); p -= Math.abs(raices - .42) * 4;
  return p;
}
function parecido(A, B) {
  const a = new Set(A.filter(x => x.a !== 'x').map(x => x.s + ':' + x.h)), b = new Set(B.filter(x => x.a !== 'x').map(x => x.s + ':' + x.h));
  let i = 0; a.forEach(k => b.has(k) && i++); return i / Math.max(1, Math.max(a.size, b.size));
}
function riff(z, T, tipo, cb) {      // dos compases: pregunta y respuesta
  let mejor = null, mp = -1e9;
  for (let k = 0; k < 160; k++) {
    const A = compasBajo(z, T, tipo, cb, true), B = compasBajo(z, T, tipo, cb, false), corte = z.uno([6, 8, 8, 10]);
    const seg = A.filter(x => x.s < corte).concat(B.filter(x => x.s >= corte)).map(x => Object.assign({}, x, { s: x.s + cb }));
    const N = acabarBajo(z, T, A.concat(seg), cb * 2), p = notaDe(T, N, cb * 2) + z() * .6;
    if (p > mp) { mp = p; mejor = N; }
  }
  return mejor;
}
function evolucionar(z, T, tipo, N, cb) {      // hijos con mutaciones; queda el mejor que aún se parece
  const g = gradosBajo(tipo); let mejor = N, mp = notaDe(T, N, cb * 2) - .4;
  for (let k = 0; k < 40; k++) {
    let H = N.filter(x => x.a !== 'x').map(x => Object.assign({}, x));
    for (let m = z.ent(1, 3); m > 0; m--) {
      const i = z.ent(1, H.length - 1), x = H[i]; if (!x || x.s % cb === 0) continue;
      const q = z();
      if (q < .4) { x.h = vecino(z, g, H[i - 1].h); x.fijo = 0; }
      else if (q < .6) { const s = x.s + z.uno([-1, 1]); if (s > 0 && s < cb * 2 && s !== cb && !H.some(y => y.s === s)) { x.s = s; x.fijo = 0; } }
      else if (q < .78) { H.splice(i, 1); }
      else { const s = z.ent(2, cb * 2 - 1); if (!H.some(y => y.s === s)) H.push({ s, h: vecino(z, g, x.h), v: z.entre(.65, .88), d: 1, a: 'n' }); }
    }
    H = acabarBajo(z, T, H, cb * 2); const f = parecido(N, H); if (f < .6 || f > .97) continue;
    const p = notaDe(T, H, cb * 2) + z() * .5; if (p > mp) { mp = p; mejor = H; }
  }
  return mejor;
}

/* ══ LA BATERÍA ════════════════════════════════════════════════════════════════ */
function bateria(z, T, bajoCompas, cb, e, seccion, k) {
  const E = [], at = bajoCompas.filter(x => x.a !== 'x' && x.v > .62).map(x => x.s), hit = (i, s, v, a) => E.push({ i: 'bat', k: i, s, v, a });
  const B = new Set(), C = new Map(), est = T.bat, quiebre = seccion === 'quiebre';
  if (est === 'paso') {              // las cuatro patas en el tambor de piso, el peso en el bombo, y una sola caja
    [1, .4, .66, .44, 0, .46, .7, .5].forEach((v, i) => { if (v && i * 2 < cb) hit('tomb', i * 2, v * (quiebre ? .95 : .8) * z.entre(.9, 1.06)); });
    [0, 6, 7, 10, 11, 14, 15].forEach(s => { if (s < cb && (s === 0 || at.includes(s) || z.si(.16))) hit('bombo', s, s ? z.entre(.72, .92) : 1); });
    hit('caja', 8, 1); hit('toma', 8, .5); if (e > .5) [5, 7, 11, 13].forEach(s => z.si(.34) && hit('caja', s, z.entre(.13, .26)));
    for (let s = 0; s < cb; s += quiebre ? 8 : e > .7 ? 2 : 4) hit(s === 4 && k % 2 && e > .5 ? 'hha' : seccion === 'solo' ? 'ride' : 'hh', s, s % 4 ? .34 : .62);
    return E;
  }
  B.add(0);
  if (est === 'espejo') for (let s = 0; s < cb; s += 4) B.add(s);
  else {
    at.forEach(s => { if (s && s % 8 !== 4 && z.si(s % 2 ? .4 : .62)) B.add(s); });
    if (est === 'nave' && z.si(.7)) B.add(8);
    if (est === 'tambor') [6, 8, 14].forEach(s => z.si(.6) && B.add(s));
    if (B.size < 3) B.add(z.uno([6, 7, 10]));
  }
  // la caja: 2 y 4; en algunos ritmos el segundo golpe se corre y todo se inclina
  const corr = (est === 'segunda' && k % 2) || (est === 'uno' && k % 4 === 3) || (est === 'lineal' && k % 2);
  C.set(4, .95); C.set(corr && cb === 16 ? (est === 'segunda' ? 13 : 14) : Math.min(12, cb - 2), .95);
  if (est === 'tambor') { C.clear(); C.set(4, .8); C.set(11, .55); C.set(12, .75); }
  if (cb === 14) { C.clear(); C.set(4, .95); C.set(10, .95); }
  const fan = { segunda: .6, uno: .5, lineal: .62, nave: .12, tambor: .4, espejo: .1 }[est] * (.6 + e * .5);
  [1, 3, 6, 7, 9, 11, 15].forEach(s => { if (s < cb && !B.has(s) && !C.has(s) && z.si(fan * (s === 7 || s === 9 ? 1.2 : .6))) C.set(s, z.entre(.14, .3)); });
  C.forEach((v, s) => { if (est !== 'espejo') B.delete(s); hit(v > .6 ? (e > .7 && est !== 'espejo' && z.si(.45) ? 'aro' : 'caja') : (est === 'tambor' && v > .4 ? 'canto' : 'caja'), s, v * (quiebre ? .9 : 1)); });
  B.forEach(s => { if (s < cb) hit('bombo', s, s === 0 ? 1 : z.entre(.68, .9)); });
  // el platillo
  const ab = { segunda: [6], uno: [z.uno([6, 14, 10])], lineal: [10], nave: [], tambor: [14], espejo: [2, 6, 10, 14] }[est];
  const ride = seccion === 'solo' && (est === 'lineal' || est === 'segunda' || est === 'uno');
  for (let s = 0; s < cb; s++) {
    if (ab.includes(s) && !quiebre && (est === 'espejo' || k % 2)) { hit(est === 'espejo' ? 'hhm' : 'hha', s, .6 + e * .15); continue; }
    if (ab.includes(s - 1) && est !== 'espejo' && k % 2 && s % 2) { hit('hhp', s, .5); continue; }
    if (est === 'lineal' && (B.has(s) || C.has(s)) && s % 4) continue;              // lineal: una sola mano a la vez
    if (s % 2 === 0) { if (ride) hit(s % 8 === 4 ? 'bell' : 'ride', s, s % 4 ? .45 : .62); else hit('hh', s, (s % 4 === 0 ? .74 : .56) * (.8 + e * .2)); }
    else if (e > .5 && !ride && z.si({ uno: .8, espejo: .85, tambor: .7, segunda: .35, lineal: .55, nave: .12 }[est])) hit('hh', s, z.entre(.22, .36));
  }
  return E;
}
function redoble(z, cb, desde, e) {     // el remate que devuelve al Uno
  const E = [], v = ['caja', 'caja', 'toma', 'tomb', 'bombo']; let fila = 0;
  for (let s = desde; s < cb; s++) if (z.si(.62 + e * .3)) { const j = Math.min(4, Math.floor((s - desde) / Math.max(1, cb - desde) * 4 + z() * 1.2)); E.push({ i: 'bat', k: v[j], s, v: lim(.45 + (s - desde) / (cb - desde) * .5 + z() * .1, 0, 1) }); fila++; }
  if (z.si(.4)) E.push({ i: 'bat', k: 'buzz', s: Math.max(desde - 1, 0), v: .5 });
  return E;
}

/* ══ LAS CUERDAS, LAS TECLAS ═══════════════════════════════════════════════════ */
function voces(ac, raizPc, centro, prev) {      // la inversión que menos mueve la mano
  let mejor = null, mp = 1e9; const base = ACORDES[ac].voces;
  for (let inv = 0; inv < base.length; inv++) for (let o = -2; o < 5; o++) {
    const v = base.map((x, i) => raizPc + x % 12 + 12 * o + 36 + (i < inv ? 12 : 0)).sort((a, b) => a - b);
    const m = v.reduce((a, b) => a + b, 0) / v.length; let p = Math.abs(m - centro) * 1.2 + (v[v.length - 1] - v[0]) * .35;
    if (prev) p += v.reduce((a, x, i) => a + Math.abs(x - (prev[i] === undefined ? x : prev[i])), 0) * .5;
    if (p < mp) { mp = p; mejor = v; }
  }
  return mejor;
}
const RASGUEOS = {
  uno:    [[6, 7, 10], [2, 6, 10, 14], [3, 6, 10, 11], [7, 10, 14], [2, 3, 10, 14]],
  pulgar: [[2, 6, 14], [6, 10, 11], [3, 7, 14]],
  nave:   [[4, 7, 10], [2, 6, 7, 14]],
  espejo: [[0, 3, 6, 7, 10, 12, 14], [2, 3, 6, 8, 10, 11, 14], [0, 2, 5, 6, 10, 13, 14]],
  paquidermo: [[8, 14], [6, 8], [3, 8, 11]],
  felino: [[3, 6, 9, 12], [2, 5, 10, 13], [3, 6, 11, 14]]
};
function rasgueo(z, T, bajo, cb) {              // la mano no para nunca: suena o rasca
  const at = new Set(bajo.filter(x => x.a !== 'x').map(x => x.s)); let mejor = null, mp = -9;
  (RASGUEOS[T.id] || RASGUEOS.uno).forEach(p => { const n = p.filter(s => s < cb && !at.has(s)).length - p.filter(s => at.has(s)).length * .7 + z() * 1.6; if (n > mp) { mp = n; mejor = p; } });
  return mejor.filter(s => s < cb);
}
function ostinato(z, esc, cb, dens, notas) {    // la segunda guitarra: una burbuja de pocas notas
  const N = [], gr = z.uno(notas); let i = z.ent(0, 2);
  for (let s = 0; s < cb; s++) if (z.si(s % 4 === 0 ? dens * .7 : s % 2 ? dens * .8 : dens)) { N.push({ s, g: gr[i % gr.length], v: z.entre(.6, .9) }); i += z.uno([0, 1, 1, 2]); }
  if (N.length < 4) return ostinato(z, esc, cb, dens + .1, notas);
  return N;
}

/* ══ LOS BRONCES ═══════════════════════════════════════════════════════════════ */
const GOLPES = [
  [[0, 1.2, 'c'], [3, .6, 'c']], [[6, .6, 'c'], [7, .6, 'c'], [10, 1.6, 'f']], [[14, .6, 'c'], [15, .6, 'c']],
  [[2, .6, 'c'], [3, .6, 'c'], [6, .6, 'c'], [10, 2.6, 'f']], [[10, .6, 'c'], [11, .6, 'c'], [14, 1.4, 'c']], [[0, 6, 'l']],
  [[4, .6, 'c'], [6, .6, 'c'], [7, 1.5, 'd']], [[3, .6, 'c'], [6, .6, 'c'], [9, .6, 'c'], [12, 2.5, 'f']]
];
function riffBronces(z, bajo, cb) {
  const at = new Set(bajo.filter(x => x.a !== 'x').map(x => x.s)); const el = [];
  for (let b = 0; b < 4; b++) {
    if (b === 0 || z.si(.6)) {
      let m = null, mp = -9; for (let k = 0; k < 4; k++) { const g = z.uno(GOLPES), n = g.filter(x => !at.has(x[0] + (b % 2) * cb)).length + z() * 2; if (n > mp) { mp = n; m = g; } }
      let c = z.uno([0, 0, 1, 2]); m.forEach(([s, d, a]) => { if (s < cb) el.push({ b, s, d, a, c }); c = lim(c + z.uno([0, 0, 1, -1]), 0, 3); });
    }
  }
  return el;
}

/* ══ EL SOLO ═══════════════════════════════════════════════════════════════════
   Frases de dos compases con respiración. Un motivo que vuelve cambiado; notas del acorde en los
   tiempos fuertes; bendings hacia la tercera, la quinta y la raíz; el punto más alto, a los 3/4.   */
const REG = { solo: [57, 86], alto: [56, 80], ten: [50, 76], rhodes: [58, 84], organo: [58, 86], clav: [52, 76], silbo: [64, 92], tbn: [41, 65] };
function Solista(z, quien, cb) {
  const [lo, hi] = REG[quien]; let mot = null, pos = 0;
  const motivo = () => { const m = []; let s = z.uno([0, 1, 2, 2, 3]); const n = z.ent(3, 6); for (let i = 0; i < n; i++) { m.push({ s, g: i ? z.uno([-2, -1, -1, 1, 1, 2, 3]) : 0 }); s += z.uno([1, 1, 2, 2, 3]); } return m; };
  return function frase(ac, raizPc, avance, e) {
    const arco = Math.sin(Math.min(1, avance / .75) * Math.PI / 2) * (avance > .75 ? 1 - (avance - .75) * 2 : 1);
    const men = ac[0] === 'm' && ac !== 'maj9', col = z.si(.6 - arco * .2) ? (men ? [0, 3, 5, 7, 10] : BLUES) : ACORDES[ac].esc;
    const T = []; for (let m = lo; m <= hi; m++) if (col.includes(((m - raizPc) % 12 + 12) % 12)) T.push(m);
    const cent = lo + (hi - lo) * (.28 + arco * .5), cerca = m => T.reduce((b, x, i) => Math.abs(x - m) < Math.abs(T[b] - m) ? i : b, 0);
    if (!mot || z.si(.3)) mot = motivo();
    else { const q = z(); if (q < .3) mot = mot.map(x => ({ s: x.s + 1, g: x.g })); else if (q < .5) mot = mot.map(x => ({ s: x.s, g: -x.g })); else if (q < .75) mot = mot.concat(motivo().slice(0, 2).map((x, i) => ({ s: mot[mot.length - 1].s + 1 + i, g: x.g }))).slice(-7); }
    const base = mot[0].s > 3 ? mot[0].s - 2 : 0, N = []; let i = cerca(cent + z.entre(-4, 4));
    const total = cb * 2, rep = arco > .6 && z.si(.6) ? 3 : arco > .3 ? 2 : 1;
    let off = 0;
    for (let r = 0; r < rep; r++) {
      mot.forEach(x => { const s = x.s - base + off; if (s >= total - 5) return; i = lim(i + x.g, 0, T.length - 1); N.push({ s, m: T[i], v: z.entre(.66, .85) + (s % 4 === 0 ? .1 : 0) }); });
      off += Math.max(8, Math.ceil((mot[mot.length - 1].s + 2) / 4) * 4); i = lim(i + z.uno([-1, 1, 2]), 0, T.length - 1);
    }
    if (arco > .7 && z.si(.5)) {                    // corrida en semicorcheas hacia arriba
      const ini = Math.max(0, total - 14); let j = lim(i - 4, 0, T.length - 1); for (let s = ini; s < ini + 8; s++) { N.push({ s, m: T[lim(j, 0, T.length - 1)], v: .7 }); j += z.uno([1, 1, 1, -1]); } i = j;
    }
    // la nota de llegada: del acorde, larga, con vibrato
    const fuerte = [0, men ? 3 : 4, 7, 10].map(x => (x + raizPc) % 12); let f = lim(i, 0, T.length - 1), m = T[f];
    for (let d = 0; d < 5; d++) { if (fuerte.includes((T[f] + d) % 12)) { m = T[f] + d; break; } if (fuerte.includes((T[f] - d + 120) % 12)) { m = T[f] - d; break; } }
    const ult = N.length ? Math.max(...N.map(x => x.s)) : 0; N.push({ s: Math.min(total - 4, ult + z.uno([1, 2, 2])), m, v: .92, fin: 1 });
    const U = {}; N.forEach(x => U[x.s] = x); const L = Object.values(U).sort((a, b) => a.s - b.s);
    L.forEach((x, k) => {
      const sig = k + 1 < L.length ? L[k + 1].s : total; x.d = x.fin ? Math.min(6, total - x.s) * .8 : Math.min(sig - x.s, 3) * z.uno([.55, .9, .95]);
      const pc = ((x.m - raizPc) % 12 + 12) % 12;                                    // el lamento: de la azul a la verdadera
      if (x.d > 1.2 && z.si(.55)) x.b = pc === 4 || pc === 7 ? -1 : pc === 0 || pc === 5 || pc === 10 ? -2 : 0;
      if (x.fin || x.d > 2.2) x.vib = 1;
    });
    return L;
  };
}

/* ══ LA PERCUSIÓN ══════════════════════════════════════════════════════════════ */
function percusion(z, T, cap, cb, k, e) {
  const E = [], h = (kk, s, v) => { if (s < cb) E.push({ i: 'perc', k: kk, s, v }); };
  if (cap.conga) { [[0, 'conga_p', .4], [2, 'conga_m', .55], [4, 'conga_p', .35], [6, 'conga_m', .8], [7, 'conga_p', .3], [8, 'conga_p', .4], [10, 'conga_m', .5], [11, 'conga_p', .3], [12, 'conga_a', .8], [14, 'conga_a', .85]].forEach(([s, n, v]) => z.si(.93) && h(n, s, v * z.entre(.85, 1.05)));
    if (k % 2) { h('tumba', 3, .7); h('tumba', 6, .75); } if (e > .7 && k % 4 === 3) [[9, 'bongo_a'], [10, 'bongo_a'], [11, 'bongo_b'], [13, 'bongo_a'], [15, 'bongo_b']].forEach(([s, n]) => h(n, s, .6)); }
  if (cap.shaker) for (let s = 0; s < cb; s++) h(s % 2 ? 'shaker_u' : 'shaker_d', s, s % 4 === 0 ? .62 : s % 2 ? .3 : .42);
  if (cap.cabasa) for (let s = 0; s < cb; s += 2) h('cabasa', s, s % 4 === 2 ? .55 : .3);
  if (cap.pandero) (T.id === 'espejo' ? [0, 2, 4, 6, 8, 10, 12, 14] : [4, 12]).forEach(s => h('pandero', s, s % 8 === 4 ? .7 : .35));
  if (cap.cencerro) (T.id === 'raiz' ? [0, 3, 6, 8, 11, 14] : [0, 4, 8, 12]).forEach(s => h('cencerro', s, s ? .5 : .65));
  if (cap.claves) (k % 2 ? [4, 8] : [0, 6, 12]).forEach(s => h('claves', s, .55));        // son 3-2, estirada en dos compases
  if (cap.palmas && e > .55) [4, 12].filter(s => !T.grave || s === 4).forEach(s => h('palmas', T.grave ? 8 : s, .75));
  if (cap.triangulo && k % 2 === 0) h('triangulo', 0, .4);
  return E;
}

/* ══ EL VIAJE ══════════════════════════════════════════════════════════════════ */
function Compositor(semilla, op) {
  op = op || {}; const z = Azar(semilla || (Date.now() & 0x7fffffff));
  let ti = op.ritmo !== undefined ? (IDX[op.ritmo] || 0) : 1, pedida = null, sec = 0, k = 0, total = 0, T, est, bpm = 0, tono = 4, visit = [];
  const mundo = { energia: .5, tempo: 1, swing: 0, carne: 1, quedar: false, banda: {}, secuencia: null };      // banda: quién toca por decisión de quien escucha (1 sí, 0 no) · swing −1 a 1 · carne: cuántas notas (.4 a 1.7) · quedar: no cambiar de ritmo
  let carne = 1;
  const viste = () => { const B = RITMOS[ti], c = carne = mundo.carne; T = Object.assign({}, B, { bajo: mundo.banda.voz || B.bajo, den: lim(B.den * c, 2.5, 12), sin: Math.max(2.5, B.sin * (.55 + .45 * c)), fant: lim(B.fant * c * c, 0, .8) }); };

  function abrir(i) {                    // llegar a un ritmo: tono, tempo, riff, quién toca
    ti = i; viste(); visit.push(i); if (visit.length > 5) visit.shift(); sec = 0; k = 0;
    tono = z.uno(T.tonos); const tipo = z.uno(T.tipos), cap = {};
    for (const n in T.cap) if (z.si(T.cap[n])) cap[n] = 1;
    const meta = z.entre(T.bpm[0], T.bpm[1]);
    est = { tipo, cap, meta, riff: riff(z, T, tipo, 16), riffP: null, g1: null, g2: null, g3: null, cl: null, br: null, solista: null, quien: z.uno(T.solos), v1: null, vR: null, gen: 0 };
    if (!bpm) bpm = meta;
    est.g1 = rasgueo(z, T, est.riff, 16);
    const men = tipo[0] === 'm' && tipo !== 'maj9', pen = men ? [[0, 3, 5, 7], [7, 10, 12, 15], [10, 12, 15, 12]] : [[0, 3, 4, 7], [7, 10, 12, 9], [10, 12, 10, 7]];
    est.g2 = ostinato(z, null, T.cruces ? 10 : 16, .42, pen); est.g3 = ostinato(z, null, T.id === 'tambor' ? 12 : 16, .4, pen);
    est.cl = ostinato(z, null, T.cruces ? 14 : 16, .5, [[0, 10, 12, 3], [7, 10, 12, 15], [0, 7, 10, 12]]);
    est.br = riffBronces(z, est.riff, 16); est.un = z.si(T.grave ? .65 : .45) ? 1 : 0;      // a veces toda la fila toca la misma línea en octavas
  }
  abrir(ti);

  function acorde() {
    const F = FORMA[sec], S = mundo.secuencia; if (S && S.length) return { r: (((tono + S[total % S.length]) % 12) + 12) % 12, t: est.tipo };      // la secuencia que eligió quien escucha
    if (T.vuelta) { const q = T.vuelta[Math.floor(k / (F.id === 'puente' ? 1 : 1)) % T.vuelta.length]; return { r: (tono + q[1]) % 12, t: q[0] }; }
    if (F.id === 'puente') return { r: (tono + (T.id === 'felino' ? 6 : 5)) % 12, t: T.puente };           // «al puente»: una cuarta arriba (o el tritono)
    if (T.id === 'caza' && k % 4 === 3) return { r: (tono + 5) % 12, t: '13' };
    if (F.id === 'coro' && k % 8 === 7 && z.si(.5)) return { r: (tono + 7) % 12, t: '7#9' };
    return { r: tono, t: est.tipo };
  }

  const callan = x => { const b = mundo.banda, q = x.i === 'barrito' ? 'bronces' : x.i; return b[q] !== 0; };
  function compas() {
    const cap = Object.assign({}, est.cap); for (const q of CUERDA) if (mundo.banda[q] !== undefined) cap[q] = mundo.banda[q]; T.bajo = mundo.banda.voz || RITMOS[ti].bajo;
    const F = FORMA[sec], ult = k === F.n - 1, Ev = [], e = lim(F.e * (.75 + mundo.energia * .5) * (.55 + .45 * mundo.carne), .15, 1);
    if (carne !== mundo.carne && k % 2 === 0) { viste(); for (let i = 0; i < 4; i++) est.riff = evolucionar(z, T, est.tipo, est.riff, 16); if (est.riffP) est.riffP = evolucionar(z, T, T.puente, est.riffP, 16); est.gen++; }
    if (F.id === 'freno') bpm += (est.meta - bpm) * .5; else bpm += (est.meta - bpm) * .34;
    const cb = T.cruces && F.id === 'vamp' && k % 4 === 3 ? 14 : 16;       // el ritmo felino a veces salta un compás de 7
    const A = acorde(), base = A.r + 24 + (A.r < 4 ? 12 : 0);              // el bajo vive entre Mi1 y Re#2 de raíz
    const alt = (h, lo) => { let m = base + h; while (m < lo) m += 12; return m; };

    /* bajo */
    if (F.id === 'puente' && k === 0) est.riffP = evolucionar(z, T, T.puente, est.riff, 16);
    if (k && k % 8 === 0 || (k === 0 && sec > 1 && F.id !== 'puente' && F.id !== 'freno')) { est.riff = evolucionar(z, T, est.tipo, est.riff, 16); est.gen++; }
    const R = F.id === 'puente' ? est.riffP : est.riff, off = (k % 2) * 16;
    let bajo = R.filter(x => x.s >= off && x.s < off + cb).map(x => Object.assign({}, x, { s: x.s - off }));
    const freno = F.id === 'freno', calla = F.id === 'quiebre' && T.id !== 'caza' && k < 1;
    if (freno && k === 1) bajo = [];
    const menor = A.t[0] === 'm' && A.t !== 'maj9';
    if (!calla) bajo.forEach(x => {
      let h = x.h; const pc = (h % 12 + 12) % 12;                          // el riff se acomoda al acorde del momento
      if (menor && pc === 4) h--; if (!menor && A.t !== '7#9' && pc === 3 && x.d > 1) h++; if (A.t === 'maj9' && pc === 10) h++;
      const n = { i: 'bajo', voz: T.bajo, s: x.s, m: alt(h, 28), v: x.v * (F.id === 'intro' ? .92 : 1), d: x.d, a: x.a };
      if (x.a === 'n' && x.d > 1.5 && x.s && z.si(.12)) n.b = z.uno([-2, -1]);      // entra deslizando
      Ev.push(n);
    });
    if (F.id === 'coro' && ult && z.si(.6)) { [0, 1, 2, 3].forEach(i => Ev.push({ i: 'bajo', voz: T.bajo, s: cb - 4 + i, m: alt([12, 10, 7, 10][i], 28), v: .8, d: .8, a: T.bajo === 'slap' ? 'pop' : 'n', re: 1 })); }

    /* batería: en la intro entra de a poco; en el quiebre se queda casi sola */
    const lat = bajo.length ? bajo : R.filter(x => x.s < 16);
    let bt = bateria(z, T, lat, cb, e, F.id, k);
    if (F.id === 'intro') bt = bt.filter(x => k >= 2 || (k === 1 ? x.k !== 'caja' || x.v > .6 : x.k === 'hh' || x.k === 'bombo' && x.s === 0));
    if (freno && k === 1) bt = [];
    if (ult && F.id !== 'freno' && F.id !== 'intro') { const d = z.uno([8, 10, 12, 12]); bt = bt.filter(x => x.s < d || x.k === 'hh' && 0).concat(redoble(z, cb, d, e)); }
    if (k === 0 && sec > 0 && F.id !== 'quiebre') bt.push({ i: 'bat', k: 'crash', s: 0, v: .55 + e * .3 });
    Ev.push(...bt);
    if (!(freno && k === 1)) Ev.push(...percusion(z, T, F.id === 'intro' && k < 2 ? (cap.shaker ? { shaker: 1 } : {}) : cap, cb, k, F.id === 'quiebre' ? .9 : e));

    const banda = !freno && F.id !== 'quiebre' && !(F.id === 'intro' && k < 2);
    /* guitarra que rasca */
    if (cap.g1 && banda) {
      const v = est.v1 = voces(A.t, A.r, 64, est.v1), son = new Set(est.g1);
      for (let s = 0; s < cb; s++) {
        if (son.has(s)) Ev.push({ i: 'g1', s, ms: v, v: z.entre(.72, .95), d: z.uno([.42, .5, .8]), a: 'c', up: s % 2, b: z.si(.14) ? -1 : 0 });
        else if (z.si((T.id === 'espejo' ? .8 : .55) * (.5 + e * .6))) Ev.push({ i: 'g1', s, v: z.entre(.25, .5) * (s % 2 ? .8 : 1), a: 'x', up: s % 2 });
      }
    }
    /* la burbuja */
    const linea = (nom, P, len, oct, a) => { for (let s = 0; s < cb; s++) { const q = (total16 + s) % len, x = P.find(y => y.s === q); if (x) { let m = A.r + oct + x.g; if (menor && x.g % 12 === 4) m--; Ev.push({ i: nom, s, m, v: x.v, d: .5, a }); } } };
    if (cap.g2 && (banda || T.id === 'tambor' && !freno)) linea('g2', est.g2, T.cruces ? 10 : 16, 48, 'c');
    if (cap.g3 && banda) linea('g3', est.g3, T.id === 'tambor' ? 12 : 16, 60, 'c');
    /* clavinete */
    if (cap.clav && !freno && (banda || F.id === 'quiebre') && !(F.id === 'solo' && est.quien === 'clav')) for (let s = 0; s < cb; s++) {
      const x = est.cl.find(y => y.s === (total16 + s) % (T.cruces ? 14 : 16));
      if (x) { let g = x.g; if (!menor && g % 12 === 3 && z.si(.4)) g++; Ev.push({ i: 'clav', s, m: A.r + 48 + g, v: x.v, d: .6 }); if (z.si(.3)) Ev.push({ i: 'clav', s, m: A.r + 48 + g + (g % 12 === 10 ? 5 : 7), v: x.v * .8, d: .5 }); }
      else if (z.si(.3)) Ev.push({ i: 'clav', s, m: A.r + 48, v: .22, d: .2 });
    }
    /* rhodes y órgano */
    if (cap.rhodes && banda && !(F.id === 'solo' && est.quien === 'rhodes' && k % 4 < 2)) {
      const v = est.vR = voces(A.t, A.r, 62, est.vR), p = z.uno([[0, 7], [3, 10], [2, 7, 14], [6], [0, 6, 11]]);
      p.forEach((s, i) => s < cb && Ev.push({ i: 'rhodes', s, ms: v, v: z.entre(.5, .75), d: i === p.length - 1 ? 4 : z.uno([.7, 1.5]) }));
    }
    if (cap.organo && banda && !(F.id === 'solo' && est.quien === 'organo')) {
      const v = voces(A.t, A.r, 67, null);
      if (F.id === 'coro' || F.id === 'puente' || F.id === 'vamp') { if (k % 2 === 0) Ev.push({ i: 'organo', s: 0, ms: v, v: .4 + e * .15, d: cb * 1.9, sube: k % 4 === 2 }); }
      else z.uno([[2, 6, 10], [6, 14], [3, 6]]).forEach(s => Ev.push({ i: 'organo', s, ms: v, v: .55, d: .6 }));
    }
    /* bronces: contestan */
    if (cap.bronces && !freno && (F.id === 'coro' || F.id === 'vamp' || F.id === 'puente' || (F.id === 'verso' && sec > 2 && k % 4 === 3) || (F.id === 'solo' && k > 7 && k % 4 === 3))) {
      const v = voces(A.t, A.r, T.grave ? 55 : 66, null), arr = [v[v.length - 1], v[v.length - 2], v[0] - 12 < 46 ? v[0] : v[0] - 12];
      est.br.filter(x => x.b === k % 4 && x.s < cb).forEach(x => { const sub = [0, 2, 3, 5][x.c]; Ev.push({ i: 'bronces', un: est.un, grave: T.grave, s: x.s, ms: arr.map(m => { let q = m + sub; const pc = ((q - A.r) % 12 + 12) % 12; if (!ACORDES[A.t].esc.includes(pc)) q--; return q; }), v: .7 + e * .3, d: x.d, a: x.a }); });
      if (ult && F.id !== 'solo') Ev.push({ i: 'bronces', s: cb - 6, ms: arr, v: .8, d: 5.4, a: 'l' });
    }
    if (T.grave && !freno && (F.id === 'quiebre' ? k % 2 === 1 : k === F.n - 1 || F.id === 'vamp' && k % 4 === 1)) Ev.push({ i: 'barrito', s: z.uno([2, 10]), v: .55 + e * .35, d: z.entre(4, 6), m: A.r + 60 });
    /* solo */
    if (F.id === 'solo') {
      if (!est.solista || k === 8 && z.si(.6)) { if (k === 8) est.quien = z.uno(T.solos); est.solista = Solista(z, est.quien, 16); }
      if (k % 2 === 0) est.frase = est.solista(A.t, A.r, k / F.n, e);
      est.frase.filter(x => x.s >= off && x.s < off + 16).forEach(x => Ev.push({ i: 'solo', voz: est.quien, s: x.s - off, m: x.m, v: x.v, d: x.d, b: x.b || 0, vib: x.vib || 0 }));
    } else est.solista = null;
    /* el freno: toda la banda pega junta y calla. Después de ese silencio el Uno pesa el doble */
    if (freno) {
      if (k === 0) { const v = voces(A.t, A.r, 64, null); [0, 3, 6, 10].forEach((s, i) => { Ev.push({ i: 'g1', s, ms: v, v: .95, d: i === 3 ? 2 : .5, a: 'c' }); if (cap.bronces || i === 3) Ev.push({ i: 'bronces', s, ms: [v[2] || v[1], v[1], v[0]], v: 1, d: i === 3 ? 3 : .6, a: i === 3 ? 'f' : 'c' }); }); }
      else { Ev.push({ i: 'bat', k: 'caja', s: 0, v: .3 }); Ev.push(...redoble(z, cb, 6, 1)); if (z.si(.5)) Ev.push({ i: 'perc', k: z.uno(['vibraslap', 'silbato', 'arbol']), s: 0, v: .6 }); [-5, -2, -1].forEach((h, i) => Ev.push({ i: 'bajo', voz: T.bajo, s: cb - 3 + i, m: alt(h, 28), v: .85, d: .9, a: T.bajo === 'slap' ? 'pulgar' : 'n' })); }
    }

    const out = { n: total, pasos: cb, bpm: bpm * mundo.tempo, sw: lim(T.sw + mundo.swing * (mundo.swing > 0 ? .69 - T.sw : T.sw - .5), .5, .69), ritmo: T.id, ti, seccion: F.id, k, de: F.n, energia: e, acorde: A, gen: est.gen, solista: F.id === 'solo' ? est.quien : '', ev: uno(Ev.filter(callan), cb) };
    total++; total16 += cb; k++;
    if (k >= F.n) { k = 0; sec++; if (sec >= FORMA.length) { if (mundo.quedar && pedida === null) { sec = 1; est.solista = null; est.quien = z.uno(T.solos); return out; } let sg = pedida; pedida = null; if (sg === null) { const l = RITMOS.map((_, i) => i).filter(i => !visit.includes(i)); sg = z.uno(l); } abrir(sg); } else if (pedida !== null && sec < FORMA.length - 1) { sec = FORMA.length - 1; } }
    else if (pedida !== null && sec < FORMA.length - 1 && k % 2 === 0) { sec = FORMA.length - 1; k = 0; }
    return out;
  }
  let total16 = 0;
  function uno(Ev, cb) {                 // el bajo es una sola voz; el resto, sin notas repetidas en el mismo lugar
    const b = {}, o = [], vis = new Set();
    Ev.forEach(x => { if (x.s >= cb || x.s < 0) return; if (x.i === 'bajo') { if (!b[x.s] || x.re || b[x.s].a === 'x') b[x.s] = x; } else { const c = x.i + (x.k || '') + (x.m || '') + '@' + x.s + (x.a || ''); if (!vis.has(c)) { vis.add(c); o.push(x); } } });
    const B = Object.values(b).sort((p, q) => p.s - q.s); B.forEach((x, i) => { if (i + 1 < B.length) x.d = Math.min(x.d, B[i + 1].s - x.s); });
    return B.concat(o);
  }
  const CUERDA = ['g1', 'g2', 'g3', 'clav', 'rhodes', 'organo', 'bronces'], FIJOS = ['bajo', 'bat', 'perc', 'solo'];
  const toca = () => { const o = { voz: mundo.banda.voz || RITMOS[ti].bajo }; FIJOS.forEach(q => o[q] = mundo.banda[q] !== 0); CUERDA.forEach(q => o[q] = !!(mundo.banda[q] !== undefined ? mundo.banda[q] : est.cap[q])); return o; };      // quién está tocando ahora
  return { compas, mundo, toca, ir: id => { const i = typeof id === 'number' ? id : IDX[id]; if (i !== undefined && RITMOS[i]) pedida = i; }, estado: () => ({ T, sec, k, tono, bpm, est }), ritmos: RITMOS };
}

const API = { Compositor, SECUENCIAS, RITMOS, FORMA, sincopa, notaDe, Azar, ACORDES };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.FunkCompositor = API;
})(typeof window !== 'undefined' ? window : globalThis);
