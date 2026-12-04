// kp2-nube.js — Killer Pendiente 2 conectado directo a la nube (Firebase), sin KP del PC.
//
// Imita la API HTTP de KP del PC (/api/pendientes, /api/combate, /api/eventos…) sobre Firestore,
// usando la sesión de KP web de este navegador (kp-nube.js). Así el juego funciona igual en el
// celular o en cualquier equipo donde hayas entrado a KP web.
//   · Los pendientes, el Mu, el equipo, la Mega Task y el lobo vienen de Firestore.
//   · Iniciar una quest enciende el timer en KP web (donde esté abierta); al completarla allí,
//     el pulso TASK_COMPLETE libera al pendiente en el juego.
//   · Los PS viven en este dispositivo (en la nube no hay vida todavía).
(function () {
  'use strict';
  if (window.KP2Nube) return;
  const PALETA = ['#FF00FF', '#00FFFF', '#FFFF00', '#FF3366', '#33FF99', '#FF9900', '#9D4DFF'];
  // mismo catálogo que la Botica de KP web (ids, nombres y efectos iguales)
  const CATALOGO = [
    { id: 'frutilla', mundo: 'pikitipu', emoji: '🍓', nombre: 'Frutilla del bosque', precio: 2, efectos: { e: 8, h: 4 } },
    { id: 'portal_propio', mundo: 'musicosmos', emoji: '🌀', nombre: 'Portal propio', precio: 2, efectos: {} },
    { id: 'semilla_estelar', mundo: 'mundointerior', emoji: '🌱', nombre: 'Semilla estelar', precio: 3, efectos: {} },
    { id: 'miel_ulmo', mundo: 'pikitipu', emoji: '🍯', nombre: 'Miel de ulmo', precio: 4, efectos: { e: 12, l: 6 } },
    { id: 'ovillo', mundo: 'pikitipu', emoji: '🧶', nombre: 'Ovillo para jugar', precio: 5, efectos: { h: 14, b: 6 } },
    { id: 'kairos', mundo: 'mundointerior', emoji: '⏳', nombre: 'Kairós', precio: 5, efectos: {} },
    { id: 'changle', mundo: 'pikitipu', emoji: '🍄', nombre: 'Changle encantado', precio: 6, efectos: { e: 6, h: 10, b: 4 } },
    { id: 'copihues', mundo: 'pikitipu', emoji: '💐', nombre: 'Ramo de copihues', precio: 8, efectos: { l: 14, b: 10 } },
    { id: 'brasa', mundo: 'pikitipu', emoji: '🔥', nombre: 'Brasa de dragón', precio: 10, efectos: { d: 20, e: 6 } },
  ];
  const PERDIDA_HUIR = { A: 20, B: 15, C: 10 };
  const N = { listo: null, ctx: null, asp: null, tareas: [], aspDoc: {}, mega: {}, lobo: { petalos: [] },
    eventos: [], seq: 0, combate: null, cinturon: null };
  const ahora = () => Date.now();
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : ahora().toString(16) + Math.random().toString(16).slice(2)).replace(/-/g, '');
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };

  function diasDesde(f) {
    const m = /^(\d{1,2})-(\d{1,2})-(\d{4})/.exec(f || '');
    if (!m) return 0;
    return Math.max(0, Math.floor((ahora() - new Date(+m[3], +m[2] - 1, +m[1]).getTime()) / 864e5));
  }

  // ── PS de este dispositivo (se recuperan 1 cada 3 minutos) ──
  function ps() {
    const v = leer('kp2-ps-' + N.asp, { ps: 100, max: 100, t: ahora() });
    const reg = Math.floor((ahora() - (v.t || ahora())) / 180000);
    if (reg > 0) { v.ps = Math.min(v.max, v.ps + reg); v.t = (v.t || ahora()) + reg * 180000; guardar('kp2-ps-' + N.asp, v); }
    return { ps: v.ps, max: v.max };
  }
  function cambiarPs(d) {
    const v = leer('kp2-ps-' + N.asp, { ps: 100, max: 100, t: ahora() });
    v.ps = Math.max(0, Math.min(v.max, v.ps + d)); v.t = v.t || ahora();
    guardar('kp2-ps-' + N.asp, v);
    return { ps: v.ps, max: v.max };
  }

  function iniciar() {
    if (N.listo) return N.listo;
    N.listo = (async () => {
      if (!window.KPNube || !KPNube.contexto) return null;
      const c = await KPNube.contexto();
      if (!c) return null;
      N.ctx = c; N.asp = c.aspecto;
      const ref = c.db.collection('aspectos').doc(c.aspecto);
      ref.onSnapshot((d) => { N.aspDoc = d.data() || {}; }, () => { });
      ref.collection('tareas').onSnapshot((s) => {
        N.tareas = s.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((t) => !t._borrada);
      }, () => { });
      c.db.collection('mega').doc('estado').onSnapshot((d) => { N.mega = d.data() || {}; }, () => { });
      c.db.collection('mega').doc('lobo').onSnapshot((d) => { N.lobo = d.data() || { petalos: [] }; }, () => { });
      KPNube.escucharPulsos((m) => {
        if (!m || m.user !== N.asp) return;
        if (m.type === 'TASK_COMPLETE') {
          if (N.combate && N.combate.task_id === m.task_id) { N.combate = null; ocultarAviso(); }
          N.eventos.push(Object.assign({}, m, { seq: ++N.seq }));
          if (N.eventos.length > 60) N.eventos.splice(0, N.eventos.length - 60);
        }
      });
      // primera lectura antes de responder (así el juego arranca con los pendientes)
      try {
        const s = await ref.collection('tareas').get();
        N.tareas = s.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((t) => !t._borrada);
        N.aspDoc = (await ref.get()).data() || {};
      } catch (e) { }
      return { aspecto: c.aspecto };
    })().catch((e) => { console.warn('[KP2Nube]', e && e.message); return null; });
    return N.listo;
  }

  function pendientesDe(lista) {
    return lista.filter((t) => t && t.name && !t.completed && !t.is_reward && ['A', 'B', 'C'].includes(t.priority))
      .map((t) => ({ id: t.id, name: t.name, priority: t.priority, time: parseInt(t.time, 10) || 25,
        xp: parseInt(t.xp, 10) || 0, dias: diasDesde(t.date_added), semanal: !!t.weekly_goal }));
  }

  // La presa del día: la tarea más temida (más días y aplazamientos; la A pesa). Una por día.
  function presa() {
    const hoy = new Date().toISOString().slice(0, 10), k = 'kp2-presa-' + N.asp;
    const g = leer(k, null);
    if (g && g.dia === hoy) return g.id;
    let mejor = null, p = -1;
    N.tareas.forEach((t) => {
      if (!t.name || t.completed || t.is_reward || t.mega || !['A', 'B', 'C'].includes(t.priority)) return;
      const v = diasDesde(t.date_added) + 10 * (parseInt(t.delays, 10) || 0) + (t.priority === 'A' ? 5 : 0);
      if (v > p) { p = v; mejor = t.id; }
    });
    guardar(k, { dia: hoy, id: mejor });
    return mejor;
  }

  async function sumarMu(n, motivo) {
    const c = N.ctx, ref = c.db.collection('aspectos').doc(c.aspecto);
    return c.db.runTransaction(async (tx) => {
      const d = await tx.get(ref); const mu = ((d.exists && d.data().mu) || 0) + n;
      tx.set(ref, { mu, _mod: ahora() }, { merge: true });
      tx.set(ref.collection('movimientos').doc(), { tipo: 'premio_juego', mu: n, motivo: String(motivo || '').slice(0, 80),
        mundo: 'guardianes2', fecha: new Date().toISOString(), _mod: ahora() });
      return mu;
    });
  }

  // ── aviso en pantalla cuando la quest se abre en KP web ──
  let aviso = null;
  function mostrarAviso(nombre) {
    ocultarAviso();
    aviso = document.createElement('div');
    aviso.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:20;max-width:92vw;' +
      'background:rgba(12,12,18,.92);color:#f2f2f6;border:1px solid #f5c842;border-radius:10px;padding:8px 12px;' +
      'font:14px system-ui,sans-serif;display:flex;gap:10px;align-items:center';
    const t = document.createElement('span');
    t.textContent = 'Quest iniciada: «' + nombre + '». El timer corre en KP web.';
    const a = document.createElement('a');
    a.href = '../kpweb/'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Abrir KP web';
    a.style.cssText = 'color:#0d0d12;background:#f5c842;border-radius:6px;padding:4px 8px;text-decoration:none;white-space:nowrap';
    const x = document.createElement('button');
    x.textContent = '×'; x.style.cssText = 'background:none;border:0;color:#aaa;font-size:18px;cursor:pointer';
    x.onclick = ocultarAviso;
    aviso.append(t, a, x);
    document.body.appendChild(aviso);
    setTimeout(ocultarAviso, 15000);
  }
  function ocultarAviso() { if (aviso) { aviso.remove(); aviso = null; } }

  // ── la API de KP del PC, sobre la nube ──
  async function pedir(ruta) {
    const [camino, q] = ruta.split('?');
    const params = new URLSearchParams(q || '');
    if (camino === '/api/pendientes') {
      let timer = null;
      if (N.combate) {
        const pasado = Math.floor((ahora() - N.combate.inicio) / 1000);
        timer = { task_id: N.combate.task_id, restante: Math.max(0, N.combate.total - pasado), total: N.combate.total };
      }
      return { aspecto: N.asp, tareas: pendientesDe(N.tareas), ps: ps(), mu: N.aspDoc.mu || 0,
        color: N.aspDoc.color || null, nivel: null, ninja: false, dios: false, en_combate: !!N.combate,
        timer, equipo: N.aspDoc.equipo || {}, presa: presa(), nube: true };
    }
    if (camino === '/api/eventos') {
      const desde = parseInt(params.get('desde') || '0', 10);
      return { ultimo: N.seq, eventos: N.eventos.filter((e) => e.seq > desde) };
    }
    if (camino === '/api/mega') {
      const m = N.mega.activa;
      const vencidas = (N.mega.historial || []).map((h, i) => ({ id: h.id || ('m' + i), nombre: h.name || '', color: PALETA[i % PALETA.length] }));
      const base = { activa: !!m, vencidas, lobo: N.lobo.petalos || [] };
      if (!m) return base;
      const fase = (m.fases || []).find((f) => !f.hecha);
      return Object.assign(base, { id: m.id, nombre: m.name, pv: m.xp || 0, hp: m.hp == null ? 100 : m.hp,
        hp_max: m.hp_max || 100, fase_actual: fase ? fase.nombre : null });
    }
    if (camino === '/api/aspectos') {
      N.cinturon = await KPNube.cinturon();
      return { usuarios: N.cinturon ? N.cinturon.aspectos.map((a) => a.nombre) : [N.asp], actual: N.asp };
    }
    if (camino === '/api/pendientes_de') {
      if (!N.cinturon) N.cinturon = await KPNube.cinturon();
      const u = params.get('usuario');
      const a = N.cinturon && N.cinturon.aspectos.find((x) => x.nombre === u);
      return { usuario: u, tareas: a ? a.pendientes : [] };
    }
    return {};
  }

  async function enviar(ruta, cuerpo) {
    const c = N.ctx;
    if (ruta === '/api/combate') {
      const t = N.tareas.find((x) => x.id === cuerpo.task_id);
      if (!t) return { ok: false, error: 'No se encontró ese pendiente' };
      const r = await KPNube.lanzar(t.id, 'guardianes2', N.asp);
      if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'No se pudo iniciar en KP web' };
      N.combate = { task_id: t.id, inicio: ahora(), total: (parseInt(t.time, 10) || 25) * 60 };
      mostrarAviso(t.name);
      return { ok: true, ps: ps() };
    }
    if (ruta === '/api/huir') {
      const t = N.tareas.find((x) => x.id === cuerpo.task_id) || {};
      const perdida = PERDIDA_HUIR[t.priority] || 10;
      if (N.combate && N.combate.task_id === cuerpo.task_id) { N.combate = null; ocultarAviso(); }
      return { ok: true, ps: cambiarPs(-perdida), perdida };
    }
    if (ruta === '/api/herida') return { ok: true, ps: cambiarPs(-Math.abs(parseInt(cuerpo.cantidad, 10) || 0)) };
    if (ruta === '/api/recoger') {
      const tipo = cuerpo.tipo;
      if (tipo === 'corazon') return { ok: true, ps: cambiarPs(10) };
      if (tipo === 'moneda') return { ok: true, mu: await sumarMu(1, 'moneda del bosque'), ps: ps() };
      if (tipo === 'dungeon_limpio') {
        const ult = leer('kp2-dungeon-' + N.asp, 0);
        if (ahora() - ult < 120000) return { ok: false, error: 'Ese premio ya se entregó' };
        guardar('kp2-dungeon-' + N.asp, ahora());
        const mu = await sumarMu(10, 'caverna limpia');
        return { ok: true, mu, ps: cambiarPs(20) };
      }
      return { ok: false };
    }
    if (ruta === '/api/equipo') {
      const item = String(cuerpo.item || '');
      if (!['escudo', 'arco'].includes(item)) return { ok: false };
      await c.db.collection('aspectos').doc(c.aspecto).set({ equipo: { [item]: true }, _mod: ahora() }, { merge: true });
      return { ok: true };
    }
    if (ruta === '/api/lobo_petalo') {
      const petalos = (N.lobo.petalos || []).slice();
      if (petalos.some((p) => p.id === cuerpo.id)) return { ok: true, petalos };
      petalos.push({ id: String(cuerpo.id), nombre: String(cuerpo.nombre || ''), color: String(cuerpo.color || '#ffffff'),
        fecha: new Date().toISOString(), aspecto: N.asp });
      await c.db.collection('mega').doc('lobo').set({ petalos, _mod: ahora() }, { merge: true });
      N.lobo = { petalos };
      return { ok: true, petalos };
    }
    if (ruta === '/api/lobo_regalo') {
      const n = (N.lobo.petalos || []).length;
      if (!n) return { ok: false, error: 'Todavía no hay lobo' };
      const tope = Math.min(CATALOGO.length, 4 + n);
      let elegidos;
      if (cuerpo.motivo === 'mega') {
        if (leer('kp2-lobo-megas-' + N.asp, 0) >= n) return { ok: false, error: 'Ese regalo ya llegó' };
        guardar('kp2-lobo-megas-' + N.asp, n);
        elegidos = CATALOGO.slice(Math.max(0, tope - 4), tope);
      } else {
        if (ahora() - leer('kp2-lobo-azar-' + N.asp, 0) < 120000) return { ok: false, error: 'El lobo anda lejos' };
        guardar('kp2-lobo-azar-' + N.asp, ahora());
        elegidos = CATALOGO.slice(0, tope);
      }
      const pesos = elegidos.map((_, i) => 1 / (1 + i * 0.35));
      let r = Math.random() * pesos.reduce((a, b) => a + b, 0), item = elegidos[0];
      for (let i = 0; i < elegidos.length; i++) { r -= pesos[i]; if (r <= 0) { item = elegidos[i]; break; } }
      const ref = c.db.collection('aspectos').doc(c.aspecto);
      await ref.collection('inventario').doc(item.id).set({ cantidad: c.FV.increment(1), nombre: item.nombre,
        emoji: item.emoji, mundo: item.mundo, efectos: item.efectos, _mod: ahora() }, { merge: true });
      ref.collection('movimientos').add({ tipo: 'regalo_lobo', item: item.id, nombre: item.nombre, emoji: item.emoji,
        mundo: item.mundo, fecha: new Date().toISOString(), _mod: ahora() }).catch(() => { });
      return { ok: true, item: { id: item.id, nombre: item.nombre }, petalos: n };
    }
    if (ruta === '/api/pulso') {
      const m = Object.assign({}, cuerpo, { user: N.asp, origen: 'guardianes2', event_id: uuid(),
        timestamp: new Date().toISOString(), _mod: ahora() });
      delete m.juego;
      await c.db.collection('pulsos').add(m);
      return { ok: true };
    }
    if (ruta === '/api/nueva_tarea') {
      // «+ Nueva tarea» desde la lista «Cazar voluntad»: la misma escritura que hace KP web
      const r = await KPNube.crearTarea({ name: String(cuerpo.nombre || ''), priority: cuerpo.prioridad,
        time: cuerpo.minutos, xp: cuerpo.pv, origen: 'guardianes2' });
      if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'Sin sesión en KP web' };
      if (r.tarea) N.tareas = N.tareas.filter((t) => t.id !== r.id).concat([Object.assign({}, r.tarea)]);
      return { ok: true, id: r.id };
    }
    if (ruta === '/api/cambiar_aspecto') return { ok: false, error: 'En la nube, cambia de aspecto en KP web' };
    return { ok: false, error: 'No disponible en la nube' };
  }

  // Interfaz para Godot: todo responde por callback con un texto JSON.
  const responder = (cb, v) => { try { cb(JSON.stringify(v == null ? null : v)); } catch (e) { } };
  window.KP2Nube = {
    sesion(cb) { iniciar().then((s) => responder(cb, s)); },
    pedir(ruta, cb) { iniciar().then((s) => (s ? pedir(ruta) : {})).then((v) => responder(cb, v)).catch(() => responder(cb, {})); },
    enviar(ruta, cuerpoJson, cb) {
      let cuerpo = {}; try { cuerpo = JSON.parse(cuerpoJson || '{}'); } catch (e) { }
      iniciar().then((s) => (s ? enviar(ruta, cuerpo) : { ok: false, error: 'Sin sesión en KP web' }))
        .then((v) => responder(cb, v)).catch((e) => responder(cb, { ok: false, error: String(e && e.message || e) }));
    },
  };
})();
