/* ORQUESTA DEL SURGENTE · sonido
   Dos orquestas de grabaciones reales. «Concierto»: secciones en estéreo de Sonatina Symphonic Orchestra (CC Sampling Plus 1.0),
   piano Salamander (Yamaha C5, CC BY 3.0) con cuatro fuerzas, y maderas y percusión de VSCO 2 CE y VCSL (CC0).
   «Original»: la primera, más ligera (VSCO 2 CE y VCSL, CC0; coro FluidR3, CC BY 3.0). Mezcladora, salas y limitador.
   El mismo código programa las notas en vivo y en el render a archivo. */
(function (G) {
'use strict';
const M = G.Motor, MOVIL = /Android|iPhone|iPad/i.test(navigator.userAgent), POCA = MOVIL && navigator.deviceMemory && navigator.deviceMemory < 4, SRM = POCA ? 24000 : MOVIL ? 28000 : 40000;
const S = { ctx: null, idx: null, buf: {}, mez: {}, sala: .45, cuarto: 'concierto', col: 'concierto', eco: .5, a4: 440, afin: 'temperada', vol: .9, cargadas: 0 };
M.INST.forEach(x => S.mez[x.id] = { g: 1, m: 0, s: 0, r: 1 });
const CAPAS = [[.3, 'pn1'], [.52, 'pn2'], [.74, 'pn3'], [9, 'pn4']];
/* Qué grabación usa cada músico en la orquesta de concierto. Lo que no está aquí viene de la original */
const CON = { pn: { sus: 'pn2', capas: CAPAS }, hn: { sus: 'hn', p: 'hn_p', stac: 'hn_s' }, tp: { sus: 'tp', p: 'tp_p', stac: 'tp_s' }, tb: { sus: 'tb', p: 'tb_p', stac: 'tb_s' }, fl: { sus: 'fl', p: 'fl_p' }, cm: { sus: 'tbells' }, ti: { sus: 'ti', trem: 'ti_r' }, cb: { sus: 'cb', stac: 'cb_s', pizz: 'cb_z', trem: 'cb_t' } };
['v1', 'v2', 'va', 'vc'].forEach(k => CON[k] = { sus: k, stac: k + '_s', trem: k + '_t', pizz: k + '_z' }); ['tu', 'pic', 'ob', 'cl', 'bn', 'rec', 'vs', 'ch', 'hp', 'gk', 'pc'].forEach(k => CON[k] = { sus: k }); CON.rec.stac = null;
const voz = x => S.col === 'concierto' && CON[x.id] ? { ...CON[x.id], c: 'c/' } : { sus: x.sus, p: x.p, ped: x.ped, stac: x.stac, trem: x.trem, pizz: x.pizz, c: '' };
/* usa un AudioContext ajeno: así la orquesta suena dentro de otro universo */ S.usa = (ctx, salida) => { S.ctx = ctx; S.bus = cadena(ctx, salida || ctx.destination); };
/* el sonido como corriente, para grabar video */ S.flujo = () => { const d = S.ctx.createMediaStreamDestination(); S.bus.fin.connect(d); return { s: d.stream, corta: () => { try { S.bus.fin.disconnect(d); } catch (e) { } } }; };
S.contexto = () => { if (!S.ctx) { S.ctx = new (G.AudioContext || G.webkitAudioContext)({ latencyHint: MOVIL ? 'playback' : .06 }); S.bus = cadena(S.ctx, S.ctx.destination); } if (S.ctx.state !== 'running') S.ctx.resume(); return S.ctx; };

/* ── Carga: solo los instrumentos que la obra usa ── */
const enCurso = {};
/* cada grabación se baja una sola vez: queda en el navegador y después suena sin señal */
S.pide = async u => { if (G.SIN || G.claude || !G.caches || !/^https?:/.test(location.protocol)) return fetch(u); try { const c = await caches.open('surgente-muestras-v1'), y = await c.match(u); if (y) return y; const r = await fetch(u); if (r.ok && r.status === 200) { try { await c.put(u, r.clone()); } catch (e) { } } return r; } catch (e) { return fetch(u); } };
S.claves = C => { const k = new Set(); for (const id in C.parts) { const x = M.I[id]; if (!C.parts[id].length || !x.sus) continue; C.parts[id].forEach(n => { const q = muestra(x, n).k, r = S.rango[q]; k.add(q); if (!x.bat) S.rango[q] = C.vivo ? x.r.slice() : r ? [Math.min(r[0], n.p), Math.max(r[1], n.p)] : [n.p, n.p]; }); } return [...k]; };
S.rango = {}; const faltan = k => { const b = S.buf[k], r = S.rango[k]; return !b || (r && b.de && (r[0] < b.de[0] || r[1] > b.de[1])); };
S.clavesDe = id => { const x = M.I[id], z = voz(x); if (!x.sus) return []; const l = (z.capas ? z.capas.map(a => a[1]) : [z.sus, z.p, z.ped].filter(Boolean)).map(k => z.c + k); if (!x.bat) l.forEach(k => { const r = S.rango[k]; S.rango[k] = [Math.min(r ? r[0] : 200, x.r[0]), Math.max(r ? r[1] : 0, x.r[1])]; }); return l; };
async function traer(k) {
  if (!faltan(k)) return; if (enCurso[k]) return enCurso[k];
  return enCurso[k] = (async () => {
    if (!S.idx) { const [a, b] = await Promise.all(['snd', 'snd2'].map(async d => (await fetch(S.base + d + '/index.json')).json())); for (const z in b) a['c/' + z] = b[z]; S.idx = a; }
    const rg = S.rango[k], r = await S.pide(S.base + (k[1] === '/' ? 'snd2' + k.slice(1) : 'snd/' + k) + '.mp3'); if (!r.ok) throw new Error(k + ' ' + r.status); const ab = await r.arrayBuffer();
    const oc = new OfflineAudioContext(1, 1, SRM), todo = await oc.decodeAudioData(ab), d = todo.getChannelData(0), sr = todo.sampleRate, nc = Math.min(2, todo.numberOfChannels), raices = S.idx[k].map(z => z[0]).sort((a, b) => a - b);
    /* en la memoria quedan solo las notas que la obra necesita, con vecinas a cada lado */ const de = rg && raices.length > 6 ? [rg[0] - 3, rg[1] + 3] : null, sirve = z => !de || (z >= de[0] - 4 && z <= de[1] + 4) || z === raices[0] && de[0] < z || z === raices[raices.length - 1] && de[1] > z;
    /* Algunos navegadores no descuentan el retardo del mp3: se mide con el primer ataque */
    let i0 = 0; const e0 = S.idx[k][0], lim = Math.floor((e0[1] + .15) * sr); while (i0 < lim && Math.abs(d[i0]) < .006) i0++; const des = Math.max(0, Math.min(.09, i0 / sr - e0[1] - .012)); const ret = des > .018 ? des : 0;
    const L = S.idx[k].filter(z => sirve(z[0])).map(([root, t, l, a, b, capa]) => { const n = Math.floor(l * sr), o = Math.max(0, Math.floor((t + ret) * sr)), bf = oc.createBuffer(nc, n, sr); for (let c = 0; c < nc; c++) bf.getChannelData(c).set(todo.getChannelData(c).subarray(o, o + n)); return { root, b: bf, a, z: b, l, capa }; }); L.de = de; L.capas = L.some(z => z.capa != null); S.buf[k] = L; S.cargadas++;
  })().finally(() => delete enCurso[k]);
}
S.cargar = async (ks, prog) => { let h = 0; const falta = ks.filter(faltan); if (!falta.length) return; prog && prog(0, falta.length); const cola = falta.slice(), err = []; await Promise.all((MOVIL ? [0, 1] : [0, 1, 2]).map(async () => { while (cola.length) { const k = cola.shift(); try { await traer(k); } catch (e) { err.push(k); } prog && prog(++h, falta.length); } })); if (err.length) throw new Error('No llegaron: ' + err.join(', ')); };
/* Libera memoria: conserva lo que usa la obra actual */
S.soltar = ks => { for (const k in S.buf) if (!ks.includes(k)) { delete S.buf[k]; delete S.rango[k]; } };

function muestra(x, n) { const z = voz(x), k = n.a === 's' && z.stac ? z.stac : n.a === 't' && z.trem ? z.trem : n.a === 'z' && z.pizz ? z.pizz : z.ped && n.p < 43 ? z.ped : z.capas ? z.capas.find(c => n.v < c[0])[1] : (z.p && n.v < .55) ? z.p : z.sus; return { k: z.c + k, c: !!z.c, corta: (n.a === 's' && z.stac) || (n.a === 'z' && z.pizz) }; }

/* ── Salas: cada una con su tamaño. Los graves duran más que los agudos, como en la piedra y la madera.
   rt: segundos que tarda en apagarse cada banda (grave, media, brillante, aire); pre: aire antes del primer eco ── */
S.CUARTOS = { estudio: { n: 'Estudio', rt: [.5, .45, .35, .2], pre: .004, k: .8 }, madera: { n: 'Sala de madera', rt: [1.3, 1.2, .85, .45], pre: .012, k: .95 }, concierto: { n: 'Sala de conciertos', rt: [2.5, 2.2, 1.5, .7], pre: .022, k: 1 }, teatro: { n: 'Teatro de ópera', rt: [1.7, 1.5, 1.15, .6], pre: .016, k: 1 }, catedral: { n: 'Catedral', rt: [6, 5.2, 2.9, 1.1], pre: .04, k: 1.05 } };
const irs = {}, MANO = .75;
function sala(ctx) {
  const Q = S.CUARTOS[S.cuarto] || S.CUARTOS.concierto, sr = ctx.sampleRate, id = S.cuarto + sr; if (irs[id]) return irs[id]; const L = Math.floor(sr * Math.min(MOVIL ? 4.2 : 6, Q.rt[0] * .95 + .1)), b = ctx.createBuffer(2, L, sr), r = M.azar(142857), cf = [220, 1400, 5200].map(f => 1 - Math.exp(-2 * Math.PI * f / sr)), dc = Q.rt.map(t => Math.exp(-6.9 / (t * sr))), p0 = Math.floor(Q.pre * sr);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let a = 0, m = 0, z = 0; const e = [2.6, 1.25, .8, .5]; for (let i = p0; i < L; i++) { const w = r() * 2 - 1; a += cf[0] * (w - a); m += cf[1] * (w - m); z += cf[2] * (w - z); d[i] = (a * e[0] + (m - a) * e[1] + (z - m) * e[2] + (w - z) * e[3]) * Math.min(1, (i - p0) / (sr * .03)); for (let k = 0; k < 4; k++) e[k] *= dc[k]; }
    /* primeras paredes */ for (let j = 0; j < 9; j++) { const t = Q.pre + (.006 + .0075 * j + .004 * r()) * (.5 + Q.rt[1] * .4); const q = Math.floor(t * sr); if (q < L) d[q] += (r() < .5 ? -1 : 1) * (.5 - j * .045); }
    let y = 0, s = 0; const hp = 1 - Math.exp(-2 * Math.PI * 95 / sr); for (let i = 0; i < L; i++) { y += hp * (d[i] - y); d[i] -= y; const f = L - i; if (f < sr * .2) d[i] *= f / (sr * .2); s += d[i] * d[i]; } s = Q.k / Math.sqrt(s); for (let i = 0; i < L; i++) d[i] *= s; }
  return irs[id] = b;
}
function cadena(ctx, dest) {
  const B = { ctx, ch: {}, seco: ctx.createGain(), env: ctx.createGain(), ecoIn: ctx.createGain(), sal: ctx.createGain() };
  const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = sala(ctx); B.conv = conv; B.cu = S.cuarto; B.en = {}; B.rev = ctx.createGain(); B.rev.gain.value = S.sala; B.env.connect(conv); conv.connect(B.rev); B.rev.connect(B.sal); B.seco.connect(B.sal);
  const dl = ctx.createDelay(2), fb = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; fb.gain.value = .42; B.dl = dl; B.ecoS = ctx.createGain(); B.ecoS.gain.value = S.eco; dl.delayTime.value = .45; B.ecoIn.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(B.ecoS); B.ecoS.connect(B.seco); B.ecoS.connect(B.env);
  /* aire arriba: la orquesta llena entra holgada, el compresor apenas la sostiene y el limitador casi no trabaja. Antes los dos la empujaban contra el techo y sonaba saturada */
  const co = ctx.createDynamicsCompressor(); co.threshold.value = -16; co.ratio.value = 2; co.attack.value = .03; co.release.value = .4; co.knee.value = 18; const li = ctx.createDynamicsCompressor(); li.threshold.value = -5; li.ratio.value = 20; li.attack.value = .003; li.release.value = .25; li.knee.value = 4; const aire = ctx.createGain(); aire.gain.value = MANO;
  B.sal.gain.value = .62 * S.vol; B.sal.connect(co); co.connect(li); li.connect(aire); B.ana = ctx.createAnalyser ? ctx.createAnalyser() : null; if (B.ana) { B.ana.fftSize = 256; aire.connect(B.ana); } aire.connect(dest); B.fin = aire;
  M.INST.forEach(x => { const g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = x.pan; const en = ctx.createGain(); B.en[x.id] = en; B.ch[x.id + '_p'] = p; g.connect(p); p.connect(B.seco); p.connect(en); en.connect(B.env); if (x.eco) { const e = ctx.createGain(); e.gain.value = x.eco; p.connect(e); e.connect(B.ecoIn); } B.ch[x.id] = g; }); aplicar(B); return B;
}
/* cuánto manda cada quien a la sala: los graves y el piano, menos, para que no se embarren */
const HUM = { cb: .6, tu: .7, xe: .5, bn: .85, pn: .75, og: .7, vs: 1.1, ch: 1.15, ob: 1.1, fl: 1.1, hn: 1.15 };
function aplicar(B) { const solo = M.INST.some(x => S.mez[x.id].s); M.INST.forEach(x => { const m = S.mez[x.id], v = m.m || (solo && !m.s) ? 0 : m.g * x.g; if (B.ch[x.id].gain.setTargetAtTime && B.ctx === S.ctx) B.ch[x.id].gain.setTargetAtTime(v, B.ctx.currentTime, .03); else B.ch[x.id].gain.value = v; }); const pon = (a, v) => { if (a.setTargetAtTime && B.ctx === S.ctx) a.setTargetAtTime(v, B.ctx.currentTime, .05); else a.value = v; }; M.INST.forEach(x => { pon(B.en[x.id].gain, (S.mez[x.id].r ?? 1) * (HUM[x.id] || 1)); const q = B.ch[x.id + '_p']; if (q.pan) q.pan.value = x.pan * (S.col === 'concierto' && CON[x.id] ? .55 : 1); }); if (B.cu !== S.cuarto) { B.cu = S.cuarto; B.conv.buffer = null; try { B.conv.buffer = sala(B.ctx); } catch (e) { } } pon(B.rev.gain, S.sala * 1.5); B.ecoS.gain.value = S.eco; B.sal.gain.value = .62 * S.vol; }
S.aplicar = () => { if (S.bus) aplicar(S.bus); };

/* ── Instrumentos externos: cada nota sale también por MIDI hacia tu DAW y tus VST ── */
const TOPE = MOVIL ? 80 : 200; S.ext = null; S.canal = {};
S.canales = C => { const us = M.INST.filter(x => C.parts[x.id].length), o = {}; let c = 0; us.forEach(x => { if (x.bat) { o[x.id] = 9; return; } o[x.id] = c % 15 + (c % 15 >= 9 ? 1 : 0); c++; }); S.canal = o; if (S.ext) us.forEach(x => { S.ext.o.send([192 | o[x.id], x.gm]); S.ext.o.send([176 | o[x.id], 10, Math.round(64 + x.pan * 63)]); }); return o; };
S.conecta = (o, solo) => { S.ext = o ? { o, solo: !!solo } : null; };
function externa(id, n, t, dur) { const ch = S.canal[id]; if (ch == null) return; const m = S.mez[id], so = M.INST.some(x => S.mez[x.id].s); if (m.m || so && !m.s) return; const w = Math.max(performance.now(), performance.now() + (t - S.ctx.currentTime) * 1000), p = M.I[id].bat ? (G.Partitura.BAT[n.p] || [0, 0, 38])[2] : n.p; try { S.ext.o.send([144 | ch, p, Math.max(1, Math.min(127, Math.round(n.v * 118 * Math.min(1.2, m.g))))], w); S.ext.o.send([128 | ch, p, 0], w + Math.max(40, dur * 1000 - 8)); } catch (e) { S.ext = null; } }
/* ── Una nota ── */
let voces = [];
function nota(B, id, n, t, dur, ton) {
  const x = M.I[id], ctx = B.ctx, vivo = ctx === S.ctx; let det = 1200 * Math.log2(S.a4 / 440); if (!x.bat && S.afin !== 'temperada') det += M.cents(S.afin, M.mod(n.p - ton, 12));
  if (vivo && S.ext) { externa(id, n, t, dur); if (S.ext.solo) return null; }
  /* techo de voces: si no cabe una más, se apaga antes una cola que ya casi no se oye */
  if (vivo && voces.length >= (S.tope || TOPE)) { let k = -1, m = 1e9; voces.forEach((v, i) => { if (v.cola && v.t < t - .7 && v.t < m) { m = v.t; k = i; } }); if (k >= 0) { S.apagar(voces[k]); voces.splice(k, 1); } else if (n.v < .3) return null; }
  const g = ctx.createGain(); g.connect(B.ch[id]); let amp = Math.pow(.12 + .88 * n.v, 1.7);
  if (!x.sus) return xeno(B, g, n, t, dur, det, amp);
  const q = muestra(x, n); let L = S.buf[q.k]; if (!L) { const v = voz(x); for (const k of (v.capas ? v.capas.map(c => c[1]) : [v.sus, v.p]).filter(Boolean)) if (S.buf[v.c + k]) { L = S.buf[v.c + k]; break; } } if (!L || !L.length) return null; let z = L[0];
  if (L.capas) { /* golpe suave, medio o fuerte: son grabaciones distintas, y nunca la misma dos veces seguidas */ const c = n.v < .42 ? 0 : n.v < .72 ? 1 : 2; let a = x.bat ? L.filter(e => e.root === n.p) : L; if (!a.length) return null; if (!x.bat) { const d = Math.min(...a.map(e => Math.abs(e.root - n.p))); a = a.filter(e => Math.abs(e.root - n.p) < d + .3); } const mc = Math.min(...a.map(e => Math.abs(e.capa - c))); a = a.filter(e => Math.abs(e.capa - c) === mc); z = a[S.rr = ((S.rr || 0) + 1) % a.length]; }
  else if (x.bat) { const p = { 39: 38, 54: 70, 84: 81, 41: 41 }[n.p] || n.p; z = L.find(e => e.root === p); if (!z) return null; } else { const op = L.filter(e => Math.abs(e.root - n.p) < 1.2); if (op.length > 1) z = op[(n.t || 0) % op.length]; else L.forEach(e => { if (Math.abs(e.root - n.p) < Math.abs(z.root - n.p)) z = e; }); }
  const s = ctx.createBufferSource(); s.buffer = z.b; s.playbackRate.value = x.bat ? 1 : Math.pow(2, (n.p - z.root + det / 100) / 12);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = q.c ? Math.min(17500, x.bat || x.f === 'cristal' || x.id === 'ti' || id === 'pn' ? 17500 : 3000 + 15500 * Math.pow(n.v, 1.1)) : Math.min(12000, 1500 + 13500 * Math.pow(n.v, 1.25) + (x.bat || x.f === 'cristal' ? 3500 : 0)); if (q.c) { amp *= x.bat || x.id === 'ti' ? .95 : .74; if (!x.bat && !x.suena && id !== 'pn') s.playbackRate.value *= 1 + (Math.random() - .5) * .0035; } /* un filtro abierto del todo no cambia nada: no se gasta */ if (f.frequency.value >= 17000) s.connect(g); else s.connect(f), f.connect(g);
  const G0 = g.gain; let fin;
  if (x.bat || x.suena || q.corta) { G0.setValueAtTime(amp * (q.corta ? 1.35 : 1), t); fin = t + z.l / s.playbackRate.value; if (n.a === 't') { s.loop = true; s.loopStart = z.a; s.loopEnd = z.z; G0.setValueAtTime(amp * .35, t); G0.linearRampToValueAtTime(amp * 1.1, t + dur); G0.setTargetAtTime(0, t + dur, .12); fin = t + dur + .7; } else if (q.corta && x.stac && dur < .09) { G0.setTargetAtTime(0, t + .16, .06); } s.start(t); }
  else if (id === 'pn') { G0.setValueAtTime(amp * 1.15, t); const r = Math.max(dur * 1.05, .12); G0.setTargetAtTime(0, t + r, q.c ? (n.p > 88 ? .9 : n.p < 48 ? .16 : .11) : n.p < 48 ? .28 : .2); fin = Math.min(t + z.l / s.playbackRate.value, t + r + (n.p > 88 ? 3 : 1.4)); s.start(t); }
  else {
    const lig = n.lig, at = x.lento ? (x.lento === 1 ? .22 : x.lento) : lig ? .07 : x.f === 'cuerda' && dur > 1.1 && n.v < .6 ? .13 : .025, rel = x.lento ? .3 : x.f === 'cuerda' ? (q.c ? .17 : .13) : q.c ? .1 : .075;
    if (z.z) { s.loop = true; s.loopStart = z.a; s.loopEnd = z.z; }
    G0.setValueAtTime(0.0001, t); G0.linearRampToValueAtTime(amp * (dur > 1.6 ? .84 : 1), t + Math.min(at, dur * .5)); if (dur > 1.6) { G0.linearRampToValueAtTime(amp * 1.06, t + dur * .55); G0.linearRampToValueAtTime(amp * .88, t + dur); } G0.setTargetAtTime(0, t + Math.max(dur, at), rel); fin = t + dur + rel * 6; s.start(t, lig ? (q.c ? .11 : .05) : 0);
  }
  s.stop(fin); if (vivo) { const v = { s, g, t, fin, cola: x.suena || id === 'pn' }; voces.push(v); /* al terminar no queda nada conectado: en una obra larga eso se acumulaba y ahogaba al equipo */ s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); s.onended = null; }; } return { s, g };
}
/* Xeno: dos sierras y una cuadrada que respiran; el único instrumento que no es de este mundo */
function xeno(B, g, n, t, dur, det, amp) { const c = B.ctx, f = c.createBiquadFilter(), hz = 440 * Math.pow(2, (n.p - 69 + det / 100) / 12), o = []; f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(120, t); f.frequency.linearRampToValueAtTime(260 + 900 * n.v, t + Math.min(dur * .6, 1.6)); f.frequency.setTargetAtTime(140, t + dur * .8, .4); f.connect(g); [['sawtooth', -7, 1], ['sawtooth', 7, 1], ['square', 0, .5]].forEach(([ty, d, m]) => { const s = c.createOscillator(); s.type = ty; s.frequency.value = hz * m; s.detune.value = d; s.connect(f); s.start(t); s.stop(t + dur + .9); o.push(s); }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * .3, t + .06); g.gain.setTargetAtTime(0, t + dur, .15); if (c === S.ctx) { voces.push({ s: o[0], o, g, t, fin: t + dur + .9 }); o[0].onended = () => { o.forEach(q => q.disconnect()); f.disconnect(); g.disconnect(); }; } return { s: o[0], o, g }; }
S.tocar = (id, p, v, ton, dur) => { const c = S.contexto(); return nota(S.bus, id, { p, v, a: '', t: 0 }, c.currentTime + .005, dur || 30, ton || 0); };
S.apagar = h => { if (!h) return; const t = S.ctx.currentTime; try { h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, .1); (h.o || [h.s]).forEach(s => s.stop(t + .8)); } catch (e) {} };

