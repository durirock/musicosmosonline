/* ============================================================
   BRISA — motor de sonido de Chamalnquimyst Labs
   Sinfonía de naturaleza para el horizonte eterno.
   · Viento: ruido rosa esculpido por ráfagas lentas.
   · Agua: cada patito es una gota y un golpe de Hang real (FreePats, Re menor, CC0).
   · Cuerdas: acordes pentatónicos que respiran a 6 ciclos por minuto.
   · Piano: Salamander Grand Piano (Alexander Holm, CC BY 3.0), frases sueltas.
   · Shakuhachi: soplo y tono con meri (entrada desde abajo) y vibrato tardío.
   · Rin: cuenco de meditación en cada epifanía.
   Escalas de handpan sobre Re que rotan cada ~60 s (todas caben en el Hang real, sin forzar su afinación):
   Amanecer → Mystic, Celtic minor, Amara, Pygmy (abiertas, sin Si♭).
   Atardecer → Akebono, Integral, Kurd (con Si♭, nostálgicas).
   ============================================================ */

const NOTE = { C: 0, Cs: 1, D: 2, Ds: 3, E: 4, F: 5, Fs: 6, G: 7, Gs: 8, A: 9, As: 10, B: 11 };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const ROOT = 62;                 // Re4
// escalas de handpan (grados sobre Re). Todas son subconjuntos del Hang en Re menor.
const HANG_SC = {
  mystic:   [0, 2, 5, 7, 10],        // Re Mi Sol La Do
  celta:    [0, 2, 3, 5, 7, 10],     // Celtic minor: Re Mi Fa Sol La Do
  amara:    [0, 2, 3, 7, 10],        // Re Mi Fa La Do
  pygmy:    [0, 3, 5, 7, 10],        // Re Fa Sol La Do
  akebono:  [0, 2, 3, 7, 8],         // Re Mi Fa La Sib
  integral: [0, 2, 3, 7, 8, 10],     // Re Mi Fa La Sib Do
  kurd:     [0, 2, 3, 5, 7, 8, 10]   // Re Mi Fa Sol La Sib Do
};
const ALBA = ['mystic', 'celta', 'amara', 'pygmy'];
const OCASO = ['akebono', 'integral', 'kurd'];
// notas reales del Hang (La3 … Re5) → archivo
const HANG = { 57: 'A3', 62: 'D4', 64: 'E4', 65: 'F4', 67: 'G4', 69: 'A4', 70: 'Bb4', 72: 'C5', 74: 'D5' };
const deg = (sc, i) => { const L = sc.length, o = Math.floor(i / L), k = ((i % L) + L) % L; return sc[k] + 12 * o; };
const span = (sc, i) => Math.round(i * sc.length / 5);   // índices pensados para 5 notas → largo real
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const PROG = [0, 3, 4, 2, 0, 4, 1, 3];
const PHI = 1.6180339887498949;
const fract = x => x - Math.floor(x);
export const VOCES = ['hang', 'piano', 'koto', 'mezcla'];

export class Brisa {
  constructor(base = './') {
    this.base = base; this.ctx = null; this.muted = false; this.vol = 2.4;
    this.piano = new Map(); this.kotoCache = new Map(); this.hang = new Map(); this.hangLast = {};
    this.dawn = true; this.rising = true; this.scaleName = 'mystic'; this.scale = HANG_SC.mystic; this.scaleAge = 0;
    this.padSwell = 0; this.windAmt = 1; this.breath = 0;
    this.epi = 'idle'; this.epiEnd = 0; this.lastKoto = 0; this.kotoIdx = 6;
    this.nextChord = 0; this.nextPhrase = 0; this.nextFlute = 0; this.chordN = 0;
    this.padVoices = [];
    // la voz de la piedra y su memoria melódica
    this.voice = 'hang';
    try { const v = localStorage.getItem('labs_voz_piedra'); if (VOCES.includes(v)) this.voice = v; } catch (e) { }
    this.pn = 0; this.pdir = 1; this.pHist = []; this.dAvg = 0; this.prevH = 0; this.motif = [];
  }
  setVoice(v) {
    if (!VOCES.includes(v)) return;
    this.voice = v;
    try { localStorage.setItem('labs_voz_piedra', v); } catch (e) { }
  }

