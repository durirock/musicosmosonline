/* Organismo del Ser — motor del árbol (compartido por la app y el panel 3D de Chamalanquimyst Labs)
   Uso: OrganismoArbol.draw(canvas, valores, {titulo, etiquetas, edad, energia})
   valores: 0–100 por dimensión. Raíces = nutrientes; tronco = sostén; ramas = dimensiones del ser.
   En un árbol sano, el sistema de raíces es tan grande como la copa. */
(function (G) {
  const ROOTS = ['sueno', 'alimentacion', 'microbiota', 'movimiento'];
  const BR = ['juego', 'vinculos', 'estudio', 'creacion', 'espiritu', 'economia'];
  const COL = { sueno: '#7d98e0', alimentacion: '#7cc46a', microbiota: '#c88ad8', movimiento: '#e2734f', trabajo: '#b0835a', creacion: '#eea53a', estudio: '#5fb8b0', vinculos: '#f08aa6', espiritu: '#a593e8', economia: '#e3c341', juego: '#57c9e0' };
  const LBL = { sueno: 'Descanso', alimentacion: 'Alimentación', microbiota: 'Microbiota', movimiento: 'Movimiento', trabajo: 'Tronco', creacion: 'Creación', estudio: 'Aprendizaje', vinculos: 'Vínculos', espiritu: 'Sentido', economia: 'Cosecha', juego: 'Juego' };
  const RANG = { sueno: .22, alimentacion: .55, microbiota: .9, movimiento: 1.22 };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hex(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
  function mix(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
  const ang = i => -1.1 + i * (2.2 / (BR.length - 1));
  function avg(val, ks) { return ks.reduce((a, k) => a + (val[k] || 0), 0) / ks.length / 100; }
  function lean(val) {
    const canopy = avg(val, BR), root = avg(val, ROOTS);
    let side = 0; BR.forEach((k, i) => side += (val[k] || 0) / 100 * Math.sin(ang(i))); side /= BR.length;
    return clamp((canopy - root) * .6 * (side >= 0 ? 1 : -1) + side * .25, -.36, .36);
  }

  function draw(cv, val, o) {
    o = o || {};
    const ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, G.devicePixelRatio || 1);
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const cs = getComputedStyle(cv), INK = cs.color || '#ddd';
    const DARK = +((INK.match(/\d+/g) || [200])[0]) > 128, BG = DARK ? '#0f1d16' : '#f6f7f1';
    const R = rng(11), r = k => clamp((val[k] || 0) / 100, 0, 1);
    const age = clamp(o.edad == null ? 1 : o.edad, .55, 1);
    const g = H * .5, s = Math.min(W / 640, H / 880) * (.8 + .2 * age), cx = W / 2, L = lean(val);
    const rootM = avg(val, ROOTS);
    const vit = clamp(.12 + .88 * (rootM * .7 + r('juego') * .15 + (o.energia == null ? .5 : o.energia) * .15), 0, 1);
    const bark = DARK ? '#8c6c4e' : '#6a4b32', labels = [];

    // suelo
    const sg = ctx.createLinearGradient(0, g, 0, H);
    sg.addColorStop(0, DARK ? 'rgba(70,48,28,.55)' : 'rgba(130,100,60,.2)'); sg.addColorStop(1, DARK ? 'rgba(30,20,12,.2)' : 'rgba(130,100,60,.05)');
    ctx.fillStyle = sg; ctx.fillRect(0, g, W, H - g);
    ctx.strokeStyle = INK; ctx.globalAlpha = .3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(W, g); ctx.stroke(); ctx.globalAlpha = 1;

    function limb(x0, y0, x1, y1, qx, qy, w0, w1, col) {
      ctx.lineCap = 'round'; ctx.strokeStyle = col; const n = 7; let px = x0, py = y0;
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t, x = u * u * x0 + 2 * u * t * qx + t * t * x1, y = u * u * y0 + 2 * u * t * qy + t * t * y1;
        ctx.lineWidth = Math.max(.6, w0 + (w1 - w0) * (t - .5 / n)); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); px = x; py = y;
      }
    }
    function branch(x, y, a, len, w, dep, k, v, col, root) {
      const x1 = x + Math.sin(a) * len, y1 = y - Math.cos(a) * len, b = (R() - .5) * len * .32;
      limb(x, y, x1, y1, (x + x1) / 2 + Math.cos(a) * b, (y + y1) / 2 + Math.sin(a) * b, w, w * .66, col);
      if (dep > 0) {
        const sp = root ? .34 + R() * .2 : .3 + R() * .24, n = dep > 2 && R() < .35 ? 3 : 2;
        for (let i = 0; i < n; i++) branch(x1, y1, a + (n === 2 ? (i ? 1 : -1) * sp : (i - 1) * sp) + (R() - .5) * .16, len * (root ? .7 : .68 + R() * .12), w * .66, dep - 1, k, v, col, root);
      } else if (root) rootTip(x1, y1, a, v);
      else leaves(x1, y1, a, k, v, col);
      return { x: x1, y: y1 };
    }
    function rootTip(x, y, a, v) {
      const m = r('microbiota');
      ctx.strokeStyle = mix(bark, COL.microbiota, .5); ctx.globalAlpha = .45; ctx.lineWidth = .6;
      for (let j = 0; j < 2 + Math.round(m * 3); j++) { const la = a + (R() - .5) * 2.4, d = s * (3 + 6 * R()); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(la) * d, y - Math.cos(la) * d); ctx.stroke(); }
      ctx.fillStyle = COL.microbiota; ctx.globalAlpha = .35 + .4 * m;
      for (let j = 0; j < Math.round(m * 5); j++) { ctx.beginPath(); ctx.arc(x + (R() - .5) * s * 16, y + (R() - .5) * s * 16, s * (.8 + R() * 1.4), 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    function leaves(x, y, a, k, v, col) {
      const base = mix(mix('#a9844a', DARK ? '#5fbf68' : '#3c8f48', vit), col, .22), n = 1 + Math.round(vit * 4);
      for (let j = 0; j < n; j++) {
        const la = a + (R() - .5) * 1.8, d = R() * s * 7, z = s * (3.4 + 5 * v) * (.7 + R() * .5);
        ctx.fillStyle = base; ctx.globalAlpha = .55 + .4 * vit; ctx.beginPath(); ctx.ellipse(x + Math.sin(la) * d, y - Math.cos(la) * d, z * .45, z, la, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (k === 'economia' && R() < .15 + .85 * v) { ctx.fillStyle = '#e9b93a'; ctx.beginPath(); ctx.arc(x + (R() - .5) * s * 6, y + s * 4, s * (2.6 + 3 * v), 0, 7); ctx.fill(); }
      if (k === 'creacion' && R() < v * .7) {
        ctx.fillStyle = '#f4b64a'; for (let p = 0; p < 5; p++) { const pa = p * 1.2566; ctx.beginPath(); ctx.arc(x + Math.cos(pa) * s * 2.6, y + Math.sin(pa) * s * 2.6, s * 1.7, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(x, y, s * 1.3, 0, 7); ctx.fill();
      }
    }

    // raíces: cada nutriente un par simétrico; al 80% igualan la altura de la copa
    ROOTS.forEach(k => {
      const v = r(k), col = mix(bark, COL[k], .55);
      [-1, 1].forEach(sd => {
        const a = Math.PI - sd * RANG[k] + (R() - .5) * .08, len = s * (28 + 122 * v) * (sd > 0 ? 1 : .94);
        const e = branch(cx + sd * s * 5, g, a, len, s * (3 + 9 * v), 3, k, v, col, true);
        if (o.etiquetas && sd > 0) labels.push({ t: LBL[k], x: e.x + 10, y: e.y + 8, c: COL[k] });
      });
    });
    // tronco
    const T = s * (85 + 75 * r('trabajo')), tw = s * (8 + 24 * r('trabajo'));
    const tx = cx + Math.sin(L) * T, ty = g - Math.cos(L) * T, qx = cx + Math.sin(L) * T * .15, qy = g - T * .55;
    limb(cx, g, tx, ty, qx, qy, tw, tw * .55, mix(bark, COL.trabajo, .35));
    if (o.etiquetas) labels.push({ t: LBL.trabajo, x: cx + tw + 26, y: g - T * .35, c: COL.trabajo });
    // ramas
    BR.forEach((k, i) => {
      const t = .62 + .38 * ((i * .618 + .2) % 1), u = 1 - t, px = u * u * cx + 2 * u * t * qx + t * t * tx, py = u * u * g + 2 * u * t * qy + t * t * ty, v = r(k), a = L + ang(i) * (.86 + R() * .1);
      const e = branch(px, py, a, s * (26 + 104 * v), tw * (.2 + .4 * v), 1 + Math.round(v * 4), k, v, mix(bark, COL[k], .4 + .35 * v), false);
      if (o.etiquetas) labels.push({ t: LBL[k], x: e.x + Math.sin(a) * 12, y: e.y - Math.cos(a) * 12, c: COL[k] });
    });
    if (o.titulo) labels.unshift({ t: o.titulo, x: W / 2, y: 18, big: true });
    // etiquetas sin choques
    const placed = [];
    for (const l of labels) {
      const fs = l.big ? 14 : (W < 340 ? 10.5 : 12);
      ctx.font = `${l.big ? 650 : 500} ${fs}px Figtree, system-ui, sans-serif`; ctx.textBaseline = 'middle';
      const w = ctx.measureText(l.t).width + (l.c ? 22 : 18), h = fs + 10;
      let x = clamp(l.x - w / 2, 3, W - w - 3), y = clamp(l.y - h / 2, 3, H - h - 3), dir = y > g ? 1 : -1;
      for (let n = 0; n < 14 && placed.some(p => x < p.x + p.w && x + w > p.x && y < p.y + p.h && y + h > p.y); n++) y = clamp(y + dir * (h + 2), 3, H - h - 3);
      placed.push({ x, y, w, h });
      ctx.fillStyle = BG; ctx.globalAlpha = .86; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, h / 2) : ctx.rect(x, y, w, h); ctx.fill(); ctx.globalAlpha = 1;
      if (l.c) { ctx.fillStyle = l.c; ctx.beginPath(); ctx.arc(x + 10, y + h / 2, 4, 0, 7); ctx.fill(); }
      ctx.fillStyle = INK; ctx.fillText(l.t, x + (l.c ? 18 : 9), y + h / 2 + .5);
    }
    return { inclinacion: L };
  }
  G.OrganismoArbol = { draw, lean, ROOTS, BR, COL, LBL };
})(typeof window !== 'undefined' ? window : globalThis);
