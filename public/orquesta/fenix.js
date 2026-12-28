/* ORQUESTA DEL SURGENTE · El Vuelo del Fénix
   Una sinfonía que no termina ni se repite. Cada vuelo es una obra entera, con principio, cima y despedida, escrita por
   el mismo motor de las sinfonías del Surgente. Al apagarse una, de su última nota nace la siguiente.

   · Un leitmotiv cruza todos los vuelos y cambia apenas en cada uno, como un hijo se parece a su padre. Entre medio nacen temas nuevos.
   · Para cada vuelo la app escribe cuarenta y ocho versiones, las escucha con oído de director y toca solo la mejor.
   · Los ceros de la función zeta de Riemann deciden cuánto dura cada vuelo y cuándo cambia el mundo: orden sin repetición.
   · De una obra a otra la tonalidad se mueve por el Tonnetz de Euler: siempre a una casa vecina, nunca a la misma puerta. */
(function (G) {
'use strict';
const M = G.Motor, mod = M.mod, clamp = M.clamp, F = {}, TAU = Math.PI * 2, CAND = 48;
/* ── Riemann–Siegel ── */
const theta = t => t / 2 * Math.log(t / TAU) - t / 2 - Math.PI / 8 + 1 / (48 * t) + 7 / (5760 * t * t * t);
F.Z = t => { const a = Math.sqrt(t / TAU), N = Math.floor(a), p = a - N, th = theta(t); let s = 0; for (let n = 1; n <= N; n++) s += Math.cos(th - t * Math.log(n)) / Math.sqrt(n); let c = Math.cos(TAU * p); if (Math.abs(c) < 1e-6) c = 1e-6; return 2 * s + (N % 2 ? 1 : -1) * Math.pow(t / TAU, -.25) * Math.cos(TAU * (p * p - p - 1 / 16)) / c; };
F.cero = t => { const h = .12 * TAU / Math.log(t / TAU + 2); let a = t + h * .5, fa = F.Z(a); for (let i = 0; i < 4000; i++) { const b = a + h, fb = F.Z(b); if (fa * fb <= 0) { let x = a, y = b; for (let k = 0; k < 34; k++) { const m = (x + y) / 2; F.Z(x) * F.Z(m) <= 0 ? y = m : x = m; } return (x + y) / 2; } a = b; fa = fb; } return t + 1; };
/* ── El ciclo del ave: qué mundos caben en cada fase ── */
const FASES = [{ n: 'Ceniza', e: ['lunas', 'bosque'] }, { n: 'Despertar', e: ['jinete', 'eneagrama', 'bosque'] }, { n: 'Vuelo', e: ['epopeya', 'jinete'] }, { n: 'Incendio', e: ['umbral', 'eneagrama', 'epopeya'] }, { n: 'Transfiguración', e: ['lunas', 'epopeya', 'esferas'] }];
F.FASES = FASES;
/* Desde el segundo aliento (v: 2) son tres seres. El Fénix canta lo nuestro, ahora con su gesta; la Dragona nace de las cinco notas de Oriente;
   y el Hijo los trenza: su leitmotiv empieza con la voz de un padre y termina con la del otro. Los vuelos sin v suenan como siempre */
const SERES = {
  fenix: { n: 'El Vuelo del Fénix', lm: 'lunas', e: [['lunas', 'bosque'], ['jinete', 'eneagrama', 'bosque'], ['gesta', 'epopeya', 'jinete'], ['umbral', 'gesta', 'epopeya'], ['gesta', 'lunas', 'esferas']], uno: ['lunas', 'jinete', 'gesta', 'umbral', 'epopeya'] },
  dragon: { n: 'El Vuelo de la Dragona', lm: 'oriente', e: [['bambu', 'oriente'], ['oriente', 'bambu'], ['dragon', 'oriente'], ['dragon', 'bambu'], ['oriente', 'dragon', 'bambu']], uno: ['bambu', 'oriente', 'dragon', 'bambu', 'dragon'] },
  hijo: { n: 'El Hijo de los dos cielos', lm: 'lunas', e: [['bambu', 'lunas'], ['oriente', 'jinete', 'kaitreng'], ['kaitreng', 'gesta', 'dragon'], ['dragon', 'gesta', 'kaitreng'], ['kaitreng', 'oriente', 'epopeya']], uno: ['bambu', 'kaitreng', 'gesta', 'dragon', 'kaitreng'] }
}; F.SERES = SERES;
/* el carácter con que nacieron las primeras sinfonías; de aquí parte todo */
const CAR = { jinete: [.75, .6, .1], epopeya: [.9, .75, .1], lunas: [.8, .6, .15], bosque: [.65, .5, .2], eneagrama: [.8, .65, .15], umbral: [.7, .5, .1], esferas: [.75, .5, .8], gesta: [.95, .6, .1], oriente: [.8, .6, .15], kaitreng: [.95, .7, .1], bambu: [.65, .55, .2], dragon: [.95, .65, .1] };
/* ¿Se puede tararear? Un tema con una sola cima, saltos que se compensan, reposo y algo que se recuerda */
F.canta = m => { const n = m.n; if (n.length < 4) return -3; const d = n.map(x => x.d), r = Math.max(...d) - Math.min(...d), top = d.filter(x => x === Math.max(...d)).length; let s = 0, rep = 0, mal = 0; for (let i = 1; i < d.length; i++) { const k = d[i] - d[i - 1]; if (Math.abs(k) <= 1) s++; if (!k) rep++; if (Math.abs(k) > 4) mal++; if (i > 1 && Math.abs(k) > 2 && Math.abs(d[i - 1] - d[i - 2]) > 2 && Math.sign(k) === Math.sign(d[i - 1] - d[i - 2])) mal++; } s /= d.length - 1; const L = Math.max(...n.map(x => x.l)), corto = Math.min(...n.map(x => x.l)), ult = n[n.length - 1]; return -Math.abs(r - 6) * .22 - (top - 1) * .3 - Math.abs(s - .62) * 1.2 - rep * .22 - mal * .6 - Math.max(0, n.length - 9) * .2 + (L >= 8 ? .4 : 0) + (L > corto ? .3 : 0) + ([0, 2, 4].includes(mod(ult.d, 7)) ? .25 : 0) + (ult.l >= 4 ? .3 : 0); };
F.nuevo = p => {
  const v2 = p.fenix.v === 2, ser = v2 && SERES[p.fenix.ser] ? p.fenix.ser : 'fenix', SR = SERES[ser], FS = v2 ? FASES.map((f, i) => ({ n: f.n, e: SR.e[i] })) : FASES, sem = p.fenix.seed || 1, r = M.azar(sem * 7 + 3), C = { v: 5, p, bars: [], secs: [], parts: {}, fenix: true }; M.INST.forEach(x => C.parts[x.id] = []); C.titulo = p.titulo || SR.n;
  const V = { C, n: 0 }; let z0 = F.cero(200 + (sem * 618.0339887) % 90000), tits = [], fa = sem === 1 ? 0 : r.ent(0, 1), ton = r.de([2, 9, 4, 0, 7]), ant = [], pl = null;
  const mejorTema = (est, a, n) => { let mj = null, c = -99; for (let i = 0; i < n; i++) { const m = M.crearMotivo(est, a), q = F.canta(m) + a() * .25; if (q > c) { c = q; mj = m; } } return mj; };
  let lm = mejorTema(SR.lm, r, 60); if (v2 && ser === 'hijo') { const o = mejorTema('oriente', M.azar(sem * 13 + 5), 60), h = 16, a = lm.n.filter(n => n.t < h).map(n => ({ ...n, l: Math.min(n.l, h - n.t) })), b = o.n.filter(n => n.t >= h); if (a.length > 1 && b.length) lm = { met: lm.met.slice(), n: a.concat(b.map(n => ({ ...n }))) }; } V.motivo = () => lm;
  /* el leitmotiv envejece: cambia una nota o presta un poco de tiempo a la vecina. Si deja de cantarse, no cambia */
  const muta = m => { for (let k = 0; k < 8; k++) { const q = { met: m.met.slice(), n: m.n.map(x => ({ ...x })) }, i = r.ent(1, q.n.length - 1); if (r.si(.65)) q.n[i].d = clamp(q.n[i].d + r.de([-1, 1, 2, -2]), -4, 9); else { const a = q.n[i - 1], b = q.n[i], x = 2; if (b.l > x + 1) { a.l += x; b.t += x; b.l -= x; } } if (F.canta(q) > F.canta(m) - .35) return q; } return m; };
  const plan = () => { const f = FS[fa], z1 = F.cero(z0), gap = (z1 - z0) * Math.log(z0 / TAU) / TAU; z0 = z1; let op = f.e.filter(e => !ant.slice(-2).includes(e)); if (!op.length) op = f.e; const e = v2 && V.n < 5 ? SR.uno[fa] : sem === 1 && !V.n ? 'lunas' : op[Math.floor(Math.abs(F.Z(z1 + .37)) * 997) % op.length], prop = V.n % 2 === 0, met = M.ESTILOS[e].met, c = CAR[e]; ant.push(e); if (V.n) { ton = mod(ton + r.de([3, 4, 5, 7, 8, 9, 5, 7]), 12); } pl = { f, e, ton, ext: f.n === 'Ceniza' && gap < 1 ? 'breve' : gap > 1.75 ? 'larga' : gap < .5 ? 'breve' : 'media', c, prop, base: r.ent(1, 99999), i: 0, mj: null, nota: -99 }; pl.temas = prop ? [lm] : [0, 1, 2].map(k => mejorTema(e, M.azar(pl.base * 3 + k), 24)); };
  V.piensa = () => { if (!pl) plan(); if (pl.i >= CAND) return false; const i = pl.i++, k = pl.base + i * 37, [en, orn, gr] = clima(pl.c), P = { estilo: pl.e, st: 1 + k * 5 % 9973, sh: 1 + k * 11 % 9967, so: 1 + k * 17 % 9949, ext: pl.ext, ton: pl.ton, modo: null, bpm: pulso(), motivo: pl.temas[i % pl.temas.length], ener: en, orn, grav: gr }, Q = M.componer(P), nota = G.Orquesta.critica(Q).nota + (pl.prop ? 0 : .5 * F.canta(P.motivo)); if (nota > pl.nota) { pl.nota = nota; pl.mj = Q; } return pl.i < CAND; };
  V.mas = () => {
    while (V.piensa()); const Q = pl.mj, f = pl.f; { const T = M.TITULOS[pl.e], lib = T.filter(x => !tits.slice(-14).includes(x)); Q.titulo = lib.length ? lib[pl.base % lib.length] : T[pl.base % T.length]; tits.push(Q.titulo); } const u = C.bars[C.bars.length - 1], T0 = u ? u.t + u.len : 0, s0 = C.secs.length; V.n++;
    Q.bars.forEach((b, i) => { b.t += T0; b.sec += s0; if (!i) b.mov = `Vuelo ${V.n}. ${Q.titulo}`; C.bars.push(b); }); Q.secs.forEach(s => C.secs.push({ ...s, id: 'f' + V.n + '-' + s.id, t: s.t + T0, vuelo: V.n, ...(ser !== 'fenix' ? { ser } : {}), fase: f.n, obra: Q.titulo, estilo: pl.e })); for (const k in Q.parts) { const a = C.parts[k]; Q.parts[k].forEach(n => { n.t += T0; if (!n.r) n.r = 'esferas'; a.push(n); }); }
    C.dur = T0 + Q.dur; if (pl.prop) lm = muta(lm); ton = Q.bars[Q.bars.length - 1].ton - 0; ton = mod(ton, 12); fa = (fa + 1) % FASES.length; pl = null;
  };
  /* el mundo físico: energía → fuerza de la orquesta, luz → ornamento, agua → los cuerpos que orbitan, pulso → tempo */
  const mz = (a, b, u) => a + (b - a) * u, ok = x => typeof x === 'number' && isFinite(x), clima = c => { const q = V.clima; if (!q) return c; return [ok(q.energia) ? mz(c[0], clamp(q.energia, 0, 1), .7) : c[0], ok(q.luz) ? mz(c[1], clamp(q.luz, 0, 1), .6) : c[1], ok(q.agua) ? mz(c[2], clamp(q.agua, 0, 1), .6) : c[2]]; }, pulso = () => V.clima && ok(V.clima.pulso) ? clamp(Math.round(V.clima.pulso), 48, 132) : null;
  V.poda = t => { for (const k in C.parts) C.parts[k] = C.parts[k].filter(n => n.t + n.l > t); };
  V.vaciar = () => { C.bars.length = 0; C.secs.length = 0; for (const k in C.parts) C.parts[k] = []; C.dur = 0; };
  return V;
};
F.componer = p => { const V = F.nuevo(p), C = V.C, m0 = V.motivo(); for (let i = 0; i < (p.fenix.desde || 0); i++) { V.mas(); V.vaciar(); } if (p.fenix.min) { let g = 0; do { V.mas(); M.mapaTiempo(C); g++; } while (g < 60 && C.bars[C.bars.length - 1].e < p.fenix.min * 60); } else { V.mas(); C.vivo = V; } M.mapaTiempo(C); C.motivo = m0; return C; };
G.Fenix = F;
})(typeof window !== 'undefined' ? window : globalThis);
