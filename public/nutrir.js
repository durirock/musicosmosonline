/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
/* ════════════════════════════════════════════════════════════════════
   nutrir.js · el mini Sol Verde de cada universo
   ────────────────────────────────────────────────────────────────────
   Lo carga portal.js solo (con el nombre del mundo), o a mano:
       <script src="nutrir.js" data-nodo="lobos" defer></script>
   Atributos opcionales:
       data-lado="derecha"    esquina inferior derecha (por defecto, izquierda)
       data-alto="90"         separación desde abajo, en px (si el universo tiene controles ahí)
   Un toque abre la tarjeta: monto, una vez o cada mes, tu nombre, y a Mercado Pago.
   El sol pequeño crece con lo que ha nutrido ese universo, y sus luces orbitan alrededor.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__nutrirOrbe) return; window.__nutrirOrbe = true;
  const script = document.currentScript;
  const ds = (script && script.dataset) || {};
  const nodo = (ds.nodo || 'ecosistema').toLowerCase();
  const BASE = (script && script.src) ? script.src.replace(/[^/]*(\?.*)?$/, '') : './';
  const PAGINA = BASE + 'nutrir/';

  function cargarScript(src) {
    return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
  }
  const listo = Promise.all([
    window.NUTRIR_CFG ? null : cargarScript(PAGINA + 'config.js'),
    window.NutrirDatos ? null : cargarScript(PAGINA + 'datos.js'),
  ]);

  function iniciar() {
    const host = document.createElement('div');
    host.id = 'nutrir-orbe';
    host.style.cssText = `position:fixed;z-index:2147480000;${ds.lado === 'derecha' ? 'right' : 'left'}:max(12px,env(safe-area-inset-${ds.lado === 'derecha' ? 'right' : 'left'}));bottom:calc(${+ds.alto || 14}px + env(safe-area-inset-bottom));`;
    document.body.appendChild(host);
    const sh = host.attachShadow({ mode: 'open' });
    sh.innerHTML = `<style>
      :host{all:initial}
      *{box-sizing:border-box;font-family:'Cormorant Garamond',Georgia,serif}
      .orbe{display:block;width:58px;height:58px;border:0;padding:0;background:none;cursor:pointer;border-radius:50%;-webkit-tap-highlight-color:transparent;outline-offset:3px}
      .orbe canvas{width:58px;height:58px;display:block;pointer-events:none}
      .pista{position:absolute;bottom:62px;${ds.lado === 'derecha' ? 'right' : 'left'}:4px;white-space:nowrap;font:italic 15px Georgia,serif;color:#dfffe9;text-shadow:0 0 8px #000,0 0 14px rgba(60,255,140,.6);opacity:0;transition:opacity .6s;pointer-events:none}
      .pista.si{opacity:1}
      .tarjeta{position:absolute;bottom:68px;${ds.lado === 'derecha' ? 'right' : 'left'}:0;width:min(330px,calc(100vw - 24px));padding:16px;border-radius:22px;
        background:rgba(3,20,11,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(125,255,176,.25);color:#e7f7ec;
        box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 40px rgba(60,255,140,.12);transform-origin:${ds.lado === 'derecha' ? '100%' : '0'} 100%;transform:scale(.85);opacity:0;pointer-events:none;transition:transform .25s cubic-bezier(.2,.9,.3,1.2),opacity .2s}
      .tarjeta.si{transform:none;opacity:1;pointer-events:auto}
      h3{margin:0 0 2px;font-weight:500;font-size:21px}
      .sub{margin:0 0 12px;font-size:15px;color:#9fc7af;font-style:italic}
      .sem{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
      .sem button{min-height:44px;border-radius:13px;border:1px solid rgba(125,255,176,.22);background:rgba(0,0,0,.35);color:#e7f7ec;font:700 12.5px ui-monospace,'Space Mono',monospace;cursor:pointer}
      .sem button.si{border-color:#7dffb0;background:rgba(40,160,90,.25);box-shadow:0 0 12px rgba(125,255,176,.25)}
      .rit{display:grid;grid-template-columns:1fr 1fr;margin-top:8px;border:1px solid rgba(125,255,176,.22);border-radius:14px;overflow:hidden}
      .rit button{min-height:40px;border:0;background:transparent;color:#9fc7af;font-size:16px;cursor:pointer}
      .rit button.si{background:rgba(125,255,176,.15);color:#fff}
      input{width:100%;min-height:42px;margin-top:8px;border-radius:13px;border:1px solid rgba(125,255,176,.22);background:rgba(0,0,0,.4);color:#fff;padding:0 13px;font-size:16px}
      input.oculto{display:none}
      .ir{width:100%;min-height:50px;margin-top:10px;border:0;border-radius:25px;cursor:pointer;color:#021a0c;font:700 13px ui-monospace,'Space Mono',monospace;letter-spacing:.12em;text-transform:uppercase;
        background:radial-gradient(120% 180% at 50% 0%,#eaffc2 0%,#7dffb0 45%,#2fd17a 100%);box-shadow:0 6px 24px rgba(60,255,140,.3)}
      .ir[disabled]{filter:grayscale(.6) brightness(.7)}
      .pie{display:flex;justify-content:space-between;margin-top:9px;font-size:13.5px;color:#8fb9a0}
      .pie a{color:#7dffb0;text-decoration:none}
      .aviso{min-height:1em;margin-top:5px;font-size:14px;color:#ffe08a;text-align:center}
      .x{position:absolute;top:8px;right:10px;width:32px;height:32px;border:0;background:none;color:#8fb9a0;font-size:18px;cursor:pointer}
      @media (prefers-reduced-motion:reduce){.tarjeta{transition:none}}
    </style>
    <div class="pista" id="pista"></div>
    <div class="tarjeta" id="tar" role="dialog" aria-label="Nutrir este universo">
      <button class="x" id="x" aria-label="Cerrar">✕</button>
      <h3 id="tit">Nutrir</h3><p class="sub" id="sub">Tu luz nace aquí y orbita el Sol Verde.</p>
      <div class="sem" id="sem"></div>
      <div class="rit"><button data-r="una" class="si">Una vez</button><button data-r="mensual">Cada mes</button></div>
      <input id="nom" maxlength="30" placeholder="Tu nombre en el sol · vacío = anónimo" autocomplete="nickname">
      <input id="cor" class="oculto" type="email" maxlength="120" placeholder="Tu correo de Mercado Pago" autocomplete="email">
      <button class="ir" id="ir">Nutrir</button>
      <div class="aviso" id="av" aria-live="polite"></div>
      <div class="pie"><a id="ver" href="#">◌ ver el Sol Verde</a><a id="kofi" href="#" target="_blank" rel="noopener">fuera de Chile ▸</a></div>
    </div>
    <button class="orbe" id="orbe" aria-label="Nutrir este universo"><canvas id="cv" width="116" height="116"></canvas></button>`;

    const $ = (id) => sh.getElementById(id), C = window.NUTRIR_CFG, D = window.NutrirDatos;
    const nombreNodo = D.NODOS[nodo] || nodo;
    $('tit').textContent = 'Nutrir ' + nombreNodo;
    $('ver').href = PAGINA + '?nodo=' + encodeURIComponent(nodo);
    $('kofi').href = C.kofi;
    const st = { monto: C.montoInicial, ritmo: 'una' };

    C.montos.concat(['otro']).forEach((m) => {
      const b = document.createElement('button'); b.textContent = m === 'otro' ? 'otro' : (m / 1000) + 'k'; b.dataset.m = m;
      b.onclick = () => {
        if (m === 'otro') { location.href = PAGINA + '?nodo=' + encodeURIComponent(nodo); return; }
        st.monto = m; pintar();
      };
      $('sem').appendChild(b);
    });
    sh.querySelectorAll('.rit button').forEach((b) => b.onclick = () => { st.ritmo = b.dataset.r; pintar(); });
    function pintar() {
      sh.querySelectorAll('.sem button').forEach((b) => b.classList.toggle('si', b.dataset.m == String(st.monto)));
      sh.querySelectorAll('.rit button').forEach((b) => b.classList.toggle('si', b.dataset.r === st.ritmo));
      $('cor').classList.toggle('oculto', st.ritmo !== 'mensual');
      $('ir').textContent = 'Nutrir ' + D.pesos(st.monto) + (st.ritmo === 'mensual' ? ' al mes' : '');
      $('sub').textContent = st.ritmo === 'mensual' ? 'Tu luz orbita y crece cada mes que nutres.' : 'Tu luz nace aquí y queda para siempre en el sol.';
    }
    pintar();
    try { $('nom').value = localStorage.getItem('nutrir_nombre') || ''; } catch (e) { }

    let abierta = false;
    function abrir(v) { abierta = v; $('tar').classList.toggle('si', v); if (v) $('pista').classList.remove('si'); }
    $('orbe').onclick = (e) => { e.stopPropagation(); abrir(!abierta); };
    $('x').onclick = () => abrir(false);
    // que los toques dentro de la tarjeta no muevan el universo de atrás
    ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart'].forEach((ev) => host.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
    document.addEventListener('pointerdown', (e) => { if (abierta && !e.composedPath().includes(host)) abrir(false); });

    $('ir').onclick = async () => {
      const av = $('av'); av.textContent = '';
      const correo = $('cor').value.trim(), nombre = $('nom').value.trim().slice(0, 30);
      if (st.ritmo === 'mensual' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { av.textContent = 'Para cada mes, Mercado Pago necesita tu correo.'; return; }
      try { localStorage.setItem('nutrir_nombre', nombre); } catch (e) { }
      if (!C.puente) { location.href = PAGINA + '?nodo=' + encodeURIComponent(nodo); return; }
      const b = $('ir'); b.disabled = true; b.textContent = '◌ abriendo Mercado Pago…';
      try {
        const u = C.puente + '?' + new URLSearchParams({ accion: 'pagar', monto: st.monto, tipo: st.ritmo, nodo, objetivo: '', nombre, correo, volver: PAGINA });
        const j = await (await fetch(u)).json();
        if (!j.url) throw new Error(j.error || 'sin url');
        location.href = j.url;
      } catch (e) { av.textContent = 'Mercado Pago no respondió. Intenta de nuevo.'; b.disabled = false; pintar(); }
    };

    /* ── el mini sol: plasma verde que respira, con las luces de quienes nutren este universo ── */
    const cv = $('cv'), g = cv.getContext('2d'), W = 116, M = W / 2;
    let luces = [], escala = 0.78, escalaObj = 0.78, t = 0, ultimo = 0, visible = true, latido = 0;
    const blobs = Array.from({ length: 7 }, (_, i) => ({ a: i * 0.9, r: 0.3 + (i % 3) * 0.15, v: 0.25 + i * 0.07, s: 0.35 + (i % 2) * 0.2 }));
    D.cargar().then((d) => {
      const mios = (d.nutridores || []).filter((n) => (n.nodo || 'ecosistema') === nodo || (n.nodos || []).includes(nodo));
      const total = ((d.resumen && d.resumen.por_nodo) || {})[nodo] || mios.reduce((s, n) => s + (n.total || 0), 0);
      escalaObj = Math.min(1, 0.78 + Math.log10(1 + total / 10000) * 0.12);
      luces = mios.slice(0, 14).map((n) => ({ sd: D.semilla(n.id), vivo: D.vivo(n), tam: Math.min(4.2, 1.6 + Math.log10(1 + (n.total || 0) / 1000) * 1.4) }));
      // una invitación suave, una sola vez por visita, a los pocos segundos
      try {
        if (!sessionStorage.getItem('nutrir_pista_' + nodo)) {
          sessionStorage.setItem('nutrir_pista_' + nodo, '1');
          const p = $('pista');
          p.textContent = luces.length ? luces.length + (luces.length === 1 ? ' luz nutre ' : ' luces nutren ') + 'este universo' : 'sé la primera luz de este universo';
          setTimeout(() => { if (!abierta) { p.classList.add('si'); latido = 1; } }, 9000);
          setTimeout(() => p.classList.remove('si'), 15500);
        }
      } catch (e) { }
    });
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

    function dibujar(ms) {
      requestAnimationFrame(dibujar);
      if (!visible || ms - ultimo < 33) return;            // ~30 cuadros: casi no gasta
      const dt = Math.min(0.1, (ms - ultimo) / 1000); ultimo = ms; t += dt;
      escala += (escalaObj - escala) * dt; latido = Math.max(0, latido - dt * 0.7);
      g.clearRect(0, 0, W, W);
      const R = M * 0.5 * escala * (1 + Math.sin(t * 1.1) * 0.025 + latido * 0.08);
      // halo
      let gr = g.createRadialGradient(M, M, R * 0.6, M, M, M);
      gr.addColorStop(0, 'rgba(110,255,160,0.45)'); gr.addColorStop(0.45, 'rgba(60,220,120,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, W);
      // luces que orbitan detrás del sol
      const pos = luces.map((l) => {
        const ang = l.sd * 6.283 + (l.vivo ? t * (0.5 + l.sd * 0.4) : 0), rr = R * (1.45 + l.sd * 0.55), incl = 0.35 + l.sd * 0.4;
        return { x: M + Math.cos(ang) * rr, y: M + Math.sin(ang) * rr * incl, z: Math.sin(ang), l };
      });
      const luz = (p) => {
        const a = p.l.vivo ? 0.95 : 0.4, s = p.l.tam;
        const lg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 2.4);
        lg.addColorStop(0, `rgba(255,255,240,${a})`); lg.addColorStop(0.35, `rgba(150,255,190,${a * 0.6})`); lg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = lg; g.beginPath(); g.arc(p.x, p.y, s * 2.4, 0, 6.283); g.fill();
      };
      pos.filter((p) => p.z < 0).forEach(luz);
      // núcleo
      gr = g.createRadialGradient(M - R * 0.25, M - R * 0.3, R * 0.1, M, M, R);
      gr.addColorStop(0, '#eaffd0'); gr.addColorStop(0.35, '#7dffb0'); gr.addColorStop(0.8, '#1c9a55'); gr.addColorStop(1, '#0b4a28');
      g.fillStyle = gr; g.beginPath(); g.arc(M, M, R, 0, 6.283); g.fill();
      // células de plasma que se mueven dentro
      g.save(); g.beginPath(); g.arc(M, M, R, 0, 6.283); g.clip(); g.globalCompositeOperation = 'lighter';
      blobs.forEach((b) => {
        const x = M + Math.cos(b.a + t * b.v) * R * b.r, y = M + Math.sin(b.a * 1.3 + t * b.v * 0.8) * R * b.r;
        const bg = g.createRadialGradient(x, y, 0, x, y, R * b.s);
        bg.addColorStop(0, 'rgba(220,255,170,0.32)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = bg; g.beginPath(); g.arc(x, y, R * b.s, 0, 6.283); g.fill();
      });
      g.restore();
      // borde que arde
      g.strokeStyle = 'rgba(190,255,210,0.55)'; g.lineWidth = 1.4; g.beginPath(); g.arc(M, M, R, 0, 6.283); g.stroke();
      pos.filter((p) => p.z >= 0).forEach(luz);
    }
    requestAnimationFrame(dibujar);
  }

  listo.then(() => (document.body ? iniciar() : addEventListener('DOMContentLoaded', iniciar))).catch(() => { });
})();
