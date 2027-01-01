/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
/* ══════════════════════════════════════════════════════════════════════════
   kairos-voz.js · lo que comparten los Kairós (tiempo.html, kairos2.html, labs/)
   ──────────────────────────────────────────────────────────────────────────
   1 · COLOR: la duración de una voz decide su color (BANDAS).
   2 · TATUAJE: al escucharte y reconocerte, un toque deja grabado en esa voz
         { id, seg, t, pasado }   segundo exacto · fecha del toque · ms desde que se grabó
       Vive dentro del mensaje (kairos_db → messages.tatuajes), así la Bóveda lo respalda.
   3 · NUBE: con sesión de KP (kpweb, cuenta de Google) el tatuaje sube a
       kairos_recuerdos/{id}. Sube la ficha (título, fechas, tatuajes), nunca el audio.
       Sin sesión o sin señal queda en el dispositivo y sube en la próxima visita.
   4 · PATITO: grabar una voz y guardarla en kairos_db desde cualquier universo del mismo sitio.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.KairosVoz) return;
  const BASE = (function () {
    const s = document.currentScript && document.currentScript.src;
    try { return s ? new URL('.', s).href : new URL('./', location.href).href; } catch (e) { return './'; }
  })();

  /* ── 1 · color por duración (segundos, el límite superior va incluido) ── */
  const BANDAS = [
    { id: 's30', hasta: 30, hex: '#a5ecff', n: '30 s', largo: 'hasta 30 s' },
    { id: 'm1', hasta: 60, hex: '#41b4ff', n: '1 min', largo: '30 s a 1 min' },
    { id: 'm3', hasta: 180, hex: '#ff6a60', n: '3 min', largo: '1 a 3 min' },
    { id: 'm5', hasta: 300, hex: '#4fe07a', n: '5 min', largo: '3 a 5 min' },
    { id: 'm10', hasta: 600, hex: '#ffe14a', n: '10 min', largo: '5 a 10 min' },
    { id: 'mas', hasta: Infinity, hex: '#a884ff', n: '+10', largo: 'más de 10 min' }];
  const bandaDe = (seg) => (seg == null || !isFinite(seg) ? null : BANDAS.find((b) => seg <= b.hasta));
  const reloj = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* cuánto viajó la voz: las dos unidades mayores */
  function viaje(ms) {
    let s = Math.max(0, Math.floor(ms / 1000)); const out = [];
    for (const [n, uno, varios] of [[31557600, 'año', 'años'], [2629800, 'mes', 'meses'], [86400, 'día', 'días'], [3600, 'hora', 'horas'], [60, 'minuto', 'minutos'], [1, 'segundo', 'segundos']]) {
      const k = Math.floor(s / n); s -= k * n;
      if (k) out.push(k + ' ' + (k > 1 ? varios : uno)); else if (out.length) break;
      if (out.length === 2) break;
    }
    return out.join(' y ') || 'un instante';
  }

  /* duración real: las grabaciones del navegador no la traen escrita, así que se busca el final */
  function medir(blob) {
    return new Promise((ok) => {
      const a = document.createElement('audio'), u = URL.createObjectURL(blob); let listo = false;
      const fin = (d) => { if (listo) return; listo = true; clearTimeout(t); a.removeAttribute('src'); a.load(); URL.revokeObjectURL(u); ok(d && isFinite(d) ? Math.round(d) : null); };
      const t = setTimeout(() => fin(null), 15000);
      a.preload = 'metadata'; a.muted = true;
      a.onloadedmetadata = () => { if (isFinite(a.duration)) return fin(a.duration); a.ondurationchange = () => { if (isFinite(a.duration)) fin(a.duration); }; a.currentTime = 1e7; };
      a.onerror = () => fin(null); a.src = u;
    });
  }

  /* ── la misma base de tiempo.html ── */
  let bdP = null;
  function bd() {
    if (bdP) return bdP;
    const abrir = (v) => new Promise((ok, mal) => {
      const r = v ? indexedDB.open('kairos_db', v) : indexedDB.open('kairos_db');
      r.onupgradeneeded = () => ['messages', 'audio', 'media'].forEach((s) => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); });
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); bdP = null; }; ok(r.result); };
      r.onerror = () => mal(r.error);
    });
    bdP = abrir(2).catch((e) => { if (e && e.name === 'VersionError') return abrir(); throw e; });
    bdP.catch(() => { bdP = null; });
    return bdP;
  }
  const leer = async (st, id) => { const d = await bd(); return new Promise((ok, mal) => { const s = d.transaction(st).objectStore(st), r = id == null ? s.getAll() : s.get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => mal(r.error); }); };
  /* leer y escribir en una sola transacción: nadie pisa a nadie */
  async function parche(id, fn) {
    const d = await bd(); let rec = null;
    await new Promise((ok, mal) => {
      const t = d.transaction('messages', 'readwrite'), s = t.objectStore('messages'), r = s.get(id);
      r.onsuccess = () => { if (r.result && fn(r.result) !== false) { rec = r.result; s.put(rec); } };
      t.oncomplete = ok; t.onerror = t.onabort = () => mal(t.error);
    });
    if (rec && API.alCambiar) API.alCambiar('messages', rec);
    return rec;
  }

  /* ── 2 · tatuar ── */
  const azar = () => Math.random().toString(36).slice(2, 8);
  let ultimo = { id: null, t: 0 };
  async function tatuar(id, seg) {
    const t = Date.now();
    if (ultimo.id === id && t - ultimo.t < 1200) return null;      // el doble toque no deja dos marcas
    ultimo = { id, t };
    let tat = null;
    const msg = await parche(id, (m) => {
      tat = { id: t.toString(36) + azar(), seg: Math.max(0, Math.round((seg || 0) * 10) / 10), t, pasado: Math.max(0, t - (m.createdAt || t)) };
      (m.tatuajes = m.tatuajes || []).push(tat);
    });
    if (!msg) return null;
    subir(msg);
    return { msg, tat };
  }
  const frase = (tat) => `✦ ${reloj(tat.seg)} · tu voz viajó ${viaje(tat.pasado)}`;
  const marcas = (msg, dur) => { const d = dur || msg.dur; return d ? (msg.tatuajes || []).map((x) => `<b style="left:${Math.min(100, x.seg / d * 100).toFixed(2)}%"></b>`).join('') : ''; };

  /* ── 3 · nube ── */
  const OK = 'kairos-tatuajes-nube', VISTO = 'kairos-tatuajes-visto';
  const json = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
  const anotar = (k, id, v) => { try { const o = json(k); o[id] = v; localStorage.setItem(k, JSON.stringify(o)); } catch (e) { } };
  let ctxP = null, estado = 'local';
  const poner = (e) => { if (estado !== e) { estado = e; if (API.alEstado) API.alEstado(e); } };
  function contexto() {
    if (!ctxP) ctxP = (async () => {
      try {
        if (!window.KPNube) await new Promise((ok) => { const s = document.createElement('script'); s.src = BASE + 'kp-nube.js'; s.onload = s.onerror = ok; document.head.appendChild(s); });
        return window.KPNube && KPNube.contexto ? await KPNube.contexto() : null;
      } catch (e) { return null; }
    })();
    return ctxP;
  }
  const firma = (c, m) => c.aspecto + ':' + (m.tatuajes || []).length;
  const ficha = (c, m) => ({ id: m.id, kairosId: m.kairosId || 'esencia', type: 'voice', text: String(m.title || '').slice(0, 80), createdAt: m.createdAt,
    dur: m.dur != null ? m.dur : null, aspecto: c.aspecto, tatuajes: c.FV.arrayUnion(...m.tatuajes), tatuado: Math.max(...m.tatuajes.map((x) => x.t)), _mod: Date.now() });
  async function subir(m) {
    if (!m.tatuajes || !m.tatuajes.length) return;
    const c = await contexto(); if (!c) { poner('local'); return; }
    poner('subiendo');
    const col = c.db.collection('kairos_recuerdos'), f = ficha(c, m);
    try {
      try { await col.doc(m.id).set(f, { merge: true }); }
      catch (e) {      // la ficha nació con otro aspecto: este deja la suya al lado
        if (e.code !== 'permission-denied') throw e;
        await col.doc(m.id + '~' + c.aspecto).set(Object.assign(f, { de: m.id }), { merge: true });
      }
      anotar(OK, m.id, firma(c, m)); poner('nube');
    } catch (e) { console.warn('[KairosVoz] nube', e.message); poner('error'); }
  }
  /* al abrir: trae los tatuajes hechos en otro dispositivo y sube los que quedaron esperando */
  async function sincronizar() {
    const c = await contexto(); if (!c) { poner('local'); return 0; }
    poner('nube'); let n = 0;
    try {
      const clave = c.aspecto, desde = json(VISTO)[clave] || 0; let max = desde;
      const q = await c.db.collection('kairos_recuerdos').where('tatuado', '>', desde).get();
      for (const d of q.docs) {
        const r = d.data(); max = Math.max(max, r.tatuado || 0);
        const rec = await parche(r.de || r.id, (m) => {
          const ya = new Set((m.tatuajes || []).map((x) => x.id)), nuevos = (r.tatuajes || []).filter((x) => !ya.has(x.id));
          if (!nuevos.length) return false;
          m.tatuajes = (m.tatuajes || []).concat(nuevos).sort((a, b) => a.t - b.t);
        });
        if (rec) n++;
      }
      anotar(VISTO, clave, max);
    } catch (e) { console.warn('[KairosVoz] traer', e.message); }
    const ok = json(OK);
    for (const m of (await leer('messages')) || []) if (m.tatuajes && m.tatuajes.length && ok[m.id] !== firma(c, m)) await subir(m);
    return n;
  }
  async function olvidar(id) {        // «eliminar» también borra su ficha de la nube
    const c = await contexto(); if (!c) return;
    const col = c.db.collection('kairos_recuerdos');
    for (const k of [id, id + '~' + c.aspecto]) { try { await col.doc(k).delete(); } catch (e) { } }
  }

  /* ── 4 · grabar y guardar un patito ── */
  async function grabar() {
    if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('este navegador no graba voz');
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t));
    const mr = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s), partes = [], t0 = performance.now();
    const fin = new Promise((ok) => { mr.ondataavailable = (e) => { if (e.data && e.data.size) partes.push(e.data); };
      mr.onstop = () => { s.getTracks().forEach((t) => t.stop()); ok({ blob: new Blob(partes, { type: mime || mr.mimeType || 'audio/webm' }), dur: Math.round((performance.now() - t0) / 1000) }); }; });
    mr.start(1000);
    return { t0, fin, parar() { if (mr.state !== 'inactive') mr.stop(); return fin; } };
  }
  async function guardarVoz(blob, dur, origen) {
    const id = 'msg_' + Date.now() + '_' + azar(), d = await bd();
    const msg = { id, type: 'voice', text: '', hasAudio: true, createdAt: Date.now(), bounces: [], tags: [], title: '', transcript: '', dur, origen: origen || '' };
    await new Promise((ok, mal) => { const t = d.transaction(['messages', 'audio'], 'readwrite'); t.objectStore('messages').put(msg); t.objectStore('audio').put({ id, blob }); t.oncomplete = ok; t.onerror = t.onabort = () => mal(t.error); });
    try { localStorage.setItem('kairos_resonancia', String(parseInt(localStorage.getItem('kairos_resonancia') || '0', 10) + 1)); } catch (e) { }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    return msg;
  }

  const API = window.KairosVoz = { BANDAS, bandaDe, reloj, viaje, medir, leer, parche, tatuar, frase, marcas, sincronizar, olvidar, grabar, guardarVoz,
    alCambiar: null, alEstado: null, get estado() { return estado; } };
})();
