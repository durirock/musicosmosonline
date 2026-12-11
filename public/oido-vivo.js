/* Oído común de los organismos: piano por MIDI y entrada de audio (Scarlett, micrófono).
   El audio solo va al analizador, nunca a los parlantes.
   OidoVivo.escuchar(fn)  → fn({nota, vel, fuente:'midi'|'audio'})
   OidoVivo.leer(dt)      → {nivel, graves, medios, agudos, activo}   (0..1, una vez por cuadro) */
(() => {
  const CLAVE = 'oido-vivo', oyentes = [], sonando = new Map();
  const guardado = (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } })();
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch (e) {} };
  const est = { nivel: 0, graves: 0, medios: 0, agudos: 0, activo: false };
  let midi = null, ctx = null, an = null, flujo = null, fuente = null, frec, onda, previo, flujoMedio = 0, ultimoGolpe = 0, ultimoMidi = -1e9, pedal = false, empuje = 0;

  const emitir = (nota, vel, f) => { empuje = Math.min(1, empuje + vel * .55); oyentes.forEach(fn => fn({ nota, vel, fuente: f })); };

  function mensaje(e) {
    const [c, a, b] = e.data, t = c & 0xf0;
    if (t === 0x90 && b > 0) { ultimoMidi = performance.now(); sonando.set(a, b / 127); emitir(a, b / 127, 'midi'); }
    else if (t === 0x80 || t === 0x90) { if (!pedal) sonando.delete(a); else if (sonando.has(a)) sonando.set(a, sonando.get(a) * .6); }
    else if (t === 0xb0 && a === 64) { pedal = b >= 64; if (!pedal) sonando.clear(); }
  }
  async function abrirMidi() {
    if (midi || !navigator.requestMIDIAccess) return;
    try {
      midi = await navigator.requestMIDIAccess();
      const atar = () => { midi.inputs.forEach(i => { i.removeEventListener('midimessage', mensaje); i.addEventListener('midimessage', mensaje); i.open(); }); pintar(); };
      midi.addEventListener('statechange', e => { if (e.port.type === 'input' && e.port.state === 'connected' && e.port.connection === 'closed') atar(); else pintar(); });
      atar();
    } catch (e) { midi = null; }
  }
  const entradas = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications');
  function cerrarAudio() { if (fuente) fuente.disconnect(); if (flujo) flujo.getTracks().forEach(t => t.stop()); fuente = flujo = null; }
  async function abrirAudio() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        an = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = .5;
        frec = new Uint8Array(an.frequencyBinCount); previo = new Uint8Array(an.frequencyBinCount); onda = new Float32Array(an.fftSize);
      }
      const base = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
      const pedir = id => navigator.mediaDevices.getUserMedia({ audio: id ? { ...base, deviceId: { exact: id } } : base });
      cerrarAudio();
      try { flujo = await pedir(guardado.id); } catch (e) { if (!guardado.id) throw e; guardado.id = ''; flujo = await pedir(); }
      if (!guardado.id) {                                     // si hay una Scarlett / Focusrite, se elige sola
        const sc = (await entradas()).find(d => /scarlett|focusrite|2i2/i.test(d.label));
        if (sc && flujo.getAudioTracks()[0].getSettings().deviceId !== sc.deviceId) { cerrarAudio(); flujo = await pedir(sc.deviceId); }
      }
      fuente = ctx.createMediaStreamSource(flujo); fuente.connect(an);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (e) { cerrarAudio(); aviso('sin entrada de audio'); }
    pintar();
  }

  function leer(dt = 1 / 60) {
    let n = 0, g = 0, m = 0, a = 0;
    if (flujo && ctx.state === 'running') {
      an.getByteFrequencyData(frec); an.getFloatTimeDomainData(onda);
      let q = 0; for (let i = 0; i < onda.length; i++) q += onda[i] * onda[i];
      n = Math.min(1, Math.sqrt(q / onda.length) * 5);
      const hz = ctx.sampleRate / an.fftSize;
      const banda = (d, h) => { let s = 0, k = 0; for (let i = Math.floor(d / hz); i < Math.min(frec.length, h / hz); i++) { s += frec[i]; k++; } return k ? s / k / 255 : 0; };
      g = banda(30, 250); m = banda(250, 1200); a = banda(1200, 6000);
      let sube = 0, pico = 0, donde = 0;
      for (let i = Math.floor(30 / hz); i < 4200 / hz; i++) {
        sube += Math.max(0, frec[i] - previo[i]);
        if (frec[i] > pico) { pico = frec[i]; donde = i; }
      }
      previo.set(frec); sube /= 4200 / hz;
      const ahora = performance.now();
      if (sube > flujoMedio * 1.8 + 2 && n > .03 && ahora - ultimoGolpe > 110) {   // ataque de una nota o acorde
        ultimoGolpe = ahora;
        if (ahora - ultimoMidi > 200) emitir(Math.max(24, Math.min(108, Math.round(69 + 12 * Math.log2(Math.max(1, donde * hz) / 440)))), Math.min(1, .25 + n), 'audio');
      }
      flujoMedio += (sube - flujoMedio) * .08;
    }
    if (sonando.size) {                                       // lo que sostienen las teclas
      let s = 0; sonando.forEach((v, k) => { s += v; if (k < 52) g = Math.max(g, v * .8); else if (k < 72) m = Math.max(m, v * .8); else a = Math.max(a, v * .8); sonando.set(k, v * Math.exp(-dt * (pedal ? .25 : .5))); });
      n = Math.max(n, Math.min(1, s * .35));
    }
    empuje *= Math.exp(-dt * 2.2); n = Math.max(n, empuje * .7);
    for (const [k, v] of [['nivel', n], ['graves', g], ['medios', m], ['agudos', a]]) est[k] += (v - est[k]) * Math.min(1, dt * (v > est[k] ? 18 : 3));
    est.activo = !!(flujo || (midi && midi.inputs.size));
    return est;
  }

  /* un botón pequeño: onda. Al abrirlo, elige la entrada */
  let boton, panel, rotulo, ocultar;
  function aviso(t) { if (!rotulo) return; rotulo.textContent = t; rotulo.style.opacity = .8; clearTimeout(ocultar); ocultar = setTimeout(() => rotulo.style.opacity = 0, 3500); }
  function pintar() {
    if (!boton) return;
    const hayMidi = midi ? [...midi.inputs.values()].filter(i => i.state === 'connected').length : 0;
    boton.style.color = flujo || hayMidi ? '#8ff7e8' : '#8a93a8';
    boton.style.boxShadow = flujo || hayMidi ? '0 0 14px #3fd8c855' : 'none';
    if (flujo || hayMidi) aviso([hayMidi ? 'MIDI ' + hayMidi : '', flujo ? (flujo.getAudioTracks()[0].label || 'audio').slice(0, 34) : ''].filter(Boolean).join(' · '));
  }
  async function activar() { guardado.on = true; guardar(); abrirMidi(); await abrirAudio(); }
  async function abrirPanel() {
    if (panel.style.display === 'block') { panel.style.display = 'none'; return; }
    const sel = panel.querySelector('select'), lista = await entradas(), ahora = flujo && flujo.getAudioTracks()[0].getSettings().deviceId;
    sel.replaceChildren(...lista.map((d, i) => { const o = new Option(d.label || 'entrada ' + (i + 1), d.deviceId); o.selected = d.deviceId === ahora; return o; }));
    panel.style.display = 'block';
  }
  function interfaz() {
    const caja = document.createElement('div');
    caja.id = 'oido-vivo';
    caja.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9;font:12px system-ui,sans-serif;color:#cfe;display:flex;align-items:center;gap:8px';
    caja.innerHTML = '<button aria-label="escuchar el piano" title="escuchar el piano (MIDI y entrada de audio)" style="width:40px;height:40px;border-radius:50%;border:1px solid #ffffff22;background:#0a0e18cc;color:#8a93a8;cursor:pointer;padding:0"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 10v4M7 6v12M11 3v18M15 7v10M19 10v4"/></svg></button>' +
      '<div style="display:none;background:#0a0e18ee;border:1px solid #ffffff22;border-radius:10px;padding:6px"><select aria-label="entrada de audio" style="max-width:210px;background:#0a0e18;color:#cfe;border:0"></select> <button aria-label="dejar de escuchar" style="background:none;border:0;color:#f88;cursor:pointer">✕</button></div><span style="opacity:0;transition:opacity .6s;pointer-events:none"></span>';
    document.body.appendChild(caja);
    boton = caja.firstChild; panel = caja.children[1]; rotulo = caja.children[2];
    if (/[?&]pip=1/.test(location.search)) { caja.style.display = 'none'; if (guardado.on) abrirMidi(); return; }   // ventana flotante: solo el piano MIDI, sin micrófono
    ['pointerdown', 'pointerup'].forEach(t => caja.addEventListener(t, e => e.stopPropagation()));
    boton.onclick = () => flujo || (midi && midi.inputs.size) ? abrirPanel() : activar();
    panel.querySelector('select').onchange = e => { guardado.id = e.target.value; guardar(); abrirAudio(); panel.style.display = 'none'; };
    panel.querySelector('button').onclick = () => { guardado.on = false; guardar(); cerrarAudio(); sonando.clear(); if (midi) midi.inputs.forEach(i => i.removeEventListener('midimessage', mensaje)); midi = null; panel.style.display = 'none'; pintar(); };
    if (guardado.on) activar();
  }
  const despertar = () => { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
  addEventListener('pointerdown', despertar, true); addEventListener('keydown', despertar, true);
  if (document.body) interfaz(); else addEventListener('DOMContentLoaded', interfaz);
  window.OidoVivo = { escuchar: fn => oyentes.push(fn), leer, activar, estado: est };
})();
