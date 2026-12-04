// respaldo.js · copia local del huevo (.cegg) de Killer Pendiente
//
// Dos capas, sin tocar cómo guarda KP en Firebase (Firestore ya deja los cambios en cola sin señal y los sube solo):
//   1) Copia interna (IndexedDB): siempre, sin permisos ni gestos. Es la que se muestra si arrancas sin señal y sin caché.
//   2) Carpeta elegida por ti (PC: Chrome / Edge): HuevoCosmico_<aspecto>.cegg + una copia por día en «respaldos/».
//      El navegador pide un toque para reactivar la carpeta cada vez que se reabre la app: ese toque es la pastilla
//      «Reactivar respaldo». En celulares que no dejan elegir carpeta, «Guardar copia ahora» comparte o descarga el archivo.
(function () {
  'use strict';
  if (window.Respaldo) return;

  const PUEDE_CARPETA = typeof window.showDirectoryPicker === 'function';
  const DIAS_GUARDADOS = 14;
  const NO_AHORA = 'kp-resp-no';

  // ── IndexedDB mínima ────────────────────────────────────────────
  let _bd = null;
  function bd() {
    return _bd || (_bd = new Promise((ok, mal) => {
      const r = indexedDB.open('kp-respaldo', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('k');
      r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
    }));
  }
  async function leer(k) {
    try { const d = await bd(); return await new Promise((ok, mal) => { const r = d.transaction('k').objectStore('k').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); }
    catch (e) { return undefined; }
  }
  async function poner(k, v) {
    try { const d = await bd(); await new Promise((ok, mal) => { const t = d.transaction('k', 'readwrite'); t.objectStore('k').put(v, k); t.oncomplete = ok; t.onerror = () => mal(t.error); }); return true; }
    catch (e) { return false; }
  }

  // ── estado ──────────────────────────────────────────────────────
  // permiso: 'noapi' (este navegador no elige carpeta) · 'sin' (aún no eliges) · 'ok' · 'reactivar' (falta un toque)
  const E = { aspecto: null, carpeta: null, permiso: PUEDE_CARPETA ? 'sin' : 'noapi', ultima: 0, ultimaCarpeta: 0, pendiente: false, error: '' };
  let dar = () => null, avisar = () => { }, alCambiar = () => { }, sinPersistencia = () => false;
  let pildora = null;

  const dos = (n) => (n < 10 ? '0' : '') + n;
  const hora = (ms) => { const d = new Date(ms); return dos(d.getHours()) + ':' + dos(d.getMinutes()); };
  const dia = (d) => d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
  const seguro = (s) => String(s || 'aspecto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_-]+/g, '_');
  const nombreBase = () => 'HuevoCosmico_' + seguro(E.aspecto);

  async function revisarPermiso() {
    if (!E.carpeta) return;
    try { E.permiso = (await E.carpeta.queryPermission({ mode: 'readwrite' })) === 'granted' ? 'ok' : 'reactivar'; }
    catch (e) { E.permiso = 'reactivar'; }
  }

  async function escribir(dir, nombre, texto) {
    const fh = await dir.getFileHandle(nombre, { create: true });
    const w = await fh.createWritable(); await w.write(texto); await w.close();
  }

  // Escribe en la carpeta (archivo vivo + una copia por día; conserva las últimas DIAS_GUARDADOS). → true si guardó
  async function aCarpeta(texto) {
    if (!E.carpeta || E.permiso !== 'ok') return false;
    try {
      await escribir(E.carpeta, nombreBase() + '.cegg', texto);
      const sub = await E.carpeta.getDirectoryHandle('respaldos', { create: true });
      const hoy = nombreBase() + '_' + dia(new Date()) + '.cegg';
      await escribir(sub, hoy, texto);
      const propios = []; // solo los archivos con nuestro nombre
      for await (const [n] of sub.entries()) { if (n.indexOf(nombreBase() + '_') === 0 && /\.cegg$/.test(n)) propios.push(n); }
      propios.sort();
      for (const viejo of propios.slice(0, Math.max(0, propios.length - DIAS_GUARDADOS))) { try { await sub.removeEntry(viejo); } catch (e) { } }
      E.ultimaCarpeta = Date.now(); E.error = '';
      return true;
    } catch (e) {
      E.error = e.name || e.message;
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.name === 'InvalidStateError') E.permiso = 'reactivar';
      return false;
    }
  }

  // Punto de entrada de la app: cada vez que cambia el huevo
  async function guardar(h) {
    if (!h || !E.aspecto) return;
    const k = 'huevo:' + E.aspecto;
    // Si llega un huevo sin tareas (p. ej. arranque sin señal y sin caché), la copia buena se conserva aparte, no se pierde
    try {
      const antes = await leer(k);
      if (antes && antes.tareas && antes.tareas.length && !(h.tareas && h.tareas.length)) await poner(k + ':previo', antes);
    } catch (e) { }
    await poner(k, h); E.ultima = Date.now();
    await aCarpeta(JSON.stringify(h, null, 2));
    pintar(); alCambiar();
  }

  async function leerLocal(aspecto) {
    const k = 'huevo:' + (aspecto || E.aspecto);
    const h = await leer(k);
    if (h && h.tareas && h.tareas.length) return h;
    const previo = await leer(k + ':previo');
    return (previo && previo.tareas && previo.tareas.length) ? previo : (h || null);
  }

  // ── carpeta ─────────────────────────────────────────────────────
  async function elegirCarpeta() {
    if (!PUEDE_CARPETA) return false;
    try {
      const dir = await window.showDirectoryPicker({ id: 'kp-respaldo', mode: 'readwrite', startIn: 'documents' });
      E.carpeta = dir; E.permiso = 'ok'; await poner('carpeta', dir);
      try { localStorage.removeItem(NO_AHORA); } catch (e) { }
      const h = dar(); if (h) await guardar(h);
      avisar('Respaldo activo en «' + dir.name + '»');
      pintar(); alCambiar(); return true;
    } catch (e) { if (e.name !== 'AbortError') avisar('No se pudo abrir esa carpeta'); return false; }
  }

  async function reactivar() {
    if (!E.carpeta) return elegirCarpeta();
    try {
      const p = await E.carpeta.requestPermission({ mode: 'readwrite' });
      E.permiso = p === 'granted' ? 'ok' : 'reactivar';
      if (E.permiso === 'ok') { const h = dar(); if (h) await guardar(h); avisar('Respaldo reactivado'); }
    } catch (e) { E.permiso = 'reactivar'; }
    pintar(); alCambiar();
  }

  // Sin carpeta (celulares) o cuando quieras un archivo suelto: compartir o descargar
  async function exportar() {
    const h = dar(); if (!h) return;
    const nombre = nombreBase() + '.cegg';
    const archivo = new File([JSON.stringify(h, null, 2)], nombre, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [archivo] })) { await navigator.share({ files: [archivo], title: nombre }); return; } }
    catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function pendiente(v) { E.pendiente = !!v; pintar(); alCambiar(); }

  // ── pastilla y ajustes ──────────────────────────────────────────
  const noAhora = () => { try { return Date.now() - (+localStorage.getItem(NO_AHORA) || 0) < 7 * 864e5; } catch (e) { return false; } };

  function crearPildora() {
    if (pildora) return pildora;
    pildora = document.createElement('div'); pildora.id = 'resp-pildora'; pildora.className = 'oculto';
    pildora.innerHTML = '<button type="button" class="resp-b"></button><button type="button" class="resp-x" aria-label="Ahora no">×</button>';
    document.body.appendChild(pildora);
    pildora.querySelector('.resp-b').onclick = () => { if (E.permiso === 'reactivar') reactivar(); else elegirCarpeta(); };
    pildora.querySelector('.resp-x').onclick = () => { try { localStorage.setItem(NO_AHORA, String(Date.now())); } catch (e) { } pintar(); };
    return pildora;
  }

  function textoEstado() {
    const l = [];
    if (E.permiso === 'noapi') l.push('Este navegador no deja elegir carpeta: la copia se guarda sola dentro de la app (también sin señal). «Guardar copia ahora» la manda como archivo.');
    else if (E.permiso === 'sin') l.push('Aún no eliges carpeta. Mientras tanto la copia se guarda sola dentro de la app.');
    else if (E.permiso === 'ok') l.push('Carpeta «' + (E.carpeta && E.carpeta.name) + '»' + (E.ultimaCarpeta ? ' · última copia ' + hora(E.ultimaCarpeta) : '') + '. Se guarda sola con cada cambio.');
    else l.push('Carpeta «' + (E.carpeta && E.carpeta.name) + '» en pausa: el navegador pide un toque para reactivarla. La copia interna sigue guardándose.');
    if (E.pendiente) l.push(navigator.onLine ? 'Subiendo a la nube lo guardado sin señal…' : 'Hay cambios esperando señal: se suben solos al volver.');
    if (sinPersistencia()) l.push('Aviso: este navegador no guarda en cola sin señal; no cierres la app hasta recuperar conexión.');
    if (E.error && E.permiso !== 'ok') l.push('(' + E.error + ')');
    return l.join(' ');
  }

  function pintar() {
    const p = crearPildora(), b = p.querySelector('.resp-b'), x = p.querySelector('.resp-x');
    let txt = '';
    if (E.permiso === 'reactivar') txt = navigator.onLine ? '◈ Reactivar respaldo en carpeta' : '◈ Sin señal · reactiva el respaldo para guardar en tu carpeta';
    else if (E.permiso === 'sin' && PUEDE_CARPETA && !noAhora()) txt = '◈ Elegir carpeta de respaldo';
    p.classList.toggle('oculto', !txt); b.textContent = txt;
    x.classList.toggle('oculto', E.permiso === 'reactivar');
    const inf = document.getElementById('aj-resp-info'); if (inf) inf.textContent = textoEstado();
    const bc = document.getElementById('b-resp-carpeta');
    if (bc) { bc.classList.toggle('oculto', !PUEDE_CARPETA); bc.textContent = E.permiso === 'reactivar' ? 'Reactivar carpeta de respaldo' : (E.carpeta ? 'Cambiar carpeta de respaldo' : 'Elegir carpeta de respaldo'); }
  }

  // ── arranque ────────────────────────────────────────────────────
  async function iniciar(op) {
    E.aspecto = op.aspecto; dar = op.dar || dar; avisar = op.avisar || avisar; alCambiar = op.alCambiar || alCambiar;
    sinPersistencia = op.sinPersistencia || sinPersistencia;
    const bc = document.getElementById('b-resp-carpeta'); if (bc) bc.onclick = () => { if (E.permiso === 'reactivar') reactivar(); else elegirCarpeta(); };
    const bx = document.getElementById('b-resp-copia'); if (bx) bx.onclick = exportar;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
    if (PUEDE_CARPETA) {
      const dir = await leer('carpeta');
      if (dir && dir.kind === 'directory') { E.carpeta = dir; await revisarPermiso(); }
    }
    pintar(); alCambiar();
  }

  window.Respaldo = { iniciar, guardar, leerLocal, elegirCarpeta, reactivar, exportar, pendiente, pintar, estado: () => Object.assign({}, E, { puedeCarpeta: PUEDE_CARPETA }) };
})();