/* ── Transporte ── */
S.lista = (C, desde) => { const o = [], mt = M.mapaTiempo(C), r = M.azar(C.p.so + 99); let bi = 0; for (const id in C.parts) { bi = 0; const ps = desde ? C.parts[id].filter(n => n.t >= desde) : C.parts[id], fin = {}; ps.forEach(n => { while (bi < C.bars.length - 1 && C.bars[bi + 1].t <= n.t) bi++; const b = C.bars[bi], hum = n.o ?? (r() - .5) * .016, s = Math.max(0, M.aSeg(mt, n.t) + hum), e = n.d ? s + n.d : M.aSeg(mt, n.t + n.l); const lig = M.I[id].sus && !M.I[id].suena && id !== 'pn' && !n.a && fin.t === n.t && fin.l > 1; o.push({ id, s, d: Math.max(.05, e - s), ton: b.ton, n: { p: n.p, v: n.o != null ? n.v : M.clamp(n.v * (1 + (r() - .5) * .08), .05, 1), a: n.a, t: n.t, lig } }); fin.t = n.t + n.l; fin.l = n.l; }); } o.sort((a, b) => a.s - b.s); return { ev: o, mt, dur: C.bars[C.bars.length - 1].e }; };
let tr = null; S.suena = () => !!tr; S.seg = () => { if (!tr) return S.pos || 0; const s = S.ctx.currentTime - tr.t0; return s < 0 && tr.bu && s > -1 && tr.L.dur > 1 && tr.dio ? s + tr.bu : Math.max(0, s); }; S.pos = 0; S.oyentes = [];
S.play = (C, desde, alFin, op = {}) => {
  /* la lista se arma antes de callar lo anterior: así el cambio no deja un hueco */ const c = S.contexto(), L = S.lista(C); S.parar(); if (S.ext) S.canales(C); let i = L.ev.findIndex(e => e.s >= desde - .001); if (i < 0) i = L.ev.length; tr = { t0: c.currentTime + .12 - desde, L, i, alFin, bu: op.bucle ? L.dur : 0, met: op.metro ? C.bars.flatMap(b => { const n = b.len / M.pulso(b.met), k = (b.e - b.s) / n; return Array.from({ length: n }, (_, j) => [b.s + j * k, !j]); }) : null, mi: 0 }; if (tr.met) while (tr.mi < tr.met.length && tr.met[tr.mi][0] < desde - .001) tr.mi++; S.bus.dl.delayTime.value = Math.min(1.6, 60 / C.bars[0].bpm * .75);
  /* notas largas que ya venían sonando */
  L.ev.slice(0, i).forEach(e => { if (e.s + e.d > desde + .4 && !M.I[e.id].suena && e.id !== 'pn') nota(S.bus, e.id, e.n, c.currentTime + .12, e.s + e.d - desde, e.ton); });
  const pulso = mas => { if (!tr) return; let h = c.currentTime - tr.t0 + (mas > 0 ? mas : document.hidden ? 2.5 : MOVIL || !tr.bu && !tr.met ? 1.2 : .35); tr.h = Math.max(tr.h || 0, h); if (op.mas && tr.L.dur - (c.currentTime - tr.t0) < 75) { const t0 = C.dur; op.mas(); const L2 = S.lista(C, t0); if (tr.i > 1500) { tr.L.ev.splice(0, tr.i); tr.i = 0; } for (const e of L2.ev) tr.L.ev.push(e); tr.L.dur = L2.dur; } for (;;) { if (tr.met) while (tr.mi < tr.met.length && tr.met[tr.mi][0] < h) { const [s, f] = tr.met[tr.mi++]; clic(c, Math.max(c.currentTime, tr.t0 + s), f); } if (tr.i >= tr.L.ev.length || tr.L.ev[tr.i].s >= h) { if (tr.bu && h >= tr.bu) { tr.t0 += tr.bu; tr.dio = 1; h -= tr.bu; tr.h = h; tr.i = 0; tr.mi = 0; const yo = tr; if (op.vuelta) setTimeout(() => { if (tr === yo) op.vuelta(); }, Math.max(0, (tr.t0 - c.currentTime) * 1000)); continue; } break; } const e = tr.L.ev[tr.i++], tarde = c.currentTime - tr.t0 - e.s; /* si el equipo se quedó pegado, lo breve que ya pasó no se amontona */ if (tarde > .25 && e.d < tarde + 1) continue; nota(S.bus, e.id, e.n, Math.max(c.currentTime, tr.t0 + e.s), e.d, e.ton); S.oyentes.forEach(f => f(e, tr.t0 + e.s)); } voces = voces.filter(v => v.fin > c.currentTime); if (!tr.bu && c.currentTime - tr.t0 > tr.L.dur + 2.2) { S.parar(); S.pos = 0; alFin && alFin(); } }; tr.id = setInterval(() => pulso(), 90); tr.pulso = pulso; pulso();
};
/* con la pantalla apagada los relojes de la página se duermen; este corre aparte y sigue marcando el compás */
if (G.document && G.Worker) { let w = null; const oculto = () => { if (document.hidden) { if (!tr) return; tr.pulso(3); if (!w) try { w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),400)'], { type: 'text/javascript' }))); w.onmessage = () => { if (tr) tr.pulso(); }; w.onerror = () => { w = null; }; } catch (e) { w = null; } } else { if (w) { w.terminate(); w = null; } if (tr && S.ctx && S.ctx.state !== 'running') S.ctx.resume().catch(() => { }); } }; document.addEventListener('visibilitychange', oculto); }
/* antes de un trabajo pesado, deja unos segundos ya programados */
S.adelanta = s => { if (tr) tr.pulso(s); };
/* lo que de verdad sale por el parlante ahora: descuenta el retardo del equipo */
S.oido = () => Math.max(0, S.seg() - Math.min(.35, S.ctx ? (S.ctx.outputLatency || S.ctx.baseLatency || 0) : 0));
S.base = '';
/* cambia la obra sin cortar el sonido: así el bucle crece capa por capa */
S.cambia = C => { if (!tr) return; const L = S.lista(C), h = Math.max(S.ctx.currentTime - tr.t0 + .35, tr.h || 0); /* lo ya programado no se repite */ tr.L = L; tr.i = L.ev.findIndex(e => e.s >= h); if (tr.i < 0) tr.i = L.ev.length; if (tr.bu) tr.bu = L.dur; };
function clic(c, t, f) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f ? 1760 : 1175; g.gain.setValueAtTime(f ? .13 : .07, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .07); }
S.parar = () => { if (!tr) return; S.pos = S.seg(); clearInterval(tr.id); tr = null; if (S.ext) { try { S.ext.o.clear && S.ext.o.clear(); for (let c = 0; c < 16; c++) S.ext.o.send([176 | c, 123, 0]); } catch (e) { } } const t = S.ctx.currentTime; voces.forEach(v => { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .05); (v.o || [v.s]).forEach(s => s.stop(t + .35)); } catch (e) {} }); voces = []; };
S.nivel = () => { if (!S.bus || !S.bus.ana) return 0; const a = S._a = S._a || new Uint8Array(128); S.bus.ana.getByteFrequencyData(a); let s = 0; for (let i = 1; i < 60; i++) s += a[i]; return s / 59 / 255; };

