/* ORQUESTA DEL SURGENTE · las notas que se escaparon
   Antes de orquestar un piano tocado por una persona, se miran las notas que no pertenecen a lo que suena alrededor.
   Se corrigen dos accidentes de la mano: el dedo que roza la tecla vecina junto a la buena, y la tecla equivocada que queda sola.
   Lo que se repite, lo que pasa de una nota a otra por semitonos y la nota breve que se apoya en la siguiente se respetan: eso es música.
   El tempo, la fuerza de cada tecla y el pedal no se tocan. El MIDI original queda intacto en la biblioteca. */
(function (G) {
'use strict';
const mod = (a, n) => (a % n + n) % n;
/* Perfiles de Krumhansl y Kessler (1982), normalizados */
const KM = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], Km = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const PL = [KM, Km].map(k => { const m = k.reduce((a, b) => a + b) / 12, s = Math.sqrt(k.reduce((a, b) => a + (b - m) ** 2, 0)); return k.map(x => (x - m) / s); });
/* Escalas: el mayor con sus siete notas; el menor con la séptima que sube (armónico). La sexta que sube entra si se usa */
const ESC = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10, 11]];
const C = { W: 2.5, K: 7, uso: .18, roce: .06, paso: .7, orn: .35, apoyo: .5, junto: .08, top: .05, rv: .92, choque: 0, breve: .06, pegado: .035, rb: .75 };
const ACO = [[0, 4, 7], [0, 3, 7], [0, 3, 6], [0, 4, 8], [0, 4, 7, 10], [0, 3, 7, 10], [0, 3, 6, 10], [0, 3, 6, 9]];
/* Cuánto suena cada clase de altura en una ventana, sin contar la nota mirada */
function peso(ns, i0, a, z, salvo) { const w = new Float32Array(12); for (let i = i0; i < ns.length && ns[i].s < z; i++) { const x = ns[i]; if (x === salvo) continue; const f = Math.min(x.fp, x.s + 2.5); if (f <= a) continue; const d = Math.min(f, z) - Math.max(x.s, a); if (d > 0) w[x.p % 12] += d * (.25 + x.v) * (x.p < 52 ? 1.5 : 1); } return w; }
function tono(w) { let m = 0; for (const x of w) m += x; m /= 12; let q = 0; for (const x of w) q += (x - m) ** 2; if (!q) return null; let mj = -9, k = 0; for (let t = 0; t < 24; t++) { const P = PL[t < 12 ? 0 : 1], r = t % 12; let s = 0; for (let i = 0; i < 12; i++) s += (w[i] - m) * P[mod(i - r, 12)]; if (s > mj) { mj = s; k = t; } } return k; }
G.Corrige = {
  C,
  /* ns: notas con s (inicio), f (fin), fp (fin con pedal), p (altura), v (fuerza 0..1). Devuelve otra lista y qué se cambió. */
  limpia(ns0, op = {}) {
    const ns = ns0.map(x => ({ ...x })).sort((a, b) => a.s - b.s || a.p - b.p), n = ns.length, out = { ns, roce: 0, fuera: 0, total: n, lista: [] }; if (n < 12) return out;
    const fin = ns[n - 1].fp, larga = 4;
    /* desde qué índice mirar: las notas largas empiezan antes de la ventana */
    const desde = t => { let a = 0, z = n; while (a < z) { const h = a + z >> 1; if (ns[h].s < t - larga) a = h + 1; else z = h; } return a; };
    /* lo que pertenece, segundo a segundo: la escala de la tonalidad local, y aparte las siete alturas que más suenan (así caben los modos) */
    const TS = [], TT = []; for (let t = 0; t <= fin + 1; t += 1) { const a = t - C.K, z = t + C.K, q = peso(ns, desde(a), a, z, null), k = tono(q); if (k == null) { TS.push(null); TT.push(null); continue; } TS.push(new Set(ESC[k < 12 ? 0 : 1].map(x => mod(x + k % 12, 12)))); const qm = Math.max(...q), e = new Set(); [...q.keys()].sort((x, y) => q[y] - q[x]).slice(0, 7).forEach(x => { if (q[x] >= qm * C.top) e.add(x); }); TT.push(e); }
    const en_ = (A, t) => A[Math.max(0, Math.min(A.length - 1, Math.round(t)))];
    const quita = new Set(), dur = x => x.f - x.s, vec = (a, b) => Math.abs(a - b) === 1 || Math.abs(a - b) === 2;
    const ctx = x => { const a = x.s - C.W, z = x.s + C.W, w = peso(ns, desde(a), a, z, x), mx = Math.max(...w) || 1, es = en_(TS, x.s), tp = en_(TT, x.s); return { w, mx, es, esc: pc => !es || es.has(pc), uso: pc => (tp && tp.has(pc)) || w[pc] / mx >= C.uso, en: pc => !es || es.has(pc) || (tp && tp.has(pc)) || w[pc] / mx >= C.uso }; };
    /* lo que suena junto a la nota: alturas, y si alguna choca a un semitono y pesa más */
    const junto = (x, i) => { const son = new Set(); let choca = false; for (let j = desde(x.s); j < n && ns[j].s < x.s + C.junto; j++) { const y = ns[j]; if (j === i || quita.has(y) || y.fp <= x.s + .02) continue; const c = y.p % 12, d = mod(c - x.p % 12, 12); son.add(c); if ((d === 1 || d === 11) && Math.abs(y.s - x.s) < C.junto && y.v >= x.v * .95) choca = true; } return { son, choca }; };
    const acorde = (pc, son) => { for (const c of son) { const d = mod(c - pc, 12); if (d === 1 || d === 11) return false; } return ACO.some(T => { for (let r = 0; r < 12; r++) { const S = T.map(t => mod(t + r, 12)); if (!S.includes(pc)) continue; let h = 0; S.forEach(t => { if (t !== pc && son.has(t)) h++; }); if (h >= 2) return true; } return false; }); };
    const deja = (x, m) => { if (op.razon) x.r = m; };
    for (let i = 0; i < n; i++) {
      const x = ns[i], k = ctx(x), pc = x.p % 12;
      /* el roce que cae en una tecla de la escala: brevísimo, más suave, pegado a su vecina. Suena como un segundo sucio */
      if (dur(x) < C.breve) { let y = null; for (let j = desde(x.s); j < n && ns[j].s < x.s + C.pegado; j++) { const z = ns[j]; if (j !== i && !quita.has(z) && vec(z.p, x.p) && Math.abs(z.s - x.s) < C.pegado && z.v * C.rb >= x.v && dur(z) >= dur(x) * 2) { y = z; break; } } if (y) { quita.add(x); out.roce++; out.lista.push({ s: x.s, de: x.p, a: null, t: 'roce' }); continue; } }
      if (k.esc(pc)) { deja(x, 'escala'); continue; }
      /* el dedo que rozó la tecla vecina: suena junto a una nota que sí pertenece, y más suave o más breve */
      let par = null; for (let j = i - 1; j >= 0 && x.s - ns[j].s < C.roce; j--) { const y = ns[j]; if (!quita.has(y) && vec(y.p, x.p) && k.esc(y.p % 12)) { par = y; break; } }
      if (!par) for (let j = i + 1; j < n && ns[j].s - x.s < C.roce; j++) { const y = ns[j]; if (vec(y.p, x.p) && k.esc(y.p % 12)) { par = y; break; } }
      if (par && (x.v <= par.v * C.rv || dur(x) < dur(par) * .8)) { quita.add(x); out.roce++; out.lista.push({ s: x.s, de: x.p, a: null, t: 'roce' }); continue; }
      const J = junto(x, i);
      /* lo que se usa alrededor es intención, salvo que choque a un semitono con algo más fuerte sin formar acorde */
      if (k.uso(pc) && !(C.choque && J.choca && !acorde(pc, J.son))) { deja(x, 'uso'); continue; }
      /* ¿forma un acorde con lo que suena junto a ella? (la dominante de la dominante, el acorde prestado) */
      if (acorde(pc, J.son)) { deja(x, 'acorde'); continue; }
      /* la línea que pasa por semitonos, la bordadura y la nota breve que se apoya: se respetan */
      let q = null, r = null; for (let j = i - 1; j >= 0 && x.s - ns[j].s < C.paso; j--) { const y = ns[j]; if (y.s < x.s - .03 && Math.abs(y.p - x.p) <= 2 && y.p !== x.p) { q = y; break; } }
      for (let j = i + 1; j < n && ns[j].s - x.s < C.paso; j++) { const y = ns[j]; if (y.s > x.s + .03 && Math.abs(y.p - x.p) <= 2 && y.p !== x.p) { r = y; break; } }
      if (dur(x) < C.orn && q && r && (Math.sign(x.p - q.p) === Math.sign(r.p - x.p) || q.p === r.p)) { deja(x, 'paso'); continue; }
      if (dur(x) < C.apoyo && r && Math.abs(r.p - x.p) === 1 && k.en(r.p % 12) && r.s - x.s < .4) { deja(x, 'apoyo'); continue; }
      /* la tecla equivocada: a la vecina que sí pertenece, la que más suena alrededor */
      let mj = null, mv = -1; for (const d of [-1, 1, -2, 2]) { const c = mod(pc + d, 12); if (!k.en(c)) continue; if (Math.abs(d) === 2 && mj !== null) break; const v = k.w[c] / k.mx + (k.esc(c) ? .3 : 0) + (Math.abs(d) === 1 ? .2 : 0); if (v > mv) { mv = v; mj = d; } }
      if (mj === null) { deja(x, 'sin'); continue; } const np = x.p + mj;
      let ya = false; for (let j = desde(x.s); j < n && ns[j].s < x.f; j++) { const y = ns[j]; if (j !== i && !quita.has(y) && y.p === np && y.fp > x.s - .02) { ya = true; break; } }
      if (ya || (x.v < .1 && dur(x) < .08)) { quita.add(x); out.roce++; out.lista.push({ s: x.s, de: x.p, a: null, t: 'roce' }); continue; }
      out.lista.push({ s: x.s, de: x.p, a: np, t: 'fuera' }); out.fuera++; x.p = np;
    }
    out.ns = ns.filter(x => !quita.has(x)); return out;
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
