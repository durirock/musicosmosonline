// Killer Pendiente web · ENEAGRAMATOR (Taller → Eneagramator)
//
// Quests largas sobre el eneagrama. Integra el Eneagramator de Python (clan, asignación sagrada,
// recompensa del punto 10 repartida, omitir y segunda ronda, bitácora) con el Eneagramator web
// (lienzo vivo, choques de conciencia en 3 y 6, ventana flotante, reloj real).
//
// · Cada punto (1–9) guarda UN paso: una tarea real de KP de cualquier aspecto (se pueden repetir
//   aspectos: varios pacientes seguidos del mismo aspecto), una tarea libre (no se guarda en KP)
//   o una pausa. El centro (10) es la recompensa.
// · La ruta se traza manteniendo presionado cada punto; el circuito se cierra solo (sin repetir
//   el primer punto) y cada paso se recorre una vez.
// · Al cumplir: la tarea se cierra en Firebase, sus Pv (y Pv canjeables) van a su aspecto y los
//   universos reciben el aviso TASK_COMPLETE (Micelator la tacha, el Sol crece).
// · Al terminar: la recompensa del punto 10 (Pv base + extra por participante) se reparte entre
//   los aspectos que cumplieron, y la quest queda en la bitácora de campañas y en la Bitácora Cósmica.
// · El estado vive en este dispositivo: si se recarga la página, la quest sigue donde iba.
// · Al tocar un punto: se elige un aspecto y aparece la lista de SUS pendientes para asignar uno,
//   o se escribe una tarea libre / nueva.
// · ◐ Avance (como en KP del PC): si una tarea topa, se registra lo avanzado (25/50/75 %), lo que
//   falta y se pasa a la siguiente. Se paga la mitad del avance nuevo y al cumplirla se descuenta
//   lo ya pagado (la tarea vale lo mismo en total). Lo que quedó a medias vuelve solo al final de la
//   ruta, mostrando primero lo que falta. Se guarda en la tarea de KP: avance_pct, pv_avance, falta, avances.
(function () {
  'use strict';
  const K = window.KP_WEB;
  if (!K) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = K.esc;

  // ══ constantes ══════════════════════════════════════════════════
  const CLAVE = 'kp_enea_v1', CLAVE_LOG = 'kp_enea_log_v1';
  const LEY3 = [9, 3, 6], HEXADA = [1, 4, 2, 8, 5, 7];
  const PRI = { A: 0, B: 1, C: 2 };
  const PAUSA_MIN = 1;
  const CUARTA_VIA = [
    'Recuérdate a ti mismo.',
    'El hombre no puede hacer; todo sucede.',
    'Para despertar, primero hay que darse cuenta de que se está dormido.',
    'Observa sin juzgar: ¿quién está haciendo esto ahora?',
    'Un choque consciente: detente, siente el cuerpo, vuelve.',
    'La atención dividida: estoy aquí y sé que estoy aquí.',
    'Lo mecánico repite; lo consciente elige.'
  ];

  // ══ estado (por dispositivo: la quest sigue aunque cambies de aspecto) ══
  const VACIO = () => ({ objetivo: '', puntos: {}, ruta: [], premio: { desc: '', base: 100, extra: 20 }, mision: null });
  let E = cargar();
  let logs = cargarLog();
  function cargar() { try { return Object.assign(VACIO(), JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch (e) { return VACIO(); } }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch (e) { } }
  function cargarLog() { try { return JSON.parse(localStorage.getItem(CLAVE_LOG) || '[]'); } catch (e) { return []; } }
  function guardarLog() { try { localStorage.setItem(CLAVE_LOG, JSON.stringify(logs.slice(0, 120))); } catch (e) { } }

  // ══ pendientes de TODOS los aspectos (Universo Pendiente) ══════
  const pend = {};               // 'aspecto|id' → tarea
  const oidos = {};
  function escucharPendientes() {
    const db = K.db; if (!db || !K.yo) return;
    [K.yo].concat(K.otros()).forEach((a) => {
      if (oidos[a]) return;
      oidos[a] = db.collection('aspectos').doc(a).collection('tareas').where('completed', '==', false).onSnapshot((s) => {
        Object.keys(pend).forEach((k) => { if (k.startsWith(a + '|')) delete pend[k]; });
        s.docs.forEach((d) => { const t = d.data(); if (!t._borrada && !t.mega && !t.is_reward && t.priority !== 'R') pend[a + '|' + d.id] = Object.assign({ id: d.id, aspecto: a }, t); });
        if (activo()) pintarLado();
      }, () => { });
    });
  }
  const asignadas = () => new Set(Object.values(E.puntos).filter((p) => p && p.tipo === 'kp').map((p) => p.aspecto + '|' + p.id));
  function universo() {
    const usadas = asignadas();
    return Object.values(pend).filter((t) => !usadas.has(t.aspecto + '|' + t.id)).sort((a, b) =>
      (PRI[a.priority] ?? 3) - (PRI[b.priority] ?? 3) || String(a.date_added || '').localeCompare(String(b.date_added || '')));
  }

  // ══ utilidades ══════════════════════════════════════════════════
  const activo = () => K.st.panel === 'enea';
  const mmss = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const colorPaso = (p) => !p ? '#2a3a33' : p.tipo === 'pausa' ? '#8a7bd6' : K.colorDe(p.aspecto) || '#7dffb0';
  const minutosDe = (n) => {
    const p = E.puntos[n]; if (!p) return 25; if (p.tipo === 'pausa') return PAUSA_MIN;
    const min = p.min || 25;
    return p.avance_pct ? Math.max(5, Math.round(min * (100 - p.avance_pct) / 100)) : min;   // al volver, solo lo que falta
  };
  const nombreDe = (n) => { const p = E.puntos[n]; return !p ? 'Punto ' + n : p.tipo === 'pausa' ? 'Pausa · respiración' : p.nombre; };
  const totalRuta = (r = E.ruta) => r.reduce((s, n) => s + minutosDe(n), 0);
  // Ángulos del eneagramator.html original: simétrico respecto del eje del 9, que va arriba
  const ANGULO = { 9: -90, 1: -55, 2: -15, 3: 35, 4: 75, 5: 105, 6: 145, 7: 195, 8: 235 };
  function puntoXY(n, cx, cy, R) {
    if (n === 10) return [cx, cy];
    const a = ANGULO[n] * Math.PI / 180 + rot;                  // gira despacio mientras la quest avanza
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  }

  // ══ estructura del panel ═══════════════════════════════════════
  let montado = false, cv = null, ctx = null, raf = null;
  function montar() {
    const raiz = $('#enea'); if (!raiz) return;
    raiz.innerHTML = `
      <div class="enea">
        <div class="enea-cab">
          <h2 class="tit-panel">⬡ Eneagramator</h2>
          <input id="enea-obj" class="enea-obj" maxlength="80" placeholder="Objetivo de la quest (ej: tarde de pacientes)">
          <div class="enea-acciones">
            <button id="enea-b-log" class="enlace">Bitácora</button>
            <button id="enea-b-nueva" class="enlace">Nueva quest</button>
          </div>
        </div>
        <div class="enea-cuerpo">
          <div class="enea-lienzo">
            <button id="enea-luces" class="enea-luces" type="button" title="Luces: brillo de neón" aria-label="Luces del eneagrama">✦</button>
            <canvas id="enea-cv" aria-label="Eneagrama de la quest"></canvas>
            <p class="enea-ayuda" id="enea-ayuda">Toca un punto para darle un paso · mantén presionado para sumarlo a la ruta</p>
          </div>
          <div class="enea-lado" id="enea-lado"></div>
        </div>
      </div>`;
    cv = $('#enea-cv'); ctx = cv.getContext('2d');
    $('#enea-obj').value = E.objetivo || '';
    $('#enea-obj').oninput = (e) => { E.objetivo = e.target.value; guardar(); };
    $('#enea-b-nueva').onclick = nuevaQuest;
    $('#enea-b-log').onclick = verBitacora;
    const bl = $('#enea-luces');
    bl.classList.toggle('on', luces);
    bl.onclick = () => { luces = !luces; bl.classList.toggle('on', luces); try { localStorage.setItem('kp_enea_luces', luces ? '1' : '0'); } catch (e) { } };
    gestos();
    montado = true;
  }

  // ══ lienzo ══════════════════════════════════════════════════════
  let rot = 0, pulsoT = 0, geo = { cx: 0, cy: 0, R: 1 };
  // Estética del eneagramator.html original: neón sobre negro, ley del 3 verde, héxada magenta, ruta cian, avance dorado.
  // «Luces» (✦) enciende el brillo; apagado gasta menos (sin sombras).
  let luces = true; try { luces = localStorage.getItem('kp_enea_luces') !== '0'; } catch (e) { }
  const NEON = { cian: '#00F0FF', oro: '#FFD700', ley3: '#39FF14', hexada: '#E879F9', paso: '#D946EF', hecho: '#00FF00', pulso: '#22d3ee' };
  function dibujar() {
    if (!activo() || !cv) { raf = null; return; }
    const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.min(cx, cy) * 0.75;
    geo = { cx, cy, R };
    const m = E.mision, t = performance.now() / 1000;
    if (m && !m.pausada && !K.reducido) rot += 0.0005;
    pulsoT = t;
    const P = (n) => puntoXY(n, cx, cy, R);
    const brillo = (col, b) => { ctx.shadowColor = col; ctx.shadowBlur = luces ? b : 0; };
    const linea = (pts, col, an, cerrar, guion, b) => {
      ctx.beginPath(); pts.forEach((n, i) => { const [x, y] = P(n); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      if (cerrar) ctx.closePath();
      ctx.setLineDash(guion || []); ctx.strokeStyle = col; ctx.lineWidth = an; brillo(col, b || 0); ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;
    };
    const ruta = m ? m.ruta : E.ruta;
    const lograda = !!(m && m.terminada && ruta.length && ruta.every((n) => m.hechos.includes(n)));
    // círculo y leyes
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = lograda ? NEON.oro : NEON.cian; ctx.lineWidth = 2; brillo(ctx.strokeStyle, 5); ctx.stroke(); ctx.shadowBlur = 0;
    linea(LEY3, NEON.ley3, 3, true, null, 15);
    linea(HEXADA, NEON.hexada, 3, true, null, 15);
    // ruta
    if (ruta.length > 1) {
      linea(ruta, NEON.cian, 3, false, null, 10);
      linea([ruta[ruta.length - 1], ruta[0]], m && m.terminada ? NEON.oro : 'rgba(0,240,255,.55)', 2, false, [6, 8]);   // el circuito se cierra solo
      if (m) {
        for (let i = 0; i < ruta.length - 1; i++) if (m.hechos.includes(ruta[i]) && (m.hechos.includes(ruta[i + 1]) || ruta[i + 1] === ruta[m.idx])) linea([ruta[i], ruta[i + 1]], NEON.oro, 4, false, null, 15);
        if (ruta.every((n) => m.hechos.includes(n))) linea([ruta[ruta.length - 1], ruta[0]], NEON.oro, 4, false, null, 15);
      }
    }
    // puntos
    for (let n = 1; n <= 10; n++) {
      const [x, y] = P(n), p = E.puntos[n];
      const enRuta = ruta.indexOf(n);
      const actual = m && !m.terminada && ruta[m.idx] === n;
      const hecho = m && m.hechos.includes(n), omit = m && m.omitidos.includes(n);
      const ley3 = LEY3.includes(n), hex = HEXADA.includes(n);
      const premio = n === 10 && !!(E.premio.desc || E.premio.base);
      const lleno = actual || hecho || enRuta >= 0 || !!p || premio;
      ctx.beginPath(); ctx.arc(x, y, n === 10 ? 25 : actual ? 24 + Math.sin(t * 4) * 1.5 : 18, 0, Math.PI * 2);
      if (actual) { ctx.fillStyle = NEON.oro; brillo(NEON.oro, 25); ctx.fill(); }
      else if (omit) { ctx.fillStyle = '#2a2f2d'; ctx.fill(); ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.stroke(); }
      else if (hecho) { ctx.fillStyle = NEON.hecho; brillo(NEON.hecho, 15); ctx.fill(); }
      else if (enRuta >= 0) { ctx.fillStyle = NEON.cian; brillo(NEON.cian, 15); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      else if (n === 10) { ctx.fillStyle = premio ? NEON.oro : 'rgba(0,0,0,.8)'; brillo(NEON.oro, premio ? 10 : 0); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = NEON.oro; ctx.lineWidth = 2; ctx.stroke(); }
      else if (p) {
        ctx.fillStyle = NEON.paso; brillo(NEON.paso, 15); ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; if (p.tipo === 'libre') ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.fill();
        if (ley3 && luces) {                       // la ley del 3 respira mientras está libre
          const pulso = (Math.sin(Date.now() / 500) + 1) / 2;
          ctx.strokeStyle = `rgba(34,211,238,${0.3 + pulso * 0.4})`; ctx.lineWidth = 2 + pulso * 2; brillo(NEON.pulso, 10 * pulso);
        } else { ctx.strokeStyle = hex ? NEON.hexada : '#555'; ctx.lineWidth = 2; }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = lleno && !omit ? '#000' : hex ? NEON.ley3 : ley3 ? NEON.pulso : '#777';
      if (omit) ctx.fillStyle = '#888';
      ctx.font = 'bold 12px Montserrat, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(n === 10 ? '10' : String(n), x, y + 0.5);
      // orden en la ruta (fuera del círculo)
      if (enRuta >= 0 && n !== 10) {
        const [ox, oy] = puntoXY(n, cx, cy, R + 32);
        ctx.fillStyle = NEON.cian; ctx.font = '600 11px system-ui, sans-serif'; ctx.fillText('·' + (enRuta + 1) + '·', ox, oy);
      }
      // nombre corto hacia el centro
      if (p && n !== 10) {
        const [lx, ly] = puntoXY(n, cx, cy, R - 36);
        ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.font = '500 10.5px system-ui, sans-serif';
        const tx = String(p.tipo === 'pausa' ? 'pausa' : p.nombre); ctx.fillText(tx.length > 16 ? tx.slice(0, 15) + '…' : tx, lx, ly);
      }
    }
    raf = requestAnimationFrame(dibujar);
  }
  function animar() { if (!raf) raf = requestAnimationFrame(dibujar); }
  function puntoEn(ev) {
    const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
    for (let n = 1; n <= 10; n++) { const [px, py] = puntoXY(n, geo.cx, geo.cy, geo.R); if (Math.hypot(px - x, py - y) < 30) return n; }
    return null;
  }
  function gestos() {
    let largo = null, ini = null, n0 = null, hecho = false;
    cv.addEventListener('pointerdown', (e) => {
      n0 = puntoEn(e); if (n0 == null) return;
      ini = { x: e.clientX, y: e.clientY }; hecho = false;
      largo = setTimeout(() => { largo = null; hecho = true; alternarRuta(n0); }, 520);
    });
    cv.addEventListener('pointermove', (e) => { if (largo && ini && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 12) { clearTimeout(largo); largo = null; hecho = true; } });
    const fin = () => { if (largo) { clearTimeout(largo); largo = null; if (!hecho && n0 != null) tocar(n0); } n0 = null; };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', () => { clearTimeout(largo); largo = null; n0 = null; });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function alternarRuta(n) {
    if (E.mision) { K.avisar('La quest está en marcha'); return; }
    if (n === 10) { hojaPremio(); return; }
    if (!E.puntos[n]) { K.avisar('Primero dale un paso al punto ' + n); hojaPunto(n); return; }
    const i = E.ruta.indexOf(n);
    if (i >= 0) E.ruta.splice(i, 1); else E.ruta.push(n);
    try { navigator.vibrate && navigator.vibrate(i >= 0 ? 20 : 50); } catch (e) { }
    K.tic(); guardar(); pintarLado();
  }
  function tocar(n) {
    if (n === 10) { hojaPremio(); return; }
    if (E.mision) { const p = E.puntos[n]; K.avisar(p ? nombreDe(n) + (p.aspecto ? ' · ' + p.aspecto : '') : 'Punto ' + n + ' libre'); return; }
    hojaPunto(n);
  }

  // ══ hojas: punto, nueva tarea, universo, varias, sagrada, premio ══
  function hojaPunto(n, filtro) {
    const p = E.puntos[n];
    if (filtro === undefined) filtro = E.filtroAspecto || '';
    const aspectos = [K.yo].concat(K.otros());
    if (filtro && !aspectos.includes(filtro)) filtro = '';
    const u = universo().filter((t) => !filtro || t.aspecto === filtro).slice(0, 60);
    const enRuta = E.ruta.includes(n);
    K.abrirHoja(`<h2>Punto ${n}${LEY3.includes(n) ? ' <small class="sub">· Ley del Tres</small>' : ' <small class="sub">· Héxada</small>'}</h2>
      ${p ? `<div class="enea-actual" style="--c:${colorPaso(p)}"><b>${esc(nombreDe(n))}</b><span>${p.tipo === 'pausa' ? 'pausa de ' + PAUSA_MIN + ' min' : esc(p.aspecto) + ' · ' + (p.min || 25) + ' min · ' + (p.xp || 0) + ' Pv' + (p.tipo === 'libre' ? ' · libre (no está en KP)' : ' · ' + (p.prioridad || 'C'))}</span></div>` : '<p class="sub">Este punto no tiene paso todavía.</p>'}
      <div class="botones enea-col">
        ${p ? `<button id="ep-ruta" class="primario">${enRuta ? 'Sacar de la ruta' : 'Sumar a la ruta'}</button>` : ''}
        <button id="ep-nueva">${p ? 'Cambiar por una tarea escrita' : 'Escribir una tarea'} <small class="sub">· libre o nueva en KP${filtro ? ' · ' + esc(filtro) : ''}</small></button>
        <button id="ep-pausa">Pausa de respiración (${PAUSA_MIN} min)</button>
        ${p ? '<button id="ep-quitar">Vaciar el punto</button>' : ''}
      </div>
      <h3 class="enea-h3">Pendientes de <small class="sub">· elige un aspecto y asigna uno al punto ${n}</small></h3>
      <div class="enea-aspectos"><button data-f="" class="${filtro ? '' : 'activa'}">Todos</button>${aspectos.map((a) => `<button data-f="${esc(a)}" class="${a === filtro ? 'activa' : ''}" style="--c:${K.colorDe(a)}">${esc(a)}</button>`).join('')}</div>
      <div class="enea-uni">${u.length ? u.map((t, i) => itemUni(t, i)).join('') : `<p class="sub">${filtro ? esc(filtro) + ' no tiene pendientes libres' : 'No hay pendientes libres'} (o aún están cargando).</p>`}</div>`, (h) => {
      h.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { E.filtroAspecto = b.dataset.f; guardar(); hojaPunto(n, b.dataset.f); });
      const r = h.querySelector('#ep-ruta'); if (r) r.onclick = () => { K.cerrarHoja(); alternarRuta(n); };
      h.querySelector('#ep-nueva').onclick = () => hojaNueva(n, filtro);
      h.querySelector('#ep-pausa').onclick = () => { E.puntos[n] = { tipo: 'pausa' }; sumarARuta(n); K.cerrarHoja(); };
      const q = h.querySelector('#ep-quitar'); if (q) q.onclick = () => { delete E.puntos[n]; E.ruta = E.ruta.filter((x) => x !== n); guardar(); pintarLado(); K.cerrarHoja(); };
      h.querySelectorAll('[data-u]').forEach((b) => b.onclick = () => { asignarKP(n, u[+b.dataset.u]); K.cerrarHoja(); });
    });
  }
  function itemUni(t, i) {
    return `<button class="enea-item" data-u="${i}" style="--c:${K.colorDe(t.aspecto)}">
      <i class="pri-${esc(t.priority || 'C')}">${esc(t.priority || 'C')}</i><b>${t.avance_pct ? '◐ ' : ''}${esc(t.name)}</b><span>${esc(t.aspecto)} · ${t.time || 25} min · ${t.xp || 0} Pv${t.avance_pct ? ' · lleva ' + t.avance_pct + '%' : ''}${t.falta ? ' · falta: ' + esc(t.falta) : ''}</span></button>`;
  }
  function asignarKP(n, t) {
    E.puntos[n] = { tipo: 'kp', aspecto: t.aspecto, id: t.id, nombre: t.name, xp: t.xp || 0, min: t.time || 25, prioridad: t.priority || 'C',
      avance_pct: +t.avance_pct || 0, pv_avance: +t.pv_avance || 0, falta: t.falta || '' };   // trae lo avanzado en KP
    sumarARuta(n);
  }
  function sumarARuta(n) { if (!E.ruta.includes(n)) E.ruta.push(n); guardar(); pintarLado(); }
  function selectorAspecto(id, elegido) {
    const lista = [K.yo].concat(K.otros());
    return `<select id="${id}">${lista.map((a) => `<option ${a === elegido ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>`;
  }
  function hojaNueva(n, aspecto) {
    K.abrirHoja(`<h2>Tarea nueva · punto ${n}</h2>
      <label>Tarea<input id="en-nom" maxlength="120" required placeholder="ej: Paciente J.P. · control"></label>
      <label>Aspecto${selectorAspecto('en-asp', aspecto || E.ultimoAspecto || K.yo)}</label>
      <div class="dos"><label>Minutos<input id="en-min" type="number" min="1" max="600" value="${E.ultimoMin || 30}"></label>
        <label>Pv<input id="en-pv" type="number" min="0" max="100000" value="${E.ultimoPv || 20}"></label></div>
      <label>Prioridad<div class="opciones" id="en-pri"><button data-p="A">A</button><button data-p="B" class="activa">B</button><button data-p="C">C</button></div></label>
      <label class="enea-check"><input type="checkbox" id="en-kp" checked> Guardarla en Killer Pendiente (si no, es un paso libre solo de esta quest)</label>
      <div class="botones"><button id="en-ok" class="primario">Poner en el punto ${n}</button><button id="en-no">Cancelar</button></div>`, (h) => {
      let pri = 'B';
      h.querySelectorAll('#en-pri button').forEach((b) => b.onclick = (e) => { e.preventDefault(); pri = b.dataset.p; h.querySelectorAll('#en-pri button').forEach((x) => x.classList.toggle('activa', x === b)); });
      h.querySelector('#en-no').onclick = K.cerrarHoja;
      h.querySelector('#en-ok').onclick = async () => {
        const nom = h.querySelector('#en-nom').value.trim(); if (!nom) { h.querySelector('#en-nom').focus(); return; }
        const asp = h.querySelector('#en-asp').value, min = Math.max(1, +h.querySelector('#en-min').value || 30), xp = Math.max(0, +h.querySelector('#en-pv').value || 0);
        E.ultimoAspecto = asp; E.ultimoMin = min; E.ultimoPv = xp;
        if (h.querySelector('#en-kp').checked) {
          const t = await crearEnKP(asp, { name: nom, time: min, xp, priority: pri });
          if (!t) return;
          asignarKP(n, t);
        } else { E.puntos[n] = { tipo: 'libre', aspecto: asp, nombre: nom, xp, min, prioridad: pri }; sumarARuta(n); }
        K.cerrarHoja();
      };
      setTimeout(() => h.querySelector('#en-nom').focus(), 60);
    });
  }
  async function crearEnKP(asp, d) {
    const db = K.db, id = K.uuid();
    const t = { id, name: d.name, time: d.time, xp: d.xp, priority: d.priority || 'B', completed: false, date_added: K.fechaDia(), subtasks: null, origen: 'eneagramator', _mod: Date.now() };
    if (asp !== K.yo) t.de = K.yo;                               // sembrada desde otro aspecto (las reglas lo exigen)
    try { await db.collection('aspectos').doc(asp).collection('tareas').doc(id).set(t); }
    catch (e) { K.avisar('No se pudo crear en ' + asp + ': ' + (e.code || e.message), 5000); return null; }
    return Object.assign({ aspecto: asp }, t);
  }
  const libres = () => { const r = []; for (let n = 1; n <= 9; n++) if (!E.puntos[n]) r.push(n); return r; };
  function hojaVarias() {
    const lib = libres();
    if (!lib.length) { K.avisar('Los nueve puntos ya tienen paso'); return; }
    K.abrirHoja(`<h2>Varias tareas de una vez</h2>
      <p class="sub">Una por línea. Entiende minutos, Pv y prioridad como la captura rápida: <i>Paciente J.P. 40m 30pv !A</i>. Ocupan los puntos libres (${lib.join(', ')}) y entran a la ruta en ese orden.</p>
      <textarea id="ev-txt" rows="7" placeholder="Paciente J.P. 40m&#10;Paciente M.R. 40m&#10;Informe de alta 20m !A"></textarea>
      <label>Aspecto${selectorAspecto('ev-asp', E.ultimoAspecto || K.yo)}</label>
      <div class="dos"><label>Minutos por defecto<input id="ev-min" type="number" min="1" value="${E.ultimoMin || 30}"></label><label>Pv por defecto<input id="ev-pv" type="number" min="0" value="${E.ultimoPv || 20}"></label></div>
      <label class="enea-check"><input type="checkbox" id="ev-kp" checked> Guardarlas en Killer Pendiente</label>
      <div class="botones"><button id="ev-ok" class="primario">Sembrar en el eneagrama</button><button id="ev-no">Cancelar</button></div>`, (h) => {
      h.querySelector('#ev-no').onclick = K.cerrarHoja;
      h.querySelector('#ev-ok').onclick = async () => {
        const lineas = h.querySelector('#ev-txt').value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, lib.length);
        if (!lineas.length) return;
        const asp = h.querySelector('#ev-asp').value, dMin = Math.max(1, +h.querySelector('#ev-min').value || 30), dPv = Math.max(0, +h.querySelector('#ev-pv').value || 0);
        const enKP = h.querySelector('#ev-kp').checked;
        E.ultimoAspecto = asp; E.ultimoMin = dMin; E.ultimoPv = dPv;
        h.querySelector('#ev-ok').disabled = true;
        for (let i = 0; i < lineas.length; i++) {
          const r = K.interpretar(lineas[i]) || {}, n = lib[i];
          const d = { name: r.name || lineas[i], time: r.time || dMin, xp: r.xp != null ? r.xp : dPv, priority: r.priority || 'B' };
          if (enKP) { const t = await crearEnKP(asp, d); if (t) asignarKP(n, t); }
          else { E.puntos[n] = { tipo: 'libre', aspecto: asp, nombre: d.name, xp: d.xp, min: d.time, prioridad: d.priority }; sumarARuta(n); }
        }
        K.cerrarHoja(); K.avisar('◆ ' + lineas.length + (lineas.length === 1 ? ' paso sembrado' : ' pasos sembrados'));
      };
      setTimeout(() => h.querySelector('#ev-txt').focus(), 60);
    });
  }
  // Asignación sagrada (Eneagramator Python): 3 = Ley del Tres · 6 = Héxada · 9 = Totalidad.
  // Los puntos se llenan con los pendientes más urgentes de todos los aspectos (A primero, los más
  // antiguos primero) y la ruta sigue el trazo de la ley.
  function puntosSagrados(c) {
    const resto = (excl) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((p) => !excl.includes(p)).sort(() => Math.random() - 0.5);
    if (c === 3) return LEY3.slice();
    if (c === 4 || c === 5) return LEY3.concat(resto(LEY3).slice(0, c - 3));
    if (c === 6) return HEXADA.slice();
    if (c === 7 || c === 8) return HEXADA.concat(LEY3.slice().sort(() => Math.random() - 0.5).slice(0, c - 6));
    if (c === 9) return HEXADA.concat(LEY3);
    return resto([]).slice(0, c);
  }
  function hojaSagrada() {
    const u = universo();
    K.abrirHoja(`<h2>Asignación sagrada</h2>
      <p class="sub">Como en Eneagramator: 3 puntos siguen la <b>Ley del Tres</b> (9·3·6), 6 la <b>Héxada</b> (1·4·2·8·5·7) y 9 la <b>Totalidad</b>. Se llenan con tus pendientes más urgentes de todos los aspectos (${u.length} disponibles). Reemplaza el eneagrama actual.</p>
      <div class="opciones enea-nums">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => `<button data-c="${c}" ${c > u.length ? 'disabled' : ''}>${c}</button>`).join('')}</div>
      <div class="botones"><button id="es-no">Cancelar</button></div>`, (h) => {
      h.querySelector('#es-no').onclick = K.cerrarHoja;
      h.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => {
        const c = +b.dataset.c, pts = puntosSagrados(c);
        E.puntos = {}; E.ruta = [];
        pts.forEach((n, i) => asignarKP(n, u[i]));
        K.cerrarHoja();
        K.avisar(c === 3 ? 'Ley del Tres' : c === 6 ? 'Héxada' : c === 9 ? 'Totalidad' : 'Asignación sagrada · ' + c);
      });
    });
  }
  function hojaPremio() {
    if (E.mision) { K.avisar(E.premio.desc ? 'Recompensa: ' + E.premio.desc : 'Recompensa sin descripción'); return; }
    const p = E.premio;
    K.abrirHoja(`<h2>◆ Punto 10 · la recompensa</h2>
      <p class="sub">Al cerrar la quest, <b>Pv base + extra por cada aspecto que participó</b> se reparte en partes iguales entre ellos (además de los Pv de cada tarea).</p>
      <label>Recompensa<input id="pr-desc" maxlength="80" value="${esc(p.desc || '')}" placeholder="ej: una caminata al lago"></label>
      <div class="dos"><label>Pv base<input id="pr-base" type="number" min="0" value="${p.base || 0}"></label><label>Pv extra por participante<input id="pr-extra" type="number" min="0" value="${p.extra || 0}"></label></div>
      <div class="botones"><button id="pr-ok" class="primario">Guardar</button><button id="pr-no">Cancelar</button></div>`, (h) => {
      h.querySelector('#pr-no').onclick = K.cerrarHoja;
      h.querySelector('#pr-ok').onclick = () => {
        E.premio = { desc: h.querySelector('#pr-desc').value.trim(), base: Math.max(0, +h.querySelector('#pr-base').value || 0), extra: Math.max(0, +h.querySelector('#pr-extra').value || 0) };
        guardar(); K.cerrarHoja(); pintarLado();
      };
    });
  }
  async function nuevaQuest() {
    if (E.mision) { K.avisar('Termina la quest en marcha primero'); return; }
    const v = await K.opcionesHoja('Nueva quest', 'Vacía los puntos y la ruta. Las tareas siguen en Killer Pendiente.', [{ t: 'Vaciar el eneagrama', v: 1, pri: 1 }, { t: 'Cancelar', v: 0 }]);
    if (!v) return;
    E = Object.assign(VACIO(), { premio: E.premio, ultimoAspecto: E.ultimoAspecto, ultimoMin: E.ultimoMin, ultimoPv: E.ultimoPv });
    guardar(); $('#enea-obj').value = ''; pintarLado();
  }

  // ══ panel lateral ══════════════════════════════════════════════
  function pintarLado() {
    const lado = $('#enea-lado'); if (!lado) return;
    const m = E.mision;
    $('#enea-ayuda').textContent = m ? 'Quest en marcha · toca un punto para ver su paso' : 'Toca un punto para darle un paso · mantén presionado para sumarlo a la ruta';
    if (m) { lado.innerHTML = htmlMision(); conectarMision(); return; }
    const r = E.ruta, u = universo();
    lado.innerHTML = `
      <section class="bloque enea-ruta">
        <h3>Ruta <small class="sub">${r.length ? `· ${r.length} paso${r.length > 1 ? 's' : ''} · ${mmss(totalRuta() * 60)} · el circuito se cierra solo` : ''}</small></h3>
        <div class="enea-chips">${r.length ? r.map((n, i) => `<button class="enea-chip" data-q="${i}" style="--c:${colorPaso(E.puntos[n])}" title="Quitar de la ruta"><b>${n}</b><span>${esc(nombreDe(n))}</span></button>`).join('') : '<p class="sub">Mantén presionado cada punto en el orden en que quieres recorrerlos.</p>'}</div>
        ${!r.length && Object.keys(E.puntos).length ? '<button id="ee-trazar" class="enea-sec">Trazar con mis pasos (1 → 9)</button>' : ''}
        ${r.length ? `<button id="ee-iniciar" class="primario enea-ini">▶ Iniciar quest</button><button id="ee-borrar" class="enlace">Borrar ruta</button>` : ''}
      </section>
      <section class="bloque">
        <h3>Sembrar pasos</h3>
        <div class="enea-herr">
          <button id="ee-varias">Varias tareas de una vez</button>
          <button id="ee-sagrada">Asignación sagrada</button>
          <button id="ee-premio">◆ Recompensa${E.premio.desc ? ': ' + esc(E.premio.desc) : ''}</button>
        </div>
      </section>
      <section class="bloque">
        <h3>Universo Pendiente <small class="sub">· ${u.length} sin asignar, de todos tus aspectos</small></h3>
        <div class="enea-uni">${u.length ? u.slice(0, 60).map((t, i) => itemUni(t, i)).join('') : '<p class="sub">Todo asignado, o cargando…</p>'}</div>
      </section>`;
    lado.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { E.ruta.splice(+b.dataset.q, 1); guardar(); pintarLado(); });
    const tr = $('#ee-trazar'); if (tr) tr.onclick = () => { E.ruta = Object.keys(E.puntos).map(Number).filter((n) => n >= 1 && n <= 9).sort((a, b) => a - b); guardar(); pintarLado(); };
    const ini = $('#ee-iniciar'); if (ini) ini.onclick = iniciarQuest;
    const bo = $('#ee-borrar'); if (bo) bo.onclick = () => { E.ruta = []; guardar(); pintarLado(); };
    $('#ee-varias').onclick = hojaVarias; $('#ee-sagrada').onclick = hojaSagrada; $('#ee-premio').onclick = hojaPremio;
    lado.querySelectorAll('.enea-uni [data-u]').forEach((b) => b.onclick = () => elegirPuntoPara(u[+b.dataset.u]));
  }
  async function elegirPuntoPara(t) {
    const lib = libres();
    if (!lib.length) { K.avisar('Los nueve puntos ya tienen paso'); return; }
    const v = await K.opcionesHoja(t.name, `¿En qué punto? (${t.aspecto})`, lib.map((n) => ({ t: String(n), v: n, pri: n === lib[0] })).concat([{ t: 'Cancelar', v: 0 }]));
    if (v) asignarKP(v, t);
  }

  // ══ la quest ════════════════════════════════════════════════════
  function iniciarQuest() {
    if (K.timer) { K.avisar('Cierra primero el timer de KP: la quest lleva su propio reloj', 4200); return; }
    if (!E.ruta.length) return;
    E.mision = { ruta: E.ruta.slice(), idx: 0, hechos: [], omitidos: [], medias: [], ronda: 1, segunda: false, inicio: Date.now(), pvTareas: {}, pausada: false };
    cargarPaso(0);
    K.campanas();
    abrirFlotanteQuest(true);
  }
  function cargarPaso(i) {
    const m = E.mision; m.idx = i;
    const n = m.ruta[i], seg = minutosDe(n) * 60;
    m.total = seg; m.resta = seg; m.fin = Date.now() + seg * 1000; m.sono = false; m.pausada = false; m.choque = false;
    const p = E.puntos[n];
    if ((n === 3 || n === 6) && p && p.tipo !== 'pausa') { m.pausada = true; m.choque = true; }   // choque consciente (Cuarta Vía)
    guardar(); pintarLado(); reloj();
    if (m.choque) setTimeout(choque, 350);
    else if (p && p.falta) K.avisar('◐ Vuelves a «' + p.nombre + '» · falta: ' + p.falta, 5000);
  }
  function choque() {
    const m = E.mision; if (!m || !m.choque) return;
    K.gong();
    K.abrirHoja(`<div class="enea-choque"><p class="enea-choque-t">Choque consciente · punto ${m.ruta[m.idx]}</p>
      <p class="enea-cita">«${esc(CUARTA_VIA[Math.floor(Math.random() * CUARTA_VIA.length)])}»</p>
      <p class="sub">Respira. Siente el cuerpo. ¿Estás eligiendo o es la inercia?</p>
      <div class="botones"><button id="ec-ok" class="primario">Estoy aquí · seguir</button></div></div>`, (h) => {
      h.querySelector('#ec-ok').onclick = () => { K.cerrarHoja(); reanudar(); };
    }, () => { if (E.mision && E.mision.choque) reanudar(); });
  }
  function pausar() { const m = E.mision; if (!m || m.pausada) return; m.resta = Math.max(0, (m.fin - Date.now()) / 1000); m.pausada = true; guardar(); pintarLado(); }
  function reanudar() { const m = E.mision; if (!m) return; m.choque = false; if (!m.pausada) return; m.fin = Date.now() + m.resta * 1000; m.pausada = false; guardar(); pintarLado(); reloj(); }
  const restaAhora = () => { const m = E.mision; return !m ? 0 : m.pausada ? m.resta : Math.max(0, (m.fin - Date.now()) / 1000); };

  // reloj de fondo propio (un worker no se congela con la pestaña atrás)
  let worker = null;
  function reloj() {
    if (!E.mision || E.mision.terminada) { pararReloj(); return; }
    if (worker) return;
    try {
      const src = 'let t=null;onmessage=e=>{clearInterval(t);if(e.data==="go")t=setInterval(()=>postMessage(0),500)};';
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = tick; worker.postMessage('go');
    } catch (e) { worker = { terminate() { clearInterval(this.i); }, i: setInterval(tick, 500) }; }
  }
  function pararReloj() { if (worker) { try { worker.postMessage && worker.postMessage('stop'); worker.terminate(); } catch (e) { } worker = null; } }
  function tick() {
    const m = E.mision; if (!m || m.terminada) { pararReloj(); return; }
    const r = restaAhora();
    const el = $('#em-reloj'); if (el) { el.textContent = mmss(Math.ceil(r)); el.classList.toggle('fin', r <= 0); }
    const br = $('#em-barra'); if (br) br.style.width = (m.total ? Math.max(0, 100 * r / m.total) : 0) + '%';
    const tot = $('#em-total'); if (tot) tot.textContent = mmss(restanteQuest());
    pintarFlotante(r);
    if (!m.pausada && r <= 0 && !m.sono) { m.sono = true; m.resta = 0; m.pausada = true; guardar(); finDeTiempo(); }
  }
  const restanteQuest = () => { const m = E.mision; if (!m) return 0; return restaAhora() + m.ruta.slice(m.idx + 1).reduce((s, n) => s + minutosDe(n) * 60, 0); };
  function finDeTiempo() {
    const m = E.mision, n = m.ruta[m.idx];
    K.gong(); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) { }
    K.notificarTexto('Eneagramator · tiempo', nombreDe(n));
    K.abrirHoja(`<h2>Tiempo · punto ${n}</h2><p>${esc(nombreDe(n))}</p><p class="sub">¿Lo cumpliste?</p>
      <div class="botones enea-col"><button id="ef-si" class="primario">Sí, cumplido</button>
        <div class="opciones"><button data-m="5">+5 min</button><button data-m="10">+10 min</button><button data-m="15">+15 min</button></div>
        ${E.puntos[n] && E.puntos[n].tipo !== 'pausa' ? '<button id="ef-avance">◐ Registrar avance (vuelve al final)</button>' : ''}
        <button id="ef-omitir">Omitir por ahora (segunda ronda)</button></div>`, (h) => {
      h.querySelector('#ef-si').onclick = () => { K.cerrarHoja(); cumplir(); };
      const av = h.querySelector('#ef-avance'); if (av) av.onclick = () => hojaAvance();
      h.querySelector('#ef-omitir').onclick = () => { K.cerrarHoja(); omitir(); };
      h.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
        K.cerrarHoja(); const mm = E.mision; mm.resta = +b.dataset.m * 60; mm.total = Math.max(mm.total, mm.resta); mm.sono = false; mm.pausada = true; reanudar();
      });
    });
  }

  async function cumplir() {
    const m = E.mision; if (!m || m.terminada) return;
    const n = m.ruta[m.idx], p = E.puntos[n];
    m.hechos.push(n);
    m.medias = (m.medias || []).filter((x) => x !== n);
    if (p && p.tipo !== 'pausa') {
      const xp = Math.max(0, (p.xp || 0) - (p.pv_avance || 0));   // lo ya pagado por avances se descuenta
      m.pvTareas[p.aspecto] = (m.pvTareas[p.aspecto] || 0) + xp;
      cerrarEnKP(p, xp, n);                       // sin esperar: el flujo sigue fluido (Firestore encola si no hay señal)
      K.avisar(`◆ +${xp} Pv · ${p.aspecto}${p.pv_avance ? ' (ya tenía ' + p.pv_avance + ' por avances)' : ''}`);
    }
    K.campanas();
    avanzar();
  }
  function omitir() {
    const m = E.mision; if (!m || m.terminada) return;
    m.omitidos.push(m.ruta[m.idx]); K.tic();
    avanzar();
  }
  async function avanzar() {
    const m = E.mision;
    if (m.idx < m.ruta.length - 1) { cargarPaso(m.idx + 1); return; }
    const vuelta = (m.medias || []).slice(); let extra = [];
    if (m.omitidos.length && !m.segunda) {
      const v = await K.opcionesHoja('Segunda ronda', `Omitiste ${m.omitidos.length} paso${m.omitidos.length > 1 ? 's' : ''}. ¿Retomarlo${m.omitidos.length > 1 ? 's' : ''} ahora?` +
        (vuelta.length ? ` (Lo que quedó a medias vuelve igual: ${vuelta.length}.)` : ''),
        [{ t: 'Sí, segunda ronda', v: 1, pri: 1 }, { t: vuelta.length ? 'No, solo lo que quedó a medias' : 'No, cerrar la quest', v: 0 }]);
      if (v) { m.segunda = true; extra = m.omitidos.slice(); m.omitidos = []; }
    }
    if (vuelta.length || extra.length) {
      m.medias = []; m.ronda = (m.ronda || 1) + 1;
      m.ruta = vuelta.concat(extra);
      if (vuelta.length) K.avisar('◐ Vuelves a lo que quedó a medias', 3500);
      cargarPaso(0); return;
    }
    terminar(true);
  }
  // ◐ Registrar avance: la tarea queda a medias, se paga la mitad del avance nuevo y vuelve al final
  function hojaAvance() {
    const m = E.mision; if (!m || m.terminada) return;
    const n = m.ruta[m.idx], p = E.puntos[n];
    if (!p || p.tipo === 'pausa') return;
    if (!m.pausada) pausar();
    const previo = p.avance_pct || 0, opciones = [25, 50, 75].filter((x) => x > previo);
    if (!opciones.length) { K.avisar('Ya lleva 75%: solo queda cumplirla u omitirla'); return; }
    K.abrirHoja(`<h2>◐ Registrar avance · punto ${n}</h2><p>${esc(p.nombre)}</p>
      <label>Avancé<input id="ea-hecho" maxlength="200" placeholder="ej: recopilé la información del informe"></label>
      <label>Falta <small class="sub">(lo verás primero al volver)</small><input id="ea-falta" maxlength="200" value="${esc(p.falta || '')}" placeholder="ej: n° de licencia, pedírselo a la paciente"></label>
      <label>¿Cuánto llevas?${previo ? ` <small class="sub">(antes: ${previo}%)</small>` : ''}<div class="opciones" id="ea-pct">${opciones.map((x, i) => `<button data-p="${x}" class="${i === 0 ? 'activa' : ''}">${x}%</button>`).join('')}</div></label>
      <p class="sub">Ganas ahora la mitad del avance nuevo; al cumplirla recibes lo que falta para el total. No cuenta como aplazamiento.</p>
      <div class="botones"><button id="ea-ok" class="primario">Guardar y pasar a la siguiente</button><button id="ea-no">Seguir con esta</button></div>`, (h) => {
      let pct = opciones[0];
      h.querySelectorAll('#ea-pct button').forEach((b) => b.onclick = (e) => { e.preventDefault(); pct = +b.dataset.p; h.querySelectorAll('#ea-pct button').forEach((x) => x.classList.toggle('activa', x === b)); });
      h.querySelector('#ea-no').onclick = () => { K.cerrarHoja(); if (restaAhora() <= 0) { const mm = E.mision; mm.resta = 5 * 60; mm.total = Math.max(mm.total, mm.resta); mm.sono = false; } reanudar(); };
      h.querySelector('#ea-ok').onclick = () => {
        guardarAvance(n, pct, h.querySelector('#ea-hecho').value.trim(), h.querySelector('#ea-falta').value.trim());
        K.cerrarHoja();
      };
      setTimeout(() => h.querySelector('#ea-hecho').focus(), 60);
    });
  }
  function guardarAvance(n, pct, hecho, falta) {
    const m = E.mision, p = E.puntos[n];
    const previo = p.avance_pct || 0, nuevo = Math.max(previo, pct);
    const pv = Math.round((p.xp || 0) * (nuevo - previo) / 100 * 0.5);
    const minutos = Math.round(((m.total || 0) - restaAhora()) / 6) / 10;
    const reg = { fecha: new Date().toISOString().slice(0, 19), pct: nuevo, hecho, falta, pv, minutos, origen: 'eneagramator' };
    p.avance_pct = nuevo; p.pv_avance = (p.pv_avance || 0) + pv; p.falta = falta;
    if (pv) m.pvTareas[p.aspecto] = (m.pvTareas[p.aspecto] || 0) + pv;
    if (!m.medias) m.medias = [];
    if (!m.medias.includes(n)) m.medias.push(n);
    m.avances = (m.avances || []).concat([{ punto: n, nombre: p.nombre, aspecto: p.aspecto, pct: nuevo, falta }]);
    avanceEnKP(p, reg, pv);
    K.tic(); K.avisar(`◐ ${nuevo}% · +${pv} Pv · vuelve al final${falta ? ' · falta: ' + falta : ''}`, 4500);
    avanzar();
  }
  async function avanceEnKP(p, reg, pv) {
    const db = K.db, FV = K.FV, asp = p.aspecto; if (!db || !asp) return;
    try {
      const refA = db.collection('aspectos').doc(asp);
      if (p.tipo === 'kp') await refA.collection('tareas').doc(p.id).update({
        avance_pct: p.avance_pct, pv_avance: p.pv_avance, falta: p.falta, avances: FV.arrayUnion(reg), _mod: Date.now() });
      if (pv > 0) await refA.set({ pv: FV.increment(pv), pv_canjeables: FV.increment(pv), _mod: Date.now() }, { merge: true });
    } catch (e) { K.avisar('No se pudo guardar el avance de «' + p.nombre + '» en KP: ' + (e.code || e.message), 6000); }
  }

  // Cierra la tarea en KP como si se hubiera cerrado desde kpweb (pulso incluido para los universos)
  async function cerrarEnKP(p, xp, n) {
    const db = K.db, FV = K.FV, yo = K.yo, ahora = Date.now(), asp = p.aspecto;
    if (!db || !asp) return;
    try {
      const refA = db.collection('aspectos').doc(asp);
      if (p.tipo === 'kp') {
        const refT = refA.collection('tareas').doc(p.id);
        const cierre = { completed: true, color: 'orange', date_completed: K.fechaKP(), _mod: ahora };
        if (asp === yo) await refT.set(Object.assign({ modo_cierre: 'eneagramator' }, cierre), { merge: true });
        else await refT.update(cierre);
      }
      if (xp > 0) await refA.set({ pv: FV.increment(xp), pv_canjeables: FV.increment(xp), _mod: ahora }, { merge: true });
      if (p.tipo === 'kp') await db.collection('pulsos').add({
        type: 'TASK_COMPLETE', event_id: K.uuid().replace(/-/g, ''), pv: xp, user: asp, por: yo, user_color: K.colorDe(asp),
        task_name: p.nombre || '', task_id: p.id, priority: p.prioridad || 'C', days_delayed: 0,
        timestamp: new Date().toISOString(), origen: 'eneagramator', _mod: ahora
      });
    } catch (e) { K.avisar('No se pudo cerrar «' + (p.nombre || 'punto ' + n) + '» en KP: ' + (e.code || e.message), 6000); }
  }

  async function terminar(completa) {
    const m = E.mision; if (!m) return;
    m.terminada = true; pararReloj(); cerrarFlotanteQuest();
    const participantes = Object.keys(m.pvTareas);
    let premioTotal = 0, porCabeza = 0;
    if (completa && participantes.length && (E.premio.base || E.premio.extra)) {
      premioTotal = (E.premio.base || 0) + (E.premio.extra || 0) * participantes.length;
      porCabeza = Math.floor(premioTotal / participantes.length);
      const db = K.db, FV = K.FV;
      participantes.forEach((a) => db.collection('aspectos').doc(a).set({ pv: FV.increment(porCabeza), pv_canjeables: FV.increment(porCabeza), _mod: Date.now() }, { merge: true }).catch(() => { }));
    }
    const pvT = Object.values(m.pvTareas).reduce((a, b) => a + b, 0);
    const dur = Math.round((Date.now() - m.inicio) / 1000);
    const detalle = m.hechos.map((n) => E.puntos[n]).filter((p) => p && p.tipo !== 'pausa').map((p) => ({ aspecto: p.aspecto, nombre: p.nombre, xp: p.xp || 0, libre: p.tipo === 'libre' }));
    const omitidos = m.omitidos.concat((m.medias || []).filter((n) => !m.hechos.includes(n))).map((n) => nombreDe(n) + (E.puntos[n] && E.puntos[n].avance_pct ? ' (◐ ' + E.puntos[n].avance_pct + '%)' : ''));
    const reg = { id: Date.now(), fecha: K.fechaBit(), objetivo: E.objetivo || 'Quest libre', estado: completa ? 'Completada' : 'Terminada a mano',
      duracion: dur, pvTareas: pvT, premio: E.premio.desc || '', premioPv: premioTotal, porCabeza, participantes, detalle, omitidos, por: K.yo };
    logs.unshift(reg); guardarLog();
    // Bitácora Cósmica (compartida), como el historial cósmico del Eneagramator Python
    const lineas = [`⬡ ${reg.estado === 'Completada' ? 'Quest lograda' : 'Quest terminada a mano'} · ${reg.objetivo}`,
      `  Tiempo: ${Math.floor(dur / 60)} min · Pv de tareas: ${pvT}`,
      `  Participantes: ${participantes.join(', ') || 'ninguno'}`]
      .concat(detalle.length ? ['  Cumplido:'].concat(detalle.map((d) => `    - ${d.aspecto}: ${d.nombre} (${d.xp} Pv)`)) : [])
      .concat(omitidos.length ? [`  Omitido: ${omitidos.join(', ')}`] : [])
      .concat(premioTotal ? [`  Recompensa: ${E.premio.desc || 'sin nombre'} · ${premioTotal} Pv (${porCabeza} c/u)`] : []);
    try { await K.db.collection('bitacora_cosmica').add({ username: K.yo, entry: lineas.join('\n'), date: K.fechaBit(), origen: 'eneagramator' }); } catch (e) { }
    // celebración
    if (completa) K.campanas();
    K.abrirHoja(`<div class="enea-victoria"><p class="enea-v1">${completa ? 'Circuito cerrado' : 'Quest terminada'}</p>
      <p class="enea-v2">${esc(reg.objetivo)}</p>
      <div class="enea-v3"><b>+${pvT.toLocaleString('es-CL')} Pv</b><span>de ${detalle.length} tarea${detalle.length === 1 ? '' : 's'} · ${Math.floor(dur / 60)} min</span></div>
      ${premioTotal ? `<div class="enea-v3 oro"><b>+${porCabeza} Pv c/u</b><span>◆ ${esc(E.premio.desc || 'Recompensa')} · ${participantes.map(esc).join(', ')}</span></div>` : ''}
      ${omitidos.length ? `<p class="sub">Quedó pendiente: ${omitidos.map(esc).join(', ')}</p>` : ''}
      <div class="botones"><button id="ev-ok" class="primario">Liberar el eneagrama</button><button id="ev-mantener">Mantener los puntos</button></div></div>`, (h) => {
      h.querySelector('#ev-ok').onclick = () => { liberar(true); K.cerrarHoja(); };
      h.querySelector('#ev-mantener').onclick = () => { liberar(false); K.cerrarHoja(); };
    }, () => { if (E.mision) liberar(false); });
  }
  // Como el «reinicio de clan» de Python: los puntos cumplidos se liberan; lo omitido queda en su sitio
  function liberar(vaciarHechos) {
    const m = E.mision;
    if (m && vaciarHechos) m.hechos.forEach((n) => { delete E.puntos[n]; });
    E.ruta = m && !vaciarHechos ? E.ruta : E.ruta.filter((n) => E.puntos[n]);
    E.mision = null; guardar(); pintarLado();
  }

  // ── panel de la quest en marcha ──
  function htmlMision() {
    const m = E.mision, n = m.ruta[m.idx], p = E.puntos[n] || {};
    const r = restaAhora();
    return `<section class="bloque enea-mision" style="--c:${colorPaso(p)}">
      <div class="em-cab"><span>${(m.ronda || 1) > 1 ? 'Vuelta ' + m.ronda + ' · ' : ''}Paso ${m.idx + 1} de ${m.ruta.length} · punto ${n}</span><span>quedan <b id="em-total">${mmss(restanteQuest())}</b></span></div>
      <div class="em-asp">${p.tipo === 'pausa' ? 'pausa' : esc(p.aspecto || '')}${p.tipo === 'libre' ? ' · libre' : ''}</div>
      <div class="em-nom">${esc(nombreDe(n))}</div>
      ${p.avance_pct || p.falta ? `<div class="em-falta">◐ lleva ${p.avance_pct || 0}%${p.falta ? ' · falta: ' + esc(p.falta) : ''}</div>` : ''}
      <div class="em-reloj ${r <= 0 ? 'fin' : ''}" id="em-reloj">${mmss(Math.ceil(r))}</div>
      <div class="em-barra"><i id="em-barra" style="width:${m.total ? 100 * r / m.total : 0}%"></i></div>
      <div class="em-bot">
        <button id="em-pausa">${m.pausada ? '▶ Seguir' : 'Ⅱ Pausa'}</button>
        <button id="em-omitir">Omitir</button>
        <button id="em-avance" ${p.tipo === 'pausa' ? 'disabled' : ''} title="Avancé una parte: guardar lo hecho y lo que falta, y volver al final">◐ Avance</button>
        <button id="em-cumplir" class="primario">✓ Cumplido</button>
      </div>
      <div class="em-pie">
        <button id="em-flot" class="enlace">Ventana flotante</button>
        <button id="em-fin" class="enlace">Terminar la quest</button>
      </div>
      <ol class="em-lista">${m.ruta.map((x, i) => `<li class="${m.hechos.includes(x) ? 'hecho' : m.omitidos.includes(x) ? 'omit' : i === m.idx ? 'ahora' : (m.medias || []).includes(x) ? 'medias' : ''}"><b>${x}</b> ${(E.puntos[x] || {}).avance_pct ? '◐ ' : ''}${esc(nombreDe(x))}<span>${minutosDe(x)} min</span></li>`).join('')}</ol>
      ${(m.medias || []).length ? `<p class="em-medias">◐ Vuelven al final: ${m.medias.map((x) => esc(nombreDe(x))).join(', ')}</p>` : ''}
      ${E.premio.desc ? `<p class="em-premio">◆ Al cerrar: ${esc(E.premio.desc)}</p>` : ''}
    </section>`;
  }
  function conectarMision() {
    $('#em-pausa').onclick = () => { E.mision.pausada ? reanudar() : pausar(); };
    $('#em-omitir').onclick = omitir;
    $('#em-avance').onclick = hojaAvance;
    $('#em-cumplir').onclick = cumplir;
    $('#em-flot').onclick = () => abrirFlotanteQuest(false);
    $('#em-fin').onclick = async () => {
      const v = await K.opcionesHoja('Terminar la quest', 'Lo cumplido ya sumó sus Pv. Sin cerrar el circuito no hay recompensa del punto 10.', [{ t: 'Terminar ahora', v: 1, pri: 1 }, { t: 'Seguir', v: 0 }]);
      if (v) terminar(false);
    };
  }

  // ── ventana flotante (la misma de kpweb) ──
  const F = () => window.Flotante;
  function estadoFlot(r) {
    const m = E.mision, n = m.ruta[m.idx], p = E.puntos[n] || {};
    return { nombre: nombreDe(n), resta: Math.ceil(r), total: m.total || 1, color: colorPaso(p), final: r <= 0,
      aspecto: `paso ${m.idx + 1}/${m.ruta.length} · ${p.tipo === 'pausa' ? 'pausa' : p.aspecto || ''}`, tipo: 'quest',
      etiquetas: { distraccion: 'omitir', listo: 'cumplido' } };
  }
  function pintarFlotante(r) { if (F() && F().abierto() && E.mision && !E.mision.terminada) F().pintar(estadoFlot(r)); }
  async function abrirFlotanteQuest(alIniciar) {
    const f = F(); if (!f || !E.mision) return;
    f.alAccion((a) => { if (a === 'listo') cumplir(); else if (a === 'distraccion') omitir(); });
    if (f.soporte() === 'video' || f.soporte() === 'webkit') f.preparar();
    f.pintar(estadoFlot(restaAhora()));
    const ok = await f.abrir();
    if (!ok && !alIniciar) K.avisar('Este navegador no permite la ventana flotante. Usa Chrome.');
  }
  function cerrarFlotanteQuest() { const f = F(); if (!f) return; try { f.cerrar(); } catch (e) { } f.alAccion(K.alAccionKP); }

  // ══ bitácora de campañas ═══════════════════════════════════════
  function verBitacora() {
    K.abrirHoja(`<h2>Bitácora de quests</h2>
      ${logs.length ? `<div class="enea-log">${logs.slice(0, 40).map((l, i) => `<details ${i === 0 ? 'open' : ''}><summary><b>${esc(l.objetivo)}</b><span>${esc(l.fecha)} · ${esc(l.estado)} · +${l.pvTareas + (l.porCabeza || 0) * (l.participantes || []).length} Pv</span></summary>
        <ul>${(l.detalle || []).map((d) => `<li>${esc(d.aspecto)}: ${esc(d.nombre)} <small>(${d.xp} Pv${d.libre ? ' · libre' : ''})</small></li>`).join('')}</ul>
        ${(l.omitidos || []).length ? `<p class="sub">Omitido: ${l.omitidos.map(esc).join(', ')}</p>` : ''}
        ${l.premioPv ? `<p class="sub">◆ ${esc(l.premio || 'Recompensa')}: ${l.premioPv} Pv (${l.porCabeza} c/u)</p>` : ''}
        <p class="sub">${Math.floor((l.duracion || 0) / 60)} min · participantes: ${(l.participantes || []).map(esc).join(', ') || '—'}</p></details>`).join('')}</div>`
        : '<p class="sub">Aún no hay quests cerradas en este dispositivo. Cada quest también queda en la Bitácora Cósmica.</p>'}
      <div class="botones"><button id="el-ok" class="primario">Cerrar</button></div>`, (h) => { h.querySelector('#el-ok').onclick = K.cerrarHoja; });
  }

  // ══ entrada ═════════════════════════════════════════════════════
  function abrir() {
    if (!montado) montar();
    escucharPendientes();
    pintarLado(); animar();
    if (E.mision && !E.mision.terminada) reloj();
  }
  // si se recargó la página en medio de una quest, el reloj sigue (la hoja de fin aparece al entrar)
  if (E.mision && !E.mision.terminada) setTimeout(() => { if (K.yo) reloj(); }, 1500);
  window.Eneagramator = { abrir, estado: () => E, _forzarPendientes: escucharPendientes };
})();
