/* ============================================================================
   NÚCLEO FUNK · la banda
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   Toca lo que escribe compositor.js con instrumentos grabados de verdad (créditos y licencias
   en CREDITOS.md). Sintetizados quedan solo los que siempre fueron eléctricos: el bajo de la
   nave, el órgano y el silbo.

     const n = NucleoFunk.crear(ctx, destino);
     await n.cargar();  n.iniciar();
     n.cuadro(dt)                  en cada cuadro: entrega los golpes justo cuando suenan
     n.alGolpe = (quien, fuerza, evento) => {}
     n.fase()                      { paso, pulso, bpm, seccion, ritmo… } del instante que se oye
     n.mundo({ energia, altura })  0 a 1: lo que pasa en el planeta entra en la música
     n.groove({ swing, peso, carne, quedar })   de quien escucha: recto o con vaivén, empujado o recostado, hueso o carne
     n.ir('uno')                   pasa a otro ritmo al terminar la frase
     n.banda({ rhodes: 1, bronces: 0 })   quién toca: 1 sí, 0 no, sin nombrar lo decide el compositor. { voz: 'slap' } elige el bajo
     n.secuencia([0, 0, 5, 5])     los acordes que recorre la banda, un compás cada uno, en semitonos; null: libre
     n.pieza(p)                    toca una pieza propia en vez del compositor: p.compas(i) entrega el compás i. n.pieza(null) la suelta
     n.reescribe()                 la pieza cambió: lo que aún no suena se vuelve a escribir
     n.prueba(evento).suelta()     una nota ahora mismo, para tocar en vivo
   ========================================================================== */
