// pulso-vivo.js — el sistema nervioso común: qué universo está abierto (en cualquier dispositivo) y qué acción ocurrió en KP.
//
//   <script src="pulso-vivo.js" data-mundo="musicosmos" defer></script>   un universo: anuncia que está abierto
//   <script src="pulso-vivo.js" data-modo="esperar" …>                    la página inicia Firebase por su cuenta (kpweb, Hermilaño)
//   PulsoVivo.escuchar(fn)                                                un organismo: oye presencia y acciones (nunca escribe datos de KP)
//
// Presencia: presencia/{dispositivo-mundo} en Firestore (se borra al cerrar) y un canal local entre pestañas.
// Acciones: pulsos de la nube, cambios de Pv y Mu en aspectos/ (así se ve lo hecho en KP del PC), Dhana y KP local (ws 8765).
(function () {
  'use strict';
  if (window.PulsoVivo) return;
  const yo = document.currentScript, ds = (yo && yo.dataset) || {};
  const BASE = new URL('.', yo ? yo.src : location.href).href;
  const MUNDO = ds.mundo || '', ESPERAR = ds.modo === 'esperar';
  const UNIVERSOS = [
    ['kp', 'Killer Pendiente', 0xff5a48, 'kpweb/'],
    ['sol', 'Sol de Voluntad', 0xffcf5a, 'chamalnquimyst.html'],
    ['musicosmos', 'Musicosmos', 0x46cfff, 'index.html'],
    ['mundointerior', 'Mundo Interior', 0x9d7bff, 'mundointerior_completo.html'],
    ['sagitario', 'Sagitario A*', 0xff8a2a, 'sinfonia_gravitacional.html'],
    ['micelator', 'Micelator', 0xd9fff0, 'micelator.html'],
    ['kairos', 'Kairós', 0x00e8d8, 'tiempo.html'],
    ['hermilano', 'Hermilaño', 0x6dff8a, 'hermitano.html'],
    ['guardianes', 'Guardianes del Umbral', 0xc6e24a, 'guardianes2/index.html'],
    ['planetafunk', 'Planeta Funk', 0xff4fd8, 'aerocosmos.html'],
    ['kalpa', 'Kalpa', 0xff7a9a, 'kalpa.html'],
    ['pikitipu', 'Pikitipu', 0xa8ff60, 'pikitipu2.html']
  ].map(([id, nombre, color, url]) => ({ id, nombre, color, url: BASE + url }));

  let disp;
  try { disp = localStorage.getItem('pv-disp') || Math.random().toString(36).slice(2, 10); localStorage.setItem('pv-disp', disp); }
  catch (e) { disp = Math.random().toString(36).slice(2, 10); }
  const pest = disp + '-' + Math.random().toString(36).slice(2, 6);
  const VIGENCIA = 5 * 60000, LATIDO = 2 * 60000;

  let canal = null; try { canal = new BroadcastChannel('pulso-vivo'); } catch (e) { }
  const oyentes = [], locales = new Map(), remotos = new Map();
  const emitir = (m) => oyentes.forEach((f) => { try { f(m); } catch (e) { console.warn('[PulsoVivo]', e); } });
  let antes = '';
  function revisar() {
    const ahora = Date.now(), abiertos = new Set();
    for (const mapa of [locales, remotos]) mapa.forEach((v) => { if (ahora - v.ts < VIGENCIA) abiertos.add(v.mundo); });
    const llave = [...abiertos].sort().join();
    if (llave !== antes) { antes = llave; emitir({ tipo: 'presencia', mundos: abiertos }); }
  }

  // ── contexto de Firebase ──
  function cargar(src) { return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.appendChild(s); }); }
  async function contexto() {
    if (ESPERAR) {
      for (let i = 0; i < 200; i++) {
        const app = window.firebase && (firebase.apps || []).find((a) => a.auth && a.auth().currentUser);
        if (app) {
          const t = await app.auth().currentUser.getIdTokenResult();
          if (t.claims && t.claims.aspecto) return { db: app.firestore(), aspecto: t.claims.aspecto };
        }
        await new Promise((ok) => setTimeout(ok, 3000));
      }
      return null;
    }
    if (!window.KPNube) await cargar(BASE + 'kp-nube.js');
    return window.KPNube ? window.KPNube.contexto() : null;
  }

  // ── anunciar este universo ──
  let ctx = null;
  function anunciar() {
    if (!MUNDO) return;
    const m = { mundo: MUNDO, ts: Date.now() };
    if (canal) canal.postMessage({ abre: pest, mundo: MUNDO, ts: m.ts });
    if (ctx) ctx.db.collection('presencia').doc(disp + '-' + MUNDO).set({ mundo: MUNDO, aspecto: ctx.aspecto, ts: m.ts }).catch(() => { });
  }
  function despedir() {
    if (!MUNDO) return;
    if (canal) canal.postMessage({ cierra: pest });
    if (ctx) ctx.db.collection('presencia').doc(disp + '-' + MUNDO).delete().catch(() => { });
  }
  if (canal) canal.onmessage = (e) => {
    const m = e.data || {};
    if (m.abre) { const nuevo = !locales.has(m.abre); locales.set(m.abre, { mundo: m.mundo, ts: m.ts }); revisar(); if (nuevo && oyentes.length) emitir({ tipo: 'accion', accion: 'VISITA', mundo: m.mundo }); }
    else if (m.cierra) { locales.delete(m.cierra); revisar(); }
    else if (m.act) { if (oyentes.length) accion(m.act, { mundo: m.mundo }); }
    else if (m.quien) anunciar();
  };
  if (MUNDO) {
    // mientras alguien toca, teclea o toca el piano aquí, el órgano de este universo se nota en el organismo (a lo más una vez por segundo)
    let ultimo = 0;
    const actividad = () => { const t = Date.now(); if (t - ultimo < 1200 || !canal) return; ultimo = t; canal.postMessage({ act: 'ACTIVIDAD', mundo: MUNDO }); };
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'].forEach((e) => addEventListener(e, actividad, { passive: true, capture: true }));
    anunciar(); setInterval(anunciar, LATIDO);
    addEventListener('pagehide', despedir); addEventListener('pageshow', (e) => { if (e.persisted) anunciar(); });
  }

  // ── escuchar (solo los organismos) ──
  const vistas = new Map();
  function accion(nombre, extra) {
    const k = nombre + ':' + ((extra && extra.mundo) || ''), t = Date.now();
    if (t - (vistas.get(k) || 0) < (nombre === 'TASK_COMPLETE' ? 12000 : nombre === 'ACTIVIDAD' ? 1000 : 3000)) return;   // el mismo hecho llega por varias vías
    vistas.set(k, t); emitir(Object.assign({ tipo: 'accion', accion: nombre }, extra));
  }
  const TIPOS = { TASK_COMPLETE: 'TASK_COMPLETE', tarea_completada: 'TASK_COMPLETE', quest_completada: 'TASK_COMPLETE', TIMER_START: 'TIMER_START',
    TASK_CREATED: 'TASK_CREATED', MEGA_TASK: 'TASK_COMPLETE', DHANA: 'DHANA', COMPRA: 'MU', FEED: 'MU', USO: 'MU' };
  const pulso = (d) => { const a = d && TIPOS[d.type || d.tipo]; if (a) accion(a); };

  function kpLocal() {
    let ws; try { ws = new WebSocket('ws://127.0.0.1:8765'); } catch (e) { return; }
    let abierto = false;
    ws.onopen = () => { abierto = true; locales.set('kp-pc', { mundo: 'kp', ts: Date.now() + 864e5 }); revisar(); };
    ws.onmessage = (e) => { try { pulso(JSON.parse(e.data)); } catch (x) { } };
    ws.onclose = () => { if (abierto) { locales.delete('kp-pc'); revisar(); } setTimeout(kpLocal, 15000); };
  }

  function escucharNube() {
    const { db, aspecto } = ctx, estado = new Map();
    let primera = true;
    db.collection('presencia').onSnapshot((s) => {
      s.docChanges().forEach((ch) => {
        const d = ch.doc.data();
        if (ch.type === 'removed') remotos.delete(ch.doc.id);
        else {
          const nuevo = !remotos.has(ch.doc.id) && Date.now() - d.ts < VIGENCIA;
          remotos.set(ch.doc.id, { mundo: d.mundo, ts: d.ts });
          if (nuevo && !primera) accion('VISITA', { mundo: d.mundo });
        }
      });
      primera = false; revisar(); emitir({ tipo: 'nube', ok: true });
    }, (e) => { console.warn('[PulsoVivo] presencia: publica las reglas de Firestore', e.message); emitir({ tipo: 'nube', ok: false }); });

    if (window.KPNube && window.KPNube.escucharPulsos) window.KPNube.escucharPulsos(pulso);
    db.collection('aspectos').onSnapshot((s) => {
      s.docChanges().forEach((ch) => {
        const d = ch.doc.data(), a = estado.get(ch.doc.id), pv = d.pv || 0, mu = d.mu || 0;
        estado.set(ch.doc.id, { pv, mu });
        if (!a) return;
        if (mu !== a.mu) accion('MU');
        if (pv > a.pv) accion('TASK_COMPLETE');
      });
    }, () => { });
    let dh = true;
    db.collection('dhana').where('aspecto', '==', aspecto).onSnapshot((s) => {
      if (!dh && s.docChanges().some((c) => c.type === 'added')) accion('DHANA');
      dh = false;
    }, () => { });
  }

  let oyendo = false;
  const listo = contexto().catch(() => null).then((c) => { ctx = c; if (c) anunciar(); return c; });

  // si llegaste a este universo desde un organismo, su ventana flotante te acompaña (ingreso-vivo.js guarda de dónde vienes)
  const CLAVE_PIP = 'pv-organismo';
  function viajeDesde() {
    if (!MUNDO || window.top !== window || /[?&]pip=1/.test(location.search)) return null;
    try {
      const d = new URLSearchParams(location.search).get('desde');
      if (d === 'alsinea' || d === 'felino') sessionStorage.setItem(CLAVE_PIP, JSON.stringify({ o: d, volver: BASE + d + '.html', t: Date.now() }));
      const c = JSON.parse(sessionStorage.getItem(CLAVE_PIP) || 'null');
      if (c && (c.o === 'alsinea' || c.o === 'felino') && Date.now() - c.t < 3 * 3600e3) return c;
    } catch (e) { }
    return null;
  }

  window.PulsoVivo = {
    UNIVERSOS, MUNDO, BASE, CLAVE_PIP, pip: viajeDesde(),
    /* un universo avisa que algo ocurrió en él y repercute en el organismo: PulsoVivo.hecho('TASK_COMPLETE') */
    hecho(nombre) { if (canal && MUNDO) canal.postMessage({ act: nombre, mundo: MUNDO }); },
    escuchar(fn) {
      oyentes.push(fn);
      if (antes) fn({ tipo: 'presencia', mundos: new Set(antes.split(',')) });
      if (oyendo) return;
      oyendo = true;
      if (canal) canal.postMessage({ quien: 1 });
      kpLocal();
      setInterval(revisar, 30000);
      listo.then((c) => { if (c) escucharNube(); else emitir({ tipo: 'nube', ok: false }); });
    }
  };
  if (window.PulsoVivo.pip) cargar(BASE + 'pip-organismo.js').catch(() => { });
})();
