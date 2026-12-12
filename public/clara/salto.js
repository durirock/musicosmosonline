/* ══════════════════════════════════════════════════════════════════════════
   salto.js · La Clara — salto hiperespacial entre yemas (universos)
   ──────────────────────────────────────────────────────────────────────────
   Una sola pieza, sin dependencias. La usa cualquier yema, esté donde esté:

       script src = https://musicosmosonline.com/clara/salto.js

   Salto.partir(url, {color, color2, desde})  acelera hasta la luz y viaja
   Al llegar con ?salto=1 en la dirección, el mundo nace frenando desde la luz.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.Salto) return;
  const Z = 2147483600;
  function lienzo() {
    const c = document.createElement('canvas');
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:' + Z + ';pointer-events:auto;display:block';
    document.documentElement.appendChild(c);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const ajustar = () => { c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr); };
    ajustar(); addEventListener('resize', ajustar);
    return { c, g: c.getContext('2d'), dpr, quitar: () => { removeEventListener('resize', ajustar); c.remove(); } };
  }
  const hex = (h) => { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mezcla = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  function estrellas(n) { const s = []; for (let i = 0; i < n; i++) s.push({ a: Math.random() * 6.2832, r: Math.pow(Math.random(), .7), w: .4 + Math.random() * 1.4, k: Math.random() }); return s; }
  // dibuja un cuadro: v = velocidad (0 quieto … 1 luz), fondo y destello
  function cuadro(L, S, v, c1, c2, flash, fondo) {
    const { g, c } = L, W = c.width, H = c.height, cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy);
    g.globalCompositeOperation = 'source-over';
    const bg = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    const m = mezcla([4, 8, 28], c1, .25 * v);
    bg.addColorStop(0, `rgba(${mezcla(m, c2, .4).join(',')},${fondo})`); bg.addColorStop(1, `rgba(2,4,14,${fondo})`);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    const len = .006 + v * v * .55;
    for (const s of S) {
      s.r += (.0015 + v * v * .05) * (.4 + s.k);
      if (s.r > 1.25) { s.r = Math.random() * .08; s.a = Math.random() * 6.2832; }
      const r0 = s.r * R, r1 = Math.min(s.r + len * (.5 + s.k), 1.4) * R, ca = Math.cos(s.a), sa = Math.sin(s.a);
      const col = mezcla(s.k < .5 ? c1 : c2, [255, 255, 255], .35 + .4 * (1 - v));
      g.strokeStyle = `rgba(${col.join(',')},${Math.min(1, .25 + s.r * .9)})`; g.lineWidth = s.w * L.dpr * (1 + v * 1.6);
      g.beginPath(); g.moveTo(cx + ca * r0, cy + sa * r0); g.lineTo(cx + ca * r1, cy + sa * r1); g.stroke();
    }
    if (flash > 0) {
      const fg = g.createRadialGradient(cx, cy, 0, cx, cy, R * (.3 + flash));
      fg.addColorStop(0, `rgba(255,255,255,${flash})`); fg.addColorStop(.35, `rgba(${c1.join(',')},${flash * .8})`); fg.addColorStop(1, `rgba(${c2.join(',')},0)`);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = fg; g.fillRect(0, 0, W, H);
    }
  }
  let ctx = null;
  function sonido(subir, dur) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime, out = ctx.createGain(); out.gain.value = .0001; out.connect(ctx.destination);
      out.gain.exponentialRampToValueAtTime(.32, t + (subir ? dur * .85 : .05)); out.gain.exponentialRampToValueAtTime(.0001, t + dur + (subir ? .35 : 1.4));
      // viento de luz: ruido que se afina
      const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ctx.createBufferSource(); n.buffer = b; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.2;
      bp.frequency.setValueAtTime(subir ? 160 : 2600, t); bp.frequency.exponentialRampToValueAtTime(subir ? 3200 : 140, t + dur);
      const ng = ctx.createGain(); ng.gain.value = .5; n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t); n.stop(t + dur + 1.6);
      // acorde que asciende (o desciende) una octava: fundamental, quinta, octava
      [1, 1.5, 2, 3].forEach((r, i) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = i % 2 ? 'triangle' : 'sine';
        const f0 = 98 * r * (subir ? 1 : 2), f1 = 98 * r * (subir ? 2 : 1); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        og.gain.value = .12 / (i + 1); o.connect(og); og.connect(out); o.start(t); o.stop(t + dur + 1.6); });
    } catch (_) {}
  }
  let yendo = false;
  function partir(url, op) {
    if (yendo) return; yendo = true; op = op || {};
    const c1 = hex(op.color || '#3FE0D0'), c2 = hex(op.color2 || '#B48CFF'), dur = op.dur || 1900;
    let destino = url;
    try { const u = new URL(url, location.href); u.searchParams.set('salto', '1'); if (op.desde) u.searchParams.set('desde', op.desde); destino = u.href; } catch (_) {}
    try { document.querySelectorAll('audio,video').forEach((m) => { try { m.pause(); } catch (_) {} }); } catch (_) {}
    if (op.alPartir) try { op.alPartir(); } catch (_) {}
    sonido(true, dur / 1000);
    const L = lienzo(), S = estrellas(innerWidth < 700 ? 520 : 900), t0 = performance.now();
    (function paso(ahora) {
      const p = Math.max(0, Math.min(1, (ahora - t0) / dur)), v = Math.pow(p, 2.2), flash = Math.max(0, (p - .78) / .22);
      cuadro(L, S, v, c1, c2, flash * flash, .25 + .75 * Math.min(1, p * 2.4));
      if (p < 1) requestAnimationFrame(paso);
      else {
        let enMarco = false; try { enMarco = window.top !== window.self; } catch (_) { enMarco = true; }
        if (enMarco && !op.mismoMarco) { const w = window.open(destino, '_blank', 'noopener'); if (w) { setTimeout(() => { L.quitar(); yendo = false; }, 400); return; } }
        location.href = destino;
      }
    })(t0);
  }
  function llegar() {
    const q = new URLSearchParams(location.search); if (!q.has('salto')) return;
    try { q.delete('salto'); const s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); } catch (_) {}
    const c1 = hex(document.documentElement.dataset.saltoColor || '#3FE0D0'), c2 = hex(document.documentElement.dataset.saltoColor2 || '#B48CFF'), dur = 2300;
    const L = lienzo(); L.c.style.pointerEvents = 'none'; const S = estrellas(innerWidth < 700 ? 520 : 900), t0 = performance.now();
    S.forEach((s) => { s.r = Math.random(); });
    (function paso(ahora) {
      const p = Math.max(0, Math.min(1, (ahora - t0) / dur)), e = 1 - Math.pow(1 - p, 3), v = 1 - e;
      cuadro(L, S, v, c1, c2, Math.max(0, 1 - p * 3.2) ** 2, 1 - e);
      L.c.style.opacity = String(1 - Math.max(0, (p - .55) / .45));
      if (p < 1) requestAnimationFrame(paso); else L.quitar();
    })(t0);
    // el sonido de llegada solo suena si el navegador ya lo permite
    try { const AC = window.AudioContext || window.webkitAudioContext; const a = new AC(); if (a.state === 'running') { ctx = a; sonido(false, 1.6); } else a.close(); } catch (_) {}
  }
  // salto dentro del mismo universo: acelerar, cambiar de lugar en el destello (alCentro) y frenar
  function local(op, alCentro) {
    if (yendo) return; yendo = true; op = op || {};
    const c1 = hex(op.color || '#3FE0D0'), c2 = hex(op.color2 || '#B48CFF'), dur = op.dur || 1300;
    sonido(true, dur / 1000);
    const L = lienzo(), S = estrellas(innerWidth < 700 ? 480 : 820), t0 = performance.now();
    (function ida(ahora) {
      const p = Math.max(0, Math.min(1, (ahora - t0) / dur)), v = Math.pow(p, 2.2), fl = Math.max(0, (p - .78) / .22);
      cuadro(L, S, v, c1, c2, fl * fl, .25 + .75 * Math.min(1, p * 2.4));
      if (p < 1) { requestAnimationFrame(ida); return; }
      try { alCentro && alCentro(); } catch (e) { console.warn(e); }
      const t1 = performance.now(); L.c.style.pointerEvents = 'none';
      (function vuelta(a2) {
        const q = Math.max(0, Math.min(1, (a2 - t1) / 1700)), e = 1 - Math.pow(1 - q, 3);
        cuadro(L, S, 1 - e, c1, c2, Math.max(0, 1 - q * 3.2) ** 2, 1 - e); L.c.style.opacity = String(1 - Math.max(0, (q - .55) / .45));
        if (q < 1) requestAnimationFrame(vuelta); else { L.quitar(); yendo = false; }
      })(t1);
    })(t0);
  }
  window.Salto = { partir, llegar, local, version: 2 };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', llegar); else llegar();
})();
