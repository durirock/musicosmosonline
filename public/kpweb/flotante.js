// Killer Pendiente · ventana flotante (Picture-in-Picture) y reloj de fondo.
//
// · PC (Chrome/Edge):  Document Picture-in-Picture → ventana siempre encima, con botones
//                      (listo, me distraje) y las preguntas de cierre dentro de ella.
// · Celular (Android / iPhone): no existe Document PiP. Se dibuja el timer en un <canvas>,
//                      se convierte en video (captureStream) y ese video entra en PiP:
//                      flota sobre cualquier app. Es solo de mirar (Android no permite tocar
//                      botones propios), al terminar llega una notificación.
// · Reloj: un Web Worker marca el paso cada 250 ms. Los workers no se congelan cuando
//          la pestaña queda en segundo plano, así la ventana flotante sigue avanzando.
(function () {
  'use strict';

  // ── reloj de fondo ─────────────────────────────────────────────
  const Reloj = (() => {
    let w = null, intervalo = null, fn = null;
    function iniciar(cb) {
      fn = cb; detener();
      try {
        const src = 'let t=null;onmessage=e=>{clearInterval(t);if(e.data==="go")t=setInterval(()=>postMessage(0),250)};';
        w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
        w.onmessage = () => fn && fn();
        w.postMessage('go');
      } catch (e) { intervalo = setInterval(() => fn && fn(), 250); }
    }
    function detener() {
      if (w) { try { w.postMessage('stop'); w.terminate(); } catch (e) { } w = null; }
      clearInterval(intervalo); intervalo = null;
    }
    return { iniciar, detener };
  })();

  // ── detección ─────────────────────────────────────────────────
  const esMovil = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  function soporte() {
    if (!esMovil && 'documentPictureInPicture' in window) return 'doc';
    const v = document.createElement('video');
    if (document.pictureInPictureEnabled && typeof v.requestPictureInPicture === 'function') return 'video';
    if (typeof v.webkitSetPresentationMode === 'function') return 'webkit';
    if ('documentPictureInPicture' in window) return 'doc';
    return null;
  }

  let modo = null;            // 'doc' | 'video' | 'webkit' | null (abierto)
  let docWin = null, el = {};
  let canvas = null, ctx = null, video = null;
  let ultimo = null;          // último estado pintado
  let alAccion = () => { };
  let pregunta = null;        // {resolver}
  let aviso = '', avisoHasta = 0;   // mensaje breve sobre el video (celular)

  const dos = (n) => String(n).padStart(2, '0');
  const mmss = (s) => `${dos(Math.floor(s / 60))}:${dos(s % 60)}`;

  // ── Document PiP (PC) ─────────────────────────────────────────
  // Los colores vienen de la armonía del aspecto (armonia.js): la mini ventana es la misma sala, en chico.
  const CSS_DOC = `
    *{box-sizing:border-box}html,body{margin:0;height:100%}
    :root{--asp:#7dffb0;--asp-tinta:#04110a;--fondo:#070b09;--fondo2:#0d1411;--capa:#121b17;--borde:#1f2d27;--texto:#e6efe9;--tenue:#8fa39a;--apagado:#5b6d65;--foco:#030605;--logro:#7dffb0;--alerta:#ff5d6c}
    body{color:var(--texto);font:15px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
      display:flex;flex-direction:column;padding:10px 12px;gap:6px;user-select:none;overflow:hidden;
      background:radial-gradient(120% 90% at 50% 0%,color-mix(in srgb,var(--asp) 16%,var(--foco)),var(--foco) 70%)}
    .cab{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--tenue);letter-spacing:.08em;text-transform:uppercase;min-height:26px}
    .cab .sp{flex:1}.cab .pv{letter-spacing:.02em;text-transform:none;font-variant-numeric:tabular-nums}
    .pt{width:9px;height:9px;border-radius:50%;background:var(--asp);box-shadow:0 0 10px var(--asp);flex:0 0 auto}
    .ic{flex:0 0 auto;min-height:26px;width:30px;padding:0;border-radius:8px;font-size:16px;line-height:1;color:var(--tenue);background:transparent;border:1px solid transparent}
    .ic:hover{color:var(--asp);border-color:color-mix(in srgb,var(--asp) 45%,transparent)}
    .reloj{font-size:min(17vw,62px);font-weight:200;font-variant-numeric:tabular-nums;line-height:1;text-align:center;margin-top:2px}
    .fin .reloj{color:var(--alerta);animation:p 1s infinite}@keyframes p{50%{opacity:.4}}
    .nom{text-align:center;color:var(--tenue);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .barra{height:4px;background:var(--borde);border-radius:4px;overflow:hidden}.barra i{display:block;height:100%;background:var(--asp);width:100%;transition:width .3s linear}
    .bot{display:flex;gap:8px;margin-top:auto}
    button{flex:1;min-height:38px;border-radius:10px;border:1px solid var(--borde);background:var(--capa);color:var(--texto);font:inherit;cursor:pointer}
    button:hover{border-color:var(--asp)}button.pri{background:linear-gradient(135deg,var(--asp),var(--asp2,var(--asp)));color:var(--asp-tinta);border-color:transparent;font-weight:700}
    .preg{display:none;flex-direction:column;gap:6px;flex:1;overflow:auto}.preg h4{margin:0;font-size:15px}.preg p{margin:0;color:var(--tenue);font-size:13px}
    .preg .ops{display:flex;flex-wrap:wrap;gap:6px}.preg .ops button{flex:1 1 40%;min-height:34px}
    body.preguntando .reloj,body.preguntando .nom,body.preguntando .barra,body.preguntando .bot,body.preguntando .mk{display:none}
    body.preguntando .preg{display:flex}
    .ok{display:none;text-align:center;margin:auto}.ok b{display:block;font-size:34px;color:var(--asp)}
    body.celebra>*:not(.ok){display:none!important}body.celebra .ok{display:block}
    /* mini Killer Pendiente: lo que viene, sin timer corriendo */
    .mk{display:none;flex-direction:column;gap:8px;flex:1;min-height:0}
    body.mini .reloj,body.mini .nom,body.mini .barra,body.mini .bot{display:none}body.mini .mk{display:flex}
    .ah{border:1px solid color-mix(in srgb,var(--asp) 32%,var(--borde));border-radius:14px;padding:10px 12px;
      background:linear-gradient(160deg,color-mix(in srgb,var(--asp) 11%,var(--capa)),var(--capa) 70%)}
    .ah small{display:block;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--tenue)}
    .ah b{display:block;font-size:17px;font-weight:650;margin:4px 0 2px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
    .ah .met{font-size:12px;color:var(--tenue)}.ah .fila{display:flex;gap:6px;margin-top:8px}.ah .fila button{min-height:34px}
    .ah.vacio b{color:var(--tenue);font-weight:500}
    .li{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;overflow:auto;flex:1;min-height:0}
    .li li{display:flex}.li button{width:100%;display:flex;align-items:center;gap:8px;text-align:left;min-height:32px;padding:4px 8px;font-size:13px;border-radius:9px}
    .li button span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.li button em{font-style:normal;color:var(--apagado);font-size:11px}
    .ch{font-style:normal;font-size:10px;font-weight:800;padding:1px 6px;border-radius:5px;flex:0 0 auto}
    .ch.A{background:#ff5d6c26;color:#ff8a95}.ch.B{background:#6fb6ff24;color:#9ccbff}.ch.C{background:#ffb06424;color:#ffc58a}
    .uni{display:none;flex:0 0 auto;min-height:40px;font-weight:700;color:var(--uc,var(--asp));border-color:color-mix(in srgb,var(--uc,var(--asp)) 55%,transparent);
      background:color-mix(in srgb,var(--uc,var(--asp)) 12%,transparent);animation:u 2.4s ease-in-out infinite}
    body.con-uni .uni{display:block}@keyframes u{50%{box-shadow:0 0 0 4px color-mix(in srgb,var(--uc,var(--asp)) 22%,transparent)}}
    .pie{font-size:11px;color:var(--apagado);text-align:center}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;

  let persistente = false;    // mini KP: la ventana se queda al terminar el timer
  let enTimer = false;        // ¿lo que se muestra es un timer?
  let datosMini = () => null; // lo pone app.js: {aspecto, color, pv, mu, hoy, ahora, lista}
  let pal = null;             // armonía del aspecto (variables CSS)
  let universo = null;        // {nombre, url, nombre_ventana, color} pendiente de abrir desde la mini
  let vivo = null;            // repinta el video de la mini en el celular (si no, el stream se congela)
  const escH = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function aplicarPaleta() {
    if (!docWin || !pal) return;
    const r = docWin.document.documentElement;
    Object.entries(pal).forEach(([k, v]) => r.style.setProperty(k, v));
  }

  async function abrirDoc() {
    const alto = persistente ? 430 : 210;
    docWin = await window.documentPictureInPicture.requestWindow({ width: persistente ? 330 : 300, height: alto });
    const d = docWin.document;
    const st = d.createElement('style'); st.textContent = CSS_DOC; d.head.appendChild(st);
    d.title = 'Killer Pendiente';
    d.body.innerHTML = `
      <div class="cab"><span class="pt"></span><span data-k="asp"></span><span class="sp"></span><span class="pv" data-k="pv"></span>
        <button class="ic" data-a="maximizar" title="Volver a Killer Pendiente" aria-label="Volver a Killer Pendiente">⤢</button></div>
      <div class="reloj" data-k="reloj">00:00</div>
      <div class="nom" data-k="nom"></div>
      <div class="barra"><i data-k="barra"></i></div>
      <div class="bot"><button data-a="distraccion">me distraje</button><button class="pri" data-a="listo">listo</button></div>
      <div class="mk">
        <button class="uni" data-a="universo" data-k="uni"></button>
        <div class="ah" data-k="ah"></div>
        <ul class="li" data-k="li"></ul>
        <div class="pie" data-k="pie"></div>
      </div>
      <div class="preg" data-k="preg"><h4 data-k="ptit"></h4><p data-k="ptxt"></p><div class="ops" data-k="pops"></div></div>
      <div class="ok" data-k="ok"></div>`;
    el = {};
    d.querySelectorAll('[data-k]').forEach((n) => { el[n.dataset.k] = n; });
    d.body.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'maximizar') volverAKP();
      else if (a === 'universo') abrirUniversoPendiente(docWin);
      else alAccion(a);
    });
    docWin.addEventListener('pagehide', () => {
      docWin = null; el = {}; if (modo === 'doc') modo = null; persistente = false; enTimer = false;
      if (pregunta) { const p = pregunta; pregunta = null; p.resolver(undefined); }
    });
    modo = 'doc';
    aplicarPaleta();
    if (ultimo && enTimer) pintar(ultimo); else pintarMini();
  }

  // ⤢ Volver a la app. El navegador decide si deja enfocar la pestaña; si no, la mini se queda
  // y avisa del botón propio de Chrome («volver a la pestaña», arriba en la ventanita).
  function volverAKP() {
    try { window.focus(); } catch (e) { }
    setTimeout(() => {
      if (document.visibilityState === 'visible' && document.hasFocus()) { persistente = false; if (!enTimer) cerrar(); }
      else mensaje('Toca ⧉ arriba: «volver a la pestaña»', 4000);
    }, 220);
  }

  // Abre el universo pendiente. Desde un toque dentro de la mini (ese toque es del navegador de la mini).
  function abrirUniversoPendiente(desde) {
    if (!universo) return null;
    let w = null;
    try { w = (desde || window).open(universo.url, universo.ventana || '_blank', universo.rasgos || ''); } catch (e) { }
    if (!w && desde && desde !== window) { try { w = window.open(universo.url, universo.ventana || '_blank', universo.rasgos || ''); } catch (e) { } }
    if (w) { try { w.opener = null; } catch (e) { } universo = null; if (docWin) docWin.document.body.classList.remove('con-uni'); }
    return w;
  }

  function pintarMini() {
    const m = datosMini() || {};
    if (ctx && !enTimer) dibujarMini(m);
    if (modo !== 'doc' || !docWin || !el.ah) return;
    const b = docWin.document.body;
    b.classList.add('mini'); b.classList.remove('fin');
    el.asp.textContent = m.aspecto || 'Killer Pendiente';
    el.pv.textContent = m.pv != null ? Number(m.pv).toLocaleString('es-CL') + ' Pv' : '';
    if (pal) aplicarPaleta(); else if (m.color) docWin.document.documentElement.style.setProperty('--asp', m.color);
    const t = m.ahora;
    el.ah.className = 'ah' + (t ? '' : ' vacio');
    el.ah.innerHTML = t
      ? `<small>La siguiente batalla</small><b>${escH(t.nombre)}</b><div class="met">${escH(t.prioridad || 'C')} · ${t.min || 0} min · ${t.xp || 0} Pv</div>
         <div class="fila"><button class="pri" data-a="iniciar:${escH(t.id)}">▶\uFE0E Iniciar</button><button data-a="dos:${escH(t.id)}" title="Dos minutos de umbral">2 min</button><button data-a="otra" title="Otra">↻</button></div>`
      : `<small>Ahora</small><b>Sin pendientes a la vista</b>`;
    el.li.innerHTML = (m.lista || []).map((x) => `<li><button data-a="iniciar:${escH(x.id)}" title="Iniciar"><i class="ch ${escH(x.prioridad || 'C')}">${escH(x.prioridad || 'C')}</i><span>${escH(x.nombre)}</span><em>${x.min || 0}′</em></button></li>`).join('');
    el.pie.textContent = m.hoy ? `${m.hoy} cerradas hoy · ⤢ para volver a la app` : '⤢ para volver a la app';
    b.classList.toggle('con-uni', !!universo);
    if (universo) { el.uni.textContent = 'Entrar a ' + universo.nombre + ' ↗'; el.uni.style.setProperty('--uc', universo.color || ''); }
  }

  // ── Video PiP (celular) ───────────────────────────────────────
  function preparar() {                       // se llama dentro del gesto que inicia el timer
    if (canvas) return;
    canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 360;
    ctx = canvas.getContext('2d');
    if (ultimo && enTimer) dibujarCanvas(ultimo); else dibujarMini(datosMini() || {});
    video = document.createElement('video');
    video.muted = true; video.playsInline = true; video.autoplay = true;
    video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
    video.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1';
    document.body.appendChild(video);
    try { video.srcObject = canvas.captureStream(8); } catch (e) { }
    video.addEventListener('leavepictureinpicture', () => { if (modo === 'video') { modo = null; persistente = false; pararVivo(); } });
    video.addEventListener('webkitpresentationmodechanged', () => {
      if (video.webkitPresentationMode !== 'picture-in-picture' && modo === 'webkit') { modo = null; persistente = false; pararVivo(); }
    });
    video.play().catch(() => { });
  }

  function lineas(c, txt, x, y, ancho, alto, max) {
    const pal = String(txt || '').split(/\s+/); let l = '', n = 0;
    for (let i = 0; i < pal.length; i++) {
      const p = l ? l + ' ' + pal[i] : pal[i];
      if (c.measureText(p).width > ancho && l) {
        n++; if (n === max) { c.fillText(l.replace(/.{1}$/, '…'), x, y); return; }
        c.fillText(l, x, y); y += alto; l = pal[i];
      } else l = p;
    }
    if (l) c.fillText(l, x, y);
  }

  const P = (k, d) => (pal && pal[k]) || d;
  function fondoLienzo(c, col, cx, cy, r) {
    const W = 640, H = 360, f = P('--foco', '#030605');
    c.fillStyle = f; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(cx, cy, 10, cx, cy, r);
    g.addColorStop(0, col + '33'); g.addColorStop(1, f + '00');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function dibujarCanvas(e) {
    if (!ctx) return;
    const c = ctx, col = (pal && pal['--asp']) || e.color || '#7dffb0';
    fondoLienzo(c, col, 170, 180, 260);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const frac = e.total ? Math.max(0, Math.min(1, e.resta / e.total)) : 0;
    // anillo
    c.lineWidth = 16; c.lineCap = 'round';
    c.strokeStyle = P('--borde', '#1f2d27'); c.beginPath(); c.arc(170, 180, 120, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = e.final ? '#ff5d6c' : col; c.shadowColor = c.strokeStyle; c.shadowBlur = 18;
    c.beginPath(); c.arc(170, 180, 120, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (e.final ? 1 : frac)); c.stroke();
    c.shadowBlur = 0;
    // reloj
    c.fillStyle = e.final ? '#ff5d6c' : P('--texto', '#e6efe9'); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '300 68px system-ui, -apple-system, Roboto, sans-serif';
    c.fillText(mmss(Math.max(0, e.resta | 0)), 170, 184);
    // texto derecho
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = col; c.font = '700 22px system-ui, -apple-system, Roboto, sans-serif';
    c.fillText(String(e.aspecto || 'KILLER PENDIENTE').toUpperCase(), 330, 84);
    c.fillStyle = P('--texto', '#e6efe9'); c.font = '600 34px system-ui, -apple-system, Roboto, sans-serif';
    lineas(c, e.final ? '¡Tiempo! Vuelve a KP' : e.nombre, 330, 140, 285, 42, 4);
    const msg = e.aviso || (Date.now() < avisoHasta ? aviso : '');
    if (msg) {
      c.fillStyle = col; c.font = '700 22px system-ui, -apple-system, Roboto, sans-serif';
      c.fillText(msg, 330, 330);
    } else if (e.tipo === 'recompensa') {
      c.fillStyle = P('--apagado', '#5b6d65'); c.font = '500 18px system-ui, -apple-system, Roboto, sans-serif'; c.fillText('recompensa', 330, 330);
    } else {
      c.fillStyle = P('--tenue', '#8fa39a'); c.font = '600 19px system-ui, -apple-system, Roboto, sans-serif';
      c.fillText('⏭ listo     ⏮ me distraje', 330, 330);
    }
  }

  // mini KP en el celular: un video que solo se mira (tocarlo trae de vuelta la app)
  function dibujarMini(m) {
    if (!ctx) return;
    const c = ctx, col = (pal && pal['--asp']) || m.color || '#7dffb0';
    fondoLienzo(c, col, 120, 60, 420);
    const f = (w, px) => `${w} ${px}px system-ui, -apple-system, Roboto, sans-serif`;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12;
    c.beginPath(); c.arc(44, 52, 9, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    c.font = f(700, 24); c.fillText(String(m.aspecto || 'Killer Pendiente').toUpperCase(), 66, 61);
    c.textAlign = 'right'; c.fillStyle = P('--tenue', '#8fa39a'); c.font = f(600, 22);
    if (m.pv != null) c.fillText(Number(m.pv).toLocaleString('es-CL') + ' Pv', 606, 61);
    c.textAlign = 'left';
    c.fillStyle = P('--tenue', '#8fa39a'); c.font = f(700, 16); c.fillText('LA SIGUIENTE BATALLA', 36, 116);
    c.fillStyle = P('--texto', '#e6efe9'); c.font = f(650, 36);
    const t = m.ahora;
    lineas(c, t ? t.nombre : 'Sin pendientes a la vista', 36, 160, 568, 42, 2);
    if (t) { c.fillStyle = col; c.font = f(600, 20); c.fillText(`${t.prioridad || 'C'} · ${t.min || 0} min · ${t.xp || 0} Pv`, 36, 240); }
    c.font = f(500, 19); c.fillStyle = P('--apagado', '#5b6d65');
    (m.lista || []).slice(0, 2).forEach((x, i) => c.fillText('◇ ' + String(x.nombre).slice(0, 44), 36, 282 + i * 28));
    const msg = Date.now() < avisoHasta ? aviso : (universo ? '↗ ' + universo.nombre : 'toca para volver a KP');
    c.textAlign = 'right'; c.fillStyle = P('--tenue', '#8fa39a'); c.font = f(600, 17); c.fillText(msg, 606, 340);
  }
  async function abrirVideo() {
    preparar();
    try { await video.play(); } catch (e) { }
    if (video.readyState < 1) {
      await new Promise((r) => { video.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 800); });
    }
    if (soporte() === 'webkit' || typeof video.requestPictureInPicture !== 'function') {
      video.webkitSetPresentationMode('picture-in-picture'); modo = 'webkit';
    } else {
      await video.requestPictureInPicture(); modo = 'video';
    }
  }

  // ── API ───────────────────────────────────────────────────────
  async function abrir() {
    if (modo) { if (!enTimer) aMini(); return true; }
    const s = soporte();
    try {
      if (s === 'doc') await abrirDoc();
      else if (s === 'video' || s === 'webkit') { if (!enTimer) dibujarMini(datosMini() || {}); await abrirVideo(); if (!enTimer) arrancarVivo(); }
      else return false;
      return true;
    } catch (e) { console.warn('[KP] PiP:', e && e.message); modo = null; return false; }
  }

  function aMini() {
    enTimer = false; ultimo = null;
    if (pregunta) { const p = pregunta; pregunta = null; p.resolver(undefined); }
    if (docWin) docWin.document.body.classList.remove('celebra', 'preguntando');
    pintarMini();
    if (modo === 'video' || modo === 'webkit') arrancarVivo();
  }
  function arrancarVivo() { pararVivo(); vivo = setInterval(() => { if (!enTimer && ctx) dibujarMini(datosMini() || {}); }, 1000); }
  function pararVivo() { if (vivo) clearInterval(vivo); vivo = null; }
  function cerrar(delTodo) {
    if (persistente && modo && delTodo !== true) { aMini(); return; }
    cerrarYa();
  }
  function cerrarYa() {
    persistente = false; enTimer = false; pararVivo();
    if (pregunta) { const p = pregunta; pregunta = null; p.resolver(undefined); }
    try { if (docWin) docWin.close(); } catch (e) { }
    docWin = null;
    try { if (document.pictureInPictureElement) document.exitPictureInPicture(); } catch (e) { }
    try { if (video && video.webkitPresentationMode === 'picture-in-picture') video.webkitSetPresentationMode('inline'); } catch (e) { }
    modo = null;
  }

  function pintar(e) {
    ultimo = e; enTimer = true; pararVivo();
    if (modo === 'doc' && docWin && el.reloj) {
      docWin.document.body.classList.remove('mini');
      if (pal) aplicarPaleta(); else docWin.document.documentElement.style.setProperty('--asp', e.color || '#7dffb0');
      el.reloj.textContent = mmss(Math.max(0, e.resta | 0));
      el.nom.textContent = e.final ? '¡Tiempo!' : (e.nombre || '');
      el.asp.textContent = e.tipo === 'recompensa' ? 'recompensa' : (e.aspecto || '');
      el.barra.style.width = (e.total ? Math.max(0, Math.min(100, 100 * e.resta / e.total)) : 0) + '%';
      docWin.document.body.classList.toggle('fin', !!e.final);
      const bot = docWin.document.querySelector('.bot');
      if (bot) bot.style.display = e.tipo === 'recompensa' ? 'none' : '';
      const et = e.etiquetas || { distraccion: 'me distraje', listo: 'listo' };
      docWin.document.querySelectorAll('[data-a]').forEach((b) => { if (et[b.dataset.a]) b.textContent = et[b.dataset.a]; });
    }
    if (ctx) dibujarCanvas(e);
  }

  // Pregunta con botones dentro de la ventana flotante (solo PC). Devuelve el valor elegido.
  function preguntar(titulo, texto, opciones) {
    if (modo !== 'doc' || !docWin) return Promise.resolve(undefined);
    if (pregunta) { const p = pregunta; pregunta = null; p.resolver(undefined); }
    const b = docWin.document.body;
    el.ptit.textContent = titulo; el.ptxt.textContent = texto || '';
    el.pops.innerHTML = '';
    return new Promise((resolver) => {
      pregunta = { resolver };
      opciones.forEach((o) => {
        const bt = docWin.document.createElement('button');
        bt.textContent = o.t; if (o.pri) bt.className = 'pri';
        bt.onclick = () => { b.classList.remove('preguntando'); const p = pregunta; pregunta = null; if (p) p.resolver(o.v); };
        el.pops.appendChild(bt);
      });
      b.classList.add('preguntando');
    });
  }

  function mensaje(txt, ms = 2500) {
    aviso = txt; avisoHasta = Date.now() + ms;
    if (ultimo && enTimer) pintar(ultimo); else if (ctx) dibujarMini(datosMini() || {});
    if (modo === 'doc' && docWin) {
      const dest = enTimer ? el.nom : el.pie; if (!dest) return;
      dest.textContent = txt;
      if (!enTimer) setTimeout(() => { if (!enTimer && modo === 'doc') pintarMini(); }, ms);
    }
  }

  function celebrar(html, ms = 2600) {
    if (modo !== 'doc' || !docWin) { cerrar(); return; }
    el.ok.innerHTML = html; docWin.document.body.classList.add('celebra');
    setTimeout(() => cerrar(), ms);
  }

  window.Flotante = {
    soporte, esMovil, preparar, abrir, cerrar, pintar, preguntar, celebrar, mensaje,
    lienzo: () => canvas, abierto: () => !!modo, interactivo: () => modo === 'doc' && !!docWin,
    alAccion: (fn) => { alAccion = fn; },
    // mini Killer Pendiente: la app en chico, encima de todo, mientras andas por los universos
    mini: (si) => { persistente = si !== false; if (!persistente && modo && !enTimer) cerrarYa(); },
    esMini: () => persistente && !!modo,
    cerrarDelTodo: () => cerrarYa(),
    datosMini: (fn) => { datosMini = fn || (() => null); },
    refrescarMini: () => { if (modo && !enTimer) pintarMini(); },
    armonia: (v) => { pal = v || null; aplicarPaleta(); if (modo && !enTimer) pintarMini(); else if (ultimo && enTimer && ctx) dibujarCanvas(ultimo); },
    universo: (u) => { universo = u || null; if (modo && !enTimer) pintarMini(); },
    abrirUniverso: () => abrirUniversoPendiente(window),
  };
  window.Reloj = Reloj;
})();
