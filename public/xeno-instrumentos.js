/* ═══════════════════════════════════════════════════════════════════════
   XENO · INSTRUMENTOS REALES — Musicosmos
   ───────────────────────────────────────────────────────────────────────
   Junto a los presets sintetizados del XenoSynth, instrumentos grabados:
     · Piano de cola  — Steinway «Splendid Grand Piano» (smplr), el mismo de
                        Sinfonía Gravitacional
     · Cuerdas sinfónicas, violines, chelos y coro — soundfont MusyngKite
       (afinados nota a nota; las notas largas se sostienen con un bucle de
       fundido cruzado sin costuras)
   Se descargan solo al elegirlos (una vez: después quedan en la caché del
   navegador). El teclado del PC, el teclado MIDI, la loopera y los orbes
   suenan con lo que esté elegido.

   En línea: cada nota viaja con su sonido. Quien la recibe la oye con ese mismo
   instrumento si también lo cargó; si no, con un sintetizador parecido y un
   aviso para cargarlo.

   API (window.XenoInstr):
     esInstrumento(w) · listo(w) · cargar(id) · respaldo(w)
     tocar(w, midi, vel, dest)                  → voz local (alienSynth)
     programar(w, midi, vel, dest, tOn, tOff)   → voz agendada (loopera / orbes)
     remota(w, midi, vel, dest, quien)          → voz de otro jugador
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const SRC = {
    smplr: 'https://cdn.jsdelivr.net/npm/smplr@1.2.0/dist/index.mjs',
    gm: (n) => 'https://gleitz.github.io/midi-js-soundfonts/MusyngKite/' + n + '-mp3.js'
  };
  const MOVIL = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const INSTR = {
    piano:   { tipo: 'piano', nombre: 'Piano de cola', corto: 'PIANO', respaldo: 'triangle' },
    cuerdas: { tipo: 'gm', gm: 'string_ensemble_1', sostenido: true, stereo: true, rango: [26, 98], nombre: 'Cuerdas sinfónicas', corto: 'CUERDAS', respaldo: 'synth_strings' },
    violin:  { tipo: 'gm', gm: 'violin', sostenido: true, rango: [52, 100], nombre: 'Violines', corto: 'VIOLÍN', respaldo: 'synth_strings' },
    chelo:   { tipo: 'gm', gm: 'cello', sostenido: true, rango: [30, 79], nombre: 'Chelos', corto: 'CHELO', respaldo: 'synth_strings' },
    coro:    { tipo: 'gm', gm: 'choir_aahs', sostenido: true, stereo: true, rango: [43, 88], nombre: 'Coro', corto: 'CORO', respaldo: 'sine' }
  };
  const ST = {};
  Object.keys(INSTR).forEach((id) => { ST[id] = { estado: 'nada', prog: 0, data: null }; });

  const idDe = (w) => (typeof w === 'string' && w.indexOf('inst:') === 0 && INSTR[w.slice(5)]) ? w.slice(5) : null;
  const esInstrumento = (w) => !!idDe(w);
  const listo = (w) => { const id = idDe(w); return !!id && ST[id].estado === 'listo'; };
  const respaldo = (w) => { const id = idDe(w); return id ? INSTR[id].respaldo : w; };

  // ── contexto de audio compartido con el XenoSynth ──
  let ctx = null, pianoIn = null, smplrMod = null;
  function syn() { return window.alienSynth || null; }
  function audio() {
    if (ctx) return ctx;
    const s = syn();
    ctx = (s && s.audioContext) || (typeof audioContext !== 'undefined' ? audioContext : null);
    return ctx;
  }
  // El piano (smplr) tiene una salida fija: entra al bus de voces del XenoSynth
  function entradaPiano() {
    if (pianoIn) return pianoIn;
    const c = audio(), s = syn();
    pianoIn = c.createGain();
    pianoIn.gain.value = 1.0;
    pianoIn.connect((s && (s.voiceBus || s.masterGain)) || c.destination);
    return pianoIn;
  }

  // ── caché permanente (como Sinfonía Gravitacional) ──
  const CACHE = 'musicosmos-instrumentos-v1';
  async function traer(url) {
    let cache = null;
    try { if (window.isSecureContext && window.caches) cache = await caches.open(CACHE); } catch (e) { cache = null; }
    if (cache) { try { const hit = await cache.match(url); if (hit) return hit; } catch (e) {} }
    const r = await fetch(url);
    if (cache && r.ok) { try { await cache.put(url, r.clone()); } catch (e) {} }
    return r;
  }
  const NOMBRES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function notaAMidi(n) {
    const m = /^([A-G])(b?)(-?\d)$/.exec(n);
    if (!m) return null;
    return (parseInt(m[3], 10) + 1) * 12 + NOMBRES[m[1]] - (m[2] ? 1 : 0);
  }
  // Bucle sostenido sin costura (mismo método que Sinfonía Gravitacional)
  function preparar(buf, sostenido, stereo) {
    const c = audio(), sr = buf.sampleRate, nch = stereo ? Math.min(2, buf.numberOfChannels) : 1;
    const mezcla = () => { const a = buf.getChannelData(0), b = buf.getChannelData(1), o = new Float32Array(buf.length); for (let i = 0; i < o.length; i++) o[i] = 0.5 * (a[i] + b[i]); return o; };
    if (!sostenido || buf.duration < 1.6) {
      const out = c.createBuffer(nch, buf.length, sr);
      for (let ch = 0; ch < nch; ch++) out.getChannelData(ch).set(nch === 1 && buf.numberOfChannels > 1 ? mezcla() : buf.getChannelData(ch));
      return { buf: out };
    }
    const L1 = Math.min(buf.length - 1, Math.floor(Math.min(3.0, buf.duration - 0.05) * sr)), L0 = Math.floor(0.75 * sr), X = Math.floor(0.6 * sr);
    const span = L1 - L0;
    const out = c.createBuffer(nch, L1, sr);
    for (let ch = 0; ch < nch; ch++) {
      const src = nch === 1 && buf.numberOfChannels > 1 ? mezcla() : buf.getChannelData(Math.min(ch, buf.numberOfChannels - 1));
      const dst = out.getChannelData(ch);
      dst.set(src.subarray(0, L1));
      for (let i = L1 - X; i < L1; i++) {
        const w = (i - (L1 - X)) / X;
        dst[i] = src[i] * Math.cos(w * Math.PI / 2) + src[i - span] * Math.sin(w * Math.PI / 2);
      }
    }
    return { buf: out, loopStart: L0 / sr, loopEnd: L1 / sr };
  }

  async function cargarGM(id) {
    const def = INSTR[id], st = ST[id], c = audio();
    const r = await traer(SRC.gm(def.gm));
    if (!r.ok) throw new Error(def.gm + ' ' + r.status);
    const txt = await r.text();
    const re = /"([A-G]b?-?\d)":\s*"data:audio\/mp3;base64,([^"]+)"/g;
    const paso = MOVIL ? 4 : 3;     // una grabación cada 3–4 semitonos; el resto se transpone poco
    const quiero = [];
    let m;
    while ((m = re.exec(txt))) {
      const midi = notaAMidi(m[1]);
      if (midi !== null && midi >= def.rango[0] && midi <= def.rango[1] && midi % paso === 0) quiero.push([midi, m[2]]);
    }
    if (!quiero.length) throw new Error('soundfont vacío');
    const lista = [];
    for (let i = 0; i < quiero.length; i++) {
      const [midi, b64] = quiero[i];
      const bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      const dec = await c.decodeAudioData(bytes.buffer);
      lista.push(Object.assign({ midi }, preparar(dec, def.sostenido, def.stereo)));
      st.prog = (i + 1) / quiero.length; pintar();
    }
    // Nivelación: todos a la misma sonoridad (RMS de referencia 0.05 por unidad de ganancia)
    const ref = lista.reduce((a, b) => Math.abs(b.midi - 64) < Math.abs(a.midi - 64) ? b : a, lista[0]);
    const d = ref.buf.getChannelData(0), sr = ref.buf.sampleRate;
    const i0 = Math.floor((def.sostenido ? 0.3 : 0) * sr), i1 = Math.min(d.length, Math.floor((def.sostenido ? 2.0 : 0.6) * sr));
    let acc = 0; for (let i = i0; i < i1; i++) acc += d[i] * d[i];
    const rms = Math.sqrt(acc / Math.max(1, i1 - i0)) || 0.05;
    st.data = { lista, norm: Math.max(0.3, Math.min(4, 0.05 / rms)) };
  }
  async function cargarPiano(id) {
    const st = ST[id], c = audio();
    if (!smplrMod) smplrMod = import(SRC.smplr);
    const mod = await smplrMod;
    const notas = [];
    for (let mm = 21; mm <= 108; mm++) if (!MOVIL || mm % 2 === 0) notas.push(mm);
    const opts = {
      destination: entradaPiano(), volume: 100, decayTime: 0.6,
      // agenda con holgura: la loopera y los orbes programan notas por adelantado
      scheduler: mod.Scheduler(c, { lookaheadMs: 4000, intervalMs: 25 }),
      notesToLoad: { notes: notas, velocityRange: MOVIL ? [41, 84] : [41, 100] },
      onLoadProgress: ({ loaded, total }) => { st.prog = total ? loaded / total : 0; pintar(); }
    };
    try { if (window.isSecureContext && window.caches) opts.storage = mod.CacheStorage('musicosmos-piano'); } catch (e) {}
    const inst = mod.SplendidGrandPiano(c, opts);
    await inst.ready;
    st.data = { inst };
  }
  const cargando = {};
  function cargar(id) {
    if (!INSTR[id] || !audio()) return Promise.resolve(false);
    const st = ST[id];
    if (st.estado === 'listo') return Promise.resolve(true);
    if (cargando[id]) return cargando[id];
    st.estado = 'cargando'; st.prog = 0; pintar();
    cargando[id] = (INSTR[id].tipo === 'piano' ? cargarPiano(id) : cargarGM(id))
      .then(() => { st.estado = 'listo'; st.prog = 1; pintar(); aviso('♪ ' + INSTR[id].nombre + ' listo'); return true; })
      .catch((e) => { console.warn('[XenoInstr] ' + id, e); st.estado = 'error'; pintar(); aviso('No se pudo cargar ' + INSTR[id].nombre + ' (¿sin internet?)'); return false; })
      .finally(() => { delete cargando[id]; });
    return cargando[id];
  }

  // ═══ VOCES ════════════════════════════════════════════════════════════
  // Cuerdas / coro (buffers propios: van a cualquier destino, también al audio 3D de otro jugador)
  function vozGM(id, midi, vel, dest, tOn, tOff, escala) {
    const def = INSTR[id], data = ST[id].data, c = audio();
    const v = Math.max(0.05, Math.min(1, vel / 127));
    let best = data.lista[0];
    for (const s of data.lista) if (Math.abs(s.midi - midi) < Math.abs(best.midi - midi)) best = s;
    const src = c.createBufferSource();
    src.buffer = best.buf;
    if (def.sostenido && best.loopEnd) { src.loop = true; src.loopStart = best.loopStart; src.loopEnd = best.loopEnd; }
    src.playbackRate.value = Math.pow(2, (midi - best.midi) / 12);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 0.5;
    const brillo = Math.min(12000, 1800 + v * 6500 + freq * 2);
    const ataque = def.sostenido ? 0.12 + (1 - v) * 0.25 : 0.004;
    lp.frequency.setValueAtTime(def.sostenido ? brillo * 0.45 : brillo, tOn);
    if (def.sostenido) lp.frequency.linearRampToValueAtTime(brillo, tOn + ataque * 1.2);
    const env = c.createGain();
    const pico = Math.min(4, data.norm * 4 * Math.pow(v, 0.9) * (escala || 1));
    env.gain.setValueAtTime(0.0001, tOn);
    env.gain.linearRampToValueAtTime(pico, tOn + ataque);
    if (def.sostenido) env.gain.setTargetAtTime(pico * 0.82, tOn + ataque, 2.5);
    const g = c.createGain(); g.gain.value = 1;          // ganancia de salida: aquí se hace el apagado
    src.connect(lp); lp.connect(env); env.connect(g);
    if (c.createStereoPanner) {
      const pan = c.createStereoPanner();
      pan.pan.value = Math.max(-0.45, Math.min(0.45, Math.log2(freq / 260) * 0.2));
      g.connect(pan); pan.connect(dest);
    } else g.connect(dest);
    src.start(tOn, def.sostenido ? Math.random() * 0.03 : 0);
    const voz = { sampled: true, oscs: [], g, tOn, end: Infinity, dead: false };
    let fin = Infinity;      // un corte posterior se ignora; uno anterior (la loopera corta) reemplaza al agendado
    voz.detener = (t, tau) => {
      t = Math.max(t != null ? t : c.currentTime, c.currentTime);
      if (t >= fin) return; fin = t;
      tau = tau || (def.sostenido ? 0.35 : 0.25);
      try {
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(t > c.currentTime ? 1 : g.gain.value, t);
        g.gain.setTargetAtTime(0.0001, t, tau);
        src.stop(t + tau * 7);
      } catch (e) {}
      voz.end = t + tau * 7;
    };
    src.onended = () => { voz.dead = true; try { g.disconnect(); lp.disconnect(); env.disconnect(); } catch (e) {} };
    if (tOff != null) voz.detener(tOff);
    return voz;
  }
  // Piano (smplr): una salida común → bus de voces
  function vozPiano(midi, vel, tOn, tOff, escala) {
    const inst = ST.piano.data.inst, c = audio();
    const v127 = Math.max(1, Math.min(127, Math.round(vel * (escala || 1))));
    let stop = null;
    try { stop = inst.start({ note: midi, velocity: v127, time: tOn }); } catch (e) { return null; }
    const g = c.createGain();   // simbólico (la loopera lo toca al cortar); el corte real es stop()
    const voz = { sampled: true, oscs: [], g, tOn, end: Infinity, dead: false };
    let fin = Infinity;
    voz.detener = (t) => {
      t = Math.max(t != null ? t : c.currentTime, c.currentTime);
      if (t >= fin) return; fin = t;
      try { if (typeof stop === 'function') stop(t); } catch (e) {}
      voz.end = t + 1.5;
      setTimeout(() => { voz.dead = true; }, Math.max(0, (voz.end - c.currentTime) * 1000));
    };
    if (tOff != null) voz.detener(tOff);
    return voz;
  }
  function vozInstrumento(w, midi, vel, dest, tOn, tOff, escala) {
    const id = idDe(w);
    if (!id || ST[id].estado !== 'listo') return null;
    return INSTR[id].tipo === 'piano' ? vozPiano(midi, vel, tOn, tOff, escala) : vozGM(id, midi, vel, dest, tOn, tOff, escala);
  }

  // Sintetizador de respaldo para notas remotas (mismos presets que el XenoSynth)
  const PRESETS = {
    synth_lead_elp: { w1: 'sawtooth', w2: 'sawtooth', det: 6, vol: 0.5 },
    synth_strings:  { w1: 'sawtooth', w2: 'sawtooth', det: 10, vol: 0.5, atk: 0.4, rel: 1.2, lp: 4500 },
    jazz_organ:     { w1: 'sine', w2: 'sine', oct2: true, vol: 0.66, atk: 0.01, rel: 0.05 },
    sine: { w1: 'sine' }, square: { w1: 'square', vol: 0.6 }, sawtooth: { w1: 'sawtooth', vol: 0.7 }, triangle: { w1: 'triangle' }
  };
  function vozSintetica(w, midi, vel, dest) {
    const c = audio(), P = PRESETS[w] || PRESETS.sine, t = c.currentTime;
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const g = c.createGain();
    const pico = (vel / 127) * (P.vol || 1) * 0.6;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(pico, t + (P.atk != null ? P.atk : 0.05));
    let destino = g, filt = null;
    if (P.lp) { filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = P.lp; filt.Q.value = 0.5; filt.connect(g); destino = filt; }
    const oscs = [];
    const o1 = c.createOscillator(); o1.type = P.w1; o1.frequency.value = f; o1.connect(destino); oscs.push(o1);
    if (P.w2) {
      const o2 = c.createOscillator(); o2.type = P.w2;
      if (P.oct2) o2.frequency.value = f * 2; else { o2.frequency.value = f; o2.detune.value = P.det || 0; }
      o2.connect(destino); oscs.push(o2);
    }
    g.connect(dest);
    oscs.forEach((o) => o.start(t));
    const rel = P.rel != null ? P.rel : 0.3;
    return {
      sampled: true, oscs: [], g,
      detener() {
        const n = c.currentTime;
        try {
          g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n);
          g.gain.exponentialRampToValueAtTime(0.001, n + rel);
          oscs.forEach((o) => o.stop(n + rel + 0.05));
        } catch (e) {}
        setTimeout(() => { try { g.disconnect(); if (filt) filt.disconnect(); oscs.forEach((o) => o.disconnect()); } catch (e) {} }, (rel + 0.2) * 1000);
      }
    };
  }

  // ── lo que usan el XenoSynth, la loopera y la red ──
  function tocar(w, midi, vel, dest) {
    const c = audio(); if (!c) return null;
    return vozInstrumento(w, midi, vel, dest, c.currentTime, null, 1);
  }
  function programar(w, midi, vel, dest, tOn, tOff) {
    return vozInstrumento(w, midi, vel, dest, tOn, tOff, 1);
  }
  const avisados = {};
  function remota(w, midi, vel, dest, quien) {
    const c = audio(); if (!c || !dest) return null;
    w = w || 'sine';
    const id = idDe(w);
    if (id) {
      const v = vozInstrumento(w, midi, vel, dest, c.currentTime, null, 0.9);
      if (v) return v;
      if (!avisados[id + quien]) {          // aún no tienes ese instrumento: suena parecido y te avisa
        avisados[id + quien] = 1;
        aviso((quien ? quien + ' toca ' : 'Suena ') + INSTR[id].nombre + ' · cárgalo en el XenoSynth para oírlo igual', id);
      }
      return vozSintetica(INSTR[id].respaldo, midi, vel, dest);
    }
    return vozSintetica(w, midi, vel, dest);
  }

  // ═══ ENGANCHE CON EL XENOSYNTH ═════════════════════════════════════════
  function enganchar(s) {
    const P = Object.getPrototypeOf(s);
    if (P.__xenoInstr) return;
    P.__xenoInstr = true;
    const crear = P.createAudioNote, parar = P.stopAudioNote;
    P.createAudioNote = function (frequency, dest, vel) {
      const w = this.currentWaveform;
      if (!esInstrumento(w)) return crear.call(this, frequency, dest, vel);
      const midi = Math.round(69 + 12 * Math.log2(frequency / 440));
      const v = vel != null ? vel : this.velocity;
      const bus = this.voiceBus ? this.routeVoiceBus(dest) : (dest || this.masterGain);
      const voz = tocar(w, midi, v, bus);
      if (voz) return voz;
      // todavía cargando (o sin internet): suena el preset sintético más parecido
      if (ST[idDe(w)].estado !== 'cargando') cargar(idDe(w));
      this.currentWaveform = respaldo(w);
      try { return crear.call(this, frequency, dest, vel); } finally { this.currentWaveform = w; }
    };
    P.stopAudioNote = function (noteObj) {
      if (noteObj && noteObj.sampled) { noteObj.detener(); return; }
      return parar.call(this, noteObj);
    };
  }

  // ═══ BOTONES EN EL PANEL ══════════════════════════════════════════════
  const css = document.createElement('style');
  css.textContent = `
    .xi-sel{margin-top:8px}
    .xi-sel label{display:block}
    .xi-btns{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
    .wave-button.xi-btn{width:auto;min-width:54px;height:22px;padding:0 7px;font:9px Orbitron,monospace;letter-spacing:.06em;position:relative;overflow:hidden}
    .wave-button.xi-btn .xi-bar{position:absolute;left:0;bottom:0;height:2px;background:#62d7ff;width:0;transition:width .2s}
    .wave-button.xi-btn.xi-listo{border-color:rgba(160,255,200,.6)}
    .wave-button.xi-btn.xi-error{border-color:rgba(255,120,120,.7);color:#ff9a9a}
    .xi-nota{font-size:9px;color:#7fa9b8;margin-top:4px;line-height:1.35}
    #xi-aviso{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:3000;background:rgba(8,14,28,.92);
      border:1px solid rgba(98,215,255,.5);border-radius:16px;color:#cfefff;font:12px monospace;padding:7px 14px;
      display:none;align-items:center;gap:10px;max-width:90vw}
    #xi-aviso button{background:rgba(98,215,255,.15);border:1px solid #62d7ff;color:#62d7ff;border-radius:10px;font:11px monospace;padding:3px 9px;cursor:pointer}
  `;
  document.head.appendChild(css);
  const botones = {};
  function crearPanel() {
    const sel = document.querySelector('#virtualKeyboard .wave-selector') || document.querySelector('.wave-selector');
    if (!sel || document.querySelector('.xi-sel')) return;
    const caja = document.createElement('div');
    caja.className = 'xi-sel';
    caja.innerHTML = '<label>INSTRUMENTOS REALES</label><div class="xi-btns"></div>' +
      '<div class="xi-nota">Se descargan la primera vez. En línea, quien también los cargue los oye igual.</div>';
    const fila = caja.querySelector('.xi-btns');
    Object.keys(INSTR).forEach((id) => {
      const b = document.createElement('button');
      b.className = 'wave-button xi-btn';
      b.dataset.wave = 'inst:' + id;
      b.title = INSTR[id].nombre;
      b.innerHTML = INSTR[id].corto + '<span class="xi-bar"></span>';
      b.addEventListener('click', (e) => { e.stopPropagation(); elegir('inst:' + id); });
      fila.appendChild(b);
      botones[id] = b;
    });
    sel.parentNode.insertBefore(caja, sel.nextSibling);
    // los presets sintéticos apagan el resaltado de los instrumentos (y viceversa)
    document.querySelectorAll('.wave-button:not(.xi-btn)').forEach((b) => b.addEventListener('click', () => setTimeout(pintar, 0)));
    pintar();
  }
  function elegir(w) {
    const s = syn(); if (!s) return;
    s.currentWaveform = w;
    try { s.saveConfig && s.saveConfig(); } catch (e) {}
    const id = idDe(w);
    if (id && ST[id].estado !== 'listo') cargar(id);
    pintar();
  }
  function pintar() {
    const s = syn(), w = s ? s.currentWaveform : '';
    document.querySelectorAll('.wave-button').forEach((b) => b.classList.toggle('active', b.dataset.wave === w));
    // Nombre del sonido elegido junto al título SONIDO
    const now = document.getElementById('soundNow');
    if (now) {
      const id = idDe(w), act = document.querySelector('.wave-button.active .wb-name');
      now.textContent = id ? INSTR[id].nombre.toUpperCase() : (act ? act.textContent : '');
    }
    Object.keys(botones).forEach((id) => {
      const b = botones[id], st = ST[id];
      b.classList.toggle('xi-listo', st.estado === 'listo');
      b.classList.toggle('xi-error', st.estado === 'error');
      const bar = b.querySelector('.xi-bar');
      if (bar) bar.style.width = st.estado === 'cargando' ? Math.round(st.prog * 100) + '%' : '0';
      b.title = INSTR[id].nombre + (st.estado === 'cargando' ? ' · cargando ' + Math.round(st.prog * 100) + '%'
        : st.estado === 'listo' ? ' · listo' : st.estado === 'error' ? ' · no se pudo cargar (clic para reintentar)' : ' · se descarga al elegirlo');
    });
  }
  let avisoT = null;
  function aviso(txt, idCargar) {
    let el = document.getElementById('xi-aviso');
    if (!el) { el = document.createElement('div'); el.id = 'xi-aviso'; document.body.appendChild(el); }
    el.innerHTML = '<span></span>';
    el.firstChild.textContent = txt;
    if (idCargar) {
      const b = document.createElement('button'); b.textContent = 'Cargar';
      b.addEventListener('click', () => { cargar(idCargar); el.style.display = 'none'; });
      el.appendChild(b);
    }
    el.style.display = 'flex';
    clearTimeout(avisoT); avisoT = setTimeout(() => { el.style.display = 'none'; }, idCargar ? 9000 : 3200);
  }

  window.XenoInstr = { INSTR, esInstrumento, listo, respaldo, cargar, tocar, programar, remota, estado: (id) => ST[id] && ST[id].estado };

  // Arranque: espera al XenoSynth; si quedó elegido un instrumento, lo vuelve a cargar
  (function esperar(n) {
    const s = syn();
    if (!s || !s.audioContext) { if (n < 200) setTimeout(() => esperar(n + 1), 100); return; }
    enganchar(s); crearPanel();
    const id = idDe(s.currentWaveform);
    if (id) cargar(id);
  })(0);
})();
