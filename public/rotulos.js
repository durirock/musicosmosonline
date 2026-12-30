/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
/* ════════════════════════════════════════════════════════════════════
   rotulos.js · cada símbolo dice su nombre
   ────────────────────────────────────────────────────────────────────
   Al pasar el mouse (o al llegar con el teclado, o al dejar el dedo encima) aparece un cuadrito
   con el nombre del botón, en el idioma elegido (cml_idioma: es · en). Reemplaza al cartel lento
   del navegador. Los nombres los pone cada mundo:

       window.ROTULOS = [['#mi-boton', 'Mapa', 'Map'], …]      el primero que calza manda;
                                                               un nombre puede ser función(elemento)
   Lo que no esté en la lista usa su title o su aria-label; «español · English» se parte solo.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.Rotulos) return;
  const L = window.ROTULOS || [], EN = () => { let l = null; try { l = localStorage.getItem('cml_idioma'); } catch (_) {} return l ? l === 'en' : !(navigator.language || 'es').toLowerCase().startsWith('es'); };
  const c = document.createElement('div'); c.id = 'rotulo-vivo'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;max-width:min(240px,calc(100vw - 16px));padding:5px 10px;border-radius:9px;background:rgba(5,14,32,.94);' +
    'border:1px solid rgba(90,205,240,.45);color:#e4f6ff;font:500 13.5px/1.3 "Alegreya Sans",system-ui,sans-serif;letter-spacing:.01em;box-shadow:0 6px 20px rgba(0,0,0,.45);opacity:0;transition:opacity .14s';
  let quien = null, t = 0, tq = 0;

  // el title se guarda aparte: así no salen dos carteles. Si el mundo lo vuelve a escribir, se lee de nuevo
  function guardado(el) { const v = el.getAttribute('title'); if (v) { el.dataset.rotulo = v; el.removeAttribute('title'); if (!el.getAttribute('aria-label') && !(el.textContent || '').trim().match(/[a-záéíóúñ]{3}/i)) el.setAttribute('aria-label', v); } return el.dataset.rotulo || ''; }
  const partir = (v) => { const p = v.split(' · '); return p.length === 2 && !/\d/.test(v) ? p[EN() ? 1 : 0] : v; };
  function nombre(el) {
    for (const [sel, es, en] of L) if (el.matches(sel)) { guardado(el); const v = EN() ? en : es; return typeof v === 'function' ? partir(v(el)) : v; }
    let v = guardado(el);
    if (!v && el.matches('button,a,[role="button"],[role="switch"]') && !(el.textContent || '').trim().match(/[a-záéíóúñ]{3}/i)) v = el.getAttribute('aria-label') || '';
    return partir(v);
  }
  function buscar(e) {
    for (const n of e.composedPath()) { if (n === document.body || n === document) return null; if (n.nodeType !== 1 || n.localName === 'svg' || n instanceof SVGElement) continue; const x = nombre(n); if (x) return [n, x]; }
    return null;
  }
  function poner() {
    const [el, x] = quien; if (!el.isConnected) return quitar(); const r = el.getBoundingClientRect(); if (!r.width) return quitar();
    if (c.parentNode !== document.body) document.body.appendChild(c); c.textContent = x;
    const w = c.offsetWidth, h = c.offsetHeight, bajo = r.bottom + 8 + h < innerHeight - 4;
    c.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)))}px,${Math.round(bajo ? r.bottom + 8 : Math.max(4, r.top - h - 8))}px)`; c.style.opacity = 1;
  }
  function quitar() { quien = null; clearTimeout(t); c.style.opacity = 0; }
  function mostrar(q, ms) { if (quien && quien[0] === q[0] && quien[1] === q[1]) return; const ya = +c.style.opacity > 0; quien = q; clearTimeout(t); t = setTimeout(poner, ya ? 0 : ms); }

  addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const q = e.buttons ? null : buscar(e); q ? mostrar(q, 160) : quitar(); }, { capture: true, passive: true });
  document.documentElement.addEventListener('pointerleave', quitar);
  addEventListener('focusin', (e) => { const n = e.composedPath()[0]; if (n.matches && n.matches(':focus-visible')) { const q = buscar(e); if (q) mostrar(q, 60); } }, true); addEventListener('focusout', quitar, true);
  addEventListener('pointerdown', (e) => {
    quitar(); clearTimeout(tq); if (e.pointerType !== 'touch') return;
    const q = buscar(e); if (q) tq = setTimeout(() => { mostrar(q, 0); tq = setTimeout(quitar, 1900); }, 480);   // en el teléfono: dejar el dedo encima
  }, { capture: true, passive: true });
  ['pointerup', 'pointercancel'].forEach((k) => addEventListener(k, () => { if (!quien) clearTimeout(tq); }, { capture: true, passive: true }));
  addEventListener('scroll', quitar, { capture: true, passive: true }); addEventListener('blur', quitar);
  window.Rotulos = { quitar, visible: () => (quien && +c.style.opacity > 0 ? c.textContent : null) };
})();
