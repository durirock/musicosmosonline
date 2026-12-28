/* ============================================================================
   TALLER FUNK · la pieza
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   Una pieza tiene las pistas que elija quien la escribe, cuatro partes (A, B, C, D) de 1 a 8 compases
   y una secuencia: el orden en que se recorren esas partes y sobre qué acorde se para cada una.
   Este archivo no dibuja ni suena: guarda la pieza, la traduce a los golpes que toca nucleo.js,
   coloca notas en el mástil, arma la escritura musical y exporta MIDI. Lo usa taller.js.

     nota de ritmo      { s, k, v }                    s = semicorchea desde el comienzo
     nota de cuerda     { s, d, c, t, v, a }           c = cuerda (0 la más grave), t = traste
     nota de altura     { s, d, m, v, a }              m = nota MIDI
     o (en cualquiera)  corrimiento exacto, si se grabó sin imán (−.5 a .5 semicorcheas)
   ========================================================================== */
(function (raiz) {
'use strict';
const lim = (x, a, b) => x < a ? a : x > b ? b : x, mod = (a, n) => ((a % n) + n) % n;
const BAJO4 = [28, 33, 38, 43], GUIT6 = [40, 45, 50, 55, 59, 64];

/* qué se puede elegir. tipo: ritmo | cuerda | altura · clave: sol, fa o doble (piano) */
const INST = {
  bat:       { n: 'Batería · Drums', fam: 'golpe', tipo: 'ritmo', g: 'bat' },
  perc:      { n: 'Percusión · Percussion', fam: 'golpe', tipo: 'ritmo', g: 'perc' },
  bajo:      { n: 'Bajo · Bass', fam: 'bajo', tipo: 'cuerda', afin: BAJO4, trastes: 17, g: 'bajo', art: ['n', 'x', 'desliza'] },
  slap:      { n: 'Bajo de pulgar · Slap bass', fam: 'bajo', tipo: 'cuerda', afin: BAJO4, trastes: 17, g: 'bajo', art: ['n', 'pop', 'x', 'desliza'] },
  nave:      { n: 'Bajo de la nave · Synth bass', fam: 'bajo', tipo: 'cuerda', afin: BAJO4, trastes: 17, g: 'nave', art: ['n'] },
  rasca:     { n: 'Guitarra que rasca · Rhythm guitar', fam: 'guit', tipo: 'cuerda', afin: GUIT6, trastes: 19, g: 'guit', art: ['n', 'x', 'desliza'] },
  wah:       { n: 'Guitarra con wah · Wah guitar', fam: 'guit', tipo: 'cuerda', afin: GUIT6, trastes: 19, g: 'wah', art: ['n', 'x', 'desliza'] },
  limpia:    { n: 'Guitarra limpia · Clean guitar', fam: 'guit', tipo: 'cuerda', afin: GUIT6, trastes: 19, g: 'guit', art: ['n', 'x', 'desliza'] },
  solista:   { n: 'Guitarra solista · Lead guitar', fam: 'guit', tipo: 'cuerda', afin: GUIT6, trastes: 21, g: 'solo', art: ['n', 'desliza', 'vibra'] },
  clav:      { n: 'Clavinete · Clavinet', fam: 'teclas', tipo: 'altura', clave: 'doble', lo: 36, hi: 84, g: 'teclas', art: [] },
  rhodes:    { n: 'Piano eléctrico · Electric piano', fam: 'teclas', tipo: 'altura', clave: 'doble', lo: 36, hi: 88, g: 'teclas', art: [] },
  organo:    { n: 'Órgano · Organ', fam: 'teclas', tipo: 'altura', clave: 'doble', lo: 36, hi: 88, g: 'organo', art: [] },
  fila:      { n: 'Fila de bronces · Horn section', fam: 'aire', tipo: 'altura', clave: 'sol', lo: 53, hi: 84, g: 'aire', art: ['n', 'cae', 'crece', 'sube'] },
  trompeta:  { n: 'Trompeta · Trumpet', fam: 'aire', tipo: 'altura', clave: 'sol', lo: 53, hi: 84, g: 'aire', art: [] },
  alto:      { n: 'Saxo alto · Alto sax', fam: 'aire', tipo: 'altura', clave: 'sol', lo: 50, hi: 80, g: 'saxo', art: ['n', 'vibra'] },
  tenor:     { n: 'Saxo tenor · Tenor sax', fam: 'aire', tipo: 'altura', clave: 'sol', lo: 46, hi: 76, g: 'saxo', art: [] },
  trombon:   { n: 'Trombón · Trombone', fam: 'aire', tipo: 'altura', clave: 'fa', lo: 40, hi: 67, g: 'aire', art: [] },
  tuba:      { n: 'Tuba', fam: 'aire', tipo: 'altura', clave: 'fa', lo: 28, hi: 55, g: 'aire', art: [] },
  silbo:     { n: 'Silbo de la nave · Synth whistle', fam: 'aire', tipo: 'altura', clave: 'sol', lo: 60, hi: 96, g: 'silbo', art: ['n', 'vibra'] }
};
/* las piezas de la batería y la percusión: [golpe, nombre, tecla MIDI] */
const FILAS = {
  bat: [['crash', 'Plato · Crash', 49], ['ride', 'Ride', 51], ['bell', 'Campana · Bell', 53], ['hha', 'Hi-hat abierto · Open', 46], ['hh', 'Hi-hat', 42], ['toma', 'Tom', 48], ['tomb', 'Tom de piso · Floor', 41], ['canto', 'Canto · Rim', 37], ['caja', 'Caja · Snare', 38], ['bombo', 'Bombo · Kick', 36]],
  perc: [['palmas', 'Palmas · Claps', 39], ['pandero', 'Pandero · Tambourine', 54], ['shaker_d', 'Shaker', 70], ['cabasa', 'Cabasa', 69], ['cencerro', 'Cencerro · Cowbell', 56], ['claves', 'Claves', 75], ['agogo_a', 'Agogó', 67], ['triangulo', 'Triángulo · Triangle', 81], ['bongo_a', 'Bongó agudo · High bongo', 60], ['bongo_b', 'Bongó grave · Low bongo', 61], ['conga_a', 'Conga abierta · Open', 63], ['conga_m', 'Conga seca · Mute', 62], ['conga_p', 'Conga palma · Palm', 64], ['tumba', 'Tumbadora · Low conga', 65]]
};
const IGUAL = { hhm: 'hha', hhp: 'hh', aro: 'caja', buzz: 'caja', shaker_u: 'shaker_d' };       // golpes del compositor que aquí comparten fila

/* ── el mástil ─────────────────────────────────────────────────────────────── */
const altura = (P, n) => n.m !== undefined ? n.m : INST[P.i].afin[n.c] + n.t;
/* dónde pisar un grupo de notas: cuerdas distintas, mano recogida, cerca de donde estaba */
function pisar(inst, ms, mano) {
  const I = INST[inst], A = I.afin, res = []; ms = [...new Set(ms.map(m => { while (m < A[0]) m += 12; while (m > A[A.length - 1] + I.trastes) m -= 12; return m; }))].sort((a, b) => b - a).slice(0, A.length);
  let mejor = null, mp = 1e9;
  (function ve(i, tope, act) {
    if (i === ms.length) { const f = act.filter(x => x.t).map(x => x.t), lo = f.length ? Math.min(...f) : 0, hi = f.length ? Math.max(...f) : 0; const p = Math.max(0, hi - lo - 3) * 6 + (hi - lo) * .4 + (f.length ? Math.abs((lo + hi) / 2 - (mano || 5)) * .5 : .6) + (ms.length - act.length) * 11; if (p < mp) { mp = p; mejor = act.slice(); } return; }
    for (let c = tope; c >= 0; c--) { const t = ms[i] - A[c]; if (t >= 0 && t <= I.trastes) { act.push({ c, t }); ve(i + 1, c - 1, act); act.pop(); } }
    ve(i + 1, tope, act);
  })(0, A.length - 1, []);
  return mejor || res;
}

/* ── crear ─────────────────────────────────────────────────────────────────── */
let serie = 0; const clave = () => Date.now().toString(36) + (serie++).toString(36);
const PARTES = 'ABCD', pista = i => ({ i, vol: 1, on: true, q: [[], [], [], []] });
const vacia = (pistas, bpm) => ({ v: 1, id: clave(), nombre: '', bpm: bpm || 92, sw: .56, c: 2, fif: 1, ton: 4, ritmo: 'uno', sec: [[0, 0]], sigue: false, p: (pistas || ['bat', 'bajo', 'rasca', 'rhodes']).map(pista) });
/* un borrador con el sabor de uno de los nueve ritmos: lo escribe el compositor y desde ahí se cambia todo */
function desdeRitmo(FC, id, semilla) {
  const K = FC.Compositor(semilla, { ritmo: id }); K.mundo.quedar = true; let A = null; for (let i = 0; i < 40; i++) { const c = K.compas(); if (c.seccion === 'coro' && c.k === 2) { A = [c, K.compas()]; break; } }
  return deCompases(A, K);
}
function deCompases(A, K) {
  const Z = vacia([], Math.round(A[0].bpm)), P = {}; Z.sw = A[0].sw; Z.ritmo = A[0].ritmo; Z.ton = A[0].acorde.r; const ac = A[0].acorde, menor = ac.t[0] === 'm' && ac.t !== 'maj9'; Z.fif = armadura(ac.r, menor ? 'dor' : ac.t === 'maj9' ? 'ion' : 'mix');
  const de = i => P[i] || (P[i] = pista(i)), BA = { dedo: 'bajo', slap: 'slap', moog: 'nave', tuba: 'tuba' }, G = { g1: 'rasca', g2: 'wah', g3: 'limpia' }; let mano = {};
  const cuerda = (i, s, ms, x) => { const w = pisar(i, ms, mano[i]); const f = w.filter(q => q.t).map(q => q.t); if (f.length) mano[i] = lim((Math.min(...f) + Math.max(...f)) / 2, 2, 12); w.forEach(q => de(i).q[0].push(Object.assign({ s, d: x.d, c: q.c, t: q.t, v: x.v }, x.a && INST[i].art.includes(x.a) ? { a: x.a } : {}))); };
  A.forEach((c, b) => c.ev.slice().sort((a, z) => a.s - z.s).forEach(e => { const s = b * 16 + e.s, d = Math.max(1, Math.round(e.d || 1)), v = Math.round(lim(e.v, .2, 1) * 100) / 100;
    if (e.s > 15) return;
    if (e.i === 'bat' || e.i === 'perc') { const k = IGUAL[e.k] || e.k, L = de(e.i).q[0]; if (!FILAS[e.i].some(f => f[0] === k)) return; const y = L.find(n => n.s === s && n.k === k); if (y) y.v = Math.max(y.v, v); else L.push({ s, k, v }); }
    else if (e.i === 'bajo') { const i = BA[e.voz] || 'bajo'; if (i === 'tuba') { if (e.m) de(i).q[0].push({ s, d, m: e.m, v }); } else if (e.a === 'x') { if (i !== 'nave') { const u = de(i).q[0][de(i).q[0].length - 1]; de(i).q[0].push({ s, d: 1, c: u ? u.c : 0, t: u ? u.t : 0, v, a: 'x' }); } } else cuerda(i, s, [e.m], { d, v, a: e.a === 'pop' ? 'pop' : e.b ? 'desliza' : '' }); }
    else if (G[e.i]) { const i = G[e.i]; if (e.a === 'x') { const L = de(i).q[0], u = L.filter(n => n.a !== 'x').slice(-1)[0], ac = u ? L.filter(n => n.s === u.s) : [{ c: 3, t: 0 }, { c: 4, t: 0 }]; ac.slice(0, 3).forEach(q => L.push({ s, d: 1, c: q.c, t: q.t, v, a: 'x' })); } else cuerda(i, s, e.ms || [e.m], { d, v }); }
    else if (e.i === 'clav' || e.i === 'rhodes' || e.i === 'organo') (e.ms || [e.m]).forEach(m => { const I = INST[e.i], L = de(e.i).q[0]; while (m > I.hi) m -= 12; if (!L.some(n => n.s === s && n.m === m)) L.push({ s, d: Math.min(d, 32 - s), m, v }); });
    else if (e.i === 'bronces') (e.un ? [e.ms[0]] : e.ms).forEach(m => { while (m < 53) m += 12; const L = de('fila').q[0]; if (!L.some(n => n.s === s && n.m === m)) L.push(Object.assign({ s, d: Math.min(d, 32 - s), m, v }, { f: { a: 'cae' }, l: { a: 'crece' }, d: { a: 'sube' } }[e.a] || {})); });
  }));
  Z.p = Object.keys(INST).filter(i => P[i] && P[i].q[0].length).map(i => P[i]); return Z;
}
function armadura(pc, modo) { let f = mod(pc * 7, 12) + { ion: 0, mix: -1, dor: -2, eol: -3 }[modo]; if (f > 6) f -= 12; return f; }
/* lo guardado puede venir viejo o roto: se deja entrar solo lo que se entiende */
function sana(z) {
  if (!z || !Array.isArray(z.p)) return null; const num = (x, a, b, d) => typeof x === 'number' && isFinite(x) ? lim(x, a, b) : d; const o = { v: 1, id: String(z.id || clave()), nombre: String(z.nombre || '').slice(0, 60), bpm: num(z.bpm, 50, 160, 92), sw: num(z.sw, .5, .69, .55), c: Math.round(num(z.c, 1, 8, 2)), fif: Math.round(num(z.fif, -6, 6, 0)), ritmo: String(z.ritmo || 'uno'), ton: Math.round(num(z.ton, 0, 11, 4)), sigue: !!z.sigue, sec: (Array.isArray(z.sec) ? z.sec : []).slice(0, 64).filter(Array.isArray).map(x => [Math.round(num(x[0], 0, 3, 0)), Math.round(num(x[1], -6, 6, 0))]), p: [] }; if (!o.sec.length) o.sec = [[0, 0]];
  z.p.forEach(p => { const I = p && INST[p.i]; if (!I || !Array.isArray(p.q)) return; const q = { i: p.i, vol: num(p.vol, 0, 1.6, 1), on: p.on !== false, q: [[], [], [], []] }; p.q.slice(0, 4).forEach((L, ip) => Array.isArray(L) && L.forEach(n => { if (!n) return; const s = Math.round(num(n.s, 0, o.c * 16 - 1, -1)); if (s < 0) return; const w = { s, v: num(n.v, .1, 1, .8) }; if (n.o !== undefined) w.o = num(n.o, -.5, .7, 0); if (I.tipo === 'ritmo') { if (!FILAS[p.i].some(f => f[0] === n.k)) return; w.k = n.k; } else { w.d = num(n.d, .5, 64, 1); if (n.a && I.art.includes(n.a)) w.a = n.a; if (I.tipo === 'cuerda') { w.c = Math.round(num(n.c, 0, I.afin.length - 1, 0)); w.t = Math.round(num(n.t, 0, I.trastes, 0)); } else w.m = Math.round(num(n.m, 12, 108, 60)); } q.q[ip].push(w); })); o.p.push(q); });
  return o;
}

/* ── de la pieza a los golpes ──────────────────────────────────────────────── */
function golpesDe(P, n, grupo, tr) {      // el evento que entiende nucleo.js; grupo = todas las notas del mismo instante
  const I = P.i, s = mod(n.s, 16), v = n.v, d = n.d || 1, sube = m => { m += tr || 0; if (INST[P.i].fam === 'bajo') while (m < 28) m += 12; return m; }, m = n.k ? 0 : sube(altura(P, n)), a = n.a, x = { s, v, d, g: P.vol }; if (n.o !== undefined) x.o = n.o; const ds = a === 'desliza' ? -2 : 0, larga = d > 1.5;
  switch (I) {
    case 'bat': case 'perc': return { i: I, k: n.k, s, v, g: P.vol, o: x.o };
    case 'bajo': return Object.assign(x, { i: 'bajo', voz: 'dedo', m, a: a === 'x' ? 'x' : d <= 1 && !ds ? 'c' : 'n', b: ds });
    case 'slap': return Object.assign(x, { i: 'bajo', voz: 'slap', m, a: a === 'x' ? 'x' : a === 'pop' ? 'pop' : 'pulgar', b: ds });
    case 'nave': return Object.assign(x, { i: 'bajo', voz: 'moog', m, a: 'n' });
    case 'tuba': return Object.assign(x, { i: 'bajo', voz: 'tuba', m, a: 'n' });
    case 'rasca': return Object.assign(x, a === 'x' ? { i: 'g1', a: 'x', up: s % 2 } : { i: 'g1', a: 'c', ms: grupo.map(q => sube(altura(P, q))).sort((p, q) => p - q), up: grupo.length <= 3 ? s % 2 : 0, b: ds });
    case 'wah': case 'limpia': return a === 'x' ? Object.assign(x, { i: 'g1', a: 'x', up: s % 2 }) : Object.assign(x, { i: I === 'wah' ? 'g2' : 'g3', m, larga, b: ds });
    case 'solista': return Object.assign(x, { i: 'solo', voz: 'solo', m, b: ds, vib: a === 'vibra' ? 1 : 0 });
    case 'clav': return Object.assign(x, { i: 'clav', m, larga });
    case 'rhodes': case 'organo': return Object.assign(x, { i: I, ms: grupo.map(q => sube(q.m)).sort((p, q) => p - q) });
    case 'fila': { const ms = grupo.map(q => sube(q.m)).sort((p, q) => q - p); return Object.assign(x, { i: 'bronces', ms, un: ms.length === 1 ? 1 : 0, grave: 1, a: { cae: 'f', crece: 'l', sube: 'd' }[a] || 'c' }); }
    case 'trompeta': return Object.assign(x, { i: 'solo', voz: d > 3 ? 'trq_l' : 'trq', m });
    case 'alto': return Object.assign(x, { i: 'solo', voz: 'alto', m, vib: a === 'vibra' ? 1 : 0 });
    case 'tenor': return Object.assign(x, { i: 'solo', voz: 'ten', m });
    case 'trombon': return Object.assign(x, { i: 'solo', voz: 'tbn', m });
    case 'silbo': return Object.assign(x, { i: 'solo', voz: 'silbo', m: m + 12, vib: a === 'vibra' ? 1 : 0 });
  }
}
const JUNTAS = new Set(['rasca', 'rhodes', 'organo', 'fila']);      // instrumentos que tocan el acorde como un solo gesto
function eventos(z, b, solo, parte, tr) {
  const ev = []; z.p.forEach((P, ip) => { if (solo !== undefined && solo >= 0 ? ip !== solo : !P.on) return; const L = P.q[parte || 0].filter(n => n.s >= b * 16 && n.s < b * 16 + 16); const vis = new Set();
    L.forEach(n => { let g = [n]; if (JUNTAS.has(P.i) && !n.k) { const q = n.s + (n.a === 'x' ? 'x' : ''); if (vis.has(q)) return; vis.add(q); g = L.filter(y => y.s === n.s && (y.a === 'x') === (n.a === 'x')); const mx = g.reduce((p, y) => y.d > p.d ? y : p, n); n = Object.assign({}, n, { d: mx.d, v: Math.max(...g.map(y => y.v)) }); } else if ((P.i === 'wah' || P.i === 'limpia') && n.a === 'x') { if (vis.has(n.s)) return; vis.add(n.s); } ev.push(golpesDe(P, n, g, tr)); }); });
  return ev;
}
/* lo que recibe nucleo.pieza(). op: { cuenta: compás de entrada, metro: pulso, solo: índice de pista, parte: () => la que se repite si la pieza no sigue su secuencia } */
/* en qué punto de la secuencia cae el compás j: { b, parte, tr, paso } */
function lugar(z, j, parte) { if (!z.sigue) return { b: j % z.c, parte: parte || 0, tr: 0, paso: -1, vuelta: Math.floor(j / z.c) }; const n = z.sec.length, q = Math.floor(j / z.c), x = z.sec[q % n]; return { b: j % z.c, parte: x[0], tr: x[1], paso: q % n, vuelta: Math.floor(q / n) }; }
function tocador(leer, op) {
  op = op || {}; const base = z => ({ pasos: 16, bpm: z.bpm, sw: z.sw, ritmo: z.ritmo, ti: 1, seccion: 'propia', energia: .7, solista: '', gen: 0, acorde: { r: 4, t: '9' } });
  return { op, compas(i) { const z = leer(), pre = op.cuenta ? 1 : 0;
    if (i < pre) return Object.assign(base(z), { n: i, k: 0, de: 1, cuenta: true, ev: [0, 4, 8, 12].map(s => ({ i: 'perc', k: 'claves', s, v: s ? .7 : 1, o: 0 })) });
    const L = lugar(z, i - pre, op.parte && op.parte()), b = L.b, ev = eventos(z, b, op.solo, L.parte, L.tr); if (op.metro) [0, 4, 8, 12].forEach(s => ev.push({ i: 'perc', k: 'claves', s, v: s ? .4 : .62, o: 0 }));
    return Object.assign(base(z), { n: i, k: b, de: z.c, vuelta: L.vuelta, parte: L.parte, tr: L.tr, paso: L.paso, acorde: { r: mod(z.ton + L.tr, 12), t: '9' }, ev }); } };
}

/* ── escritura musical ─────────────────────────────────────────────────────── */
/* figuras de un compás: [{ p, l, ns, liga, viene }]; ns vacío = silencio. Una voz por pentagrama */
function figuras(notas, b) {
  const en = {}; notas.forEach(n => (en[n.s] = en[n.s] || []).push(n)); const at = Object.keys(en).map(Number).sort((x, y) => x - y), o = [], a0 = b * 16, a1 = a0 + 16; let p = a0;
  const parte = (de, l) => { const r = []; while (l > 0) { const q = mod(de, 16), c = [16, 12, 8, 6, 4, 3, 2, 1].find(c => c <= l && (c === 16 || c === 12 ? q === 0 : c === 8 ? q % 8 === 0 || q === 4 : c === 6 ? q % 8 === 0 : c === 4 ? q % 4 === 0 || q === 2 || q === 10 : c === 3 ? q % 4 < 2 : c === 2 ? q % 4 !== 3 : true)); r.push([de, c]); de += c; l -= c; } return r; };
  at.forEach((s, i) => { const sig = i + 1 < at.length ? at[i + 1] : 1e9, l = Math.min(Math.max(1, Math.round(Math.max(...en[s].map(n => n.d)))), sig - s), ini = Math.max(s, a0), fin = Math.min(s + l, a1); if (fin <= a0 || ini >= a1) return;
    if (ini > p) parte(p, ini - p).forEach(([q, c]) => o.push({ p: q - a0, l: c, ns: [] })); const tr = parte(ini, fin - ini); tr.forEach(([q, c], j) => o.push({ p: q - a0, l: c, ns: en[s], liga: j < tr.length - 1 || s + l > a1, viene: j > 0 || s < a0 })); p = fin; });
  if (p < a1) (p === a0 ? [[a0, 16]] : parte(p, a1 - p)).forEach(([q, c]) => o.push({ p: q - a0, l: c, ns: [] })); return o;
}
/* cómo se llama la nota según la armadura: letra (0 = Do), alteración, octava y grado en el pentagrama (Do4 = 28) */
function nombre(m, fif) { let q = mod(m * 7, 12); const lo = fif - 3; while (q > lo + 11) q -= 12; while (q < lo) q += 12; const L = 'FCGDAEB'[mod(q + 1, 7)], a = Math.floor((q + 1) / 7), i = 'CDEFGAB'.indexOf(L), o = Math.floor((m - a) / 12) - 1; return { L, i, a, o, g: o * 7 + i }; }
const enArmadura = (i, fif) => { const L = 'CDEFGAB'[i]; return fif > 0 && 'FCGDAEB'.slice(0, fif).includes(L) ? 1 : fif < 0 && 'BEADGCF'.slice(0, -fif).includes(L) ? -1 : 0; };
const deGrado = (g, fif) => { const i = mod(g, 7); return (Math.floor(g / 7) + 1) * 12 + [0, 2, 4, 5, 7, 9, 11][i] + enArmadura(i, fif); };

/* ── MIDI ──────────────────────────────────────────────────────────────────── */
const GM = { bajo: 33, slap: 36, nave: 38, rasca: 27, wah: 28, limpia: 27, solista: 29, clav: 7, rhodes: 4, organo: 16, fila: 61, trompeta: 56, alto: 65, tenor: 66, trombon: 57, tuba: 58, silbo: 78 };
function midi(z) {
  const vlq = n => { const o = [n & 127]; while (n >>= 7) o.unshift(n & 127 | 128); return o; }, K = 120, u = Math.round(6e7 / z.bpm), txt = s => { const b = [...new TextEncoder().encode(s)]; return [...vlq(b.length), ...b]; };
  const pistaM = ev => { ev.sort((a, b) => a[0] - b[0] || a[2] - b[2]); let t = 0; const o = []; ev.forEach(([q, by]) => { o.push(...vlq(q - t), ...by); t = q; }); o.push(0, 255, 47, 0); return [77, 84, 114, 107, o.length >>> 24, o.length >> 16 & 255, o.length >> 8 & 255, o.length & 255, ...o]; };
  const S = z.sigue ? z.sec : [[z.parte || 0, 0]], fin = [z.c * 16 * K * S.length, [255, 1, 0], 9], T = [pistaM([[0, [255, 3, ...txt(z.nombre || 'Planeta Funk')], 0], [0, [255, 2, ...txt('Chamalnquimyst Labs · Planeta Funk')], 0], [0, [255, 81, 3, u >> 16 & 255, u >> 8 & 255, u & 255], 0], [0, [255, 88, 4, 4, 2, 24, 8], 0], [0, [255, 89, 2, z.fif & 255, 0], 0], fin])]; let ch = 0;
  z.p.forEach(P => { const I = INST[P.i], r = I.tipo === 'ritmo', c = r ? 9 : ch; if (!r) { ch = (ch + 1) % 16; if (ch === 9) ch++; } const ev = [[0, [255, 3, ...txt(I.n.split(' · ')[0])], 0], fin]; if (!r) ev.push([0, [192 | c, GM[P.i]], 0]);
    S.forEach(([pt, tr], is) => P.q[pt].forEach(n => { const m = r ? FILAS[P.i].find(f => f[0] === n.k)[2] : lim(altura(P, n) + tr + (I.fam === 'bajo' && altura(P, n) + tr < 28 ? 12 : 0), 0, 127), t = Math.max(0, Math.round((is * z.c * 16 + n.s + (n.o !== undefined ? n.o : n.s % 2 ? z.sw * 2 - 1 : 0)) * K)), d = r ? 40 : Math.max(20, Math.round((n.a === 'x' ? .3 : n.d * .95) * K)); ev.push([t, [144 | c, m, Math.round(lim(n.v * P.vol, .05, 1) * 127)], 2], [t + d, [128 | c, m, 0], 1]); })); T.push(pistaM(ev)); });
  return new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 1, 0, T.length, K * 4 >> 8, K * 4 & 255, ...T.flat()]);
}
const API = { INST, FILAS, PARTES, lugar, pista, vacia, desdeRitmo, sana, altura, pisar, golpesDe, eventos, tocador, figuras, nombre, enArmadura, deGrado, midi, clave };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.TallerModelo = API;
})(typeof window !== 'undefined' ? window : globalThis);
