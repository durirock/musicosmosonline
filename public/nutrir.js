/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
/* ════════════════════════════════════════════════════════════════════
   nutrir.js · el mini Sol Verde de cada universo
   ────────────────────────────────────────────────────────────────────
   Lo carga portal.js solo (con el nombre del mundo), o a mano:
       <script src="nutrir.js" data-nodo="lobos" defer></script>
   Atributos opcionales:
       data-lado="derecha"    esquina inferior derecha (por defecto, izquierda)
       data-alto="90"         separación desde abajo, en px (si el universo tiene controles ahí)
       data-orbe="no"         sin mini sol: solo la tarjeta, que se abre con Nutrir.abrir() (así la usa el Sol)
   Un toque abre la tarjeta; otro, en un monto, y ya se está pagando: el pago va en su propia ventana y el
   universo sigue aquí, con su música. Al volver, la luz de quien nutrió nace y orbita.
   El sol pequeño crece con lo que ha nutrido ese universo, y sus luces orbitan alrededor.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__nutrirOrbe) return; window.__nutrirOrbe = true;
  const script = document.currentScript;
  const ds = (script && script.dataset) || {};
  const nodo = (ds.nodo || 'ecosistema').toLowerCase();
  const BASE = (script && script.src) ? script.src.replace(/[^/]*(\?.*)?$/, '') : './';
  const PAGINA = BASE + 'nutrir/', ORBE = ds.orbe !== 'no';
  const EN = () => { try { return (localStorage.getItem('cml_idioma') || ((navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en')) === 'en'; } catch (e) { return false; } };
  const tr = (es, en) => (EN() ? en : es), VT = '\uFE0E';
  let EN_CHILE = true; try { EN_CHILE = /^(America\/(Santiago|Punta_Arenas|Coyhaique)|Pacific\/Easter|Chile\/)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) { }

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
      .sem{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      .sem button{min-height:58px;font-size:17px!important;border-radius:13px;border:1px solid rgba(125,255,176,.22);background:rgba(0,0,0,.35);color:#e7f7ec;font:700 12.5px ui-monospace,'Space Mono',monospace;cursor:pointer}
      .sem button:hover,.sem button:active{border-color:#7dffb0;background:rgba(40,160,90,.3)}.sem .otro{grid-column:1/-1;min-height:40px;font-size:13px!important}
      .sem button[disabled]{opacity:.45}.fila{display:flex;gap:8px;margin-top:8px}.fila.oculto{display:none}.fila input{margin:0;flex:1;min-width:0}.fila button{width:58px;border:0;border-radius:13px;background:#7dffb0;color:#021a0c;font-size:20px;cursor:pointer}
      .sem button.si{border-color:#7dffb0;background:rgba(40,160,90,.25);box-shadow:0 0 12px rgba(125,255,176,.25)}
      .rit{display:grid;grid-template-columns:1fr 1fr;margin-top:8px;border:1px solid rgba(125,255,176,.22);border-radius:14px;overflow:hidden}
      .rit button{min-height:40px;border:0;background:transparent;color:#9fc7af;font-size:16px;cursor:pointer}
      .rit button.si{background:rgba(125,255,176,.15);color:#fff}
      input{width:100%;min-height:42px;margin-top:8px;border-radius:13px;border:1px solid rgba(125,255,176,.22);background:rgba(0,0,0,.4);color:#fff;padding:0 13px;font-size:16px}
      input.oculto{display:none}
      .kofi{height:min(560px,calc(100dvh - 230px));margin:0 -6px;border-radius:14px;overflow:hidden;background:#f9f9f9;display:none}
      .kofi iframe{width:100%;height:100%;border:0;display:block}
      .tarjeta.k .kofi{display:block}.tarjeta.k .mp{display:none}
      .nace{display:none;text-align:center;padding:10px 4px 4px}.tarjeta.n .nace{display:block}.tarjeta.n .mp,.tarjeta.n .kofi,.tarjeta.n .pie{display:none!important}
      .nace i{display:block;width:26px;height:26px;margin:14px auto 18px;border-radius:50%;background:#fffbe0;box-shadow:0 0 14px #fff3b0,0 0 40px #7dffb0,0 0 80px #7dffb0;animation:nace 2.4s ease-in-out infinite}
      .nace p{margin:0;font-size:20px;line-height:1.3}@keyframes nace{50%{transform:scale(1.5)}}
      .tarjeta.sola{position:fixed;left:auto;right:max(14px,env(safe-area-inset-right));bottom:auto;top:50%;width:min(350px,calc(100vw - 24px));transform:translateY(-46%) scale(.94);transform-origin:50% 50%}
      .tarjeta.sola.si{transform:translateY(-50%)}
      @media (max-width:760px){.tarjeta.sola{top:auto;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateY(20px)}.tarjeta.sola.si{transform:none}.tarjeta.sola .kofi{height:50dvh}}
      .pie{display:flex;justify-content:space-between;margin-top:9px;font-size:13.5px;color:#8fb9a0}
      .pie a{color:#7dffb0;text-decoration:none}
      .aviso{min-height:1em;margin-top:5px;font-size:14px;color:#ffe08a;text-align:center}
      .x{position:absolute;top:8px;right:10px;width:32px;height:32px;border:0;background:none;color:#8fb9a0;font-size:18px;cursor:pointer}
      /* con menu-vivo.js (celular): al costado, bajo la semilla, lejos de las palancas */
      :host(.costado){left:max(calc(var(--mv-x,10px) - 8px),env(safe-area-inset-left))!important;right:auto!important;top:calc(var(--mv-y,50%) + 28px)!important;bottom:auto!important}
      :host(.costado) .pista{left:60px;right:auto;bottom:19px}
      :host(.costado) .tarjeta{position:fixed;left:max(12px,env(safe-area-inset-left));right:auto;bottom:calc(12px + env(safe-area-inset-bottom));max-height:calc(100dvh - 24px);overflow-y:auto}
      @media (prefers-reduced-motion:reduce){.tarjeta{transition:none}}
    </style>
    <div class="pista" id="pista"></div>
    <div class="tarjeta${ORBE ? '' : ' sola'}" id="tar" role="dialog" aria-label="Nutrir · Nourish">
      <button class="x" id="x" aria-label="cerrar · close">✕</button>
      <h3 id="tit"></h3><p class="sub" id="sub"></p>
      <div class="mp">
        <div class="rit"><button data-r="una" class="si"></button><button data-r="mensual"></button></div>
        <input id="cor" class="oculto" type="email" maxlength="120" autocomplete="email">
        <div class="sem" id="sem" style="margin-top:8px"></div>
        <div class="fila oculto" id="fil"><input id="otr" type="number" inputmode="numeric" min="500" step="500" placeholder="$"><button id="oir" aria-label="nutrir · nourish">◈${VT}</button></div>
        <input id="nom" maxlength="30" autocomplete="nickname">
      </div>
      <div class="kofi" id="kf"></div>
      <div class="nace" aria-live="polite"><i></i><p id="nac"></p></div>
      <div class="aviso" id="av" aria-live="polite"></div>
      <div class="pie"><a id="ver" target="_blank" rel="noopener"></a><a id="kofi" target="_blank" rel="noopener"></a></div>
    </div>
    ${ORBE ? '<button class="orbe" id="orbe" aria-label="Nutrir este universo · Nourish this universe"><canvas id="cv" width="116" height="116"></canvas></button>' : ''}`;

    const $ = (id) => sh.getElementById(id), C = window.NUTRIR_CFG, D = window.NutrirDatos;
    const nombreNodo = D.NODOS[nodo] || nodo;
    const st = { ritmo: 'una', kofi: !C.puente || !EN_CHILE, ocupado: false };
    const kofiPanel = C.kofi.replace(/\/$/, '') + '/?hidefeed=true&widget=true&embed=true&preview=true';
    C.montos.concat(['otro']).forEach((m) => {
      const b = document.createElement('button'); b.dataset.m = m; if (m === 'otro') b.className = 'otro';
      if (m === 'otro') b.onclick = () => { $('fil').classList.toggle('oculto'); $('otr').focus(); };
      else { b.onclick = () => pagar(m, b); b.addEventListener('pointerenter', () => { vista(m); preparar(m); }); }
      $('sem').appendChild(b);
    });
    $('oir').onclick = () => { const m = Math.round(+$('otr').value || 0); if (m < 500) { $('otr').focus(); return; } pagar(m, $('oir')); };
    $('otr').addEventListener('input', () => vista(+$('otr').value || 0)); $('otr').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('oir').click(); });
    sh.querySelectorAll('.rit button').forEach((b) => b.onclick = () => { st.ritmo = b.dataset.r; pintar(); if (st.ritmo === 'mensual' && !$('cor').value) $('cor').focus(); });
    const vista = (monto) => dispatchEvent(new CustomEvent('nutrir:vista', { detail: { monto, ritmo: st.ritmo } }));   // el sol muestra cómo sería esa luz
    function pintar() {
      const mes = st.ritmo === 'mensual';
      $('tit').textContent = nodo === 'sol' || nodo === 'ecosistema' ? tr('Nutrir', 'Nourish') : tr('Nutrir ', 'Nourish ') + nombreNodo;
      $('sub').textContent = tr('Tu luz nace y orbita este sol.', 'Your light is born and orbits this sun.');
      sh.querySelectorAll('.sem button').forEach((b) => { b.disabled = st.ocupado; b.textContent = b.dataset.m === 'otro' ? tr('otro', 'other') : D.pesos(+b.dataset.m); });
      sh.querySelectorAll('.rit button').forEach((b) => { b.classList.toggle('si', b.dataset.r === st.ritmo); b.textContent = b.dataset.r === 'una' ? tr('Una vez', 'Once') : tr('Cada mes', 'Monthly'); });
      $('cor').classList.toggle('oculto', !mes); $('cor').placeholder = tr('Tu correo de Mercado Pago', 'Your Mercado Pago email');
      $('nom').placeholder = tr('Tu nombre en el sol · opcional', 'Your name on the sun · optional');
      $('ver').textContent = '◌' + VT + tr(' cuentas claras', ' open accounts'); $('ver').href = PAGINA + '?nodo=' + encodeURIComponent(nodo);
      $('kofi').textContent = !C.puente ? tr('en su ventana ↗', 'own window ↗') : st.kofi ? tr('◂ en Chile', '◂ in Chile') : tr('fuera de Chile ▸', 'outside Chile ▸'); $('kofi').href = C.kofi;
      $('tar').classList.toggle('k', st.kofi);
      if (st.kofi && abierta && !$('kf').firstChild) { const f = document.createElement('iframe'); f.title = 'Ko-fi'; f.src = kofiPanel; f.allow = 'payment'; $('kf').appendChild(f); esperarLuz(8 * 60e3); }
    }
    $('kofi').onclick = (e) => { if (!C.puente) { esperarLuz(8 * 60e3); return; } e.preventDefault(); st.kofi = !st.kofi; pintar(); };
    try { $('nom').value = localStorage.getItem('nutrir_nombre') || ''; } catch (e) { }

    let abierta = false;
    function abrir(v) {
      if (abierta === v) return; abierta = v; if (v) { $('tar').classList.remove('n'); $('av').textContent = ''; pintar(); if (!st.kofi) preparar(C.montoInicial); $('pista').classList.remove('si'); }
      $('tar').classList.toggle('si', v); dispatchEvent(new CustomEvent('nutrir:tarjeta', { detail: { abierta: v } }));
    }
    window.Nutrir = { abrir: () => abrir(true), cerrar: () => abrir(false), get abierta() { return abierta; } };
    if (ORBE) $('orbe').onclick = (e) => { e.stopPropagation(); abrir(!abierta); };
    $('x').onclick = () => abrir(false);
    // que los toques dentro de la tarjeta no muevan el universo de atrás
    ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart', 'mousedown', 'click'].forEach((ev) => host.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
    document.addEventListener('pointerdown', (e) => { if (abierta && !e.composedPath().includes(host)) abrir(false); });
    addEventListener('keydown', (e) => { if (abierta && e.key === 'Escape') { abrir(false); e.stopImmediatePropagation(); } }, true);

    /* ── pagar: un toque. El enlace se pide apenas el dedo se acerca al monto; el pago vive en su ventana ── */
    const enlaces = {};
    const datosPago = (m) => ({ accion: 'pagar', monto: m, tipo: st.ritmo, nodo, objetivo: '', nombre: $('nom').value.trim().slice(0, 30), correo: st.ritmo === 'mensual' ? $('cor').value.trim() : '', volver: new URL(PAGINA, location.href).href });
    function preparar(m) {
      if (!C.puente || st.ritmo === 'mensual') return null;
      const k = new URLSearchParams(datosPago(m)).toString(), v = enlaces[k];
      if (v && Date.now() - v.t < 9 * 60e3) return v.p;
      const p = fetch(C.puente + '?' + k).then((r) => r.json()).then((j) => { if (!j.url) throw new Error(j.error || 'sin url'); return j.url; });
      p.catch(() => { delete enlaces[k]; }); enlaces[k] = { t: Date.now(), p }; return p;
    }
    async function pagar(m, boton) {
      const av = $('av'); av.textContent = ''; const correo = $('cor').value.trim();
      if (st.ocupado) return;
      if (st.ritmo === 'mensual' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { av.textContent = tr('Para cada mes, Mercado Pago necesita tu correo.', 'For monthly gifts, Mercado Pago needs your email.'); $('cor').focus(); return; }
      try { localStorage.setItem('nutrir_nombre', $('nom').value.trim().slice(0, 30)); } catch (e) { }
      // la ventana se abre dentro del mismo toque (así el navegador la permite) y el universo se queda aquí, sonando
      const w = window.open('', 'nutrir_pago', 'popup=yes,width=480,height=780'); window.__nutrirPagando = Date.now() + 15 * 60e3;
      try { w.document.write('<meta name="viewport" content="width=device-width"><body style="margin:0;height:100vh;display:grid;place-items:center;background:#02110a"><div style="width:26px;height:26px;border-radius:50%;background:#fffbe0;box-shadow:0 0 14px #fff3b0,0 0 50px #7dffb0,0 0 110px #7dffb0"></div>'); } catch (e) { }
      st.ocupado = true; pintar(); boton.textContent = '◌' + VT; vista(m);
      try {
        const url = await (preparar(m) || fetch(C.puente + '?' + new URLSearchParams(datosPago(m))).then((r) => r.json()).then((j) => { if (!j.url) throw new Error(j.error || 'sin url'); return j.url; }));
        if (w && !w.closed) w.location.href = url; else { location.href = url; return; }                        // sin permiso para ventanas: el camino de siempre
        esperarLuz(15 * 60e3, w);
      } catch (e) { if (w) w.close(); window.__nutrirPagando = 0; av.textContent = tr('Mercado Pago no respondió. Toca de nuevo.', 'Mercado Pago did not answer. Tap again.'); }
      st.ocupado = false; pintar();
    }

    /* ── la luz que nace: se confirma con los datos reales; mientras tanto se dice que está naciendo ── */
    let esp = null, antes = null, latido = 0;
    const huella = (d) => new Map((d.nutridores || []).map((n) => [n.id, n.total || 0]));
    D.cargar().then((d) => { antes = huella(d); });
    function esperarLuz(ms, ventana) {
      const fin = Date.now() + ms; if (esp) { esp.fin = Math.max(esp.fin, fin); esp.w = ventana || esp.w; return; }
      const e = esp = { fin, w: ventana, n: 0 };
      e.iv = setInterval(async () => {
        if (Date.now() > e.fin) { clearInterval(e.iv); esp = null; window.__nutrirPagando = 0; return; }
        if (e.w && e.w.closed && !e.cerrada) { e.cerrada = true; window.__nutrirPagando = 0; e.fin = Math.min(e.fin, Date.now() + 5 * 60e3); }
        if (e.leyendo || (document.hidden && !window.__nutrirPagando)) return; e.leyendo = true;
        try {
          const d = await D.cargar(true), nuevas = (d.nutridores || []).filter((n) => (n.total || 0) > (antes ? antes.get(n.id) || 0 : Infinity)), h = huella(d);
          if (nuevas.length) {
            const miNombre = $('nom').value.trim().toLowerCase(), mia = nuevas.find((n) => miNombre && (n.nombre || '').toLowerCase() === miNombre) || (nuevas.length === 1 && (e.gracias || e.w) ? nuevas[0] : null);
            antes = h; if (mia) { try { localStorage.setItem('nutrir_mia', mia.id); localStorage.removeItem('nutrir_naciendo'); } catch (x) { } clearInterval(e.iv); esp = null; window.__nutrirPagando = 0; nacio(true); }
            aplicar(d); dispatchEvent(new CustomEvent('nutrir:luces', { detail: d }));
          } else if (!antes) antes = h;
        } catch (x) { }
        e.leyendo = false;
      }, 12000);
    }
    function nacio(cierta) {
      latido = 1; $('tar').classList.add('n');
      $('nac').textContent = cierta ? tr('Tu luz ya orbita. Gracias.', 'Your light is in orbit. Thank you.') : tr('Gracias. Tu luz está naciendo.', 'Thank you. Your light is being born.');
      if (!abierta) { abierta = true; $('tar').classList.add('si'); } setTimeout(() => abrir(false), 7000);
      dispatchEvent(new CustomEvent('nutrir:nace', { detail: { cierta } }));
    }
    try { const bc = new BroadcastChannel('nutrir'); bc.onmessage = (m) => { if (!m.data || m.data.q !== 'gracias' || !esp || esp.gracias) return; esp.gracias = true; try { localStorage.setItem('nutrir_naciendo', String(Date.now())); } catch (e) { } window.__nutrirPagando = 0; try { esp.w && esp.w.close(); } catch (e) { } nacio(false); }; } catch (e) { }
    pintar();

    /* ── el mini sol: plasma verde que respira, con las luces de quienes nutren este universo ── */
    const cv = $('cv'), g = cv && cv.getContext('2d'), W = 116, M = W / 2;
    let luces = [], escala = 0.78, escalaObj = 0.78, t = 0, ultimo = 0, visible = true;
    const blobs = Array.from({ length: 7 }, (_, i) => ({ a: i * 0.9, r: 0.3 + (i % 3) * 0.15, v: 0.25 + i * 0.07, s: 0.35 + (i % 2) * 0.2 }));
    function aplicar(d) {
      if (!ORBE) return; let yo = null; try { yo = localStorage.getItem('nutrir_mia'); } catch (e) { }
      const mios = (d.nutridores || []).filter((n) => (n.nodo || 'ecosistema') === nodo || (n.nodos || []).includes(nodo));
      const total = ((d.resumen && d.resumen.por_nodo) || {})[nodo] || mios.reduce((s, n) => s + (n.total || 0), 0);
      escalaObj = Math.min(1, 0.78 + Math.log10(1 + total / 10000) * 0.12);
      luces = mios.sort((a, b) => (b.id === yo) - (a.id === yo) || (b.ultimo || 0) - (a.ultimo || 0)).slice(0, 14).map((n) => ({ yo: n.id === yo, sd: D.semilla(n.id), vivo: D.vivo(n), tam: Math.min(4.2, 1.6 + Math.log10(1 + (n.total || 0) / 1000) * 1.4) }));
    }
    D.cargar().then((d) => {
      aplicar(d); if (!ORBE) return;
      // una invitación suave, una sola vez por visita, a los pocos segundos
      try {
        if (!sessionStorage.getItem('nutrir_pista_' + nodo)) {
          sessionStorage.setItem('nutrir_pista_' + nodo, '1');
          const p = $('pista');
          p.textContent = luces.length ? luces.length + (luces.length === 1 ? tr(' luz nutre', ' light nourishes') : tr(' luces nutren', ' lights nourish')) + tr(' este universo', ' this universe') : tr('sé la primera luz de este universo', 'be the first light of this universe');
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
        lg.addColorStop(0, `rgba(255,255,240,${a})`); lg.addColorStop(0.35, p.l.yo ? `rgba(255,214,110,${a * 0.8})` : `rgba(150,255,190,${a * 0.6})`);   // la tuya, dorada lg.addColorStop(1, 'rgba(0,0,0,0)');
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
    if (ORBE) requestAnimationFrame(dibujar);
  }

  listo.then(() => (document.body ? iniciar() : addEventListener('DOMContentLoaded', iniciar))).catch(() => { });
})();
