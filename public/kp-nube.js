/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
// kp-nube.js — puente entre los universos (Pikitipu, Musicosmos, Mundo Interior…) y la nube de Killer Pendiente.
//
// Los universos primero hablan con KP del PC (http://127.0.0.1:5000). Si KP no está abierto,
// usan este puente: lee la sesión de Firebase de kpweb (mismo origen = misma sesión) y permite
//   · ver el Mu del aspecto y gastarlo (portales, viajes…)
//   · leer la bolsa comprada en la Botica y consumir objetos (darle de comer a Pikitipu, usar un portal propio…)
// Todo se registra en aspectos/{aspecto}/movimientos y avisa a los demás universos con un pulso.
// Si no hay sesión en kpweb, cada función responde null y el universo sigue funcionando libre.
//
// Además (v2) los universos ven los pendientes aunque KP del PC esté apagado:
//   · cinturon()            → mismo formato que /api/cinturon de KP (aspectos, pendientes, hechas hoy)
//   · huevo()               → huevo mínimo con la forma del .cegg de KP (perfiles_usuarios…)
//   · escucharPulsos(fn)    → TASK_COMPLETE y demás pulsos en vivo, como el WebSocket 8765
//   · escucharCambios(fn)   → avisa cuando cambian tareas o aspectos (para releer)
//   · crearTarea(t) / lanzar(id) → crea un pendiente del aspecto en sesión / enciende su timer en kpweb
//   · lluvia(t)             → siembra una idea en la lluvia de ideas compartida (Brainstorming de KP)
//   · contexto()            → {db, aspecto, FV} para universos con lógica propia (Killer Pendiente 2)
// Para no cargar Firebase en vano, solo se despierta si este navegador ya entró a kpweb.
(function () {
  'use strict';
  if (window.KPNube) return;
  const BASE = (function () {
    const s = document.currentScript && document.currentScript.src;
    try { return s ? new URL('.', s).href : new URL('./', location.href).href; } catch (e) { return './'; }
  })();
  const SDK = ['kpweb/vendor/firebase-app-compat.js', 'kpweb/vendor/firebase-auth-compat.js',
    'kpweb/vendor/firebase-firestore-compat.js', 'kpweb/config.js'];

  function cargarScript(src) {
    return new Promise((ok, mal) => {
      const s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = ok; s.onerror = () => mal(new Error('no cargó ' + src)); document.head.appendChild(s);
    });
  }

  // ¿Este navegador ya entró a kpweb? (kpweb deja la señal; si no, se mira si existe la base de sesión de Firebase)
  const SENAL = 'kp-nube-sesion';
  async function hayRastro() {
    try { if (localStorage.getItem(SENAL)) return true; } catch (e) { }
    if (window.firebase && firebase.apps && firebase.apps.length) return true;
    try {
      if (indexedDB.databases) return (await indexedDB.databases()).some((d) => d && d.name === 'firebaseLocalStorageDb');
    } catch (e) { }
    return false;
  }

  let arranque = null;
  function iniciar() {
    if (arranque) return arranque;
    arranque = (async () => {
      if (!(await hayRastro())) return null;
      if (!(window.firebase && firebase.firestore)) { for (const f of SDK) await cargarScript(BASE + f); }
      else if (!window.KP_FIREBASE) await cargarScript(BASE + 'kpweb/config.js');
      // la app por defecto: Firebase guarda la sesión por nombre de app, y kpweb usa la por defecto
      const nueva = !firebase.apps.length;
      const app = nueva ? firebase.initializeApp(window.KP_FIREBASE) : firebase.app();
      const auth = app.auth(), db = app.firestore();
      // Sin señal (aviones): Firestore guarda en el dispositivo y sube solo al volver la conexión
      if (nueva) { try { db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { } db.enablePersistence({ synchronizeTabs: true }).catch(() => { }); }
      const user = await new Promise((ok) => { let off = null; off = auth.onAuthStateChanged((u) => { if (typeof off === 'function') off(); ok(u); }); });
      if (!user) return null;
      let aspecto = null;
      try { const tok = await user.getIdTokenResult(); aspecto = tok.claims && tok.claims.aspecto; }
      catch (e) { try { aspecto = localStorage.getItem(SENAL); } catch (x) { } }   // sin señal: el aspecto ya conocido
      let base = db;
      // Cuenta de Google con espacio propio (kpweb la deja anotada): mismos universos, sus propios datos
      if (!(user.providerData || []).some((p) => p.providerId === 'google.com')) { if (!aspecto) return null; }
      else {
        let propio = null; try { propio = localStorage.getItem('kp-cuenta-aspecto-' + user.uid); } catch (e) { }
        if (propio) {
          aspecto = propio;
          const raiz = db.collection('cuentas').doc(user.uid);
          base = { collection: (n) => raiz.collection(n), batch: () => db.batch(), runTransaction: (f) => db.runTransaction(f) };
        }
        if (!aspecto) return null;
      }
      return { db: base, aspecto, FV: firebase.firestore.FieldValue };
    })().catch((e) => { console.warn('[KPNube]', e.message); return null; });
    return arranque;
  }

  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(16) + Math.random().toString(16).slice(2)).replace(/-/g, '');
  const ahora = () => Date.now();
  const refAsp = (c) => c.db.collection('aspectos').doc(c.aspecto);

  async function sesion() { const c = await iniciar(); return c ? { aspecto: c.aspecto } : null; }

  async function mu() {
    const c = await iniciar(); if (!c) return null;
    const d = await refAsp(c).get();
    return d.exists ? (d.data().mu || 0) : 0;
  }

  // → {ok:true, saldo} · {ok:false, saldo, falta} · null (sin sesión)
  async function gastar(cantidad, motivo, mundo) {
    const c = await iniciar(); if (!c) return null;
    cantidad = Math.max(0, Math.round(+cantidad || 0));
    const ref = refAsp(c);
    try {
      return await c.db.runTransaction(async (tx) => {
        const d = await tx.get(ref); const saldo = (d.exists && d.data().mu) || 0;
        if (saldo < cantidad) return { ok: false, saldo, falta: cantidad - saldo };
        tx.set(ref, { mu: saldo - cantidad, _mod: ahora() }, { merge: true });
        tx.set(ref.collection('movimientos').doc(), { tipo: 'gasto', mu: -cantidad, motivo: String(motivo || '').slice(0, 80),
          mundo: mundo || '', fecha: new Date().toISOString(), _mod: ahora() });
        return { ok: true, saldo: saldo - cantidad, cantidad };
      });
    } catch (e) { console.warn('[KPNube] gastar', e.message); return null; }
  }

  // Bolsa en el formato de /api/inventario de KP: {aspecto, items:[{id,emoji,nombre,cantidad,efectos,mundo}], horas_sin_comer, racha_cuidado}
  async function bolsa(mundo) {
    const c = await iniciar(); if (!c) return null;
    const [inv, asp] = await Promise.all([refAsp(c).collection('inventario').get(), refAsp(c).get()]);
    let items = inv.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((i) => (i.cantidad || 0) > 0);
    if (mundo) items = items.filter((i) => !i.mundo || i.mundo === mundo);
    const ult = asp.exists ? asp.data().ultima_comida : null;
    return { aspecto: c.aspecto, items: items.map((i) => ({ id: i.id, emoji: i.emoji, nombre: i.nombre, cantidad: i.cantidad, efectos: i.efectos || {}, mundo: i.mundo || '' })),
      horas_sin_comer: ult ? Math.max(0, (ahora() - ult) / 3600000) : null, racha_cuidado: 0 };
  }

  // Consume 1 unidad. Devuelve {ok, evento} (evento FEED/USO igual al de KP) · {ok:false, error} · null (sin sesión)
  async function consumir(itemId, destino) {
    const c = await iniciar(); if (!c) return null;
    const ref = refAsp(c), refItem = ref.collection('inventario').doc(String(itemId));
    try {
      const item = await c.db.runTransaction(async (tx) => {
        const d = await tx.get(refItem);
        if (!d.exists || (d.data().cantidad || 0) < 1) return null;
        const it = Object.assign({ id: d.id }, d.data());
        tx.set(refItem, { cantidad: it.cantidad - 1, _mod: ahora() }, { merge: true });
        if (it.mundo === 'pikitipu') tx.set(ref, { ultima_comida: ahora(), _mod: ahora() }, { merge: true });
        tx.set(ref.collection('movimientos').doc(), { tipo: 'uso', item: it.id, nombre: it.nombre, emoji: it.emoji || '',
          destino: String(destino || '').slice(0, 20), fecha: new Date().toISOString(), _mod: ahora() });
        return it;
      });
      if (!item) return { ok: false, error: 'No queda ese objeto en la bolsa' };
      const evento = { type: item.mundo === 'pikitipu' ? 'FEED' : 'USO', event_id: uuid(), user: c.aspecto,
        item: { id: item.id, emoji: item.emoji, nombre: item.nombre, efectos: item.efectos || {} }, destino: destino || '',
        timestamp: new Date().toISOString() };
      c.db.collection('pulsos').add(Object.assign({}, evento, { origen: 'universo', _mod: ahora() })).catch(() => { });
      return { ok: true, evento };
    } catch (e) { console.warn('[KPNube] consumir', e.message); return null; }
  }

  // ══ v2 · los pendientes en los universos sin KP del PC ═══════════════════════════
  const dos = (n) => (n < 10 ? '0' : '') + n;
  const fechaKP = (d) => `${dos(d.getDate())}-${dos(d.getMonth() + 1)}-${d.getFullYear()}`;
  function leerFecha(f) {                       // 'dd-mm-yyyy[ hh:mm[:ss]]' o ISO
    if (!f) return null;
    let m = /^(\d{1,2})-(\d{1,2})-(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(f);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(f);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    return null;
  }

  // Tareas de un aspecto: en vivo si las reglas lo permiten; si no, la foto del huevo que kpweb guarda.
  async function tareasDe(c, nombre) {
    c.sinPermiso = c.sinPermiso || {};
    if (!c.sinPermiso[nombre]) {
      try {
        const s = await c.db.collection('aspectos').doc(nombre).collection('tareas').get();
        return s.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((t) => !t._borrada);
      } catch (e) { c.sinPermiso[nombre] = true; }
    }
    try { const h = await c.db.collection('huevos').doc(nombre).get(); return (h.exists && h.data().tareas) || []; }
    catch (e) { return []; }
  }

  async function leerTodo(c) {
    const asps = await c.db.collection('aspectos').get();
    const lista = asps.docs.filter((d) => d.id !== 'Dios').map((d) => ({ nombre: d.id, datos: d.data() || {} }));
    await Promise.all(lista.map(async (a) => { a.tareas = await tareasDe(c, a.nombre); }));
    return lista;
  }

  // Igual que /api/cinturon de KP 8.25+
  async function cinturon() {
    const c = await iniciar(); if (!c) return null;
    try {
      const hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
      const lista = await leerTodo(c);
      const aspectos = lista.map((a) => {
        const pendientes = [], hechas = [];
        a.tareas.forEach((t) => {
          if (!t || !t.name || t.is_reward) return;
          const pr = ['A', 'B', 'C', 'R'].includes(t.priority) ? t.priority : 'C';
          if (t.completed) { const f = leerFecha(t.date_completed); if (f && f >= hoy0) hechas.push({ name: t.name, priority: pr, date_completed: t.date_completed }); return; }
          const add = leerFecha(t.date_added);
          pendientes.push({ id: t.id, name: t.name, priority: pr, dias: add ? Math.max(0, Math.floor((Date.now() - add.getTime()) / 864e5)) : 0,
            date_added: t.date_added || '', time: parseInt(t.time, 10) || 25, xp: parseInt(t.xp, 10) || 0, semanal: !!t.weekly_goal });
        });
        pendientes.sort((x, y) => ('ABCR'.indexOf(x.priority) - 'ABCR'.indexOf(y.priority)) || (y.dias - x.dias));
        return { nombre: a.nombre, color: a.datos.color || '', pendientes, completadas_hoy: hechas };
      });
      return { ok: true, actual: c.aspecto, aspectos, fuente: 'nube', ts: new Date().toISOString() };
    } catch (e) { console.warn('[KPNube] cinturon', e.message); return null; }
  }

  // Huevo mínimo con la forma del .cegg de KP: lo que leen Planeta Funk, el Sol y Sagitario A*
  async function huevo() {
    const c = await iniciar(); if (!c) return null;
    try {
      const lista = await leerTodo(c);
      let ultimaDhana = null;
      try {
        const z = await c.db.collection('dhana').where('aspecto', '==', c.aspecto).get();
        z.docs.forEach((d) => { const f = d.data().fecha; if (f && (!ultimaDhana || f > ultimaDhana)) ultimaDhana = f; });
      } catch (e) { }
      const perfiles = {};
      lista.forEach((a) => {
        const pend = a.tareas.filter((t) => !t.completed).length;
        const pv = a.datos.pv || 0;
        perfiles[a.nombre] = {
          perfil_arquetipo: { nombre: a.nombre, color_hex: a.datos.color || '' },
          metricas: { pv_total: pv, pv_canjeables: a.datos.pv_canjeables || 0, mu: a.datos.mu || 0 },
          datos_cuantitativos: {
            nivel_y_xp: { xp_total: pv, mu_disponibles: a.datos.mu || 0 },
            estadisticas_tareas: { pendientes: pend, completadas: a.tareas.length - pend },
            dhana: { ultima_sesion: a.nombre === c.aspecto ? ultimaDhana : null },
          },
          datos_cualitativos: { tareas_detalladas: a.tareas },
        };
      });
      return { version: 'cegg-nube-1', origen: 'nube', generado: new Date().toISOString(), aspecto_en_sesion: c.aspecto,
        perfil_global: { lista_usuarios: lista.map((a) => a.nombre),
          estadisticas_globales: { total_pv_acumulado: lista.reduce((t, a) => t + (a.datos.pv || 0), 0) } },
        perfiles_usuarios: perfiles };
    } catch (e) { console.warn('[KPNube] huevo', e.message); return null; }
  }

  // Pulsos en vivo (el mismo mensaje que KP manda por el WebSocket 8765). Devuelve la función para dejar de oír.
  async function escucharPulsos(fn) {
    const c = await iniciar(); if (!c) return null;
    const desde = ahora() - 20000;
    return c.db.collection('pulsos').where('_mod', '>', desde).onSnapshot((s) => {
      s.docChanges().forEach((ch) => {
        if (ch.type !== 'added') return;
        const m = ch.doc.data();
        try { fn(Object.assign({}, m, { event_id: m.event_id || ch.doc.id, _fuente: 'nube' })); } catch (e) { console.warn('[KPNube] pulso', e); }
      });
    }, (e) => console.warn('[KPNube] pulsos', e.message));
  }

  // Aviso (agrupado) cuando cambia algo de los aspectos o las tareas del aspecto en sesión
  async function escucharCambios(fn) {
    const c = await iniciar(); if (!c) return null;
    let t = null, primera = 2;
    const avisar = () => { if (primera > 0) { primera--; return; } clearTimeout(t); t = setTimeout(() => { try { fn(); } catch (e) { } }, 600); };
    const offs = [
      c.db.collection('aspectos').onSnapshot(avisar, () => { }),
      c.db.collection('aspectos').doc(c.aspecto).collection('tareas').onSnapshot(avisar, () => { }),
    ];
    return () => offs.forEach((f) => { try { f(); } catch (e) { } });
  }

  // Crear un pendiente del aspecto en sesión (mismo formato que kpweb). → {ok, id} · {ok:false, error} · null
  async function crearTarea(t) {
    const c = await iniciar(); if (!c) return null;
    const asp = t.aspecto || c.aspecto;
    const id = uuid(), ms = ahora();
    const tarea = { id, name: String(t.name || '').trim().slice(0, 140), xp: Math.max(1, parseInt(t.xp, 10) || 25),
      time: Math.max(1, parseInt(t.time, 10) || 25), priority: ['A', 'B', 'C'].includes(t.priority) ? t.priority : 'B',
      large: false, weekly_goal: false, completed: false, date_added: fechaKP(new Date()), subtasks: null,
      origen: t.origen || 'universo', _mod: ms };
    if (asp !== c.aspecto) tarea.de = c.aspecto;          // sembrada desde otro aspecto (las reglas lo exigen)
    if (!tarea.name) return { ok: false, error: 'Falta el nombre' };
    try {
      await c.db.collection('aspectos').doc(asp).collection('tareas').doc(id).set(tarea);
      c.db.collection('pulsos').add({ type: 'TASK_CREATED', event_id: uuid(), user: asp, task_name: tarea.name, task_id: id,
        priority: tarea.priority, timestamp: new Date().toISOString(), origen: tarea.origen, _mod: ahora() }).catch(() => { });
      return { ok: true, id, tarea };
    } catch (e) { return { ok: false, error: e.message }; }
  }

  // v4 · Una idea a la lluvia de ideas compartida (el Brainstorming de KP del PC, «◇ Por asignar» en Google).
  // Mismo documento que escribe el puente; kp_nube.py la baja a brainstorming_tasks.json. → {ok, id} · {ok:false, error} · null
  async function lluvia(t) {
    const c = await iniciar(); if (!c) return null;
    const name = String((t && t.name) || '').trim().slice(0, 140);
    if (!name) return { ok: false, error: 'Falta el nombre' };
    const id = uuid();
    const idea = { id, name, origen: (t && t.origen) || 'universo', de: c.aspecto, date_added: fechaKP(new Date()), _mod: ahora() };
    if (t && t.notas) idea.notas = String(t.notas).slice(0, 1500);
    try { await c.db.collection('lluvia').doc(id).set(idea); return { ok: true, id }; }
    catch (e) { return { ok: false, error: e.message }; }
  }

  // Encender el timer de una tarea: kpweb (en el dispositivo donde esté abierta) la toma y arranca.
  // Si la tarea es de otro aspecto, kpweb se cambia sola a ese aspecto (si ya entró antes en este dispositivo).
  async function lanzar(id, origen, aspecto) {
    const c = await iniciar(); if (!c) return null;
    try { await c.db.collection('aspectos').doc(aspecto || c.aspecto).collection('tareas').doc(String(id)).update({ iniciar: { ms: ahora(), origen: origen || 'universo' }, _mod: ahora() }); return { ok: true }; }
    catch (e) { return { ok: false, error: e.message }; }
  }

  // v3 · acceso directo para universos con lógica propia (Killer Pendiente 2): {db, aspecto, FV} · null sin sesión
  async function contexto() { return await iniciar(); }

  window.KPNube = { sesion, mu, gastar, bolsa, consumir, cinturon, huevo, escucharPulsos, escucharCambios, crearTarea, lanzar, lluvia, hayRastro, contexto };
})();