  /* ---------- arranque (llamar dentro de un gesto del usuario) ---------- */
  start() {
    if (this.ctx) { this.setMuted(false); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC({ latencyHint: 'playback' });
    const t = c.currentTime;
    this.out = c.createGain(); this.out.gain.value = 0.0001;
    this.tilt = c.createBiquadFilter(); this.tilt.type = 'highshelf'; this.tilt.frequency.value = 3000; this.tilt.gain.value = 0;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 2.5; comp.attack.value = 0.03; comp.release.value = 0.6;
    this.bus = c.createGain();
    this.bus.connect(this.tilt); this.tilt.connect(this.out); this.out.connect(comp); comp.connect(c.destination);
    this.verb = c.createConvolver(); this.verb.buffer = this.ir(6.5);
    this.send = c.createGain(); this.verbOut = c.createGain(); this.verbOut.gain.value = 0.85;
    this.send.connect(this.verb); this.verb.connect(this.verbOut); this.verbOut.connect(this.tilt);
    this.noise = this.pink(7);
    this.makeWind(); this.makePad();
    this.out.gain.setTargetAtTime(this.vol, t, 2.5);
    this.nextChord = t + 0.2; this.nextPhrase = t + 7; this.nextFlute = t + 28;
    this.loadPiano(); this.loadHang();
    this.timer = setInterval(() => this.compose(), 200);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else if (!this.muted) this.ctx.resume();
    });
    if (c.state === 'suspended') c.resume();
  }

  setMuted(m) {
    if (!this.ctx) return;
    this.muted = m; const t = this.ctx.currentTime;
    if (!m && this.ctx.state === 'suspended') this.ctx.resume();
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(m ? 0.0001 : this.vol, t, m ? 0.6 : 1.5);
    if (m) setTimeout(() => { if (this.muted) this.ctx.suspend(); }, 3500);
  }

  /* ---------- utilidades ---------- */
  ir(sec) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * sec), b = c.createBuffer(2, len, sr);
    const pre = Math.floor(sr * 0.03);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = pre; i < len; i++) {
        const x = (i - pre) / (len - pre);
        lp += ((Math.random() * 2 - 1) - lp) * (0.85 - 0.72 * x);   // la cola se oscurece como el bosque
        d[i] = lp * Math.pow(1 - x, 3.4);
      }
    }
    return b;
  }
  pink(sec) {
    const c = this.ctx, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
    return b;
  }
  // canal: entrada → paneo → seco + envío a reverberación
  chan(pan = 0, wet = 0.5) {
    const c = this.ctx, g = c.createGain();
    const p = c.createStereoPanner(); p.pan.value = pan;
    const s = c.createGain(); s.gain.value = wet;
    g.connect(p); p.connect(this.bus); p.connect(s); s.connect(this.send);
    return g;
  }

  /* ---------- viento ---------- */
  makeWind() {
    const c = this.ctx, mk = (type, f, q, off, wet) => {
      const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = type; bp.frequency.value = f; bp.Q.value = q;
      const g = c.createGain(); g.gain.value = 0;
      const out = this.chan(0, wet);
      src.connect(bp); bp.connect(g); g.connect(out);
      src.start(0, off);
      return { bp, g };
    };
    this.wBody = mk('bandpass', 450, 0.6, 0, 0.5);
    this.wHigh = mk('bandpass', 1400, 7, 2.7, 0.8);
    this.wLow = mk('lowpass', 160, 0.7, 4.1, 0.2);
  }
  windTick(t) {
    const g = 0.5 + 0.5 * (0.5 * Math.sin(t * 0.19) + 0.3 * Math.sin(t * 0.071 + 1.3) + 0.2 * Math.sin(t * 0.47 + 2.1));
    const a = this.windAmt * (this.dawn ? 0.9 : 1.1);
    this.wBody.g.gain.setTargetAtTime((0.05 + 0.13 * g) * a, t, 0.8);
    this.wBody.bp.frequency.setTargetAtTime(300 + 520 * g, t, 1.2);
    this.wHigh.g.gain.setTargetAtTime(0.5 * Math.max(0, g - 0.5) * a, t, 1);
    this.wHigh.bp.frequency.setTargetAtTime(1100 + 600 * Math.sin(t * 0.11) + 300 * g, t, 1.5);
    this.wLow.g.gain.setTargetAtTime((0.04 + 0.05 * g) * a, t, 1.5);
  }

  /* ---------- cuerdas que respiran ---------- */
  makePad() {
    const c = this.ctx;
    this.padBus = c.createGain(); this.padBus.gain.value = 0.6;
    this.padLP = c.createBiquadFilter(); this.padLP.type = 'lowpass'; this.padLP.frequency.value = 800; this.padLP.Q.value = 0.4;
    this.padBus.connect(this.padLP); this.padLP.connect(this.chan(0, 0.85));
  }
  chord(t) {
    const c = this.ctx, r = PROG[this.chordN % PROG.length]; this.chordN++;
    const sc = this.scale, base = 50;
    const L = sc.length, v = L === 5 ? [2, 3, 5] : [2, 4, L];
    const notes = [base + deg(sc, r) - 12, base + deg(sc, r), base + deg(sc, r + v[0]), base + deg(sc, r + v[1]), base + deg(sc, r + v[2])];
    for (const v of this.padVoices) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 2.8); v.o.forEach(o => o.stop(t + 16)); }
    this.padVoices = notes.map((m, i) => {
      const f = mtof(m), g = c.createGain(); g.gain.value = 0;
      const o = [-7, 6, 0].map((cents, k) => {
        const os = c.createOscillator(); os.type = k === 2 ? 'triangle' : 'sawtooth';
        os.frequency.value = k === 2 ? f / 2 : f; os.detune.value = cents + rnd(-2, 2);
        const og = c.createGain(); og.gain.value = k === 2 ? 0.05 : 0.022; os.connect(og); og.connect(g); os.start(t); return os;
      });
      const pan = c.createStereoPanner(); pan.pan.value = (i / (notes.length - 1) - 0.5) * 0.9;
      g.connect(pan); pan.connect(this.padBus);
      g.gain.setTargetAtTime(i === 0 ? 0.7 : 1, t, 2.2);
      return { g, o };
    });
    if (this.chordN % 2 === 1) this.playPiano(notes[0], 0.16, t + 0.05, 5);
  }

  /* ---------- piano real ---------- */
  async loadPiano() {
    const jobs = [];
    for (let o = 2; o <= 6; o++) for (const n of ['C', 'Ds', 'Fs', 'A']) {
      jobs.push((async () => {
        try {
          const r = await fetch(`${this.base}piano/${n}${o}.mp3`); if (!r.ok) return;
          const b = await this.ctx.decodeAudioData(await r.arrayBuffer());
          this.piano.set(12 * (o + 1) + NOTE[n], b);
        } catch (e) { /* sin piano: la brisa sigue */ }
      })());
    }
    await Promise.all(jobs);
  }
  playPiano(m, vel, t, dur, pan = rnd(-0.35, 0.35)) {
    if (!this.piano.size) return;
    const c = this.ctx; let best = 0, bd = 99;
    for (const sm of this.piano.keys()) { const d = Math.abs(sm - m); if (d < bd) { bd = d; best = sm; } }
    const s = c.createBufferSource(); s.buffer = this.piano.get(best); s.playbackRate.value = Math.pow(2, (m - best) / 12);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200 + 3600 * vel;
    const g = c.createGain(); g.gain.setValueAtTime(vel * 0.6, t);
    g.gain.setTargetAtTime(0, t + dur, 0.7);
    s.connect(lp); lp.connect(g); g.connect(this.chan(pan, 0.55));
    s.start(t); s.stop(t + dur + 5);
  }

  /* ---------- Hang real (FreePats, CC0) ---------- */
  async loadHang() {
    const jobs = [];
    for (const [m, n] of Object.entries(HANG)) for (let k = 1; k <= 4; k++) {
      jobs.push((async () => {
        try {
          const r = await fetch(`${this.base}hang/${n}_${k}.mp3`); if (!r.ok) return;
          const b = await this.ctx.decodeAudioData(await r.arrayBuffer());
          if (!this.hang.has(+m)) this.hang.set(+m, []);
          this.hang.get(+m).push(b);
        } catch (e) { /* sin hang: la brisa sigue */ }
      })());
    }
    await Promise.all(jobs);
  }
  // notas del Hang que pertenecen a la escala del momento, de grave a aguda
  hangNotes() { return Object.keys(HANG).map(Number).filter(m => this.scale.includes((m - ROOT + 120) % 12)); }
  playHang(m, vel, t, pan = rnd(-0.45, 0.45)) {
    const takes = this.hang.get(m); if (!takes || !takes.length) return false;
    let k = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && k === this.hangLast[m]) k = (k + 1) % takes.length;   // nunca el mismo golpe dos veces
    this.hangLast[m] = k;
    const c = this.ctx, s = c.createBufferSource(); s.buffer = takes[k];
    s.playbackRate.value = 1 + rnd(-0.0015, 0.0015);   // respiración mínima, sin desafinar
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600 + 6000 * vel;
    const g = c.createGain(); g.gain.value = vel * 0.9;
    s.connect(lp); lp.connect(g); g.connect(this.chan(pan, 0.5));
    s.start(t); return true;
  }
  // rota la escala dentro de su familia (alba u ocaso)
  nextScale() {
    const fam = this.dawn ? ALBA : OCASO;
    let i = fam.indexOf(this.scaleName);
    i = i < 0 ? 0 : (i + 1) % fam.length;
    this.scaleName = fam[i]; this.scale = HANG_SC[this.scaleName]; this.scaleAge = 0;
  }

  /* ---------- koto (cuerda pulsada, Karplus-Strong) ---------- */
  kotoBuf(m) {
    if (this.kotoCache.has(m)) return this.kotoCache.get(m);
    const c = this.ctx, sr = c.sampleRate, f = mtof(m), N = Math.max(2, Math.round(sr / f));
    const T60 = Math.min(4.5, 3 * Math.pow(220 / f, 0.35));
    const len = Math.floor(sr * (T60 + 0.2)), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
    const line = new Float32Array(N); let p = 0;
    for (let i = 0; i < N; i++) { p = p * 0.45 + (Math.random() * 2 - 1) * 0.55; line[i] = p; }
    const loss = Math.pow(0.001, 1 / (f * T60)); let idx = 0, peak = 0;
    for (let i = 0; i < len; i++) {
      const cur = line[idx], nx = line[(idx + 1) % N];
      d[i] = cur; line[idx] = loss * 0.5 * (cur + nx); idx = (idx + 1) % N;
      const a = Math.abs(cur); if (a > peak) peak = a;
    }
    const k = 0.8 / (peak || 1); for (let i = 0; i < len; i++) d[i] *= k;
    const entry = { b, corr: f / (sr / (N + 0.5)) };
    this.kotoCache.set(m, entry); return entry;
  }
  koto(m, t, vel, bendTo = 0) {
    const c = this.ctx, { b, corr } = this.kotoBuf(m);
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.setValueAtTime(corr, t);
    if (bendTo) { s.playbackRate.setValueAtTime(corr, t + 0.28); s.playbackRate.linearRampToValueAtTime(corr * Math.pow(2, bendTo / 12), t + 0.62); }
    const body = c.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 280; body.gain.value = 5; body.Q.value = 1.2;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200 + 3000 * vel;
    const g = c.createGain(); g.gain.value = vel * 0.55;
    s.connect(body); body.connect(lp); lp.connect(g); g.connect(this.chan(rnd(-0.5, 0.5), 0.45));
    s.start(t);
  }

  /* ---------- shakuhachi ---------- */
  flute(m, t, dur) {
    const c = this.ctx, f = mtof(m), out = this.chan(rnd(-0.3, 0.3), 0.75);
    const env = c.createGain(); env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.11, t + 1.1); env.gain.linearRampToValueAtTime(0.13, t + dur * 0.6);
    env.gain.setTargetAtTime(0, t + dur, 0.45);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    env.connect(lp); lp.connect(out);
    const o1 = c.createOscillator(), o2 = c.createOscillator(); o2.type = 'triangle';
    [o1, o2].forEach(o => { o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.7); });
    const g2 = c.createGain(); g2.gain.value = 0.18; o1.connect(env); o2.connect(g2); g2.connect(env);
    const lfo = c.createOscillator(); lfo.frequency.value = 4.6; const lg = c.createGain(); lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(0, t + dur * 0.35); lg.gain.linearRampToValueAtTime(f * 0.009, t + dur * 0.85);
    lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 5;
    const ng = c.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(0.9, t + 0.25);
    ng.gain.linearRampToValueAtTime(0.35, t + 1.4); ng.gain.setTargetAtTime(0, t + dur, 0.4);
    n.connect(bp); bp.connect(ng); ng.connect(env);
    const end = t + dur + 3;
    [o1, o2, lfo].forEach(o => { o.start(t); o.stop(end); }); n.start(t, rnd(0, 5)); n.stop(end);
  }

  /* ---------- rin (cuenco) ---------- */
  rin(f, t, amp = 1) {
    const c = this.ctx, out = this.chan(rnd(-0.2, 0.2), 0.65);
    [[1, 9, 1], [2.71, 5, 0.42], [5.15, 2.8, 0.22], [8.4, 1.5, 0.09]].forEach(([r, T, a]) => {
      [0, 0.7].forEach(beat => {
        const o = c.createOscillator(); o.frequency.value = f * r + beat;
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * amp * 0.07, t + 0.006);
        g.gain.setTargetAtTime(0, t + 0.01, T / 6.9);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + T + 1);
      });
    });
  }

  /* ---------- gota (cada patito) ---------- */
  plip(power, t) {
    const c = this.ctx, out = this.chan(rnd(-0.25, 0.25), 0.3);
    const o = c.createOscillator(), f0 = rnd(700, 1500);
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.42, t + 0.09);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * power, t + 0.004);
    g.gain.setTargetAtTime(0, t + 0.01, 0.03);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    const n = c.createBufferSource(); n.buffer = this.noise;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(1500, 2600); bp.Q.value = 1.1;
    const ng = c.createGain(); ng.gain.setValueAtTime(0.35 * power, t); ng.gain.setTargetAtTime(0, t + 0.005, 0.05);
    n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t, rnd(0, 6)); n.stop(t + 0.4);
  }

  /* ---------- eventos que llegan desde la escena ---------- */
  /* La melodía de la piedra. Tres fuerzas, ninguna periódica:
     · ALTURA del salto → registro (salto alto = grave, la racha que decae sube).
     · DISTANCIA del salto (relativa a la media reciente) → tamaño del intervalo: saltito = paso,
       planeo largo = salto melódico.
     · CONTORNO: sube o baja según un arco de período áureo, sin(2πn / (L·φ)), que nunca se repite.
     Memoria: no repite la misma nota tres veces, y a veces devuelve un motivo ya oído, transpuesto
     dentro de la escala (eco reconocible: la esencia se mantiene, el paso siguiente sorprende). */
  nextStoneNote(h, d) {
    const notes = this.hangNotes(), top = notes.length - 1, n = this.pn++;
    this.dAvg = this.dAvg ? this.dAvg * 0.85 + d * 0.15 : d;
    const q = d / (this.dAvg || 1);
    const step = q < 0.7 ? 1 : q < 1.35 ? 2 : (fract(n * PHI) < 0.5 ? 3 : 4);
    const piedraNueva = h > this.prevH * 1.6 && h > 0.25; this.prevH = h;
    const reg = top * (1 - Math.min(1.8, h) / 1.8);                       // atracción del registro
    let idx;
    if (piedraNueva) {
      // cada piedra nueva empieza en casa: Re o La (tónica o quinta), la esencia
      const casa = notes.map((m, i) => [m, i]).filter(([m]) => (m - ROOT + 120) % 12 === 0 || (m - ROOT + 120) % 12 === 7);
      idx = casa.reduce((b, c) => Math.abs(c[1] - reg) < Math.abs(b[1] - reg) ? c : b)[1];
      this.motif = [];
    } else if (this.pHist.length >= 6 && fract(n * PHI * PHI) > 0.86) {
      // eco: repite la forma de 3 notas de hace un rato, desde la nota actual
      const a = this.pHist.slice(-6, -3), base = this.pHist[this.pHist.length - 1];
      this.motif = a.map(x => x - a[0] + base).slice(1);
      idx = this.motif.shift();
    } else if (this.motif.length) {
      idx = this.motif.shift();
    } else {
      this.pdir = Math.sin(2 * Math.PI * n / (5 * PHI)) >= 0 ? 1 : -1;
      idx = (this.kotoIdx || 0) + this.pdir * step;
      idx = Math.round(idx * 0.7 + reg * 0.3);                             // el registro tira suave
    }
    idx = Math.max(0, Math.min(top, idx));
    const hs = this.pHist;
    if (hs.length >= 2 && hs[hs.length - 1] === idx && hs[hs.length - 2] === idx) idx += idx < top ? 1 : -1;
    hs.push(idx); if (hs.length > 12) hs.shift();
    this.kotoIdx = idx;
    return { m: notes[idx], q };
  }
  stoneVoice(m, vel, t, q) {
    let v = this.voice;
    // mezcla: el salto elige el instrumento. Planeo largo → piano; saltitos rápidos → koto; el resto → Hang
    if (v === 'mezcla') v = q > 1.45 ? 'piano' : q < 0.6 ? 'koto' : 'hang';
    if (v === 'piano' && this.piano.size) { this.playPiano(m + 12, vel * 0.8, t, 1.6 + vel * 2); return; }
    if (v === 'koto') { this.koto(m, t, vel); return; }
    if (!this.playHang(m, vel, t)) this.koto(m, t, vel);
  }
  patito(power, h, d = 1) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime + 0.01;
    this.plip(Math.min(1.4, power), t);
    if (t - this.lastKoto < 0.085) return;
    this.lastKoto = t;
    const { m, q } = this.nextStoneNote(h, d);
    const vel = 0.14 + 0.5 * Math.min(1, h * 1.3);
    this.stoneVoice(m, vel, t, q);
  }
  epifania(stage) {
    if (!this.ok()) { this.epi = stage === 'release' ? 'idle' : stage; return; }
    const c = this.ctx, t = c.currentTime + 0.02;
    this.epi = stage;
    if (stage === 'gather') { this.padSwell = 1; this.windAmt = 0.35; }
    if (stage === 'peak') {
      this.rin(mtof(74), t, 1);
      const sc = this.scale; [0, 2, 4, 7].forEach((i, k) => this.playPiano(ROOT + 12 + deg(sc, i), 0.14, t + 0.8 + k * 0.9, 6, (k - 1.5) * 0.25));
    }
    if (stage === 'release') {
      this.playPiano(38, 0.32, t, 7, 0); this.playPiano(50, 0.22, t + 0.02, 7, 0);
      this.rin(mtof(62), t + 0.05, 0.85);
      const hn = this.hangNotes().reverse();
      hn.forEach((m, k) => this.stoneVoice(m, 0.34 - k * 0.025, t + 0.25 + k * 0.11, 1));
      this.epiEnd = t + 7;
    }
  }
  /* ---------- el ascenso hacia el Sol de Voluntad ---------- */
  ascenso() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime + 0.02, sc = this.scale;
    this.epi = 'ascenso'; this.padSwell = 1; this.windAmt = 1.5;
    this.rin(mtof(62), t, 1);
    for (let k = 0; k < 14; k++) this.playPiano(43 + deg(sc, k), 0.13 + k * 0.006, t + 0.5 + k * 0.6, 5, (k % 2 ? 0.3 : -0.3));
    setTimeout(() => { this.windAmt = 0.15; }, 4500);
    this.rin(mtof(86), t + 8.5, 0.7);
  }
  desvanecer() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0.0001, t, 1.4);
    setTimeout(() => { if (this.epi === 'ascenso') this.ctx.suspend(); }, 7000);
  }
  regreso() {
    this.epi = 'idle'; this.padSwell = 0; this.windAmt = 1;
    if (this.ctx && !this.muted) this.setMuted(false);
  }
  update(st) {
    this.rising = st.rising; this.breath = st.breath;
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.padBus.gain.setTargetAtTime((0.55 + 0.35 * this.padSwell) * (1 + 0.22 * st.breath), t, 0.5);
    this.padLP.frequency.setTargetAtTime(650 + 1100 * this.padSwell + (this.dawn ? 250 : 0) + 120 * st.breath, t, 1.2);
    this.send.gain.setTargetAtTime(1 + 0.5 * st.swell, t, 1);
  }
  ok() { return this.ctx && this.ctx.state === 'running' && !this.muted; }

  /* ---------- el compositor ---------- */
  compose() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    if (this.epi === 'release' && t > this.epiEnd) { this.epi = 'idle'; this.padSwell = 0; this.windAmt = 1; }
    this.windTick(t);
    if (t >= this.nextChord) {
      if (this.dawn !== this.rising) { this.dawn = this.rising; this.scaleName = ''; this.nextScale(); }
      else if (++this.scaleAge >= 3) this.nextScale();   // cada 3 acordes (~60 s) cambia la escala
      this.chord(t + 0.1); this.nextChord = t + 20;
      this.tilt.gain.setTargetAtTime(this.dawn ? 1.5 : -3, t, 4);
    }
    if (t >= this.nextPhrase) {
      if (this.epi === 'idle') this.nextPhrase = t + this.phrase(t + 0.2) + rnd(8, 20);
      else this.nextPhrase = t + 4;
    }
    if (t >= this.nextFlute) {
      if (this.epi === 'idle') this.fluteLine(t + 0.3);
      this.nextFlute = t + (this.dawn ? 55 : 34) + rnd(0, 30);
    }
  }
  phrase(t) {
    const n = 3 + Math.floor(Math.random() * 5), sc = this.scale;
    let i = span(sc, (this.dawn ? 6 : 4) + Math.floor(Math.random() * 3)), tt = t; const iMax = span(sc, 11);
    for (let k = 0; k < n; k++) {
      const last = k === n - 1, dur = pick([0.7, 1, 1.4, 2]) * (last ? 2.4 : 1);
      const vel = 0.16 + 0.16 * Math.random();
      const m = ROOT + deg(sc, i);
      this.playPiano(m, vel, tt, dur + 1.4);
      if (Math.random() < 0.22) this.playPiano(m - 12, vel * 0.55, tt + 0.02, dur + 1.8);
      tt += dur * rnd(0.85, 1.2);
      i += (k < n / 2 ? 1 : -1) * (Math.random() < 0.7 ? 1 : 2);
      i = Math.max(0, Math.min(iMax, i));
    }
    return tt - t;
  }
  fluteLine(t) {
    const n = 2 + Math.floor(Math.random() * 2), sc = this.scale; let tt = t, i = span(sc, 3 + Math.floor(Math.random() * 4));
    for (let k = 0; k < n; k++) {
      const dur = rnd(2.8, 5);
      this.flute(ROOT + deg(this.scale, i), tt, dur);
      tt += dur + rnd(0.3, 0.9);
      i += pick([-2, -1, 1, 2]); i = Math.max(1, Math.min(span(sc, 9), i));
    }
  }
}
