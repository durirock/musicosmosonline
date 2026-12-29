/* ═══════════════════════════════════════════════════════════════════
   EL FUNK EN LAS ESFERAS · la banda del Planeta Funk suena también en el cosmos, con su consola
   by Andrés Prado Ceroni · © 2026 Chamalnquimyst Labs · ver AUTORIA.md

   Lo pide esferas.js solo si la página lleva data-funk, y solo cuando alguien elige el funk.
   No compone ni sintetiza nada: usa ../../funk/compositor.js y ../../funk/nucleo.js tal como están.
     const f = await FunkEsferas.crear({ ctx, sal, base, movil, ingles, nota, ritmo });
     f.iniciar() · f.parar() · f.cuadro() · f.consola(div) · f.donde()
   ═══════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const K = 'esferas-funk', D = { ritmo: 'raiz', tempo: 1, swing: 0, carne: 1, quedar: false, calla: [] };
const RITMOS = { raiz: ['Raíz', 'Roots', 'M12 3v8M12 11c-3 2-5 4-6 10M12 11c3 2 5 4 6 10M12 11c0 4 0 6 0 10M12 6c-2-2-4-2-5-1M12 6c2-2 4-2 5-1'], uno: ['El Uno', 'The One', 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M12 3v4'],
  pulgar: ['El pulgar', 'The thumb', 'M4 4v16M20 4v16M4 12c3-7 5-7 8 0s5 7 8 0'], nave: ['La nave', 'The ship', 'M3 14c0-2 4-3.4 9-3.4s9 1.400 9 3.400s-4 3.400-9 3.400S3 16 3 14zM7.500 10.800C8 7.500 9.800 6 12 6s4 1.500 4.500 4.800M9 18l-2 3M15 18l2 3'],
  caza: ['La caza', 'The hunt', 'M5 19C16 18 19 11 19 4M5 19L19 5M19 5h-5M19 5v5M5 19L4 13M5 19l6 1'], tambor: ['El tambor', 'The drum', 'M4 7c0-1.700 3.600-3 8-3s8 1.300 8 3-3.600 3-8 3-8-1.300-8-3zM4 7v9c0 1.700 3.600 3 8 3s8-1.300 8-3V7M4 8l5 10M20 8l-5 10M12 10v9'],
  espejo: ['El espejo', 'The mirror', 'M12 14m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 7V2M5 14h14M12 7c-3 2-4 4.500-4 7s1 5 4 7c3-2 4-4.500 4-7s-1-5-4-7'], felino: ['El felino', 'The feline', 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7zM12 6.500c-2 3-2 8 0 11c2-3 2-8 0-11'],
  paquidermo: ['Paquidermo Funk', 'Pachyderm Funk', 'M3 20v-7c0-5 3-8 8-8h2c4 0 6 2.500 6 6v4c0 2 .5 3 2 3M7 20v-4h6v4M16 20v-6M10 7c-3 1-3 6 0 6.500c2 0 3-1.500 3-3.500M16 11v.1M16 14c0 2-1 3-2.500 3'] };
const MANOS = { bajo: ['Bajo', 'Bass', 'M14.500 9.500L20 4M19 3l2 2M15.500 8.500c1.500 2-.5 3-1 4.500c-.7 2.500-2 6.500-6 7.500s-6-2.500-5-5.500s4.500-3 6-4.500s2.500-3.500 6-2zM7 17l2.500-2.500'], bat: ['Batería', 'Drums', 'M12 15m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M2 7c2-1.500 6-1.500 8 0M6 7v12M14 5c2-1.500 6-1.500 8 0M18 5v14'], perc: ['Percusión', 'Percussion', 'M3 6c0-1.300 1.800-2 4-2s4 .7 4 2-1.800 2-4 2-4-.7-4-2zM3 6l1.500 13h5L11 6M13 9c0-1.300 1.800-2 4-2s4 .7 4 2-1.800 2-4 2-4-.7-4-2zM13 9l1.500 10h5L21 9'],
  guit: ['Guitarras', 'Guitars', 'M13 11l7-7M18.500 3l2.500 2.500M9 9.500c1.500-1 4 .5 5 1.500s2 3.500.5 5c-1 1-1.500.5-2 2.500c-.5 2-3.500 3-6 .5s-1.500-5.500.5-6c2-.5 1-2.500 2-3.500zM9.500 14.500m-1.500 0a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0'], teclas: ['Teclas', 'Keys', 'M3 6h18v12H3zM7.500 18v-5M12 18v-5M16.500 18v-5M6.200 6v7h2.600V6M10.700 6v7h2.600V6M15.200 6v7h2.600V6'], bronces: ['Bronces', 'Horns', 'M2 11h11c3 0 5-2 8-5v12c-3-3-5-5-8-5H8c-3 0-3 5 0 5h5c3 0 3-4 1-5M8 11V8M10.500 11V8M13 11V8'], solo: ['Solo', 'Solo', 'M12 3l1.800 7.200L21 12l-7.200 1.800L12 21l-1.800-7.200L3 12l7.200-1.800z'] };
const IC = { lento: 'M3 18h15c2 0 3-1 3-3V9M8 18a5 5 0 1 1 5-5a3 3 0 1 1-3-3M21 9l-1-3M21 9l1.500-2.500', veloz: 'M4 17c2-5 6-6 10-5l4-1c2 0 3 1 3 2.500c0 1-1 1.500-3 1.500l-3 1l3 3M8 13l-4 5M15 11L11 4c3 0 5 3 6 7M9 16l-2 4', recto: 'M4 12h16', vaiven: 'M3 12c2.500-7 4.500-7 7 0s4.500 7 7 0c1-2.800 2-4.500 4-5', poco: 'M12 12h.1', mucho: 'M5 6h.1M12 5h.1M19 7h.1M6 12h.1M12 12h.1M18 13h.1M5 18h.1M11 19h.1M18 19h.1', quedar: 'M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5', ver: 'M4 20V4h16v14H8V9h7v5' };
const CSS = `.fk{margin-top:12px}.fk .r{display:grid;gap:6px;margin-top:8px}.fk .r9{grid-template-columns:repeat(5,1fr)}.fk .r7{grid-template-columns:repeat(7,1fr);gap:3px}.fk button.i{display:grid;place-items:center;height:44px;min-width:0;border-radius:12px;border:1px solid #6fc8ff22;background:#0d2a5a2e;color:#8fb6d8;padding:0;cursor:pointer;transition:background .25s,color .25s,box-shadow .12s}
  .fk button.i svg,.fk .f2 svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.fk button.i.es{color:#dffbff;background:#1b6ee04d;border-color:#4fd8f0aa}.fk button.i.va{border-style:dashed;border-color:#4fd8f0}.fk button.i:focus-visible{outline:2px solid #6fe6ff;outline-offset:1px}.fk .r7 button.i.no{opacity:.32;background:none}.fk .r7 button.i.no svg{stroke-dasharray:2 3}
  .fk .f2{display:grid;grid-template-columns:26px 1fr 26px;align-items:center;gap:8px;color:#8fb6d8;margin-top:6px}.fk .f2 input[type=range]{accent-color:#36bdf2;height:36px}.fk .n{display:flex;justify-content:space-between;margin:10px 0 0;color:#a9c9e4;font-size:15.5px;min-height:21px}.fk .ver{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:44px;margin-top:10px;border-radius:12px;border:1px solid #4fd8f066;background:#1b6ee033;color:#dffbff;cursor:pointer}.fk .ver svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6}`;
const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const trae = (u) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(u)); }; document.head.append(s); });
// lo que tocó cada mano, dicho en el idioma de las esferas: instrumento equivalente para el color de las auroras y el nivel
const COMO = { bombo: 'ti', caja: 'pc', aro: 'pc', bajo: 'cb', g1: 'va', g2: 'va', g3: 'va', clav: 'ch', rhodes: 'ch', organo: 'og', bronces: 'tp', barrito: 'tb', solo: 'cl' };

async function crear({ ctx, sal, base, movil, ingles, nota, ritmo }) {
  const F = base + '../../funk/'; if (!window.FunkCompositor) await trae(F + 'compositor.js'); if (!window.NucleoFunk) await trae(F + 'nucleo.js');
  let c = { ...D }; try { Object.assign(c, JSON.parse(localStorage.getItem(K)) || {}); } catch (e) { } if (!RITMOS[c.ritmo]) c.ritmo = D.ritmo;
  const guarda = () => { try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) { } }, t2 = (a) => a[ingles ? 1 : 0];
  const n = NucleoFunk.crear(ctx, sal, { ritmo: c.ritmo, semilla: 1 + Math.floor(Math.random() * 1e9), ligero: movil, base: F });
  const manda = () => { n.tempo(c.tempo); n.groove({ swing: c.swing, carne: c.carne, quedar: c.quedar }); for (const k in MANOS) n.abre(k, !c.calla.includes(k)); }; manda();
  let pedido = null, oido = '', caja = null; const luz = {};
  n.alGolpe = (q, v, e) => {
    const mano = e.i === 'bat' || e.i === 'perc' || e.i === 'bajo' ? e.i : /^g\d/.test(e.i) ? 'guit' : e.i === 'barrito' ? 'bronces' : e.i === 'bronces' || e.i === 'solo' ? e.i : 'teclas'; if (c.calla.includes(mano)) return; if (v > .3) luz[mano] = 1;
    if (e.a === 'x') return; const f = n.fase(), paso = f ? 15 / f.bpm : .15, d = Math.max(.06, (e.d || .6) * paso);
    if (e.i === 'bat') { if (q === 'bombo' || q === 'caja' || q === 'aro') nota({ id: COMO[q], n: { p: q === 'bombo' ? 36 : 50, v }, d: .2 }); else if (v > .5) nota({ id: 'fl', n: { p: 86, v: v * .3 }, d: .1 }); return; }
    if (e.i === 'perc') { nota({ id: 'xil', n: { p: 72 + (e.k.length * 5 + e.k.charCodeAt(0)) % 12, v: v * .4 }, d: .12 }); return; }
    (e.ms || [e.m]).forEach((m) => { if (m) nota({ id: COMO[e.i] || 'cl', n: { p: m, v: v * (e.ms ? .6 : 1) }, d }); });
  };
  const yo = {
    async cargar() { await n.cargar(); }, iniciar() { n.iniciar(); }, parar() { n.parar(); },
    donde() { const f = n.fase(); return { obra: 'Funk', parte: t2(RITMOS[f ? f.ritmo : c.ritmo] || RITMOS.raiz), bpm: f ? Math.round(f.bpm) : 0 }; },
    cuadro() {
      n.cuadro(); const f = n.fase(); if (f && f.ritmo !== oido) { oido = f.ritmo; if (pedido === oido) pedido = null; if (!c.quedar) c.ritmo = oido; ritmo({ id: oido, i: Object.keys(RITMOS).indexOf(oido) }); marca(); }
      if (caja && caja.offsetParent) caja.querySelectorAll('[data-m]').forEach((b) => { const k = b.dataset.m; luz[k] = (luz[k] || 0) * .88; b.style.boxShadow = luz[k] > .05 ? `0 0 ${(luz[k] * 14).toFixed(0)}px #38c8ff${Math.round(luz[k] * 200).toString(16).padStart(2, '0')}` : ''; });
    },
    consola(div) {
      caja = div; const fila = (k, a, b, min, max, nom) => `<div class="f2" title="${nom}">${ic(IC[a])}<input type="range" data-s="${k}" min="${min}" max="${max}" step="1" value="${Math.round(c[k] * 100)}" aria-label="${nom}">${ic(IC[b])}</div>`;
      const bot = (o, at, k) => `<button class="i" data-${at}="${k}" title="${t2(o)}" aria-label="${t2(o)}">${ic(o[2])}</button>`;
      div.className = 'fk'; div.innerHTML = `<style>${CSS}</style><div class="n"><span class="rn"></span><span class="bp"></span></div><div class="r r9">${Object.keys(RITMOS).map((k) => bot(RITMOS[k], 'r', k)).join('')}<button class="i" data-q title="${t2(['Quedarse en este ritmo', 'Stay on this rhythm'])}" aria-label="${t2(['Quedarse en este ritmo', 'Stay on this rhythm'])}">${ic(IC.quedar)}</button></div>
        <div class="r r7">${Object.keys(MANOS).map((k) => bot(MANOS[k], 'm', k)).join('')}</div>${fila('tempo', 'lento', 'veloz', 70, 125, t2(['Velocidad', 'Speed']))}${fila('swing', 'recto', 'vaiven', 0, 100, t2(['Vaivén', 'Swing']))}${fila('carne', 'poco', 'mucho', 40, 170, t2(['Pocas o muchas notas', 'Sparse or busy']))}
        ${window.Patrones ? `<button class="ver">${ic(IC.ver)}${t2(['Ver los dibujos sonar', 'Watch the drawings play'])}</button>` : ''}`;
      div.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const { r, m } = b.dataset;
        if (r) { if (!n.andando) { c.ritmo = r; oido = r; } pedido = r === oido ? null : r; n.ir(r); c.ritmo = r; } else if (m) { c.calla = c.calla.includes(m) ? c.calla.filter((x) => x !== m) : [...c.calla, m]; manda(); } else if ('q' in b.dataset) { c.quedar = !c.quedar; manda(); } else if (b.classList.contains('ver')) { dispatchEvent(new Event('patrones:ir')); div.dispatchEvent(new Event('cerrar', { bubbles: true })); return; } guarda(); marca(); };
      div.oninput = (e) => { const k = e.target.dataset.s; if (!k) return; c[k] = e.target.value / 100; manda(); guarda(); };
      div.ondblclick = (e) => { const k = e.target.dataset && e.target.dataset.s; if (!k) return; c[k] = D[k]; e.target.value = D[k] * 100; manda(); guarda(); }; marca();
    },
    texto() { if (caja && caja.offsetParent) { const d = yo.donde(); caja.querySelector('.rn').textContent = d.parte; caja.querySelector('.bp').textContent = d.bpm ? d.bpm + ' bpm' : ''; } }
  };
  function marca() { if (!caja) return; const a = oido || c.ritmo; caja.querySelectorAll('[data-r]').forEach((b) => { b.classList.toggle('es', b.dataset.r === a); b.classList.toggle('va', b.dataset.r === pedido); b.setAttribute('aria-pressed', b.dataset.r === a); });
    caja.querySelectorAll('[data-m]').forEach((b) => { const no = c.calla.includes(b.dataset.m); b.classList.toggle('no', no); b.classList.toggle('es', !no); b.setAttribute('aria-pressed', !no); }); const q = caja.querySelector('[data-q]'); q.classList.toggle('es', c.quedar); q.setAttribute('aria-pressed', c.quedar); yo.texto(); }
  return yo;
}
window.FunkEsferas = { crear };
})();
