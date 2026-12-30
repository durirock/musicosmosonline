/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
/* ════════════════════════════════════════════════════════════════════
   menu-vivo.js · en el celular, los botones duermen en una semilla
   ────────────────────────────────────────────────────────────────────
   Lo carga portal.js solo, y solo con pantalla táctil: con mouse no cambia nada.

   1 · LA SEMILLA (borde izquierdo): astrolabio ✦, radio ♪, mirada ◐, grieta ⟋ y crear ◎ se abren
       en fila al tocarla. El mini Sol Verde queda justo debajo, siempre a un toque.
   2 · EL CAJÓN ☰ (arriba a la derecha): lo declara cada mundo antes de cargar portal.js

       window.MENU_VIVO = { cajon: { arriba: 10, derecha: 10, hojas: [
           '#un-boton',                                                  se muda con su propio texto
           { sel: '#otro', simbolo: '◈', nombre: ['Ajustes', 'Settings'] }   con símbolo y rótulo
       ] }, paneles: ['#ajustes'] };        mientras uno de estos esté a la vista, <html> lleva .mv-panel
                                              y la semilla y el sol le dejan el lugar

   MENU_VIVO.semilla = false: ese mundo tiene un solo botón suelto y no necesita semilla.
   Para correr la semilla en un mundo: --mv-x y --mv-y en su :root o en body.
   Los botones se MUDAN, no se copian: conservan sus funciones y su estado (.on).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.MenuVivo || !(window.matchMedia && matchMedia('(pointer: coarse)').matches)) return;
  const CFG = window.MENU_VIVO || {}, VT = '\uFE0E';
  const EN = () => { try { return (localStorage.getItem('cml_idioma') || ((navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en')) === 'en'; } catch (e) { return false; } };
  const tr = (par) => (Array.isArray(par) ? par[EN() ? 1 : 0] : par);

  const CSS = `
    /* --mv-x / --mv-y mueven la semilla y el sol juntos; acostado suben, para dejar libres las palancas */
    @media (max-height:500px){:root{--mv-y:33%}}
    .mv-boton{width:42px;height:42px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;
      color:rgba(255,236,190,.92);background:rgba(6,8,18,.6);border:1px solid rgba(255,220,150,.4);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);
      touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .25s,box-shadow .25s,border-color .25s}
    .mv-boton svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;transition:transform .35s cubic-bezier(.2,.9,.3,1.2)}
    .mv-boton[aria-expanded="true"]{background:rgba(30,24,10,.85);box-shadow:0 0 18px -4px rgba(255,210,120,.9)}
    .mv-boton[aria-expanded="true"] svg{transform:rotate(45deg)}
    #mv-semilla{position:fixed;z-index:2147482990;left:max(var(--mv-x,10px),env(safe-area-inset-left));top:calc(var(--mv-y,50%) - 21px);display:flex;align-items:center;gap:8px;pointer-events:none}
    #mv-semilla>.mv-boton{pointer-events:auto;flex:none}
    #mv-semilla.suena>.mv-boton{border-color:rgba(120,255,210,.65);box-shadow:0 0 14px -3px rgba(120,255,210,.8)}
    #mv-semilla.pide>.mv-boton{border-color:#fff;animation:mvPide 1.1s ease-in-out infinite}
    @keyframes mvPide{50%{opacity:.5}}
    #mv-petalos{display:flex;gap:8px;padding:5px;border-radius:999px;background:rgba(5,8,20,.72);border:1px solid rgba(255,220,150,.2);
      backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);opacity:0;visibility:hidden;transform:translateX(-14px) scale(.9);transform-origin:0 50%;
      transition:opacity .2s,transform .28s cubic-bezier(.2,.9,.3,1.15),visibility 0s .28s}
    #mv-semilla.abierta #mv-petalos{opacity:1;visibility:visible;transform:none;pointer-events:auto;transition:opacity .2s,transform .28s cubic-bezier(.2,.9,.3,1.15)}
    #mv-petalos>*{position:static!important;margin:0!important;transform:none!important;width:42px!important;height:42px!important;flex:none}
    #mv-cajon{position:fixed;z-index:2147481000}
    #mv-cajon>.mv-boton[aria-expanded="true"] svg{transform:rotate(90deg)}
    #mv-cajon>.mv-boton{border-radius:12px;margin-left:auto}
    #mv-hojas{position:absolute;top:50px;right:0;width:min(230px,calc(100vw - 24px));box-sizing:border-box;padding:8px;display:flex;flex-direction:column;gap:6px;overflow-y:auto;overscroll-behavior:contain;
      border-radius:16px;background:rgba(5,9,20,.92);border:1px solid rgba(255,220,150,.22);box-shadow:0 16px 44px rgba(0,0,0,.55);
      opacity:0;visibility:hidden;transform:translateY(-10px) scale(.96);transform-origin:100% 0;transition:opacity .18s,transform .22s,visibility 0s .22s}
    #mv-cajon.abierta #mv-hojas{opacity:1;visibility:visible;transform:none;transition:opacity .18s,transform .22s}
    #mv-hojas>*{position:static!important;inset:auto!important;margin:0!important;transform:none!important;float:none!important;box-sizing:border-box!important;
      width:100%!important;max-width:none!important;height:auto!important;min-height:44px!important;padding:8px 12px!important;border-radius:10px!important;
      align-items:center;justify-content:flex-start!important;gap:0!important;text-align:left!important;text-decoration:none!important;white-space:normal!important;
      font:500 14px/1.25 system-ui,-apple-system,'Segoe UI',sans-serif!important;letter-spacing:.02em!important;text-transform:none!important;
      color:#e9eef8!important;background:rgba(255,255,255,.05)!important;border:1px solid rgba(255,255,255,.1)!important;box-shadow:none!important;
      touch-action:manipulation;flex:none!important}
    #mv-hojas>*:active{background:rgba(255,220,150,.18)!important}
    #mv-hojas>.on,#mv-hojas>.active,#mv-hojas>.active-btn{border-color:rgba(120,255,210,.6)!important;background:rgba(60,200,150,.16)!important}
    #mv-hojas>[data-mv-nombre]{display:flex!important;font-size:0!important}
    #mv-hojas>[data-mv-nombre]>svg{display:none}
    #mv-hojas>[data-mv-nombre]::before{content:attr(data-mv-simbolo);flex:none;width:22px;margin-right:12px;text-align:center;font:18px/1 Georgia,serif;color:#ffe2a8}
    #mv-hojas>[data-mv-nombre]::after{content:attr(data-mv-nombre);font:500 14px/1.25 system-ui,-apple-system,'Segoe UI',sans-serif}
    html.mv-nutre :is(#mv-semilla,#mv-cajon){display:none!important}
    html.mv-panel :is(#mv-semilla,#nutrir-orbe){display:none!important}
    .mv-boton:focus-visible,#mv-hojas>*:focus-visible{outline:2px solid #ffe2a8;outline-offset:2px}
    @media (prefers-reduced-motion:reduce){#mv-petalos,#mv-hojas,.mv-boton svg{transition:none!important}#mv-semilla.pide>.mv-boton{animation:none}}`;

  const SEMILLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/><circle cx="12" cy="12" r="9.2" stroke-opacity=".35"/></svg>';
  const RAYAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
  const callar = (el) => ['pointerdown', 'touchstart', 'mousedown', 'wheel'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));

  const desplegables = [];
  function desplegable(raiz, svg, rotulo, adentro) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mv-boton'; b.innerHTML = svg;
    b.setAttribute('aria-label', tr(rotulo)); b.setAttribute('aria-expanded', 'false');
    raiz.append(b, adentro); callar(raiz);
    const d = { raiz, abrir(v) {
      if (v) { juntar(); desplegables.forEach((o) => o !== d && o.abrir(false)); }
      raiz.classList.toggle('abierta', v); b.setAttribute('aria-expanded', String(v));
    } };
    b.addEventListener('click', (e) => { e.stopPropagation(); d.abrir(!raiz.classList.contains('abierta')); });
    desplegables.push(d); return d;
  }
  // un toque fuera los cierra (en captura: aunque el mundo se quede con el toque)
  document.addEventListener('pointerdown', (e) => { const c = e.composedPath(); desplegables.forEach((d) => { if (!c.includes(d.raiz)) d.abrir(false); }); }, true);

  let semilla = null, petalos = null, cajon = null, hojas = null;

  function sembrar() {
    if (semilla) return;
    semilla = document.createElement('div'); semilla.id = 'mv-semilla';
    petalos = document.createElement('div'); petalos.id = 'mv-petalos';
    desplegable(semilla, SEMILLA, ['Radio, mapa y mirada', 'Radio, map and look'], petalos);
    document.body.appendChild(semilla);
  }
  function hacerCajon() {
    const c = CFG.cajon; if (!c || cajon) return;
    cajon = document.createElement('div'); cajon.id = 'mv-cajon';
    cajon.style.top = `calc(${c.arriba ?? 10}px + env(safe-area-inset-top))`; cajon.style.right = `calc(${c.derecha ?? 10}px + env(safe-area-inset-right))`;
    hojas = document.createElement('div'); hojas.id = 'mv-hojas'; hojas.style.maxHeight = `calc(100dvh - ${(c.arriba ?? 10) + 64}px)`;
    const d = desplegable(cajon, RAYAS, ['Menú', 'Menu'], hojas);
    hojas.addEventListener('click', (e) => { if (e.target !== hojas) setTimeout(() => d.abrir(false), 60); }, true);   // en captura: algunos botones cortan la propagación
    document.body.appendChild(cajon);
  }

  // Los botones nacen a distinto tiempo (cada script pone el suyo): se van juntando a medida que aparecen.
  function juntar() {
    const sueltos = document.querySelectorAll('body>.pt-btn,body>#mirada-btn');
    if (sueltos.length && CFG.semilla !== false) { sembrar(); sueltos.forEach((b) => petalos.appendChild(b)); }
    if (petalos) {
      semilla.classList.toggle('pide', !!petalos.querySelector('.espera'));
      semilla.classList.toggle('suena', !!petalos.querySelector('.radio.on'));
    }
    const sol = document.getElementById('nutrir-orbe');
    if (sol && semilla && !sol.classList.contains('costado')) sol.classList.add('costado');
    if (hojas) CFG.cajon.hojas.forEach((h, i) => {
      const o = typeof h === 'string' ? { sel: h } : h, el = document.querySelector(o.sel);
      if (!el || el.parentNode === hojas) return;
      if (o.nombre) { el.dataset.mvNombre = tr(o.nombre); el.dataset.mvSimbolo = (o.simbolo || '·') + VT; if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', tr(o.nombre)); }
      el.dataset.mvOrden = i;
      hojas.insertBefore(el, [...hojas.children].find((x) => +x.dataset.mvOrden > i) || null);
    });
  }

  const seVe = (el) => { if (!el || !el.offsetWidth) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && +s.opacity > .05 && s.pointerEvents !== 'none'; };
  const mirarPaneles = () => document.documentElement.classList.toggle('mv-panel', CFG.paneles.some((q) => seVe(document.querySelector(q))));

  function brotar() {
    document.documentElement.classList.add('mv');   // el mundo puede acomodar su propio estilo: html.mv …
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    hacerCajon(); juntar();
    setInterval(() => { if (!document.hidden) { juntar(); if (CFG.paneles) mirarPaneles(); } }, 900);
    addEventListener('nutrir:tarjeta', (e) => document.documentElement.classList.toggle('mv-nutre', !!(e.detail && e.detail.abierta)));
    if (CFG.paneles) document.addEventListener('click', () => setTimeout(mirarPaneles, 80), true);   // al tocar, sin esperar la vuelta
  }
  window.MenuVivo = { juntar, cerrar: () => desplegables.forEach((d) => d.abrir(false)) };
  if (document.body) brotar(); else document.addEventListener('DOMContentLoaded', brotar);
})();
