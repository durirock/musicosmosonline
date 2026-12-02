// cosmos-registro.js — el registro compartido de lo que vive en Musicosmos.
//
// Lo usan el Constelador (constelador.html, donde se siembra y se ordena) y Musicosmos (index.html,
// donde se visita). Mismo origen = misma base local, y se avisan en vivo con un BroadcastChannel.
//
// Tres capas, de lo más cercano a lo más lejano:
//   1. Este navegador  · IndexedDB «musicosmos_cosmos» (objetos + audios) con almacenamiento persistente.
//   2. La bóveda       · una carpeta que eliges (mismo protocolo que Kairós, tiempo.html):
//        musicosmos-cosmos/audios/            el audio original de cada púlsar
//        musicosmos-cosmos/cosmos-indice.json nombres, mensajes, fechas, coordenadas, nebulosas, órbitas
//      Si el navegador pierde sus datos, al volver a elegir la carpeta todo se restaura solo.
//   3. La nube         · Firestore «musicosmos_cosmos/{id}» con la sesión de kpweb (kp-nube.js).
//      Solo viajan los datos (coordenadas, mensajes…), NO el audio: cada audio vive en el
//      dispositivo donde se sembró. Los demás ven el púlsar y saben en qué dispositivo está.
//
// Objeto:
//   { id, tipo:'pulsar'|'nebulosa', nombre, mensaje, creado (ISO), subido (ISO), pos:[x,y,z],
//     hue (0-360), nebulosa:id|null, orbita:{centro:id, radio, vel, fase}|null,
//     archivo:{nombre, tipo, tamano, ruta}|null, dispositivo:{id, nombre}, borrado:false, _mod }
(function () {
  'use strict';
  if (window.CosmosRegistro) return;

  const DBN = 'musicosmos_cosmos', CANAL = 'musicosmos-cosmos', COL = 'musicosmos_cosmos';
  const RAIZ = 'musicosmos-cosmos', IDX = RAIZ + '/cosmos-indice.json';
  const FS = !!window.showDirectoryPicker;

  // ── IndexedDB ────────────────────────────────────────────────────────────
  let dbP = null;
  function db() {
    if (!dbP) dbP = new Promise((ok, mal) => {
      const rq = indexedDB.open(DBN, 1);
      rq.onupgradeneeded = () => {
        const d = rq.result;
        if (!d.objectStoreNames.contains('objetos')) d.createObjectStore('objetos', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('audio')) d.createObjectStore('audio', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      };
      rq.onsuccess = () => ok(rq.result); rq.onerror = () => mal(rq.error);
    });
    return dbP;
  }
  async function tx(st, mode, fn) {
    const d = await db();
    return new Promise((ok, mal) => {
      const t = d.transaction(st, mode), r = fn(t.objectStore(st));
      t.oncomplete = () => ok(r && r.result); t.onerror = () => mal(t.error);
    });
  }
  const idbGetAll = (st) => tx(st, 'readonly', (s) => s.getAll()).then((r) => r || []);
  const idbGet = (st, k) => tx(st, 'readonly', (s) => s.get(k)).catch(() => null);
  const idbPut = (st, v, k) => tx(st, 'readwrite', (s) => (k === undefined ? s.put(v) : s.put(v, k)));
  const idbDel = (st, k) => tx(st, 'readwrite', (s) => s.delete(k));
  const idbKeys = (st) => tx(st, 'readonly', (s) => s.getAllKeys()).then((r) => r || []);

  // ── utilidades ───────────────────────────────────────────────────────────
  const limpio = (o) => JSON.parse(JSON.stringify(o));
  const nuevoId = (p) => (p || 'cz') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = (n) => String(n).padStart(2, '0');
  const sello = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  const seguro = (x) => String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\-.]+/g, '_').slice(0, 50) || 'audio';
  function extDe(nombre, tipo) {
    const m = /\.([a-z0-9]{2,5})$/i.exec(nombre || '');
    if (m) return m[1].toLowerCase();
    return ({ 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/flac': 'flac', 'audio/aac': 'aac' })[(tipo || '').split(';')[0]] || 'bin';
  }

  // ── este dispositivo ─────────────────────────────────────────────────────
  function dispositivo() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem('musicosmos_dispositivo') || 'null'); } catch (e) { }
    if (!d || !d.id) {
      const movil = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      d = { id: nuevoId('dv'), nombre: movil ? 'Celular' : 'PC' };
      try { localStorage.setItem('musicosmos_dispositivo', JSON.stringify(d)); } catch (e) { }
    }
    return d;
  }
  function nombrarDispositivo(nombre) {
    const d = dispositivo(); d.nombre = String(nombre || '').trim().slice(0, 40) || d.nombre;
    try { localStorage.setItem('musicosmos_dispositivo', JSON.stringify(d)); } catch (e) { }
    // los objetos sembrados aquí llevan el nombre nuevo
    listar().then((xs) => xs.filter((o) => o.dispositivo && o.dispositivo.id === d.id && o.dispositivo.nombre !== d.nombre)
      .forEach((o) => { o.dispositivo = { id: d.id, nombre: d.nombre }; guardar(o); }));
    return d;
  }

  // ── avisos (esta pestaña + las otras del mismo origen) ────────────────────
  const oyentes = new Set(), oyentesEstado = new Set();
  let bc = null; try { bc = new BroadcastChannel(CANAL); } catch (e) { }
  function avisar(ids, local) {
    oyentes.forEach((fn) => { try { fn({ ids }); } catch (e) { console.warn('[Cosmos]', e); } });
    if (!local && bc) try { bc.postMessage({ ids }); } catch (e) { }
  }
  if (bc) bc.onmessage = (e) => avisar((e.data && e.data.ids) || null, true);
  function alCambiar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }
  function alEstado(fn) { oyentesEstado.add(fn); fn(estado()); return () => oyentesEstado.delete(fn); }
  function pintarEstado() { const s = estado(); oyentesEstado.forEach((fn) => { try { fn(s); } catch (e) { } }); }

  // ── lectura ──────────────────────────────────────────────────────────────
  async function listar(conBorrados) {
    const xs = await idbGetAll('objetos');
    return conBorrados ? xs : xs.filter((o) => !o.borrado);
  }
  const obtener = (id) => idbGet('objetos', id);
  async function audio(id) { const r = await idbGet('audio', id); return r && r.blob ? r.blob : null; }
  async function conAudio() { return new Set((await idbKeys('audio')).map(String)); }

  // ── escritura ────────────────────────────────────────────────────────────
  // guardar(obj) sella _mod y lo propaga: navegador → otras pestañas → bóveda → nube
  async function guardar(obj, opt) {
    opt = opt || {};
    const o = limpio(obj);
    if (!opt.remoto) o._mod = Date.now();
    await idbPut('objetos', o);
    if (!opt.silencio) avisar([o.id]);
    B.alGuardar(o);
    if (!opt.remoto) N.subir(o);
    return o;
  }
  async function guardarVarios(objs) {
    const out = [];
    for (const o of objs) out.push(await guardar(o, { silencio: true }));
    avisar(out.map((o) => o.id));
    return out;
  }
  // sembrar un púlsar desde un archivo de audio
  async function sembrar(datos, archivo) {
    const d = dispositivo();
    const creado = datos.creado || (archivo && archivo.lastModified ? new Date(archivo.lastModified).toISOString() : new Date().toISOString());
    const o = {
      id: nuevoId('ps'), tipo: 'pulsar', nombre: datos.nombre || (archivo ? archivo.name.replace(/\.[^.]+$/, '') : 'Púlsar'),
      mensaje: datos.mensaje || '', creado, subido: new Date().toISOString(), pos: (datos.pos || [0, 0, 0]).map((v) => +(+v).toFixed(1)),
      hue: datos.hue != null ? datos.hue : Math.round(Math.random() * 360), nebulosa: datos.nebulosa || null, orbita: datos.orbita || null,
      archivo: archivo ? { nombre: archivo.name, tipo: archivo.type || 'audio/mpeg', tamano: archivo.size, ruta: null } : null,
      dispositivo: { id: d.id, nombre: d.nombre }, borrado: false
    };
    if (archivo) {
      o.archivo.ruta = `${RAIZ}/audios/${sello(new Date(creado))}-${seguro(o.nombre)}-${o.id.slice(-5)}.${extDe(archivo.name, archivo.type)}`;
      await idbPut('audio', { id: o.id, blob: archivo });
    }
    return guardar(o);
  }
  async function nuevaNebulosa(datos) {
    const d = dispositivo();
    return guardar({ id: nuevoId('nb'), tipo: 'nebulosa', nombre: datos.nombre || 'Nebulosa', mensaje: datos.mensaje || '',
      creado: new Date().toISOString(), subido: new Date().toISOString(), pos: (datos.pos || [0, 0, 0]).map((v) => +(+v).toFixed(1)),
      hue: datos.hue != null ? datos.hue : Math.round(Math.random() * 360), nebulosa: null, orbita: null, archivo: null,
      dispositivo: { id: d.id, nombre: d.nombre }, borrado: false });
  }
  // borrar deja una lápida (borrado:true) para que el borrado viaje a los demás dispositivos
  async function borrar(id) {
    const o = await obtener(id); if (!o) return;
    o.borrado = true;
    await idbDel('audio', id).catch(() => { });
    // quien estaba en esa nebulosa u orbitaba este púlsar queda libre
    const xs = await listar();
    for (const x of xs) {
      let c = false;
      if (x.nebulosa === id) { x.nebulosa = null; c = true; }
      if (x.orbita && x.orbita.centro === id) { x.orbita = null; c = true; }
      if (c) await guardar(x, { silencio: true });
    }
    await guardar(o);
  }
  async function guardarAudio(id, blob) { await idbPut('audio', { id, blob }); avisar([id]); const o = await obtener(id); if (o) B.alGuardar(o); }

  // ═════════════════════════════════════════════════════════════════════════
  //  BÓVEDA · carpeta de respaldo (mismo protocolo que Kairós)
  // ═════════════════════════════════════════════════════════════════════════
  const B = (() => {
    const V = { dir: null, perm: false, index: null, q: Promise.resolve(), t: 0, persist: false, faltan: 0, sinAudio: 0, hayAudio: false, listo: false };
    const cola = (fn) => (V.q = V.q.then(fn).catch((e) => console.warn('[Cosmos · bóveda]', e)));
    const kvSet = (k, v) => idbPut('kv', v, k).catch(() => { });
    const kvGet = (k) => idbGet('kv', k);
    async function permDe(h, pedir) {
      if (!h) return false;
      try { let p = await h.queryPermission({ mode: 'readwrite' }); if (p !== 'granted' && pedir) p = await h.requestPermission({ mode: 'readwrite' }); return p === 'granted'; } catch (e) { return false; }
    }
    async function subdir(ruta, crear) { let d = V.dir; for (const s of ruta.split('/').filter(Boolean)) d = await d.getDirectoryHandle(s, { create: crear }); return d; }
    async function escribir(ruta, datos) {
      const p = ruta.split('/'), n = p.pop();
      const fh = await (await subdir(p.join('/'), true)).getFileHandle(n, { create: true });
      const w = await fh.createWritable(); await w.write(datos); await w.close();
    }
    async function leer(ruta) { const p = ruta.split('/'), n = p.pop(); return (await (await subdir(p.join('/'), false)).getFileHandle(n)).getFile(); }
    async function existe(ruta) { try { await leer(ruta); return true; } catch (e) { return false; } }

    async function cargarIndice() {
      if (V.index) return V.index;
      let i = null; try { i = JSON.parse(await (await leer(IDX)).text()); } catch (e) { }
      if (!i || !i.objetos) i = { formato: 'musicosmos-cosmos', version: 1, objetos: {}, audios: {} };
      i.audios = i.audios || {};
      return (V.index = i);
    }
    function programarIndice() {
      clearTimeout(V.t);
      V.t = setTimeout(() => cola(async () => {
        if (!V.index || !V.perm) return;
        V.index.actualizado = new Date().toISOString();
        await escribir(IDX, JSON.stringify(V.index, null, 1));
      }), 1200);
    }
    async function respaldar(o) {
      V.index.objetos[o.id] = limpio(o);
      if (o.borrado) return;
      if (o.archivo && o.archivo.ruta && !V.index.audios[o.id]) {
        const r = await idbGet('audio', o.id);
        if (r && r.blob) { await escribir(o.archivo.ruta, r.blob); V.index.audios[o.id] = o.archivo.ruta; }
      }
    }
    function alGuardar(o) {
      if (o && o.archivo && !o.borrado) { V.hayAudio = true; if (!V.dir) pintarEstado(); }
      if (V.perm) cola(async () => { await cargarIndice(); await respaldar(o); programarIndice(); });
    }

    // sincronía completa: navegador ⇄ carpeta
    async function sincronizar() {
      if (!V.perm) return;
      await cargarIndice();
      const locales = await listar(true), porId = new Map(locales.map((o) => [o.id, o]));
      let restaurados = 0, audios = 0;
      // 1. lo que está en la carpeta y no en el navegador (o es más nuevo allá) → al navegador
      for (const id of Object.keys(V.index.objetos)) {
        const r = V.index.objetos[id], l = porId.get(id);
        if (!l || (r._mod || 0) > (l._mod || 0)) { await idbPut('objetos', r); porId.set(id, r); restaurados++; N.subir(r); }
      }
      // 2. lo del navegador → a la carpeta
      for (const o of porId.values()) {
        const r = V.index.objetos[o.id];
        if (!r || (o._mod || 0) > (r._mod || 0) || (o.archivo && !V.index.audios[o.id])) await respaldar(o);
      }
      // 3. audios que faltan en este navegador pero están en la carpeta (de aquí, o traídos de otro dispositivo)
      const tengo = await conAudio();
      for (const o of porId.values()) {
        if (o.borrado || !o.archivo || !o.archivo.ruta || tengo.has(o.id)) continue;
        try {
          const f = await leer(o.archivo.ruta);
          await idbPut('audio', { id: o.id, blob: new Blob([f], { type: o.archivo.tipo || f.type }) });
          V.index.audios[o.id] = o.archivo.ruta; audios++;
        } catch (e) { }
      }
      programarIndice();
      if (restaurados || audios) avisar(null);
      return { restaurados, audios };
    }
    async function contarFaltas() {
      const xs = await listar(), tengo = await conAudio();
      V.sinAudio = xs.filter((o) => o.archivo && !tengo.has(o.id)).length;
      V.hayAudio = V.hayAudio || xs.some((o) => o.archivo);
    }
    async function elegir() {
      if (!FS) { V.aviso = 'Este navegador no permite elegir carpeta (usa Chrome o Edge en el PC). Aquí el guardado queda protegido en el navegador.'; pintarEstado(); return false; }
      let d; try { d = await showDirectoryPicker({ id: 'musicosmos', mode: 'readwrite', startIn: 'documents' }); }
      catch (e) { if (e.name !== 'AbortError') { V.aviso = 'No se pudo usar esa carpeta: ' + e.message; pintarEstado(); } return false; }
      V.dir = d; V.perm = true; V.index = null; kvSet('vault', d);
      await conectada();
      return true;
    }
    async function reconectar() {
      if (!V.dir) return elegir();
      V.perm = await permDe(V.dir, true);
      if (V.perm) { V.index = null; await conectada(); }
      pintarEstado();
      return V.perm;
    }
    async function conectada() {
      const r = await cola(sincronizar);
      await contarFaltas();
      V.aviso = r && (r.restaurados || r.audios) ? `Restaurado desde «${V.dir.name}»: ${r.restaurados} objeto(s), ${r.audios} audio(s).` : `Carpeta «${V.dir.name}»: aquí se respalda tu cosmos.`;
      pintarEstado();
    }
    async function iniciar(opt) {
      try { if (navigator.storage && navigator.storage.persist) V.persist = await navigator.storage.persist(); } catch (e) { }
      V.dir = FS ? ((await kvGet('vault')) || null) : null;
      // Musicosmos ya tenía «Carpeta de Musicosmos» (jams y mapa): si no hay bóveda, se usa esa misma
      if (FS && !V.dir && opt && opt.adoptar) { try { V.dir = (await opt.adoptar()) || null; if (V.dir) kvSet('vault', V.dir); } catch (e) { } }
      if (V.dir) {
        V.perm = await permDe(V.dir, false);
        if (V.perm) await conectada();
        else {
          // primer gesto tras recargar: Chrome pide el permiso de la carpeta (ofrece «Permitir en cada visita»)
          const una = (e) => { if (e && e.target && e.target.closest && e.target.closest('[data-cosmos-boveda]')) return; removeEventListener('pointerdown', una, true); reconectar(); };
          addEventListener('pointerdown', una, true);
        }
      }
      await contarFaltas();
      V.listo = true; pintarEstado();
    }
    return { V, alGuardar, elegir, reconectar, iniciar, contarFaltas, sincronizar: () => cola(sincronizar).then(async (r) => { await contarFaltas(); pintarEstado(); return r; }) };
  })();

  // ═════════════════════════════════════════════════════════════════════════
  //  NUBE · Firestore con la sesión de kpweb
  // ═════════════════════════════════════════════════════════════════════════
  const N = (() => {
    const S = { c: null, estado: 'apagada', pend: new Map(), off: null };
    async function subir(o) {
      if (!S.c) { S.pend.set(o.id, o); return; }
      try { await S.c.db.collection(COL).doc(o.id).set(limpio(o)); }
      catch (e) { console.warn('[Cosmos · nube]', e.message); S.estado = 'error'; S.error = e.message; pintarEstado(); }
    }
    async function iniciar() {
      if (!window.KPNube) { S.estado = 'sin-sesion'; pintarEstado(); return; }
      S.estado = 'conectando'; pintarEstado();
      const c = await KPNube.contexto().catch(() => null);
      if (!c) { S.estado = 'sin-sesion'; pintarEstado(); return; }
      S.c = c; S.aspecto = c.aspecto;
      let primera = true;
      S.off = c.db.collection(COL).onSnapshot(async (snap) => {
        const cambios = [];
        const locales = new Map((await listar(true)).map((o) => [o.id, o]));
        for (const doc of snap.docs) {
          const r = doc.data(); r.id = doc.id;
          const l = locales.get(doc.id);
          if (!l || (r._mod || 0) > (l._mod || 0)) { await guardar(r, { remoto: true, silencio: true }); cambios.push(r.id); }
          locales.delete(doc.id);
        }
        if (primera) {   // lo que solo existe aquí (sembrado sin conexión) sube ahora
          primera = false;
          for (const o of locales.values()) await subir(o);
          for (const o of snap.docs.map((d) => d.data())) { const l = await obtener(o.id); if (l && (l._mod || 0) > (o._mod || 0)) await subir(l); }
        }
        if (cambios.length) { avisar(cambios); B.contarFaltas().then(pintarEstado); }
        S.estado = 'en-linea'; pintarEstado();
      }, (e) => { S.estado = 'error'; S.error = e.message; console.warn('[Cosmos · nube]', e.message); pintarEstado(); });
      for (const o of S.pend.values()) subir(o);
      S.pend.clear();
    }
    return { S, subir, iniciar };
  })();

  // ── estado para los botones ──────────────────────────────────────────────
  function estado() {
    const V = B.V;
    return {
      fs: FS, carpeta: V.dir ? V.dir.name : null, permiso: V.perm, persistente: V.persist, sinAudio: V.sinAudio, hayAudio: V.hayAudio,
      listo: V.listo, aviso: V.aviso || '', nube: N.S.estado, aspecto: N.S.aspecto || null, errorNube: N.S.error || '', dispositivo: dispositivo()
    };
  }
  // Pinta un botón al estilo Kairós: «◈ elegir carpeta de respaldo» / «◈ reconectar» / «◈ respaldo en …»
  function botonBoveda(el) {
    el.setAttribute('data-cosmos-boveda', '1');
    return alEstado((s) => {
      let txt = '', fn = null;
      if (!s.fs) txt = s.persistente ? '◈ guardado protegido en este navegador' : '◈ guardado en este navegador';
      else if (!s.carpeta) { txt = '◈ elegir carpeta de respaldo'; fn = B.elegir; }
      else if (!s.permiso) { txt = `◈ reconectar «${s.carpeta}»`; fn = B.reconectar; }
      else { txt = `◈ respaldo en «${s.carpeta}»`; fn = B.sincronizar; }
      el.textContent = txt; el.title = s.fs ? (s.carpeta && s.permiso ? 'Clic: volver a sincronizar con la carpeta' : 'Elige una carpeta: allí se guardan los audios y el índice del cosmos') : 'En este navegador no se puede elegir carpeta';
      el.onclick = fn ? ((e) => { e.stopPropagation(); fn(); }) : null;
      el.classList.toggle('ok', !!(s.carpeta && s.permiso) || (!s.fs && s.persistente));
      el.classList.toggle('pide', !!s.fs && (!s.carpeta || !s.permiso) && s.hayAudio);
    });
  }

  let arrancado = null;
  function iniciar(opt) {
    if (!arrancado) arrancado = (async () => { await db(); await B.iniciar(opt); N.iniciar(); })();
    return arrancado;
  }

  window.CosmosRegistro = {
    iniciar, listar, obtener, audio, conAudio, guardar, guardarVarios, sembrar, nuevaNebulosa, borrar, guardarAudio,
    alCambiar, alEstado, estado, botonBoveda, dispositivo, nombrarDispositivo,
    boveda: { elegir: B.elegir, reconectar: B.reconectar, sincronizar: B.sincronizar }, nube: N.S
  };
})();