/* ── Render a archivo, por tramos: no necesita tener toda la obra en memoria ── */
S.render = async (C, prog, cancel) => {
  const sr = 44100, L = S.lista(C), tramo = 16, cola = 12, tot = Math.ceil((L.dur + 4) * sr), out = new Int16Array(tot * 2), arr = [new Float32Array((tramo + cola) * sr), new Float32Array((tramo + cola) * sr)]; let i = 0;
  for (let t = 0; t < L.dur + 4; t += tramo) {
    if (cancel && cancel()) throw new Error('cancelado'); const oc = new OfflineAudioContext(2, (tramo + cola) * sr, sr), B = cadenaSeca(oc); B.dl.delayTime.value = Math.min(1.6, 60 / C.bars[0].bpm * .75);
    while (i < L.ev.length && L.ev[i].s < t + tramo) { const e = L.ev[i++]; nota(B, e.id, e.n, Math.max(0, e.s - t), e.d, e.ton); }
    const r = await oc.startRendering(), n = tramo * sr, o = Math.floor(t * sr); for (let c = 0; c < 2; c++) { const d = r.getChannelData(c), a = arr[c]; for (let k = 0; k < d.length; k++) a[k] += d[k]; }
    S._e = S._e ?? 0; for (let k = 0; k < n && o + k < tot; k++) { const l = arr[0][k], q = arr[1][k], m = Math.max(Math.abs(l), Math.abs(q)); S._e = m > S._e ? S._e + (m - S._e) * .02 : S._e * .99994; const g = S.plano ? .62 : S._e > .42 ? Math.pow(.42 / S._e, .62) : 1; for (let c = 0; c < 2; c++) { let y = (c ? q : l) * g * 1.45; y = Math.abs(y) > .8 ? Math.sign(y) * (.8 + .19 * Math.tanh((Math.abs(y) - .8) / .19)) : y; out[(o + k) * 2 + c] = y * 32700; } }
    arr.forEach(a => { a.copyWithin(0, n); a.fill(0, a.length - n < cola * sr ? cola * sr : a.length - n); }); prog && prog(Math.min(1, (t + tramo) / (L.dur + 4)));
  } S._e = 0; return { pcm: out, sr };
};
function cadenaSeca(oc) { const B = cadena(oc, oc.destination); B.sal.disconnect(); B.sal.connect(oc.destination); return B; }
S.expresion = x => { if (S.bus) S.bus.sal.gain.setTargetAtTime(.62 * S.vol * x, S.ctx.currentTime, .06); };
G.Sonido = S;
})(window);