(function (raiz) {
'use strict';
const AQUI = (() => { try { return document.currentScript.src.replace(/[^/]*$/, ''); } catch (_) { return 'funk/'; } })();
const PRIMERO = ['bat', 'bajo_c', 'bajo_x', 'bajo', 'guit_c', 'guit_x', 'perc', 'slap', 'clav'], DESPUES = ['trq', 'tbo', 'tes', 'bar', 'tub', 'guit', 'rhodes', 'tbo_c', 'trq_l', 'tbo_l', 'tes_l', 'solo', 'tub_l', 'bar_l', 'alto', 'tbo_g'];
const LARGOS = new Set(['bajo', 'guit', 'solo', 'rhodes', 'alto', 'clav', 'trq', 'trq_l', 'tbo', 'tbo_l', 'tbo_c', 'tbo_g', 'tes', 'tes_l', 'bar', 'bar_l', 'tub', 'tub_l']);
/* la fila de bronces: cada músico tiene su registro, su lugar, su atraso (ms) y una afinación apenas propia (centésimas) */
const FILA = { trq: { lo: 53, hi: 86, pan: .30, tarde: 0, cen: 4, a: .50 }, tr2: { de: 'trq', lo: 53, hi: 86, pan: .12, tarde: 9, cen: -8, a: .36 }, tes: { lo: 45, hi: 86, pan: -.08, tarde: 5, cen: -3, a: .50 }, tbo: { lo: 40, hi: 67, pan: -.32, tarde: 8, cen: 5, a: .58 }, bar: { lo: 36, hi: 68, pan: -.18, tarde: 6, cen: -5, a: .46 } };
/* dónde cae cada mano respecto del reloj, en milisegundos: el bombo es el reloj, el bajo se recuesta,
   la caja llega un pelo tarde y la guitarra empuja. Ahí vive el groove */
const RELOJ = { bombo: 0, caja: 7, hh: -3, bajo: 5, g1: -4, g2: -2, g3: 3, clav: -2, perc: 2, bronces: 9, solo: 13, organo: 2, rhodes: 5 };
/* cuánto se deja caer hacia atrás cada mano cuando el groove se recuesta (ms); al revés, empujan */
const CAIDA = { bombo: 0, hh: 6, caja: 24, aro: 24, bajo: 17, g1: 12, g2: 12, g3: 12, clav: 14, perc: 8, bronces: 22, solo: 26, organo: 16, rhodes: 20 };

function crear(ctx, destino, op) {
  op = op || {}; const ligero = !!op.ligero, base = op.base || AQUI, SP = {}, golpes = [], cola = [];
  const comp = raiz.FunkCompositor.Compositor(op.semilla, { ritmo: op.ritmo });
  let propia = null, nComp = 0, hasta = 0, gan = 1, vivos = null, andando = false, tSig = 0, marca = [], reloj = null, listo = false, energia = .5, altura = 0, turno = {}, peso = 0, moog = null, silbo = null, az = raiz.FunkCompositor.Azar(op.semilla || 7);

  /* ── la mesa ─────────────────────────────────────────────────────────────── */
  const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const F = (t, f, q, g) => { const b = ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; if (q !== undefined) b.Q.value = q; if (g !== undefined) b.gain.value = g; return b; };
  const C = (u, r, a, s) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = u; c.ratio.value = r; c.attack.value = a; c.release.value = s; c.knee.value = 8; return c; };
  const P = p => { if (!ctx.createStereoPanner) return G(1); const n = ctx.createStereoPanner(); n.pan.value = p; return n; };
  const tibia = (k, sesgo) => { const w = ctx.createWaveShaper(), n = 1025, c = new Float32Array(n), z = Math.tanh(k * (sesgo || 0)); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = (Math.tanh(k * (x + (sesgo || 0))) - z) / Math.tanh(k); } w.curve = c; w.oversample = ligero ? 'none' : '2x'; return w; };
  const hilo = (...n) => { for (let i = 0; i + 1 < n.length; i++) n[i].connect(n[i + 1]); return n[0]; };

  const salida = G(1), aire = F('lowpass', 19000, .3), suma = G(.78); hilo(suma, aire, salida); salida.connect(destino);
  const sala = ctx.createConvolver(), salaE = G(1), salaV = G(.9);
  { const s = ligero ? .8 : 1.25, n = Math.floor(ctx.sampleRate * s), b = ctx.createBuffer(2, n, ctx.sampleRate), q = raiz.FunkCompositor.Azar(33);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .55 - t * .42; y += ((q() * 2 - 1) - y) * k; d[i] = y * Math.pow(1 - t, 3.2) * (i < 500 ? i / 500 : 1); } }
    sala.buffer = b; hilo(salaE, F('highpass', 260), sala, salaV, suma); }
  const eco = ctx.createDelay(1.2), ecoE = G(1), ecoR = G(.32); eco.delayTime.value = .42; hilo(ecoE, eco, F('lowpass', 2600), ecoR, eco); { const v = G(.5); eco.connect(v); v.connect(suma); v.connect(salaE); }

  const canal = {};
  function tira(nom, ent, sal, pan, env, ecoS) { const vol = G(1), p = P(pan || 0); sal.connect(vol); hilo(vol, p, suma); if (env) { const e = G(env); p.connect(e); e.connect(salaE); } if (ecoS) { const e = G(ecoS); vol.connect(e); e.connect(ecoE); } canal[nom] = { ent, vol }; }
  { // el bajo: limpio al centro, y al lado la misma señal pasada por válvulas
    const e = G(1), cpr = C(-20, 4, .006, .13), s = G(1);
    hilo(e, F('highpass', 30), F('peaking', 62, .8, 3), F('peaking', 190, .8, -2), F('peaking', 340, 1, -2.5), F('peaking', 1100, .9, 2.5), cpr);
    hilo(cpr, F('lowpass', 5200, .4), s); hilo(cpr, F('highpass', 160), G(1.5), tibia(3.2, .12), F('lowpass', 2700), G(.26), s); tira('bajo', e, s, 0, .015); }
  { // la batería: la mesa y una copia aplastada por debajo, para que empuje sin perder el golpe
    const e = G(1), s = G(1); hilo(e, F('peaking', 65, .9, 2), F('peaking', 380, .8, -3), F('highshelf', 6500, 0, 4), s); hilo(e, C(-30, 10, .002, .09), tibia(1.8), G(.34), s); tira('bat', e, s, 0, .07); }
  { const e = G(1); const s = hilo(e, F('highpass', 190)); const h = F('highshelf', 6000, 0, 1); e.disconnect(); hilo(e, F('highpass', 190), h); tira('perc', e, h, 0, .16); }
  const caja6x12 = (e, dr, lp) => { const s = G(1); hilo(e, F('highpass', 130), F('peaking', 420, .9, -3), G(1), tibia(dr, .06), F('peaking', 2400, .9, 4), F('lowpass', lp, .5), s); return s; };
  { const e = G(1); tira('g1', e, caja6x12(e, 1.6, 7200), -.68, .08); }
  let wah2, wahC;
  { const e = G(1), s = G(1); wah2 = F('bandpass', 900, 2.6); hilo(e, F('highpass', 160), wah2, G(2.4), s); hilo(e, F('highpass', 700), G(.22), s); tira('g2', e, s, .62, .08); }
  { const e = G(1); tira('g3', e, caja6x12(e, 1.2, 5600), .4, .1); }
  { const e = G(1), s = G(1); wahC = F('bandpass', 1000, 2.2); hilo(e, F('highpass', 130), wahC, G(1.9), s); hilo(e, F('highpass', 500), F('highshelf', 3000, 0, 3), G(.4), s); tira('clav', e, s, .46, .06); }
  { const e = G(1), s = P(0), l = ctx.createOscillator(), lg = G(.45); l.frequency.value = 4.6; hilo(l, lg); if (s.pan) lg.connect(s.pan); l.start(); hilo(e, F('highpass', 110), tibia(1.3, .1), F('highshelf', 2500, 0, 2), s); tira('rhodes', e, s, 0, .16); }
  let giro;
  { const e = G(1), d = ctx.createDelay(.05), lg = G(.0011), am = G(1), ag = G(.16); d.delayTime.value = .006; giro = ctx.createOscillator(); giro.frequency.value = .9; hilo(giro, lg); lg.connect(d.delayTime); hilo(giro, ag); ag.connect(am.gain); giro.start();
    hilo(e, tibia(1.7, .08), F('highpass', 160), d, am, F('lowpass', 5200)); const fin = F('peaking', 900, .8, 2); am.disconnect(); hilo(am, F('lowpass', 5200), fin); tira('organo', e, fin, -.2, .2); }
  { // los bronces: en una sala chica, con las primeras paredes a cada lado y la cinta apenas pasada
    const e = G(1), s = G(1), c = C(-19, 2.6, .018, .17); hilo(e, F('highpass', 75), F('peaking', 330, .9, -2), F('peaking', 1700, .8, 2), F('highshelf', 4200, 0, 4), c, tibia(1.25, .08), s);
    [[.0113, -.8, .20], [.0171, .8, .18], [.0289, -.4, .12]].forEach(([r, p, g]) => { const dl = ctx.createDelay(.05); dl.delayTime.value = r; hilo(c, dl, F('lowpass', 4200), G(g), P(p), s); }); tira('bronces', e, s, 0, .24); }
  { const e = G(1), s = G(1), pre = G(2.6); hilo(e, F('highpass', 220), F('peaking', 850, .8, 4), pre, tibia(5, .1), F('peaking', 2600, 1, 3), F('lowpass', 4300, .7), G(.5), s); tira('solo_e', e, s, .1, .22, .3); }   // guitarra solista, con el ampli arriba
  { const e = G(1), s = C(-20, 3, .01, .15); hilo(e, F('highpass', 150), F('peaking', 3000, .8, 2), s); tira('solo_l', e, s, .08, .26, .16); }
  // equilibrio de la mezcla, medido con la banda sonando
  const NIVEL = { bajo: .9, bat: 1.05, perc: .8, g1: 1.2, g2: 2, g3: 1.3, clav: 1.15, rhodes: .85, organo: .44, bronces: .62, solo_e: .34, solo_l: .5 };
  const abierto = {}; for (const k in canal) { canal[k].vol.gain.value = NIVEL[k]; abierto[k] = 1; }

  /* ── instrumentos ────────────────────────────────────────────────────────── */
  async function traer(n) {
    const r = await fetch(base + 'snd/' + n + '.mp3'); if (!r.ok) throw new Error(n); const ab = await r.arrayBuffer();
    const Off = raiz.OfflineAudioContext || raiz.webkitOfflineAudioContext, dc = ligero && LARGOS.has(n) ? new Off(1, 1, 28000) : ctx;
    const b = await new Promise((si, no) => { const p = dc.decodeAudioData(ab, si, no); if (p && p.then) p.then(si, no); });
    // la chispa del principio dice cuánto retrasó el decodificador de este navegador
    const d = b.getChannelData(0); let k = 0, m = 0, i = 0; const tope = Math.min(d.length, b.sampleRate * .2); while (i < tope && Math.abs(d[i]) < .25) i++; for (const z = Math.min(tope, i + 60); i < z; i++) { const a = Math.abs(d[i]); if (a > m) { m = a; k = i; } }
    SP[n] = { b, off: k / b.sampleRate - .05, L: INDICE[n] };
  }
  let INDICE = null, cargando = null, avance = 0;
  function cargar() {
    return cargando || (cargando = (async () => {
      INDICE = op.indice || await (await fetch(base + 'snd/index.json')).json(); const tot = PRIMERO.length + DESPUES.length;
      const uno = n => traer(n).then(() => { avance += 1 / tot; }, e => { console.warn('Núcleo Funk: no llegó', n, e); });
      await Promise.all(PRIMERO.map(uno)); listo = true;
      const resto = (async () => { for (const n of DESPUES) await uno(n); })(); if (op.todo) await resto;
    })().catch(e => { cargando = null; throw e; }));
  }
  function busca(sp, m, v, filtro) {
    const S = SP[sp]; if (!S) return null; let c = S.L; if (filtro) c = c.filter(filtro);
    if (v !== undefined) { const cap = [...new Set(c.map(x => x.v))].sort(); const q = cap[Math.min(cap.length - 1, Math.floor(v * cap.length * .999))]; c = c.filter(x => x.v === q); }
    if (m !== undefined) { let d = 99; c.forEach(x => { d = Math.min(d, Math.abs(x.m - m)); }); c = c.filter(x => Math.abs(x.m - m) < d + .45); }
    if (!c.length) return null; const k = sp + (m === undefined ? c[0].k || '' : Math.round(c[0].m)); turno[k] = (turno[k] || 0) + 1; return { S, x: c[turno[k] % c.length] };
  }
  const vive = (g, ...s) => { if (vivos) vivos.push([g, s]); };
  function toca(sp, o) {      // o: t, m, v, d, a(ganancia), sal, b(bend), vib, cae, sube, filtro, ata, rel, capa
    const r = busca(sp, o.m, o.capa === undefined ? o.v : o.capa, o.filtro); if (!r) return; const { S, x } = r;
    if (x.o && !o.desde) o.t = Math.max(ctx.currentTime, o.t - x.o);          // el dedo toca la cuerda antes de que la nota hable: se adelanta justo eso
    const de = Math.min(o.desde || 0, x.d * .4), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = S.b; const rt = o.m === undefined ? (o.rt || 1) : Math.pow(2, (o.m + (o.cen || 0) / 100 - x.m) / 12), max = (x.d - de) / rt * (o.curva ? .74 : .985);
    const d = Math.min(o.d === undefined ? max : o.d, max), rel = o.rel === undefined ? .05 : o.rel, fin = Math.min(d + rel, max), a = gan * o.a * Math.pow(o.v === undefined ? 1 : o.v, 1.35), at = o.ata || .0015;
    if (o.b || o.vib || o.cae || o.sube || o.curva) {
      const n = Math.max(8, Math.ceil(fin * 80)), c = new Float32Array(n);
      for (let i = 0; i < n; i++) { const t = i / (n - 1) * fin; let p = o.b ? o.b * Math.exp(-Math.pow(t / (.055 + Math.min(.09, d * .1)), 2)) : 0;
        if (o.vib && t > .22) p += Math.sin((t - .22) * 6.283 * 5.6) * .32 * Math.min(1, (t - .22) / .35); if (o.cae && t > d * .45) p -= Math.pow((t - d * .45) / (fin - d * .45), 1.7) * 7; if (o.sube && t > d * .3) p += Math.pow((t - d * .3) / (fin - d * .3), 2) * 3.5; if (o.curva) p += o.curva(i / (n - 1), t); c[i] = rt * Math.pow(2, p / 12); }
      s.playbackRate.value = c[0]; s.playbackRate.setValueCurveAtTime(c, o.t, fin);
    } else s.playbackRate.value = rt;
    g.gain.setValueAtTime(0, o.t); g.gain.linearRampToValueAtTime(a, o.t + at); if (o.crece) { g.gain.setValueAtTime(a * .8, o.t + .09); g.gain.linearRampToValueAtTime(a * .3, o.t + .2); g.gain.linearRampToValueAtTime(a * 1.05, o.t + d); } else g.gain.setValueAtTime(a, o.t + Math.max(at, d)); g.gain.linearRampToValueAtTime(0, o.t + fin + .002);
    if (o.brilla) { const f = F('lowpass', o.brilla[0], .5); f.frequency.setValueAtTime(o.brilla[0], o.t); f.frequency.exponentialRampToValueAtTime(o.brilla[1], o.t + Math.max(.05, d * .92)); s.connect(f); f.connect(g); } else s.connect(g); if (o.pan && ctx.createStereoPanner) { const p = P(o.pan); g.connect(p); p.connect(o.sal); } else g.connect(o.sal);
    s.start(o.t, Math.max(0, x.t + S.off + de), Math.min(x.d - de, (fin + .02) * rt * 1.5)); s.stop(o.t + fin + .03); vive(g, s);
  }
  function tuba(t, m, v, d) {                     // el bajo del paquidermo: cuerda, metal una octava bajo su registro, y la planta del pie
    const J = canal.bajo.ent, dd = Math.min(d, 1.1); toca('bajo', { t, m, v, a: .74, sal: J, d: dd, rel: .07 }); const S = d < .34 && SP.tub ? 'tub' : SP.tub_l ? 'tub_l' : SP.tub ? 'tub' : null; if (S) toca(S, { t: t + .003, m, v, capa: v, a: .62, sal: J, d: dd, rel: .10, ata: .006 });
    const s = ctx.createOscillator(), g = G(0), f = hz(m); s.frequency.setValueAtTime(f * 1.9, t); s.frequency.exponentialRampToValueAtTime(f, t + .055); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.24 * v * gan, t + .005); g.gain.setTargetAtTime(0, t + .05, .06 + dd * .2); s.connect(g); g.connect(J); s.start(t); s.stop(t + dd + .6); vive(g, s);
  }
  /* un músico de la fila. c: corta · f: larga que cae · l: larga que crece · d: larga que sube al final */
  function metal(q, t, m, v, d, art, sal, gan) {
    const M = FILA[q], n = M.de || q; if (!SP[n] && !SP[n + '_l']) return; while (m > M.hi) m -= 12; while (m < M.lo) m += 12;
    const o = { t: t + (M.tarde + gauss() * 4) / 1000, m, v, capa: lim01(v * v * 1.05 + (az() - .5) * .22), cen: M.cen + (az() - .5) * 9, a: M.a * gan, sal, pan: M.pan };
    if ((art === 'c' && d < .42 || !SP[n + '_l']) && SP[n]) { toca(n, Object.assign(o, { d: Math.max(.085, d * 1.12), rel: .055, b: az() < .22 ? -.4 : 0 })); return; }
    if (art === 'f' && n === 'tbo' && SP.tbo_c && m > 41 && m < 61) { toca('tbo_c', Object.assign(o, { capa: .9, rel: .08 })); return; }      // la caída de vara, tal como se grabó
    const L = n + '_l'; Object.assign(o, { capa: .95, d, rel: art === 'c' ? .07 : .13, b: -(.35 + az() * .5) });
    if (art === 'f') { o.cae = 1; o.d = Math.max(d, .42); } else if (art === 'd') o.sube = 1; else if (art === 'l') { o.crece = 1; o.brilla = [700 + v * 500, 9500]; }
    toca(L, o);
  }
  const lim01 = x => Math.max(0, Math.min(.999, x));
  let ulSolo = { voz: '', fin: -9, m: 0 };
  function canta(t, e, d) {                       // el solista: ataca, liga, y solo vibra en las notas que lo piden
    const n = { ten: 'tes', tbn: 'tbo' }[e.voz], hueco = t - ulSolo.fin, liga = ulSolo.voz === n && hueco < .06 && hueco > -.12 && Math.abs(e.m - ulSolo.m) <= 7 && e.m !== ulSolo.m, larga = SP[n + '_l'], pr = ulSolo.m; ulSolo = { voz: n, fin: t + d, m: e.m };
    if (!liga && d < .24 && SP[n]) { toca(n, { t, m: e.m, v: e.v, capa: lim01(e.v), a: .74, sal: canal.solo_l.ent, d: d * 1.1, rel: .05, cen: (az() - .5) * 8, b: e.b || 0 }); return; } if (!larga) return;
    toca(n + '_l', { t, m: e.m, v: e.v, capa: n === 'tes' && d > .7 ? 0 : .95, a: .72, sal: canal.solo_l.ent, d, rel: .085, cen: (az() - .5) * 8, desde: liga ? .11 : 0, ata: liga ? .028 : .005, b: liga ? lim2(pr - e.m) : e.b || (d > .3 ? -.45 : 0), vib: n === 'tbo' && d > .7 ? 1 : 0, brilla: d > .5 ? [2600 + e.v * 2500, 8500] : 0 });
  }
  const lim2 = x => Math.max(-3, Math.min(3, x));
  /* el barrito: trombón y saxo barítono con la garganta abierta. Sube, tiembla y se derrumba, como lo hacen los trombonistas */
  function barrita(t, m, v, d) {
    const am = G(.66), ao = ctx.createOscillator(), ag = G(.34), sal = G(.9); ao.frequency.setValueAtTime(23, t); ao.frequency.linearRampToValueAtTime(31, t + d * .4); ao.frequency.linearRampToValueAtTime(19, t + d); hilo(ao, ag); ag.connect(am.gain); ao.start(t); ao.stop(t + d + .3); hilo(am, tibia(2.6, .1), F('peaking', 1250, 1, 5), sal, canal.bronces.ent); { const e = G(.5); sal.connect(e); e.connect(salaE); }
    const grito = (alto, tiembla) => (u, s) => (u < .24 ? -9 + (9 + alto) * Math.sin(u / .24 * 1.571) : u < .62 ? alto - (u - .24) * 2.4 : alto - .9 - Math.pow((u - .62) / .38, 1.5) * 13) + Math.sin(s * 41) * tiembla; let k = m; while (k > 65) k -= 12;
    if (SP.tbo_l) { toca('tbo_l', { t, m: k, v, capa: .99, a: .8, sal: am, d, rel: .12, ata: .02, curva: grito(5, .35) }); toca('tbo_l', { t: t + .022, m: k - 5, v, capa: .99, a: .5, sal: am, d: d * .94, rel: .12, ata: .03, cen: 14, curva: grito(4, .5) }); }
    if (SP.tbo_g) toca('tbo_g', { t: t + .01, m: Math.min(60, k), v, capa: .9, a: .34, sal: am, d: d * .9, rel: .1, ata: .02, curva: grito(4, .2) }); if (SP.bar_l) toca('bar_l', { t: t + .03, m: k - 12, v, capa: .9, a: .4, sal: am, d, rel: .16, ata: .04, curva: grito(3, .3) });
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function bajoNave(t, m, v, d) {                 // el bajo de la nave: tres osciladores y un filtro que abre la boca
    const o = [['sawtooth', 1], ['sawtooth', 1.006], ['square', .5]], f = F('lowpass', 200, 7), f2 = F('lowpass', 200, .7), g = G(0), fr = hz(m), de = moog || fr; moog = fr;
    const pico = 420 + v * 1500 * (.6 + energia * .7); [f, f2].forEach(q => { q.frequency.setValueAtTime(130, t); q.frequency.exponentialRampToValueAtTime(pico, t + .025); q.frequency.setTargetAtTime(190, t + .03, .11 + d * .12); });
    g.gain.setValueAtTime(0, t); vive(g); g.gain.linearRampToValueAtTime(.3 * v * gan, t + .004); g.gain.setValueAtTime(.3 * v * gan, t + Math.max(.02, d)); g.gain.linearRampToValueAtTime(0, t + d + .05);
    o.forEach(([w, r], i) => { const s = ctx.createOscillator(), q = G(i === 2 ? .7 : .46); s.type = w; s.frequency.setValueAtTime(de * r, t); s.frequency.exponentialRampToValueAtTime(fr * r, t + .035); s.connect(q); q.connect(f); s.start(t); s.stop(t + d + .07); }); hilo(f, f2, g, canal.bajo.ent);
  }
  function silba(t, m, v, d, vib) {               // el silbo agudo que se desliza de nota en nota
    const s = ctx.createOscillator(), s2 = ctx.createOscillator(), g = G(0), f = F('lowpass', 3400, 2), fr = hz(m), de = silbo || fr; silbo = fr; s.type = 'sawtooth'; s2.type = 'sine';
    const l = ctx.createOscillator(), lg = G(0); l.frequency.value = 5.8; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib ? fr * .013 : fr * .003, t + .3); hilo(l, lg); [s, s2].forEach(q => { q.frequency.setValueAtTime(de, t); q.frequency.exponentialRampToValueAtTime(fr, t + .07); lg.connect(q.frequency); q.start(t); q.stop(t + d + .1); }); l.start(t); l.stop(t + d + .1);
    g.gain.setValueAtTime(0, t); vive(g); g.gain.linearRampToValueAtTime(.16 * v * gan, t + .015); g.gain.setValueAtTime(.16 * v * gan, t + d); g.gain.linearRampToValueAtTime(0, t + d + .08); const h = G(.25); hilo(s, h, f); s2.connect(f); hilo(f, g, canal.solo_l.ent);
  }
  const onda = (() => { const a = new Float32Array(17), R = { 1: .8, 2: .9, 3: .75, 4: .5, 6: .3, 8: .22, 12: .1, 16: .1 }; for (const k in R) a[k] = R[k]; return ctx.createPeriodicWave(new Float32Array(17), a); })();
  function tubo(t, m, v, d, b) {
    const s = ctx.createOscillator(), g = G(0), c = ctx.createOscillator(), cg = G(0); s.setPeriodicWave(onda); const f = hz(m - 12); s.frequency.value = f; if (b) { s.frequency.setValueAtTime(f * Math.pow(2, b / 12), t); s.frequency.setTargetAtTime(f, t, .03); }
    g.gain.setValueAtTime(0, t); vive(g); g.gain.linearRampToValueAtTime(.14 * v * gan, t + .006); g.gain.setValueAtTime(.14 * v * gan, t + Math.max(.01, d)); g.gain.linearRampToValueAtTime(0, t + d + .025);
    c.frequency.value = f * 6; cg.gain.setValueAtTime(Math.max(.0006, .05 * v * gan), t); cg.gain.exponentialRampToValueAtTime(.0005, t + .16); s.connect(g); c.connect(cg); g.connect(canal.organo.ent); cg.connect(canal.organo.ent); s.start(t); s.stop(t + d + .04); c.start(t); c.stop(t + .18);
  }
  const PAN = { hh: .22, hhm: .22, hha: .22, hhp: .22, ride: -.3, bell: -.3, crash: -.35, toma: -.2, tomb: .3, conga_a: -.4, conga_m: -.4, conga_p: -.4, tumba: -.55, bongo_a: .5, bongo_b: .5, cencerro: .35, shaker_d: .6, shaker_u: .6, cabasa: -.6, pandero: .55, claves: -.3, palmas: 0, triangulo: .5, agogo_a: .4, agogo_b: .4, silbato: -.3, arbol: .3 };
  const PESO = { bombo: 1.15, caja: 1, aro: 1, canto: .8, buzz: .7, hh: .52, hhm: .42, hha: .42, hhp: .36, ride: .34, bell: .3, crash: .42, toma: .9, tomb: 1, shaker_d: .5, shaker_u: .5, cabasa: .5, palmas: 1.1, claves: .6, triangulo: .5, silbato: .5, arbol: .6, pandero: .6 };

  function suena(e, t, st) {
    const d = Math.max(.03, (e.d || .5) * st), J = canal; gan = e.g === undefined ? 1 : e.g;
    switch (e.i) {
      case 'bat': { const c = busca(SP.bat ? 'bat' : '', undefined, e.v, x => x.k === e.k); if (!c) return; toca('bat', { t, v: .35 + e.v * .65, capa: e.v, a: PESO[e.k] || 1, sal: J.bat.ent, filtro: x => x.k === e.k, pan: PAN[e.k], d: e.k === 'hh' ? .16 : undefined, rel: .02 }); break; }
      case 'perc': toca('perc', { t, v: e.v, capa: .5, a: (PESO[e.k] || 1), sal: J.perc.ent, filtro: x => x.k === e.k, pan: PAN[e.k], rt: 1 + (az() - .5) * .02 }); break;
      case 'bajo':
        if (e.a === 'x') { toca('bajo_x', { t, v: e.v, capa: .1, a: e.voz === 'slap' ? .95 : .75, sal: J.bajo.ent, filtro: x => x.v === 1, d: .11, rel: .03 }); break; }
        if (e.voz === 'moog') { bajoNave(t, e.m, e.v, d); break; }
        if (e.voz === 'slap') { const pop = e.a === 'pop'; toca('slap', { t, m: e.m, v: e.v, capa: pop ? .99 : 0, a: pop ? .68 : .74, sal: J.bajo.ent, d, rel: .04, b: e.b, filtro: x => x.v === (pop ? 3 : 2) }); toca('bajo', { t, m: e.m, v: e.v, capa: .99, a: pop ? .22 : .44, sal: J.bajo.ent, d, rel: .04, b: e.b }); break; }
        if (e.voz === 'tuba') { tuba(t, e.m, e.v, d); break; }
        if (e.a === 'c' && d < .3) toca('bajo_c', { t, m: e.m, v: e.v, a: 1.0, sal: J.bajo.ent, d, rel: .035 }); else toca('bajo', { t, m: e.m, v: e.v, a: 1, sal: J.bajo.ent, d, rel: .045, b: e.b }); break;
      case 'g1':
        if (e.a === 'x') toca('guit_x', { t, v: e.v, capa: .5, a: .9, sal: J.g1.ent, d: .05, rel: .03, rt: e.up ? 1.12 : 1 });
        else { const l = e.up ? e.ms.slice().reverse().slice(0, 3) : e.ms; l.forEach((m, i) => toca(d > .13 ? 'guit' : 'guit_c', { t: t + i * (e.up ? .006 : .0085), m, v: e.v * (1 - i * .05), a: .6, sal: J.g1.ent, d, rel: .03, b: e.b })); } break;
      case 'g2': { const w = wah2.frequency, hi = 700 + e.v * 1500 * (e.s % 4 < 2 ? 1 : .55); w.setTargetAtTime(hi, t, .02); w.setTargetAtTime(520, t + .06, .07); toca(e.larga ? 'guit' : 'guit_c', { t, m: e.m, v: e.v, a: 1, sal: J.g2.ent, d: e.larga ? d : Math.min(d, .16), rel: .04, b: e.b }); break; }
      case 'g3': toca(e.larga ? 'guit' : 'guit_c', { t, m: e.m, v: e.v, a: .9, sal: J.g3.ent, d: e.larga ? d : Math.min(d, .2), rel: .04, b: e.b }); break;
      case 'clav': { const w = wahC.frequency; w.setTargetAtTime(500 + e.v * 2100, t, .012); w.setTargetAtTime(480, t + .04, .09); toca('clav', { t, m: e.m, v: e.v, capa: 0, a: .8, sal: J.clav.ent, d: e.larga ? d : Math.min(d, .22), rel: .025 }); break; }
      case 'rhodes': e.ms.forEach((m, i) => toca('rhodes', { t: t + i * .004, m, v: e.v, a: .42, sal: J.rhodes.ent, d, rel: .12 })); break;
      case 'organo': giro.frequency.setTargetAtTime(e.sube || d < .3 ? 6.4 : .9, t, .7); e.ms.forEach(m => tubo(t, m, e.v, d)); break;
      case 'bronces': { const J1 = J.bronces.ent, [A1, B1, C1] = [e.ms[0], e.ms[1] || e.ms[0], e.ms[2] || e.ms[1] || e.ms[0]], alto = A1 < 60 && !e.grave ? A1 + 12 : A1, v = lim01(e.v * (.88 + az() * .16));
        if (e.un) { metal('trq', t, alto, v, d, e.a, J1, 1); metal('tes', t, alto - 12, v, d, e.a, J1, 1.1); metal('tbo', t, alto - 12, v, d, e.a, J1, 1.1); metal('bar', t, alto - 24, v, d, e.a, J1, 1.15); }      // todos la misma línea, en octavas
        else { metal('trq', t, alto, v, d, e.a, J1, 1); metal('tes', t, B1, v, d, e.a, J1, 1); metal('tbo', t, C1, v, d, e.a, J1, 1); metal('bar', t, C1 - 12, v, d, e.a, J1, .95); }
        if (!ligero) metal('tr2', t, e.un ? alto : B1 < 60 ? B1 + 12 : B1, v, d, e.a, J1, 1); break; }
      case 'barrito': barrita(t, e.m, e.v, Math.min(1.7, d)); break;
      case 'solo': { const o = { t, m: e.m, v: e.v, d, b: e.b, vib: e.vib };
        if (e.voz === 'silbo') silba(t, e.m - 12, e.v, d, e.vib); else if (e.voz === 'organo') tubo(t, e.m, e.v * 2, d, e.b);
        else if (e.voz === 'solo') toca('solo', Object.assign(o, { a: .7, sal: J.solo_e.ent, rel: .06 })); else if (e.voz === 'rhodes') toca('rhodes', { t, m: e.m, v: e.v, a: .8, sal: J.solo_l.ent, d: d + .1, rel: .1 }); else if (e.voz === 'clav') toca('clav', { t, m: e.m, v: e.v, capa: 0, a: .9, sal: J.solo_l.ent, d, rel: .04, b: e.b });
        else if (e.voz === 'ten' || e.voz === 'tbn') canta(t, e, d); else toca(e.voz, Object.assign(o, { a: .8, capa: .9, sal: J.solo_l.ent, rel: .07, ata: .006, b: e.b || (d > .3 ? -.35 : 0) })); break; }
    }
  }

  /* ── el reloj ────────────────────────────────────────────────────────────── */
  const gauss = () => (az() + az() + az() - 1.5) * .8;
  function escribe() {                    // un compás más a la cola
    const i = nComp++, c = propia ? propia.compas(i) : comp.compas(), m = { t0: tSig, st: 60 / c.bpm / 4, c, i, p: propia }; tSig += m.st * c.pasos;
    marca.push(m); if (marca.length > 6) marca.shift(); encola(m, 0);
  }
  function encola(m, desde) {
    const { t0, st, c } = m;
    c.ev.forEach(e => { const mano = RELOJ[e.k] !== undefined ? RELOJ[e.k] : e.i === 'bat' ? RELOJ.hh : RELOJ[e.i] || 0, uno = e.s === 0 && (e.i === 'bajo' || e.k === 'bombo');
      const t = e.o !== undefined ? t0 + (e.s + e.o) * st : t0 + e.s * st + (e.s % 2 ? (c.sw * 2 - 1) * st : 0) + ((uno ? mano * .4 : mano + gauss() * 3) + peso * (uno ? .35 : 1) * (CAIDA[e.k] !== undefined ? CAIDA[e.k] : e.i === 'bat' ? CAIDA.hh : CAIDA[e.i] || 0) * (peso < 0 ? .55 : 1)) / 1000;      // e.o: la nota se grabó suelta y conserva su lugar exacto
      if (t >= desde) cola.push({ t, e, st }); });
    cola.sort((a, b) => a.t - b.t);
  }
  function tic() {
    if (!andando) return; const oculto = typeof document !== 'undefined' && document.hidden, h = ctx.currentTime + (oculto ? 1.6 : .22);
    hasta = h; while (tSig < h + .3) escribe();
    while (cola.length && cola[0].t < h) { const q = cola.shift(); if (q.t < ctx.currentTime - .03) continue; const t = Math.max(q.t, ctx.currentTime + .002); try { suena(q.e, t, q.st); } catch (err) { if (!tic.dijo) { tic.dijo = 1; console.warn('Núcleo Funk', err); } } golpes.push({ t, e: q.e }); }
    if (golpes.length > 600) golpes.splice(0, golpes.length - 600);
    const st = marca.length ? marca[marca.length - 1].st : .15; eco.delayTime.setTargetAtTime(Math.min(1.1, st * 3), ctx.currentTime, .1);
    reloj = setTimeout(tic, oculto ? 500 : 45);
  }
  const yo = {
    ctx, salida, comp, alGolpe: null, ritmos: comp.ritmos,
    cargar, get listo() { return listo; }, get avance() { return avance; }, get andando() { return andando; },
    iniciar() { if (andando) return; andando = true; nComp = 0; hasta = 0; tSig = ctx.currentTime + .12; cola.length = golpes.length = marca.length = 0; salida.gain.cancelScheduledValues(ctx.currentTime); salida.gain.setValueAtTime(1, ctx.currentTime); tic(); },
    parar() { andando = false; clearTimeout(reloj); cola.length = golpes.length = marca.length = 0; salida.gain.setTargetAtTime(0, ctx.currentTime, .05); },
    cuadro() { const a = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0); while (golpes.length && golpes[0].t <= a) { const g = golpes.shift(); if (yo.alGolpe && a - g.t < .25) yo.alGolpe(g.e.i === 'bat' ? g.e.k : g.e.i, g.e.v, g.e); } },
    fase() { const a = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0); if (!andando) return null; for (let i = marca.length - 1; i >= 0; i--) if (a >= marca[i].t0) { const m = marca[i], p = Math.min(m.c.pasos - .001, (a - m.t0) / m.st); return { paso: p, pulso: (p / 4) % 1, compas: m.c.n, bpm: m.c.bpm, ritmo: m.c.ritmo, ti: m.c.ti, seccion: m.c.seccion, k: m.c.k, de: m.c.de, energia: m.c.energia, solista: m.c.solista, gen: m.c.gen, c: m.c }; } return null; },
    mundo(o) { if (o.energia !== undefined) { energia = Math.max(0, Math.min(1, o.energia)); comp.mundo.energia = energia; } if (o.altura !== undefined && Math.abs(o.altura - altura) > .01) { altura = Math.max(0, Math.min(1, o.altura)); aire.frequency.setTargetAtTime(19000 * Math.pow(.4, altura), ctx.currentTime, .4); salaV.gain.setTargetAtTime(.9 + altura * 1.3, ctx.currentTime, .5); } },
    get propia() { return propia; },
    pieza(p, ya) {      // ya: desde el principio y en este instante; si no, al terminar el compás que suena
      if (p === propia && !ya) return; propia = p || null; nComp = 0; if (!andando) return; const a = ctx.currentTime;
      if (ya) { cola.length = golpes.length = marca.length = 0; tSig = a + .09; hasta = 0; }
      else { while (marca.length && marca[marca.length - 1].t0 > a) marca.pop(); const u = marca[marca.length - 1]; tSig = u ? u.t0 + u.st * u.c.pasos : a + .09; for (let i = cola.length - 1; i >= 0; i--) if (cola[i].t >= tSig - .02) cola.splice(i, 1); }
      clearTimeout(reloj); tic();
    },
    reescribe(futuros) {      // futuros: solo los compases que todavía no empiezan
      if (!propia || !andando) return; const a = ctx.currentTime, q = marca.filter(m => m.p === propia && (futuros ? m.t0 > a : m.t0 + m.st * m.c.pasos > a)); if (!q.length) return;
      const de = Math.max(hasta, futuros ? q[0].t0 - .02 : 0); for (let i = cola.length - 1; i >= 0; i--) if (cola[i].t >= de) cola.splice(i, 1);
      q.forEach(m => { const c = propia.compas(m.i); c.bpm = m.c.bpm; m.c = c; encola(m, de); });
    },
    prueba(e, st) {
      if (!andando) { salida.gain.cancelScheduledValues(ctx.currentTime); salida.gain.setValueAtTime(1, ctx.currentTime); } const l = vivos = []; try { suena(e, ctx.currentTime + .004, st || .14); } catch (_) {} vivos = null;
      return { suelta() { const t = ctx.currentTime; l.splice(0).forEach(([g, s]) => { try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .03); s.forEach(x => x.stop(t + .3)); } catch (_) {} }); } };
    },
    banda(o) { comp.mundo.banda = Object.assign({}, o); }, toca: () => comp.toca(), secuencia(g) { comp.mundo.secuencia = g && g.length ? g.slice() : null; },
    ir: id => comp.ir(id), tempo: f => { comp.mundo.tempo = Math.max(.5, Math.min(1.6, f)); },
    groove(o) { const m = comp.mundo; if (o.swing !== undefined) m.swing = Math.max(-1, Math.min(1, o.swing)); if (o.peso !== undefined) peso = Math.max(-1, Math.min(1, o.peso)); if (o.carne !== undefined) m.carne = Math.max(.4, Math.min(1.7, o.carne)); if (o.quedar !== undefined) m.quedar = !!o.quedar; },
    abre(k, si) { (({ solo: ['solo_e', 'solo_l'], guit: ['g1', 'g2', 'g3'], teclas: ['clav', 'rhodes', 'organo'] })[k] || [k]).forEach(n => { if (!canal[n]) return; abierto[n] = si ? 1 : 0; canal[n].vol.gain.setTargetAtTime(si ? NIVEL[n] : 0, ctx.currentTime, .03); }); },
    abiertos: abierto, canal, NIVEL,
    /* sin reloj, para grabar o medir: escribe n compases y los deja puestos en un OfflineAudioContext */
    graba(n, cada) { tSig = .1; for (let i = 0; i < n; i++) { escribe(); if (cada) cada(marca[marca.length - 1]); } cola.splice(0).forEach(q => suena(q.e, Math.max(0, q.t), q.st)); return tSig; }
  };
  return yo;
}
raiz.NucleoFunk = { crear };
})(window);
