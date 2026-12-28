// Killer Pendiente — app web (celular y PC). Mismos datos que KP del PC vía Firebase.
// Reglas de premiación idénticas a kp828.py:
//   · nivel: costo(N→N+1) = 50·N·(N+1)
//   · calibración al cerrar con el timer: sobraba ≥50% → x1.5 · ≥20% → x1.2 · cada extensión pedida → x0.85
//     (si el reloj llegó a 00:00 no hay bono por adelantarse)
//   · "listo" antes de max(60 s, 5% del tiempo) → ¿dónde lo hiciste? (en mi vida / aquí / volver)
//   · cierre "en mi vida": sin multiplicador de calibración
//   · objetivo semanal: los Pv van a todos los aspectos (salvo Dios) y se marca completado en todos
//   · recompensas (is_reward / prioridad R): se usan, no dan Pv; si tienen duración abren un timer
(function () {
  'use strict';

  // ══ reglas de KP (kp828.py) ══════════════════════════════════════
  const NIVEL_XP_BASE = 50;
  const BONUS_TEMPRANO_ALTO = 1.5;     // sobraba 50% o más del tiempo del timer
  const BONUS_TEMPRANO_MEDIO = 1.2;    // sobraba entre 20% y 50%
  const PENALIZACION_POR_EXTENSION = 0.85;
  const CIERRE_DETECTADO_SEG = 60;
  const CIERRE_DETECTADO_FRACCION = 0.05;
  const SEG_CALENTAMIENTO = 120;       // "Solo 2 minutos" (umbral; no cambia las reglas de Pv)

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dos = (n) => String(n).padStart(2, '0');
  const ahoraMs = () => Date.now();
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'w' + Math.random().toString(16).slice(2) + Date.now().toString(16));
  const azar = (a) => a[Math.floor(Math.random() * a.length)];
  const mmss = (s) => `${dos(Math.floor(s / 60))}:${dos(s % 60)}`;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let db, auth, FV;
  let nube, cuenta = null;   // nube = raíz de Firestore · cuenta = usuario de Google con espacio propio
  const llaveLocal = () => (cuenta ? yo + '-' + cuenta.uid.slice(0, 6) : yo);   // lo local no se mezcla entre cuentas
  let yo = null;
  const st = { ajenas: {},
    aspectos: {}, tareas: {}, general: [], privEnv: {}, privRec: {}, correosRec: {}, correosEnv: {}, dhana: {},
    sala: 'General', bandeja: 'entrada', verCompletadas: false, desuscribir: [], filtro: 'todas',
    panel: 'ahora', red: 'chat', sugerida: 0,
    bitP: {}, bitC: {}, bitG: {}, inv: {}, movs: {}, premios: [], bo: 'mundos', mega: { activa: null, historial: [] }, bit: 'personal', bitModo: 'general', bitBuscar: ''
  };

  // ══ preferencias locales ═════════════════════════════════════════
  const PREF0 = { flotar: true, miniUniversos: true, sonido: true, pantalla: true, tema: 'auto', orden: 'priority', ordenDesc: true };
  let pref = Object.assign({}, PREF0);
  try { pref = Object.assign(pref, JSON.parse(localStorage.getItem('kp_prefs') || '{}')); } catch (e) { }
  const guardarPref = () => { try { localStorage.setItem('kp_prefs', JSON.stringify(pref)); } catch (e) { } };

  // ══ fechas (mismos formatos que KP) ══════════════════════════════
  function fechaKP(d = new Date()) { return `${dos(d.getDate())}-${dos(d.getMonth() + 1)}-${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`; }
  function fechaDia(d = new Date()) { return `${dos(d.getDate())}-${dos(d.getMonth() + 1)}-${d.getFullYear()}`; }
  function fechaISO(d = new Date()) { return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`; }
  function leerFecha(s) {
    if (!s) return null;
    let m = /^(\d{2})-(\d{2})-(\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    return null;
  }
  function diasDesde(s) { const d = leerFecha(s); return d ? Math.max(0, Math.floor((Date.now() - d) / 86400000)) : 0; }

  // ══ cálculos de KP ═══════════════════════════════════════════════
  function nivel(xp) {
    let n = 1, resto = xp || 0, sig = NIVEL_XP_BASE * n * (n + 1);
    while (resto >= sig) { resto -= sig; n += 1; sig = NIVEL_XP_BASE * n * (n + 1); }
    return { n, resto, sig };
  }
  function presion(t) {
    const dias = diasDesde(t.date_added);
    const peso = { A: 3, B: 2, C: 1 }[t.priority] || 1;
    const pv = Math.min(t.xp || 0, 100);
    return Math.round(dias * peso * (1 + (t.delays || 0) * 0.3) * (1 + pv / 200));
  }
  function colorPresion(p) {
    const k = Math.min(1, Math.log1p(p) / Math.log1p(400));
    const a = [88, 196, 106], b = [245, 200, 66], c = [150, 20, 40];
    const mezcla = (x, y, q) => x.map((v, i) => Math.round(v + (y[i] - v) * q));
    const r = k < 0.5 ? mezcla(a, b, k * 2) : mezcla(b, c, (k - 0.5) * 2);
    return `rgb(${r.join(',')})`;
  }
  function multiplicadorCalibracion(t, fraccionRestante) {
    let m = 1;
    if (fraccionRestante >= 0.5) m *= BONUS_TEMPRANO_ALTO;
    else if (fraccionRestante >= 0.2) m *= BONUS_TEMPRANO_MEDIO;
    const ap = t.delays || 0;
    if (ap > 0) m *= Math.pow(PENALIZACION_POR_EXTENSION, ap);
    return m;
  }
  const esPremio = (t) => !!(t && (t.is_reward || t.priority === 'R'));
  const otros = () => Object.keys(st.aspectos).filter((u) => u !== yo && u !== 'Dios').sort();
  const _cc = document.createElement('canvas').getContext('2d'), _hex = {};
  function hex6(c) {                    // cualquier color CSS → #rrggbb (el canvas lo necesita así)
    if (!c) return '#7dffb0';
    if (_hex[c]) return _hex[c];
    _cc.fillStyle = '#7dffb0'; _cc.fillStyle = String(c);
    const v = /^#[0-9a-f]{6}$/i.test(_cc.fillStyle) ? _cc.fillStyle : '#7dffb0';
    return (_hex[c] = (v.toLowerCase() === '#000000' ? '#7dffb0' : v));   // negro = sin color en KP
  }
  const colorDe = (u) => hex6(st.aspectos[u] && st.aspectos[u].color);
  const miAspecto = () => st.aspectos[yo] || {};
  const refYo = () => db.collection('aspectos').doc(yo);
  // una tarea de otro aspecto (◈ De todos) se guarda en su dueño
  const esAjena = (id) => !!(id && !st.tareas[id] && st.ajenas[id]);
  const refTarea = (id, u) => db.collection('aspectos').doc(u || (esAjena(id) ? st.ajenas[id].aspecto : yo)).collection('tareas').doc(id);

  // ══ palabras ═════════════════════════════════════════════════════
  const FRASES_AHORA = [
    'No hay que ganar la guerra hoy. Solo esta batalla.',
    'Dos minutos bastan para cruzar el umbral.',
    'EgoSombra no soporta un pendiente cerrado.',
    'El cuerpo sabe empezar antes de que la mente esté lista.',
    'York lo vio desde 2044: el que empieza ya cambió el futuro.',
    'La Colmena espera que lo dejes para mañana.',
    'Una sola cosa. Bien hecha. Ahora.'
  ];
  const ALIENTO = [
    'Respira. Vuelve a la hoja. La espada sigue en tu mano.',
    'Distraerse es humano. Volver es el entrenamiento.',
    'Cada retorno vale más que la perfección.',
    'Mushin: solo esto, ahora.',
    'Lo que haces ahora le llega a York.',
    'No es contra ti. Es a favor de lo que viene.',
    'El foco no se tiene: se recupera, una y otra vez.'
  ];
  const CIERRE = [
    'Un pendiente menos en la Colmena.',
    'El Sol de la Voluntad creció un poco.',
    'Esa gestalt se cerró. Siente el espacio que dejó.',
    'EgoSombra perdió una hebra.',
    'El tú de mañana te lo agradece.',
    'Esto es poder personal: hacer lo que dijiste.',
    'Lo hecho ya no se puede deshacer. Es tuyo.'
  ];
  const YORK = [
    'Las cosas pequeñas sostuvieron todo. Sigue.',
    'Aquí recordamos el día en que dejaste de castigarte y empezaste a cerrar.',
    'La Colmena nunca entendió esto: un acto terminado no se puede disolver.',
    'Cada tarea que cierras abre una ruta que aquí ya existe.',
    'Tu voluntad de hoy es la energía con que encendemos las ciudades.'
  ];

  // ══ utilidades de interfaz ═══════════════════════════════════════
  function avisar(txt, ms = 2600) {
    const a = $('#aviso'); a.textContent = txt; a.classList.remove('oculto');
    clearTimeout(avisar._t); avisar._t = setTimeout(() => a.classList.add('oculto'), ms);
  }
  let alCerrarHoja = null;
  function abrirHoja(html, alMontar, alCerrar) {
    if (alCerrarHoja) { const f = alCerrarHoja; alCerrarHoja = null; f(); }
    $('#hoja').innerHTML = html; $('#hoja').classList.remove('oculto'); $('#velo').classList.remove('oculto');
    alCerrarHoja = alCerrar || null;
    if (alMontar) alMontar($('#hoja'));
  }
  function cerrarHoja() {
    $('#hoja').classList.add('oculto'); $('#velo').classList.add('oculto'); $('#hoja').innerHTML = '';
    if (alCerrarHoja) { const f = alCerrarHoja; alCerrarHoja = null; f(); }
  }
  $('#velo').onclick = cerrarHoja;

  // pregunta con botones en la hoja; devuelve el valor (o undefined si se cierra)
  function opcionesHoja(titulo, texto, opciones) {
    return new Promise((res) => {
      let listo = false;
      abrirHoja(`<h2>${esc(titulo)}</h2>${texto ? `<p class="sub">${esc(texto)}</p>` : ''}
        <div class="botones">${opciones.map((o, i) => `<button data-i="${i}" class="${o.pri ? 'primario' : ''}">${esc(o.t)}</button>`).join('')}</div>`,
        (h) => h.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => { listo = true; cerrarHoja(); res(opciones[+b.dataset.i].v); }),
        () => { if (!listo) res(undefined); });
    });
  }
  // en PC con la ventana flotante abierta, pregunta ahí mismo; si no, en la hoja
  async function preguntaFlex(titulo, texto, opciones) {
    if (window.Flotante && Flotante.interactivo()) {
      const v = await Flotante.preguntar(titulo, texto, opciones);
      if (v !== undefined) return v;
    }
    return opcionesHoja(titulo, texto, opciones);
  }
  function pedirMinutos(titulo, texto) {
    return new Promise(async (res) => {
      if (window.Flotante && Flotante.interactivo()) {
        const v = await Flotante.preguntar(titulo, texto, [5, 10, 15, 25].map((m) => ({ t: m + ' min', v: m })).concat([{ t: 'ninguno', v: 0 }]));
        if (v !== undefined) { res(v > 0 ? v : null); return; }
      }
      let listo = false;
      abrirHoja(`<h2>${esc(titulo)}</h2><p class="sub">${esc(texto)}</p>
        <div class="opciones">${[5, 10, 15, 25, 45].map((m) => `<button data-m="${m}">${m} min</button>`).join('')}</div>
        <label>Otro<input id="h-num" type="number" min="1" inputmode="numeric"></label>
        <div class="botones"><button class="primario" id="h-ok">Aceptar</button><button id="h-no">Cancelar</button></div>`, (h) => {
        const fin = (v) => { listo = true; cerrarHoja(); res(v); };
        h.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => fin(+b.dataset.m));
        h.querySelector('#h-ok').onclick = () => { const v = parseInt(h.querySelector('#h-num').value, 10); fin(v > 0 ? v : null); };
        h.querySelector('#h-no').onclick = () => fin(null);
      }, () => { if (!listo) res(null); });
    });
  }

  // ══ sonido y tacto ═══════════════════════════════════════════════
  let audio = null;
  function ac() { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); return audio; }
  function tono(f, g, d, t0 = 0, tipo = 'sine') {
    const a = ac(), t = a.currentTime + t0, o = a.createOscillator(), v = a.createGain();
    o.frequency.value = f; o.type = tipo;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v).connect(a.destination); o.start(t); o.stop(t + d + 0.1);
  }
  function gong() {
    if (pref.sonido) { try { [[110, .5, 7], [220.5, .28, 5], [303, .2, 4], [418, .12, 3], [592, .08, 2.2]].forEach(([f, g, d]) => tono(f, g, d)); } catch (e) { } }
    if (navigator.vibrate) navigator.vibrate([300, 120, 300]);
  }
  function campanas() {             // acorde ascendente breve: cierre
    if (pref.sonido) { try { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tono(f, .12, 1.4, i * .07, 'triangle')); } catch (e) { } }
    if (navigator.vibrate) navigator.vibrate([20, 40, 60]);
  }
  function tic() { if (navigator.vibrate) navigator.vibrate(12); }

  // ══ partículas (detonación) ══════════════════════════════════════
  const fx = $('#fx'), fxc = fx.getContext('2d');
  let parts = [], fxOn = false;
  function tamFx() { const r = devicePixelRatio || 1; fx.width = innerWidth * r; fx.height = innerHeight * r; fxc.setTransform(r, 0, 0, r, 0, 0); }
  addEventListener('resize', tamFx); tamFx();
  function detonar(n = 110) {
    if (reducido) return;
    const cx = innerWidth / 2, cy = innerHeight * 0.42, cols = [colorDe(yo), '#7dffb0', '#ffffff', '#ffd27a'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 7;
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: 1.5 + Math.random() * 3, c: azar(cols), v: 1 });
    }
    if (!fxOn) { fxOn = true; requestAnimationFrame(pasoFx); }
  }
  function pasoFx() {
    fxc.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.v > 0.02);
    parts.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.vx *= 0.985; p.v *= 0.975;
      fxc.globalAlpha = p.v; fxc.fillStyle = p.c; fxc.beginPath(); fxc.arc(p.x, p.y, p.r, 0, 7); fxc.fill();
    });
    fxc.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(pasoFx); else { fxOn = false; fxc.clearRect(0, 0, innerWidth, innerHeight); }
  }

  // ══ tema ═════════════════════════════════════════════════════════
  const TEMAS = ['auto', 'noche', 'amanecer', 'sol', 'washi', 'morado', 'beskar', 'ambar'];
  const SKINS = {
    auto: ['Según la hora', 'amanecer · sol · noche', ['#070b09', '#7dffb0', '#ffd27a']],
    noche: ['Noche', 'oscuro, el color de tu aspecto', ['#070b09', '#e6efe9', '#7dffb0']],
    amanecer: ['Amanecer', 'cálido y suave', ['#120b07', '#ffeedd', '#ffd27a']],
    sol: ['Sol · fósforo', 'alto contraste para el reflejo', ['#000000', '#b9ffcf', '#00ff66']],
    washi: ['Washi', 'papel japonés, sumi y bermellón · tu color en los detalles', ['#f4ecdc', '#22201b', '#b7282e']],
    morado: ['Morado', 'violeta profundo · tu color en los detalles', ['#120a1f', '#efe6ff', '#b07cff']],
    beskar: ['Beskar', 'acero frío · tu color en los detalles', ['#0c1014', '#dfe6ec', '#8fb8d0']],
    ambar: ['Ámbar', 'terminal ámbar · tu color en los detalles', ['#0d0904', '#ffd9a0', '#ffb347']]
  };
  function pintarSkins() {
    const c = $('#aj-skins'); if (!c) return;
    c.innerHTML = TEMAS.map((k) => { const [n, d, col] = SKINS[k];
      return `<button data-skin="${k}" class="skin ${pref.tema === k ? 'activa' : ''}" aria-pressed="${pref.tema === k}">
        <span class="muestra">${col.map((x) => `<i style="background:${x}"></i>`).join('')}</span><b>${n}</b><small>${d}</small></button>`; }).join('');
    c.querySelectorAll('[data-skin]').forEach((b) => b.onclick = () => { pref.tema = b.dataset.skin; guardarPref(); aplicarTema(); pintarSkins(); tic(); });
  }
  // la paleta entera nace del color del aspecto (armonia.js)
  let _armonia = '';
  function armonizar() {
    const t = document.documentElement.dataset.tema, c = yo ? colorDe(yo) : '#7dffb0';
    if (_armonia === c + t || !window.KPArmonia) return;
    _armonia = c + t; KPArmonia.aplicar(c, t);
    try { Flotante.armonia && Flotante.armonia(KPArmonia.actual.v); } catch (e) { }
  }
  function temaPorHora() { const h = new Date().getHours(); return h >= 5 && h < 9 ? 'amanecer' : h >= 9 && h < 18 ? 'sol' : 'noche'; }
  function aplicarTema() {
    const t = pref.tema === 'auto' || !TEMAS.includes(pref.tema) ? temaPorHora() : pref.tema;
    document.documentElement.dataset.tema = t;
    armonizar();
    $('#b-tema').title = 'Skin: ' + (SKINS[pref.tema] || SKINS.auto)[0] + (pref.tema === 'auto' ? ' (' + t + ')' : '');
  }
  $('#b-tema').onclick = () => { if (!TEMAS.includes(pref.tema)) pref.tema = 'auto'; pref.tema = TEMAS[(TEMAS.indexOf(pref.tema) + 1) % TEMAS.length]; guardarPref(); aplicarTema(); pintarSkins(); avisar('Skin: ' + SKINS[pref.tema][0]); };
  aplicarTema(); pintarSkins(); setInterval(aplicarTema, 10 * 60000);

  // ══ entrada ══════════════════════════════════════════════════════
  function iniciar() {
    const cfg = window.KP_FIREBASE || {};
    if (!cfg.apiKey || String(cfg.apiKey).indexOf('PEGA') === 0) { $('#e-error').textContent = 'Falta configurar Firebase en config.js.'; return; }
    firebase.initializeApp(cfg);
    auth = firebase.auth(); nube = db = firebase.firestore(); FV = firebase.firestore.FieldValue;
    // En celulares y redes con proxy el canal en vivo a veces se queda mudo: que detecte solo si debe usar long-polling
    try { db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { }
    db.enablePersistence({ synchronizeTabs: true }).catch((e) => { st.sinPersistencia = (e && e.code) || true; });
    // La sesión de Firebase se comparte con kpmovil (mismo dominio). Al abrir la app no se entra sola:
    // se pregunta "Continuar como X" o "Entrar con otro aspecto". Tras escribir correo y clave, se entra directo.
    let primera = true;
    auth.onAuthStateChanged(async (u) => {
      const alAbrir = primera; primera = false;
      if (!u) { try { localStorage.removeItem('kp-nube-sesion'); } catch (e) { } if (yo) { location.reload(); return; }   // al salir no queda nada en memoria para la cuenta siguiente
        salirDeApp(); db = nube; cuenta = null; window.Sinapsis.reposo(); mostrarFormulario(); return; }
      try {
        // Sin señal (avión) no se puede refrescar el token: se usa el aspecto ya conocido en este dispositivo
        let asp = null;
        try { const tok = await u.getIdTokenResult(navigator.onLine); asp = tok.claims && tok.claims.aspecto; }
        catch (err) { if (!Sinapsis.recordado(u.uid)) { try { asp = localStorage.getItem('kp-nube-sesion'); } catch (x) { } if (!asp) throw err; } }
        if (asp) { try { localStorage.setItem('kp-nube-sesion', asp); } catch (e) { } }   // los universos (kp-nube.js) saben que hay sesión
        db = nube; cuenta = null;
        if (!asp && Sinapsis.esGoogle(u)) {                // cuenta con espacio propio
          cuenta = u; db = Sinapsis.espacio(nube, u.uid);
          Sinapsis.registrar(nube, u);
          const propio = await Sinapsis.aspectoPropio(db, u);
          if (!auth.currentUser || auth.currentUser.uid !== u.uid) return;
          try { localStorage.setItem('kp-nube-sesion', propio); } catch (e) { }
          entrarApp(propio); return;
        }
        if (asp) guardarEnLlavero(asp, u);
        if (asp && cambioPendiente === asp) { cambioPendiente = null; entradaExplicita = true; }
        if (!asp) { $('#e-error').textContent = 'Esta cuenta no está ligada a un aspecto. Créala con: python kp_nube.py crear-cuenta'; auth.signOut(); return; }
        if (alAbrir && !entradaExplicita) { ofrecerContinuar(asp); return; }
        entrarApp(asp);
      } catch (e) { $('#e-error').textContent = 'No se pudo entrar: ' + e.message; }
    });
  }
  let entradaExplicita = false;

  // ── Llavero: los aspectos que ya entraron en este dispositivo ──────────────
  // Firebase guarda cada sesión por nombre de app. Copiamos la sesión del aspecto a una app «kp-llave-<aspecto>»
  // (sin guardar ninguna contraseña) y, para cambiar, la devolvemos a la app principal con updateCurrentUser.
  // Así un universo puede decir «inicia esta tarea de Ralok» y kpweb se cambia sola a Ralok y enciende el timer.
  let cambioPendiente = null;
  const leerLlavero = () => { try { return JSON.parse(localStorage.getItem('kp-llavero') || '[]'); } catch (e) { return []; } };
  const escribirLlavero = (l) => { try { localStorage.setItem('kp-llavero', JSON.stringify([...new Set(l)])); } catch (e) { } };
  const nombreLlave = (a) => 'kp-llave-' + String(a).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  function appLlave(a) { return firebase.apps.find((x) => x.name === nombreLlave(a)) || firebase.initializeApp(window.KP_FIREBASE, nombreLlave(a)); }
  function usuarioDeLlave(a) {
    const au = appLlave(a).auth();
    return new Promise((ok) => { const off = au.onAuthStateChanged((u) => { off(); ok(u); }); setTimeout(() => ok(au.currentUser), 4000); });
  }
  async function guardarEnLlavero(asp, u) {
    try {
      const au = appLlave(asp).auth();
      if (!au.currentUser || au.currentUser.uid !== u.uid) await au.updateCurrentUser(u);
      escribirLlavero(leerLlavero().concat(asp));
    } catch (e) { console.warn('[KP] llavero', e.message); }
  }
  // → true si el cambio se hizo; false si ese aspecto nunca entró en este dispositivo
  async function cambiarA(asp) {
    if (asp === yo) return true;
    if (cuenta) { if (!st.aspectos[asp]) return false; cambiarPropio(asp); return true; }
    if (!leerLlavero().includes(asp)) return false;
    const u = await usuarioDeLlave(asp);
    if (!u) { escribirLlavero(leerLlavero().filter((x) => x !== asp)); return false; }
    cambioPendiente = asp; salirDeApp();
    try { await auth.updateCurrentUser(u); return true; }
    catch (e) { cambioPendiente = null; console.warn('[KP] cambiar', e.message); return false; }
  }
  // En una cuenta propia todos los aspectos son de la misma sesión: se cambia sin contraseña
  function cambiarPropio(asp) { Sinapsis.recordar(cuenta.uid, asp); salirDeApp(); entrarApp(asp); }
  // Gmail base: el de config.js o, si no está, el que este navegador aprendió en la primera entrada con correo completo
  function correoBase() {
    const c = (window.KP_CORREO_BASE || '').trim();
    if (c.includes('@')) return c;
    try { return localStorage.getItem('kp_correo_base') || ''; } catch (e) { return ''; }
  }
  function aprenderBase(correo) {
    const m = /^([^@+]+)(?:\+[^@]*)?@(.+)$/.exec((correo || '').trim());
    if (m) { try { localStorage.setItem('kp_correo_base', m[1] + '@' + m[2]); } catch (e) { } }
  }
  // "Ralok" → gmail+ralok@gmail.com (misma regla de alias que crear_cuentas.py y kpmovil)
  function correoDe(txt) {
    txt = (txt || '').trim();
    const base = correoBase();
    if (txt.includes('@') || !base.includes('@')) return txt;
    const alias = txt.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'aspecto';
    const [local, dominio] = base.split('@');
    return local.split('+')[0] + '+' + alias + '@' + dominio;
  }
  function mostrarFormulario() {
    $('#e-recordado').classList.add('oculto'); $('#f-entrada').classList.remove('oculto');
  }
  function ofrecerContinuar(asp) {
    $('#e-nombre').textContent = asp;
    $('#e-recordado').classList.remove('oculto'); $('#f-entrada').classList.add('oculto');
    $('#e-continuar').onclick = () => { entradaExplicita = true; entrarApp(asp); };
    $('#e-otro').onclick = async () => { entradaExplicita = true; await auth.signOut(); mostrarFormulario(); setTimeout(() => $('#e-correo').focus(), 50); };
  }
  $('#f-entrada').onsubmit = async (ev) => {
    ev.preventDefault(); $('#e-error').textContent = ''; entradaExplicita = true;
    try {
      const correo = correoDe($('#e-correo').value);
      await auth.signInWithEmailAndPassword(correo, $('#e-clave').value);
      if (correo.includes('@')) aprenderBase(correo);
    }
    catch (e) { $('#e-error').textContent = correoBase().includes('@') || $('#e-correo').value.includes('@') ? 'Aspecto o contraseña incorrectos.' : 'La primera vez en este navegador entra con tu correo completo (por ejemplo tucorreo+ralok@gmail.com). Desde ahí basta con el nombre del aspecto.'; }
  };
  function salirDeApp() {
    st.desuscribir.forEach((f) => { try { f(); } catch (e) { } }); st.desuscribir = [];
    Object.values(ordenesAjenas).forEach((f) => { try { f(); } catch (e) { } }); ordenesAjenas = {};
    Object.values(oidosAjenos).forEach((f) => { try { f(); } catch (e) { } }); oidosAjenos = {}; st.ajenas = {};
    yo = null; $('#v-app').classList.remove('activa'); $('#v-entrada').classList.add('activa');
    armonizar();
  }
  const mapa = (s) => { const m = {}; s.docs.forEach((d) => { m[d.id] = d.data(); }); return m; };

  function entrarApp(asp) {
    yo = asp;
    $('#v-entrada').classList.remove('activa'); $('#v-app').classList.add('activa');
    const oir = (q, fn) => st.desuscribir.push(q.onSnapshot(fn, (e) => console.warn('[KP]', e.message)));
    st.desuscribir.push(db.collection('aspectos').doc(asp).onSnapshot({ includeMetadataChanges: true }, (d) => {
      const viva = !d.metadata.fromCache;
      if (viva !== !!st.nubeViva) { st.nubeViva = viva; encenderEneagramas(); }
    }, () => { st.nubeViva = false; encenderEneagramas(); }));
    oir(db.collection('aspectos'), (s) => {
      st.aspectos = {}; s.docs.forEach((d) => { st.aspectos[d.id] = d.data(); });
      escucharOrdenesAjenas(); escucharAjenas();
      armonizar();
      pintarCabecera(); pintarSer(); pintarSalas(); pintarChat(); pintarAhora(); pintarBanco(); pintarBotica(); guardarHuevoLuego();
      Flotante.refrescarMini();
    });
    oir(refYo().collection('tareas'), (s) => {
      st.desdeCopia = false; st.tareas = {}; s.docs.forEach((d) => { const t = d.data(); if (!t._borrada) st.tareas[d.id] = Object.assign({ id: d.id }, t); });
      pintarCampo(); pintarAhora(); pintarSer(); guardarHuevoLuego(); red();
      if (timer) pintarTimer();
      Flotante.refrescarMini();
      ordenesDeInicio();
    });
    oir(db.collection('chat_general').orderBy('timestamp').limitToLast(300), (s) => { st.general = s.docs.map((d) => d.data()); pintarChat(); pintarSalas(); });
    oir(db.collection('chat_privado').where('sender', '==', yo), (s) => { st.privEnv = mapa(s); pintarChat(); });
    oir(db.collection('chat_privado').where('recipient', '==', yo), (s) => { st.privRec = mapa(s); pintarChat(); pintarSalas(); });
    oir(db.collection('correos').where('recipient', '==', yo), (s) => { st.correosRec = mapa(s); pintarCorreos(); });
    oir(db.collection('correos').where('sender', '==', yo), (s) => { st.correosEnv = mapa(s); pintarCorreos(); });
    oir(db.collection('bitacora').where('username', '==', yo), (s) => { st.bitP = mapa(s); pintarBitacora(); });
    oir(db.collection('bitacora_cosmica').orderBy('date').limitToLast(500), (s) => { st.bitC = mapa(s); pintarBitacora(); });
    oir(refMega(), (d) => {
      const v = d.exists ? d.data() : null;
      st.mega = { activa: (v && v.activa) || null, historial: (v && v.historial) || [] };
      pintarMega(); if (timer) pintarTimer();
    });
    oir(db.collection('gran_bitacora').orderBy('date').limitToLast(500), (s) => { st.bitG = mapa(s); pintarBitacora(); });
    oir(refYo().collection('inventario'), (s) => { st.inv = mapa(s); pintarBotica(); });
    oir(refYo().collection('movimientos').orderBy('fecha').limitToLast(120), (s) => { st.movs = mapa(s); pintarBanco(); });
    oir(db.collection('botica').doc('premios'), (d) => { st.premios = (d.exists && d.data().lista) || []; pintarBotica(); });
    oir(db.collection('dhana').where('aspecto', '==', yo), (s) => { st.dhana = mapa(s); pintarZazen(); pintarCabecera(); pintarSer(); guardarHuevoLuego(); });
    irA(st.panel || 'ahora');
    cargarSesiones();
    reanudarTimer();
    reanudarZazen();
    pintarAjustes();
    Respaldo.iniciar({ aspecto: llaveLocal(), dar: huevo, avisar, alCambiar: red, sinPersistencia: () => !!st.sinPersistencia }).then(() => { if (!navigator.onLine) { Respaldo.pendiente(true); copiaSiVacio(); } else subirPendiente(); });
  }

  // Arrancar sin señal y sin caché de Firestore: se muestra la copia local en vez de una app vacía (solo lectura de lo ya guardado)
  function copiaSiVacio() {
    setTimeout(async () => {
      if (!yo || Object.keys(st.tareas).length) return;
      const h = await Respaldo.leerLocal(llaveLocal()); if (!h || !h.tareas || !h.tareas.length) return;
      h.tareas.forEach((t) => { if (t && t.id) st.tareas[t.id] = t; });
      if (!st.aspectos[yo]) { const m = h.metricas || {}; st.aspectos[yo] = { pv: m.pv_total || 0, pv_canjeables: m.pv_canjeables || 0, mu: m.mu || 0 }; }
      st.desdeCopia = true;
      try { pintarCabecera(); pintarAhora(); pintarCampo(); pintarSer(); } catch (e) { console.warn('[KP] copia', e.message); }
      avisar('Sin señal · mostrando tu copia local', 4500);
    }, 2500);
  }

  function red() {
    const on = navigator.onLine;
    const espera = on && !!(window.Respaldo && Respaldo.estado().pendiente);
    $('#c-red').classList.toggle('fuera', !on);
    $('#c-red').classList.toggle('espera', espera);
    $('#c-red').title = on ? (espera ? 'subiendo lo guardado sin señal' : 'en línea') : 'sin señal · se guarda aquí y se sube al volver';
  }
  // Sin señal todo queda en cola (Firestore) y en la copia local; al volver se confirma cuando ya llegó a la nube
  let huboSinSenal = !navigator.onLine;
  function subirPendiente() {
    if (!db || !huboSinSenal) return;
    Respaldo.pendiente(true);
    db.waitForPendingWrites().then(() => {
      huboSinSenal = false; Respaldo.pendiente(false);
      avisar('Todo lo guardado sin señal ya está en la nube');
      if (yo) guardarHuevoLuego();
    }).catch(() => { });
  }
  addEventListener('online', () => { red(); encenderEneagramas(); avisar('De vuelta en línea · subiendo lo guardado'); subirPendiente(); Respaldo.pintar(); });
  addEventListener('offline', () => { huboSinSenal = true; Respaldo.pendiente(true); red(); st.nubeViva = false; encenderEneagramas(); avisar('Sin señal · todo se guarda aquí y se sube al volver'); Respaldo.pintar(); });

  // ══ navegación ═══════════════════════════════════════════════════
  function irA(panel) {
    st.panel = panel;
    $$('.navegacion button').forEach((x) => x.classList.toggle('activa', x.dataset.panel === ({ botica: 'taller', banco: 'taller', enea: 'taller' }[panel] || panel)));
    $$('.panel').forEach((p) => p.classList.toggle('activa', p.id === 'p-' + panel));
    document.body.classList.toggle('dual', (panel === 'ahora' || panel === 'campo') && innerWidth >= 980);
    if (panel === 'red' && st.red === 'chat') { marcarLeido(st.sala); pintarChat(true); }
    if (panel === 'ser') animarSol();
    if (panel === 'taller' && !$('#en-taller').firstChild) montarEneagrama($('#en-taller'));
    if (panel === 'enea' && window.Eneagramator) window.Eneagramator.abrir();
    scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' });
  }
  $$('.navegacion button').forEach((b) => b.onclick = () => { tic(); irA(b.dataset.panel); });
  addEventListener('resize', () => document.body.classList.toggle('dual', (st.panel === 'ahora' || st.panel === 'campo') && innerWidth >= 980));
  // ── Menú de cuenta arriba a la izquierda (como Gmail): quién eres, cambiar de aspecto, cerrar sesión ──
  function cerrarMenuCuenta() { $('#menu-cuenta').classList.add('oculto'); $('#c-quien').setAttribute('aria-expanded', 'false'); }
  function abrirMenuCuenta() {
    const m = $('#menu-cuenta'), u = auth && auth.currentUser, a = miAspecto() || {};
    // otros aspectos a un toque: en cuenta propia todos; si no, los que ya entraron en este dispositivo
    const otros = (cuenta ? Object.keys(st.aspectos) : leerLlavero()).filter((x) => x !== yo).sort((x, y) => x.localeCompare(y, 'es'));
    const ini = (n) => esc(String(n || '?').trim().charAt(0).toUpperCase());
    m.innerHTML = `<div class="mc-yo"><span class="mc-av" style="background:${esc(colorDe(yo))}">${ini(yo)}</span>
        <div><b>${esc(yo)}</b><span>${esc((u && u.email) || '')}</span><span>Nivel ${nivel(a.pv || 0).n} · ${(a.pv || 0).toLocaleString('es-CL')} Pv</span></div></div>
      <button data-m="ser" role="menuitem">◎ Ver mi Ser</button>
      ${otros.length ? `<div class="mc-tit">Cambiar a</div>${otros.slice(0, 8).map((x) => `<button data-m="a" data-a="${esc(x)}" role="menuitem"><span class="mc-av chico" style="background:${esc(colorDe(x))}">${ini(x)}</span>${esc(x)}</button>`).join('')}` : ''}
      <button data-m="cambiar" role="menuitem">◇ ${otros.length ? 'Otro aspecto…' : 'Cambiar de aspecto'}</button>
      <button data-m="salir" class="peligro" role="menuitem">Cerrar sesión</button>`;
    m.classList.remove('oculto'); $('#c-quien').setAttribute('aria-expanded', 'true');
    m.onclick = async (e) => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      cerrarMenuCuenta();
      const q = b.dataset.m;
      if (q === 'ser') irA('ser');
      else if (q === 'cambiar') $('#b-cambiar').click();
      else if (q === 'salir') $('#b-salir').click();
      else if (q === 'a') {
        if (timer) { avisar('Cierra el timer antes de cambiar de aspecto'); return; }
        if (await cambiarA(b.dataset.a)) avisar('◈ Ahora eres ' + b.dataset.a); else avisar('Esa sesión venció: entra de nuevo con ' + b.dataset.a);
      }
    };
  }
  $('#c-quien').onclick = (e) => { e.stopPropagation(); $('#menu-cuenta').classList.contains('oculto') ? abrirMenuCuenta() : cerrarMenuCuenta(); };
  document.addEventListener('click', (e) => { if (!e.target.closest('#menu-cuenta')) cerrarMenuCuenta(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarMenuCuenta(); });

  // ══ cabecera y Ser ═══════════════════════════════════════════════
  function dhanaTotal() { return Math.floor(Object.values(st.dhana).reduce((a, s) => a + (s.real_seg || 0), 0) / 60); }
  function diasZazen() { return new Set(Object.values(st.dhana).map((s) => String(s.fecha || '').slice(0, 10))); }
  function racha() {
    const dias = diasZazen(), d = new Date(); let n = 0;
    const clave = (x) => `${x.getFullYear()}-${dos(x.getMonth() + 1)}-${dos(x.getDate())}`;
    if (!dias.has(clave(d))) d.setDate(d.getDate() - 1);
    while (dias.has(clave(d))) { n += 1; d.setDate(d.getDate() - 1); }
    return n;
  }
  function pintarCabecera() {
    if (!yo) return;
    const a = miAspecto(), nv = nivel(a.pv || 0);
    $('#c-nombre').textContent = yo;
    $('#c-nivel').textContent = nv.n;
    $('#c-anillo').style.strokeDashoffset = (119.4 * (1 - nv.resto / nv.sig)).toFixed(1);
    $('#c-pv').textContent = `${(a.pv || 0).toLocaleString('es-CL')} Pv`;
    $('#c-mu').textContent = (a.mu || 0) + ' Mu';
    $('#c-dhana').textContent = dhanaTotal() + ' $D';
  }
  function completadasHoy() {
    const hoy = fechaDia();
    return Object.values(st.tareas).filter((t) => t.completed && String(t.date_completed || '').slice(0, 10) === hoy)
      .sort((a, b) => (leerFecha(b.date_completed) || 0) - (leerFecha(a.date_completed) || 0));
  }
  const pvDe = (t) => (t.xp_otorgado_calibracion != null ? t.xp_otorgado_calibracion : (esPremio(t) ? 0 : (t.xp || 0)));
  function pintarSer() {
    if (!yo) return;
    const a = miAspecto(), nv = nivel(a.pv || 0);
    $('#s-nivel').textContent = 'Nivel ' + nv.n;
    $('#s-falta').textContent = `faltan ${(nv.sig - nv.resto).toLocaleString('es-CL')} Pv`;
    $('#s-barra').style.width = Math.round(100 * nv.resto / nv.sig) + '%';
    const hoy = completadasHoy();
    const filas = [['Voluntad total', (a.pv || 0).toLocaleString('es-CL') + ' Pv'], ['En este nivel', `${nv.resto} / ${nv.sig} Pv`],
      ['Pv canjeables', a.pv_canjeables || 0], ['Monedas universales', (a.mu || 0) + ' Mu'], ['Dhana', dhanaTotal() + ' $D'],
      ['Cerradas hoy', hoy.length], ['Sesiones de zazen', Object.keys(st.dhana).length], ['Racha de zazen', racha() + ' días']];
    $('#pf-datos').innerHTML = filas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    solDatos = { nv, rayos: hoy.length, color: colorDe(yo) };
  }
  $('#b-cambiar').onclick = async () => {
    if (timer) { avisar('Cierra el timer antes de cambiar de aspecto'); return; }
    if (cuenta) {
      const v = await opcionesHoja('Cambiar de aspecto', '', Object.keys(st.aspectos).filter((a) => a !== yo)
        .map((a) => ({ t: a, v: a, pri: 1 })).concat([{ t: 'Nuevo aspecto…', v: '__nuevo' }]));
      if (v === undefined) return;
      if (v !== '__nuevo') { cambiarPropio(v); return; }
      const t = await pedirTexto('Nuevo aspecto', '', 'Nombre');
      if (!t) return;
      const n = Sinapsis.limpiarNombre(t);
      if (!n) { avisar('Usa letras o números (hasta 24)'); return; }
      try { await Sinapsis.crearAspecto(db, n); cambiarPropio(n); } catch (e) { avisar('Para crear un aspecto se necesita señal'); }
      return;
    }
    const otros = leerLlavero().filter((a) => a !== yo);
    if (otros.length) {
      const v = await opcionesHoja('Cambiar de aspecto', 'Los que ya entraron en este dispositivo cambian sin contraseña.',
        otros.map((a) => ({ t: a, v: a, pri: 1 })).concat([{ t: 'Otro aspecto…', v: '__otro' }]));
      if (v === undefined) return;
      if (v !== '__otro') { if (await cambiarA(v)) avisar('◈ Ahora eres ' + v); else avisar('Esa sesión venció: entra de nuevo con ' + v); return; }
    }
    entradaExplicita = true; await auth.signOut(); mostrarFormulario(); setTimeout(() => $('#e-correo').focus(), 50);
  };
  $('#b-salir').onclick = async () => { if (await opcionesHoja('Cerrar sesión', '¿Salir de ' + yo + '?', [{ t: 'Salir', v: 1, pri: 1 }, { t: 'Quedarme', v: 0 }])) {
    if (cuenta) { try { localStorage.removeItem('kp-nube-sesion'); } catch (e) { } auth.signOut(); return; }
    const a = yo;   // cerrar sesión también la saca del llavero de este dispositivo
    escribirLlavero(leerLlavero().filter((x) => x !== a));
    try { await appLlave(a).auth().signOut(); } catch (e) { }
    auth.signOut();
  } };

  // Sol de la Voluntad: el núcleo crece con el nivel, el halo marca el avance, cada rayo es una tarea cerrada hoy.
  const sol = $('#sol'), solc = sol.getContext('2d');
  let solDatos = null, solAnim = false;
  function animarSol() { if (!solAnim) { solAnim = true; requestAnimationFrame(pasoSol); } }
  function pasoSol(ts) {
    if (st.panel !== 'ser' || !solDatos) { solAnim = false; return; }
    const r = devicePixelRatio || 1, W = 320;
    if (sol.width !== W * r) { sol.width = W * r; sol.height = W * r; }
    const c = solc; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, W);
    const { nv, rayos, color } = solDatos, cx = W / 2, cy = W / 2, t = reducido ? 0 : ts / 1000;
    const resp = 1 + 0.025 * Math.sin(t * 1.2);
    const nucleo = (58 + Math.min(26, nv.n * 1.1)) * resp;          // crece con el nivel
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, nucleo * 1.9);
    g.addColorStop(0, color + 'aa'); g.addColorStop(0.45, color + '40'); g.addColorStop(1, color + '00');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, nucleo * 1.9, 0, 7); c.fill();
    c.fillStyle = color + '22'; c.beginPath(); c.arc(cx, cy, nucleo, 0, 7); c.fill();
    c.strokeStyle = color + '66'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, nucleo, 0, 7); c.stroke();
    const n = Math.min(36, rayos);                                      // un rayo por tarea cerrada hoy
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(n, 1)) * Math.PI * 2 + t * 0.08;
      const l1 = 104, l2 = 118 + 5 * Math.sin(t * 2 + i * 1.7);
      c.strokeStyle = color; c.globalAlpha = 0.85; c.lineWidth = 3.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx + Math.cos(a) * l1, cy + Math.sin(a) * l1); c.lineTo(cx + Math.cos(a) * l2, cy + Math.sin(a) * l2); c.stroke();
    }
    c.globalAlpha = 1;
    c.lineWidth = 5; c.strokeStyle = '#ffffff14'; c.beginPath(); c.arc(cx, cy, 142, 0, 7); c.stroke();
    c.strokeStyle = color; c.shadowColor = color; c.shadowBlur = 14; c.lineCap = 'round';
    c.beginPath(); c.arc(cx, cy, 142, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.005, nv.resto / nv.sig)); c.stroke(); c.shadowBlur = 0;
    requestAnimationFrame(pasoSol);
  }

  // ══ tareas ═══════════════════════════════════════════════════════
  // Orden igual que KP del PC: Prioridad / Presión / Fecha; un segundo toque invierte.
  // Semanales y premios van siempre arriba, en su lugar fijo (no compiten por urgencia).
  const edad = (t) => { const d = leerFecha(t.date_added); return d ? Date.now() - d.getTime() : 0; };
  function ordenarPendientes(lista) {
    const desc = pref.ordenDesc !== false, sg = desc ? 1 : -1;
    const semanales = lista.filter((t) => t.weekly_goal).sort((a, b) => edad(b) - edad(a));
    const premios = lista.filter((t) => !t.weekly_goal && esPremio(t)).sort((a, b) => edad(b) - edad(a));
    const resto = lista.filter((t) => !t.weekly_goal && !esPremio(t));
    const ord = { A: 0, B: 1, C: 2 };
    if (pref.orden === 'pressure') resto.sort((a, b) => sg * (presion(b) - presion(a)) || (edad(b) - edad(a)));
    else if (pref.orden === 'date') resto.sort((a, b) => sg * (edad(b) - edad(a)));
    else resto.sort((a, b) => sg * ((ord[a.priority] ?? 2) - (ord[b.priority] ?? 2)) || sg * (edad(b) - edad(a)));
    return semanales.concat(premios, resto);
  }
  function chipDe(t) {
    if (t.weekly_goal) return '<span class="chip S">Semanal</span>';
    if (esPremio(t)) return '<span class="chip R">Premio</span>';
    return `<span class="chip ${esc(t.priority)}">${esc(t.priority || 'C')}</span>`;
  }
  // ── Termoclina de presión (como KP del PC) ──
  // Escala absoluta: hasta PRESION_TECHO el tinte de su prioridad crece; más allá
  // no se queda clavado: el borde se ensancha y la tarea empieza a respirar.
  const PRESION_TECHO = 90, RANGO_HONDO = 3000, HONDO_MAX = 0.5;
  function estrato(t) {
    if (t.completed) return '';
    if (t.weekly_goal) return 'pS';
    if (esPremio(t)) return 'pR';
    return 'p' + (['A', 'B', 'C'].includes(t.priority) ? t.priority : 'C');
  }
  function itemTarea(t) {
    const d = diasDesde(t.date_added), p = presion(t);
    const sub = Array.isArray(t.subtasks) && t.subtasks.length ? `<span>${t.subtasks.filter((s) => s.completed).length}/${t.subtasks.length} sub</span>` : '';
    const fijo = t.weekly_goal || esPremio(t);
    const conPresion = !t.completed && !fijo;
    const k = conPresion ? Math.min(1, p / PRESION_TECHO) : (t.completed ? 0 : 0.18);
    const hondo = conPresion && p > PRESION_TECHO ? Math.min(HONDO_MAX, (p - PRESION_TECHO) / RANGO_HONDO) : 0;
    const barra = Math.max(4, Math.min(100, Math.log1p(p) / Math.log1p(400) * 100));
    const est = estrato(t);
    return `<li class="tarea ${est}${hondo > 0.2 ? ' respira' : ''}" data-id="${esc(t.id)}" style="--pk:${k.toFixed(3)};--ph2:${hondo.toFixed(3)}">
      <div class="t1">${chipDe(t)}<span class="nombre">${esc(t.name)}</span></div>
      <div class="t2">${esPremio(t) ? '' : `<span>${t.completed ? pvDe(t) : (t.xp || 0)} Pv</span>`}<span>${t.time || 0} min</span><span>${d} ${d === 1 ? 'día' : 'días'}</span>${t.delays ? `<span>${t.delays} ext.</span>` : ''}${sub}${conPresion ? `<span class="p-num" title="Presión">◈ ${p}</span>` : ''}</div>
      ${conPresion ? `<div class="p-barra" aria-hidden="true"><i style="width:${barra.toFixed(1)}%"></i></div>` : ''}</li>`;
  }
  const DIR_TXT = {
    priority: ['A → C', 'C → A'],
    pressure: ['más presión primero', 'menos presión primero'],
    date: ['antiguas primero', 'nuevas primero'],
  };
  function pintarOrden() {
    const modo = DIR_TXT[pref.orden] ? pref.orden : 'priority', desc = pref.ordenDesc !== false;
    $$('#orden [data-o]').forEach((b) => {
      const activo = b.dataset.o === modo;
      b.classList.toggle('activa', activo);
      b.setAttribute('aria-pressed', activo ? 'true' : 'false');
      b.dataset.flecha = activo ? (desc ? '↓' : '↑') : '';
    });
    $('#orden-dir').textContent = DIR_TXT[modo][desc ? 0 : 1];
  }
  $('#orden').onclick = (ev) => {
    const b = ev.target.closest('[data-o]'); if (!b) return;
    if (pref.orden === b.dataset.o) pref.ordenDesc = pref.ordenDesc === false;
    else { pref.orden = b.dataset.o; pref.ordenDesc = true; }
    guardarPref(); pintarOrden(); pintarCampo();
  };
  function pasaFiltro(t) {
    const f = st.filtro;
    if (f === 'todas') return true;
    if (f === 'S') return !!t.weekly_goal;
    if (f === 'R') return esPremio(t);
    return !t.weekly_goal && !esPremio(t) && t.priority === f;
  }
  function itemAjena(t) {
    return `<li class="tarea ${estrato(t)} ajena" data-aj="${esc(t.id)}" style="--pk:.18;--ph2:0;--dueno:${esc(colorDe(t.aspecto))}">
      <div class="t1">${chipDe(t)}<span class="nombre">${esc(t.name)}</span></div>
      <div class="t2"><span class="dueno"><i></i>${esc(t.aspecto)}</span><span>${t.xp || 0} Pv</span><span>${t.time || 0} min</span></div></li>`;
  }
  function pintarAjenas() {
    const pend = ordenarPendientes(Object.values(st.ajenas).filter((t) => !t.completed));
    $('#l-tareas').innerHTML = pend.length ? '<li class="sub">Pendientes de tus otros aspectos. Inícialos desde aquí: los Pv van a su dueño.</li>' + pend.map(itemAjena).join('')
      : '<li class="sub">Tus otros aspectos no tienen pendientes (o aún no llegan de la nube).</li>';
    pintarOrden();
    $('#b-ver-completadas').textContent = ''; $('#l-completadas').classList.add('oculto');
  }
  function hojaAjena(t) {
    if (!t) return;
    abrirHoja(`<h2>${esc(t.name)}</h2>
      <p class="sub"><b style="color:${esc(colorDe(t.aspecto))}">${esc(t.aspecto)}</b> · ${t.priority || 'C'} · ${t.time || 25} min · ${t.xp || 0} Pv</p>
      <p class="sub">La haces tú como ${esc(yo)}; al cerrarla, los Pv se suman a ${esc(t.aspecto)}.</p>
      <div class="botones"><button class="primario grande" id="aj-ini">⚔ Iniciar</button><button id="aj-dos">Solo 2 minutos</button><button id="aj-no">Volver</button></div>`, (h) => {
      h.querySelector('#aj-ini').onclick = () => { cerrarHoja(); iniciarTarea(t, 'tarea'); };
      h.querySelector('#aj-dos').onclick = () => { cerrarHoja(); iniciarTarea(t, 'dos'); };
      h.querySelector('#aj-no').onclick = cerrarHoja;
    });
  }
  function pintarCampo() {
    if (st.filtro === 'ajenas') { pintarAjenas(); return; }
    const todas = Object.values(st.tareas);
    const pend = ordenarPendientes(todas.filter((t) => !t.completed && pasaFiltro(t)));
    const hechas = todas.filter((t) => t.completed).sort((a, b) => (leerFecha(b.date_completed) || 0) - (leerFecha(a.date_completed) || 0));
    // en modo Prioridad, un hilo fino separa los estratos A · B · C
    let previo = null;
    const html = pend.map((t) => {
      let cab = '';
      if (pref.orden !== 'pressure' && pref.orden !== 'date' && !t.weekly_goal && !esPremio(t) && st.filtro === 'todas') {
        const e = ['A', 'B', 'C'].includes(t.priority) ? t.priority : 'C';
        if (e !== previo) { const n = pend.filter((x) => !x.weekly_goal && !esPremio(x) && (['A', 'B', 'C'].includes(x.priority) ? x.priority : 'C') === e).length; cab = `<li class="estrato p${e}" aria-hidden="true"><b>${e}</b><i></i><span>${n}</span></li>`; previo = e; }
      }
      return cab + itemTarea(t);
    }).join('');
    $('#l-tareas').innerHTML = pend.length ? html : '<li class="sub">Nada aquí. El campo está despejado.</li>';
    pintarOrden();
    $('#b-ver-completadas').textContent = hechas.length ? `${st.verCompletadas ? 'Ocultar' : 'Ver'} completadas (${hechas.length})` : '';
    $('#l-completadas').innerHTML = hechas.slice(0, 100).map(itemTarea).join('');
    $('#l-completadas').classList.toggle('oculto', !st.verCompletadas);
  }
  $('#filtros').onclick = (ev) => {
    const b = ev.target.closest('[data-f]'); if (!b) return;
    st.filtro = b.dataset.f; $$('#filtros button').forEach((x) => x.classList.toggle('activa', x === b)); pintarCampo();
  };
  $('#b-ver-completadas').onclick = () => { st.verCompletadas = !st.verCompletadas; pintarCampo(); };
  ['#l-tareas', '#l-completadas', '#h-lista'].forEach((s) => $(s).onclick = (ev) => {
    const aj = ev.target.closest('[data-aj]'); if (aj) { hojaAjena(st.ajenas[aj.dataset.aj]); return; }
    const li = ev.target.closest('[data-id]'); if (li) hojaTarea(st.tareas[li.dataset.id]);
  });

  function hojaTarea(t) {
    if (!t) return;
    const n = (t.distractions || []).length;
    const premio = esPremio(t);
    abrirHoja(`<h2>${esc(t.name)}</h2>
      <p class="sub">${premio ? 'Recompensa' : 'Prioridad ' + esc(t.weekly_goal ? 'semanal' : t.priority)} · ${premio ? '' : (t.completed ? pvDe(t) : (t.xp || 0)) + ' Pv · '}${t.time || 0} min · ${diasDesde(t.date_added)} días${t.delays ? ' · ' + t.delays + ' extensiones' : ''}${n ? ' · ' + n + ' distracciones' : ''}${t.completed ? ' · cerrada ' + esc(t.date_completed || '') : ''}</p>
      <div class="botones">
        ${t.completed ? '' : premio ? '<button class="primario" id="h-usar">Usar recompensa</button>' : '<button class="primario" id="h-iniciar">⚔ Iniciar timer</button>'}
        ${t.completed || premio ? '' : '<button id="h-dos">Solo 2 minutos</button>'}
        ${t.large && !t.completed ? '<button id="h-sub">Subtareas</button>' : ''}
        ${t.completed || premio ? '' : '<button id="h-vida">🌿 Lo hice en mi vida</button>'}
        ${t.completed || premio || t.weekly_goal ? '' : '<button id="h-mega">👑 Convertir en Mega Task</button>'}
        ${t.completed ? '' : '<button id="h-editar">Editar</button>'}
        <button id="h-borrar" class="peligro">Eliminar</button>
      </div>`, (h) => {
      const on = (id, fn) => { const b = h.querySelector(id); if (b) b.onclick = fn; };
      on('#h-iniciar', () => { cerrarHoja(); iniciarTarea(t, 'tarea'); });
      on('#h-dos', () => { cerrarHoja(); iniciarTarea(t, 'dos'); });
      on('#h-usar', () => { cerrarHoja(); usarRecompensa(t); });
      on('#h-sub', () => hojaSubtareas(t.id));
      on('#h-vida', () => { cerrarHoja(); cerrarEnVida(t.id, null); });
      on('#h-editar', () => formTarea(t));
      on('#h-mega', () => { cerrarHoja(); declararMega(t); });
      on('#h-borrar', async () => {
        if (!(await opcionesHoja('Eliminar', `¿Eliminar «${t.name}»?`, [{ t: 'Eliminar', v: 1 }, { t: 'Cancelar', v: 0 }]))) return;
        await refTarea(t.id).set({ _borrada: true, _mod: ahoraMs() });
        avisar('Tarea eliminada');
      });
    });
  }

  function formTarea(t, base) {
    const nueva = !t; t = t || Object.assign({ priority: 'C' }, base || {});
    abrirHoja(`<h2>${nueva ? 'Nueva tarea' : 'Editar tarea'}</h2>
      <label>Tarea<span class="con-voz"><input id="f-nombre" value="${esc(t.name || '')}" required>${Reconocer ? '<button type="button" id="f-voz" class="voz" aria-label="Dictar">●</button>' : ''}</span></label>
      <div class="fila"><label>Pv<input id="f-pv" type="number" min="0" inputmode="numeric" value="${esc(t.xp == null ? '' : t.xp)}"></label>
      <label>Duración (min)<input id="f-min" type="number" min="1" inputmode="numeric" value="${esc(t.time == null ? '' : t.time)}"></label></div>
      <label>Prioridad</label>
      <div class="prioridades">${['A', 'B', 'C'].map((p) => `<label><input type="radio" name="f-pri" value="${p}" ${t.priority === p ? 'checked' : ''}><span>${p}</span></label>`).join('')}</div>
      <label class="marca"><input id="f-grande" type="checkbox" ${t.large ? 'checked' : ''}> Tarea grande (con subtareas)</label>
      <label class="marca"><input id="f-semanal" type="checkbox" ${t.weekly_goal ? 'checked' : ''}> Objetivo semanal</label>
      <p id="f-error" class="error"></p>
      <div class="botones"><button class="primario" id="f-guardar">${nueva ? 'Añadir' : 'Guardar'}</button><button id="f-cancelar">Cancelar</button></div>`, (h) => {
      const foco = !t.name ? '#f-nombre' : t.xp == null ? '#f-pv' : t.time == null ? '#f-min' : '#f-nombre';
      if (nueva) setTimeout(() => h.querySelector(foco).focus(), 50);
      h.querySelector('#f-cancelar').onclick = cerrarHoja;
      const fv = h.querySelector('#f-voz');
      if (fv) fv.onclick = () => {
        const nom = h.querySelector('#f-nombre'); nom.value = '';
        dictar(nom, () => {
          const r = interpretar(nom.value);
          nom.value = r.name || nom.value;
          if (r.xp != null) h.querySelector('#f-pv').value = r.xp;
          if (r.time != null) h.querySelector('#f-min').value = r.time;
          if (r.priority) { const x = h.querySelector(`input[name=f-pri][value=${r.priority}]`); if (x) x.checked = true; }
          if (r.weekly_goal) h.querySelector('#f-semanal').checked = true;
          if (r.large) h.querySelector('#f-grande').checked = true;
        }, fv);
      };
      h.querySelector('#f-guardar').onclick = async () => {
        const nombre = h.querySelector('#f-nombre').value.trim(), pv = h.querySelector('#f-pv').value, min = h.querySelector('#f-min').value;
        if (!nombre || pv === '' || min === '') { h.querySelector('#f-error').textContent = 'Por favor, completa todos los campos antes de añadir la tarea.'; return; }
        if (!/^\d+$/.test(pv) || !/^\d+$/.test(min)) { h.querySelector('#f-error').textContent = "Los campos 'Pv' y 'Duración' deben ser números válidos."; return; }
        const grande = h.querySelector('#f-grande').checked;
        const datos = { name: nombre, xp: +pv, time: +min, priority: h.querySelector('input[name=f-pri]:checked').value,
          large: grande, weekly_goal: h.querySelector('#f-semanal').checked, _mod: ahoraMs() };
        if (nueva) await crearTarea(datos);
        else {
          if (grande && !Array.isArray(t.subtasks)) datos.subtasks = [];
          await refTarea(t.id).set(datos, { merge: true });
        }
        cerrarHoja(); avisar(nueva ? 'Tarea añadida' : 'Tarea guardada');
      };
    });
  }
  async function crearTarea(datos) {
    const id = uuid();
    const t = Object.assign({ id, completed: false, date_added: fechaDia(), subtasks: datos.large ? [] : null }, datos, { _mod: ahoraMs() });
    await refTarea(id).set(t);
    return t;
  }
  $('#b-nueva').onclick = () => formTarea(null);

  function hojaSubtareas(id) {
    const pintar = (h) => {
      const t = st.tareas[id]; const subs = (t && t.subtasks) || [];
      h.querySelector('#s-lista').innerHTML = subs.map((s, i) => `<li class="${s.completed ? 'hecha' : ''}"><input type="checkbox" data-i="${i}" ${s.completed ? 'checked' : ''}><span>${esc(s.name)}</span><button data-borrar="${i}" class="peligro">×</button></li>`).join('') || '<li class="sub">Sin subtareas</li>';
    };
    const guardar = async (subs) => { await refTarea(id).set({ subtasks: subs, _mod: ahoraMs() }, { merge: true }); st.tareas[id].subtasks = subs; pintar($('#hoja')); };
    abrirHoja(`<h2>Subtareas</h2><p class="sub">${esc(st.tareas[id].name)}</p><ul id="s-lista" class="subtareas"></ul>
      <div class="fila"><input id="s-nueva" placeholder="Nueva subtarea"><button class="primario" id="s-agregar" style="flex:0 0 auto">Añadir</button></div>
      <div class="botones"><button id="s-cerrar">Listo</button></div>`, (h) => {
      pintar(h);
      h.querySelector('#s-cerrar').onclick = cerrarHoja;
      const agregar = () => { const v = h.querySelector('#s-nueva').value.trim(); if (!v) return; h.querySelector('#s-nueva').value = ''; guardar(((st.tareas[id].subtasks) || []).concat([{ name: v, completed: false }])); };
      h.querySelector('#s-agregar').onclick = agregar;
      h.querySelector('#s-nueva').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); agregar(); } };
      h.querySelector('#s-lista').onclick = (ev) => {
        const subs = ((st.tareas[id].subtasks) || []).map((s) => Object.assign({}, s));
        if (ev.target.dataset.borrar != null) { subs.splice(+ev.target.dataset.borrar, 1); guardar(subs); }
        else if (ev.target.dataset.i != null) {
          subs[+ev.target.dataset.i].completed = ev.target.checked; guardar(subs);
          if (ev.target.checked) { tic(); }
          if (subs.length && subs.every((s) => s.completed)) avisar('¡Todas las subtareas han sido completadas!');
        }
      };
    });
  }

  // ══ AHORA ════════════════════════════════════════════════════════
  function candidatas() {
    const pend = Object.values(st.tareas).filter((t) => !t.completed && !esPremio(t));
    const peso = { A: 3, B: 2, C: 1 };
    return pend.sort((a, b) => (presion(b) - presion(a)) || ((peso[b.priority] || 1) - (peso[a.priority] || 1)) || ((b.xp || 0) - (a.xp || 0)));
  }
  function sugerida() { const c = candidatas(); return c.length ? c[st.sugerida % c.length] : null; }
  function fraseAhora(t) {
    const h = new Date().getHours(), hechas = completadasHoy().length;
    if (!t) return 'El campo está despejado. Momento de sembrar.';
    const d = diasDesde(t.date_added);
    if (d >= 7) return `«${t.name}» lleva ${d} días esperando. Su peso también es su potencia.`;
    if (hechas >= 3) return `${hechas} cerradas hoy. El organismo está en movimiento.`;
    if (h < 5) return 'La noche es corta. Una sola cosa basta.';
    return FRASES_AHORA[(new Date().getDate() + st.sugerida) % FRASES_AHORA.length];
  }
  function pintarAhora() {
    if (!yo) return;
    const t = sugerida();
    $('#a-frase').textContent = fraseAhora(t);
    $('#a-carta').classList.toggle('vacia', !t);
    if (!t) {
      $('#a-nombre').textContent = 'Sin pendientes. Escribe abajo lo que te pesa.';
      $('#a-datos').innerHTML = ''; $('#a-presion').style.width = '0';
      ['#a-desenvainar', '#a-dos', '#a-otra'].forEach((s) => $(s).disabled = true);
    } else {
      const d = diasDesde(t.date_added), p = presion(t);
      $('#a-nombre').textContent = t.name;
      $('#a-datos').innerHTML = `${chipDe(t)}<span>${t.xp || 0} Pv</span><span>${t.time || 0} min</span><span>${d} ${d === 1 ? 'día' : 'días'}</span>${t.delays ? `<span>${t.delays} ext.</span>` : ''}`;
      $('#a-presion').style.width = Math.max(6, Math.min(100, Math.log1p(p) / Math.log1p(400) * 100)) + '%';
      $('#a-presion').style.background = colorPresion(p);
      ['#a-desenvainar', '#a-dos'].forEach((s) => $(s).disabled = false);
      $('#a-otra').disabled = candidatas().length < 2;
    }
    const hoy = completadasHoy();
    const pvHoy = hoy.reduce((a, t) => a + pvDe(t), 0);
    $('#h-resumen').textContent = hoy.length ? `${hoy.length} cerradas · +${pvHoy.toLocaleString('es-CL')} Pv` : 'aún nada · empieza por algo pequeño';
    $('#h-lista').innerHTML = hoy.slice(0, 8).map((x) => `<li data-id="${esc(x.id)}"><span>${esc(x.name)}</span><b>${esPremio(x) ? '🎁' : '+' + pvDe(x) + ' Pv'}</b></li>`).join('');
  }
  $('#a-otra').onclick = () => { st.sugerida += 1; tic(); pintarAhora(); };
  $('#a-desenvainar').onclick = () => { const t = sugerida(); if (t) iniciarTarea(t, 'tarea'); };
  $('#a-dos').onclick = () => { const t = sugerida(); if (t) iniciarTarea(t, 'dos'); };
  $('#a-nombre').onclick = () => { const t = sugerida(); if (t) hojaTarea(t); };

  // ── captura rápida: un solo intérprete (el mismo que usarán Telegram y la voz) ──
  // "llamar al dentista !A 15m 40pv #semanal #grande"
  // Números dichos con palabras: «quince», «cuarenta y cinco», «veinticinco», «cien»
  const UNID = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
    dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
    veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 };
  const DEC = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
  function numerosDichos(s) {
    const sinTilde = (w) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return s.replace(/\b(cien|ciento|doscientos|trescientos|quinientos|[a-záéíóúñ]+)(?:\s+y\s+([a-záéíóúñ]+))?\b/gi, (m, a, b) => {
      const A = sinTilde(a), B = b ? sinTilde(b) : '';
      const grandes = { cien: 100, ciento: 100, doscientos: 200, trescientos: 300, quinientos: 500 };
      if (grandes[A] != null && !b) return String(grandes[A]);
      if (DEC[A] != null) return b && UNID[B] != null && UNID[B] < 10 ? String(DEC[A] + UNID[B]) : (b ? DEC[A] + ' y ' + b : String(DEC[A]));
      if (UNID[A] != null && !b) return String(UNID[A]);
      return m;
    });
  }
  function interpretar(txt) {
    let s = ' ' + String(txt || '').replace(/[,;]/g, ' ') + ' ';
    const r = {};
    // lo hablado: «prioridad A», «pA», «media hora», «una hora», «40 puntos (de voluntad)», «objetivo semanal», «tarea grande»
    s = s.replace(/\s(?:una|1)\s+hora\s+y\s+media(?=[\s.])/i, () => { r.time = 90; return ' '; });
    s = s.replace(/\smedia\s+hora(?=[\s.])/i, () => { if (r.time == null) r.time = 30; return ' '; });
    s = ' ' + numerosDichos(s) + ' ';
    s = s.replace(/\s(\d{1,2})\s+horas?\s+y\s+media(?=[\s.])/i, (_, h) => { if (r.time == null) r.time = (+h) * 60 + 30; return ' '; });
    s = s.replace(/\s(?:prioridad|prioritaria)\s+([abcABC])(?=[\s.])/i, (_, p) => { r.priority = p.toUpperCase(); return ' '; });
    s = s.replace(/\s[pP]([ABC])(?=[\s.])/, (_, p) => { if (!r.priority) r.priority = p; return ' '; });
    s = s.replace(/\s(\d{1,2})\s+horas?(?:\s+y\s+(\d{1,2})\s+minutos?)?(?=[\s.])/i, (_, h, m) => { if (r.time == null) r.time = (+h) * 60 + (+(m || 0)); return ' '; });
    s = s.replace(/\suna\s+hora(?=[\s.])/i, () => { if (r.time == null) r.time = 60; return ' '; });
    s = s.replace(/\s(\d{1,6})\s+puntos?(?:\s+de\s+voluntad)?(?=[\s.])/i, (_, p) => { r.xp = +p; return ' '; });
    s = s.replace(/\sobjetivo\s+semanal(?=[\s.])/i, () => { r.weekly_goal = true; return ' '; });
    s = s.replace(/\stareas?\s+grande(?=[\s.])/i, () => { r.large = true; return ' '; });
    s = s.replace(/\s!([abcABC])(?=\s)/, (_, p) => { r.priority = p.toUpperCase(); return ' '; });
    s = s.replace(/\s(\d{1,2})h(?:\s?(\d{1,2})m(?:in)?)?(?=\s)/i, (_, h, m) => { r.time = (+h) * 60 + (+(m || 0)); return ' '; });
    s = s.replace(/\s(\d{1,4})\s?(?:m|min|mins|minutos?)(?=\s)/i, (_, m) => { if (r.time == null) r.time = +m; return ' '; });
    s = s.replace(/\s(\d{1,6})\s?pv(?=\s)/i, (_, p) => { r.xp = +p; return ' '; });
    s = s.replace(/\s#semanal(?=\s)/i, () => { r.weekly_goal = true; return ' '; });
    s = s.replace(/\s#grande(?=\s)/i, () => { r.large = true; return ' '; });
    r.name = s.replace(/\s+/g, ' ').replace(/^[\s.,:;-]+|[\s.,:;-]+$/g, '').trim();
    if (r.name) r.name = r.name.charAt(0).toUpperCase() + r.name.slice(1);
    return r;
  }

  // ── Dictado (Chrome / Edge / Safari): se habla y la tarea se siembra sola si trae Pv y minutos ──
  const Reconocer = window.SpeechRecognition || window.webkitSpeechRecognition;
  function dictar(input, alTerminar, boton) {
    if (!Reconocer) { avisar('Este navegador no permite dictar. Prueba Chrome.'); return null; }
    const rec = new Reconocer();
    rec.lang = 'es-CL'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    const previo = input.value; let final = '';
    rec.onresult = (e) => {
      let parcial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript; else parcial += e.results[i][0].transcript;
      }
      input.value = ((previo ? previo + ' ' : '') + final + parcial).trim();
      input.dispatchEvent(new Event('input'));
    };
    rec.onerror = (e) => { if (e.error === 'not-allowed') avisar('Permite el micrófono para dictar'); else if (e.error !== 'no-speech' && e.error !== 'aborted') avisar('No te entendí: ' + e.error); };
    rec.onend = () => { if (boton) boton.classList.remove('escuchando'); if (final.trim() && alTerminar) alTerminar(); };
    if (boton) boton.classList.add('escuchando');
    try { rec.start(); tic(); } catch (e) { if (boton) boton.classList.remove('escuchando'); return null; }
    return rec;
  }
  // ── Órdenes de voz: «abre Musicosmos», «abre la botica», «ir al banco», «inicia ducharte» ──
  // Si lo dicho no es una orden conocida, es una tarea nueva (así «abre la cuenta del banco» se anota, no navega).
  const plano = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const DESTINOS = [
    { a: ['ahora', 'inicio', 'el inicio', 'portada'], ir: () => irA('ahora') },
    { a: ['campo', 'el campo', 'tareas', 'mis tareas', 'pendientes', 'mis pendientes'], ir: () => irA('campo') },
    { a: ['ser', 'el ser', 'mi ser', 'perfil'], ir: () => irA('ser') },
    { a: ['zazen', 'meditacion', 'meditar'], ir: () => { irA('ser'); setTimeout(() => { const z = document.querySelector('.zazen'); if (z) z.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120); } },
    { a: ['bitacora', 'la bitacora', 'diario', 'mi diario'], ir: () => irA('bitacora') },
    { a: ['taller', 'el taller', 'herramientas'], ir: () => irA('taller') },
    { a: ['botica', 'la botica', 'tienda'], ir: () => irA('botica') },
    { a: ['banco', 'el banco', 'banco tagua tagua'], ir: () => irA('banco') },
    { a: ['chat', 'el chat', 'red', 'mensajes', 'correo', 'correos'], ir: () => irA('red') },
    { a: ['conexiones', 'universos', 'los universos', 'eneagrama', 'el eneagrama'], ir: () => abrirConexiones() },
    { a: ['nueva tarea', 'una tarea nueva', 'formulario'], ir: () => formTarea(null) },
  ];
  const ALIAS_UNIVERSO = { musicosmos: ['musicosmos', 'musico cosmos', 'el cosmos'], sol: ['sol', 'el sol', 'sol de voluntad', 'el sol de voluntad', 'chamalnquimyst', 'durakinesis'],
    mundointerior: ['mundo interior', 'el mundo interior'], micelator: ['micelator', 'el micelio', 'micelio', 'mapas', 'mapa mental', 'mis mapas'], planetafunk: ['planeta funk', 'funk', 'el planeta funk'], kairos: ['kairos', 'el tiempo', 'capsula'],
    kalpa: ['kalpa', 'el tunel'], sagitario: ['sagitario', 'sagitario a', 'el agujero negro', 'agujero negro'], pikitipu: ['pikitipu', 'piki'],
    guardianes: ['guardianes', 'los guardianes', 'el juego', 'killer pendiente 2', 'guardianes del umbral'] };
  // El navegador bloquea ventanas que no nacen de un toque, y la voz termina segundos después del toque:
  // por eso el universo se ofrece con un botón grande (un toque y se abre fuera de la app).
  function ofrecerUniverso(u) {
    abrirHoja(`<h2 style="color:${u.color}">✶ ${esc(u.nombre)}</h2><p class="sub">${esc(u.txt || '')}</p>
      <div class="botones"><button class="primario" id="v-abrir">Abrir ${esc(u.nombre)} ↗</button><button id="v-no">Cancelar</button></div>`, (h) => {
      h.querySelector('#v-abrir').onclick = () => { cerrarHoja(); irAUniverso(u); };
      h.querySelector('#v-no').onclick = cerrarHoja;
      setTimeout(() => h.querySelector('#v-abrir').focus(), 50);
    });
  }
  let destinosListos = false;
  function prepararDestinos() {          // ENEAGRAMA se declara más abajo: se suma al primer uso
    if (destinosListos) return; destinosListos = true;
    Object.values(ENEAGRAMA).forEach((u) => { if (u) DESTINOS.push({ a: ALIAS_UNIVERSO[u.id] || [plano(u.nombre)], ir: () => ofrecerUniverso(u) }); });
  }
  function buscarTarea(texto) {
    const q = plano(texto).split(' ').filter((w) => w.length > 2);
    let mejor = null, puntos = 0;
    Object.values(st.tareas).forEach((t) => {
      if (t.completed) return;
      const n = plano(t.name).split(' ');
      const hit = q.filter((w) => n.some((x) => x === w || (w.length > 4 && x.startsWith(w.slice(0, -1))))).length / Math.max(1, q.length);
      if (hit > puntos) { puntos = hit; mejor = t; }
    });
    return puntos >= 0.6 ? mejor : null;
  }
  function ordenDeVoz(texto) {
    prepararDestinos();
    const t = plano(texto);
    let m = /^(?:abre|abrir|abri|abreme|ir a|ir al|ve a|ve al|vamos a|vamos al|llevame a|llevame al|muestra|muestrame|entra a|entra al|entrar a)\s+(?:el |la |los |las |a la |a )?(.+)$/.exec(t);
    if (m) {
      const destino = m[1].trim();
      const d = DESTINOS.find((x) => x.a.some((al) => plano(al) === destino || plano(al) === destino.replace(/^(el|la|los|las) /, '')));
      if (d) { avisar('◈ ' + texto.trim()); d.ir(); return true; }
      return false;
    }
    m = /^(?:inicia|iniciar|empieza|empezar|comienza|comenzar|arranca|arrancar)\s+(?:la tarea\s+|con\s+)?(.+)$/.exec(t);
    if (m) {
      const tarea = buscarTarea(m[1]);
      if (tarea) { iniciarTarea(tarea, 'tarea'); avisar('◆ Iniciada: ' + tarea.name); return true; }
      avisar('No encontré una tarea parecida a «' + m[1] + '»'); return true;
    }
    return false;
  }
  let dictando = null;
  if (Reconocer) {
    const bv = $('#cap-voz'); bv.hidden = false;
    bv.title = 'Dicta una tarea («llamar al dentista, prioridad A, 15 minutos, 40 puntos») o una orden («abre Musicosmos», «abre la botica», «inicia ducharte»)';
    bv.onclick = () => {
      if (dictando) { dictando.stop(); dictando = null; return; }
      $('#cap-texto').value = '';
      dictando = dictar($('#cap-texto'), () => {
        dictando = null;
        const dicho = $('#cap-texto').value;
        if (ordenDeVoz(dicho)) { $('#cap-texto').value = ''; vistaCaptura(); return; }
        $('#f-captura').requestSubmit();
      }, bv);
    };
  }
  function vistaCaptura() {
    const v = $('#cap-texto').value.trim(); if (!v) { $('#cap-vista').innerHTML = ''; return; }
    const r = interpretar(v);
    const ch = (ok, t) => `<span class="${ok ? 'ok' : ''}">${esc(t)}</span>`;
    $('#cap-vista').innerHTML = ch(r.priority, 'prioridad ' + (r.priority || 'C')) + ch(r.xp != null, r.xp != null ? r.xp + ' Pv' : 'Pv ?') +
      ch(r.time != null, r.time != null ? r.time + ' min' : 'min ?') + (r.weekly_goal ? ch(1, 'semanal') : '') + (r.large ? ch(1, 'grande') : '');
  }
  $('#cap-texto').oninput = vistaCaptura;
  $('#f-captura').onsubmit = async (ev) => {
    ev.preventDefault();
    const r = interpretar($('#cap-texto').value);
    if (!r.name) { $('#cap-texto').focus(); return; }
    const base = { name: r.name, priority: r.priority || 'C', xp: r.xp, time: r.time, weekly_goal: !!r.weekly_goal, large: !!r.large };
    $('#cap-texto').value = ''; vistaCaptura();
    if (r.xp == null || r.time == null) { formTarea(null, base); return; }   // KP exige Pv y duración
    await crearTarea({ name: base.name, xp: base.xp, time: base.time, priority: base.priority, large: base.large, weekly_goal: base.weekly_goal });
    tic(); avisar('Sembrada: ' + base.name);
  };

  // ══ CONEXIONES · el eneagrama de los universos ═══════════════════
  // Cada universo vive en un punto del eneagrama. Se abre en su propia ventana:
  // Killer Pendiente sigue funcionando detrás (el timer, el chat, todo).
  const UNIVERSOS_BASE = (window.KP_UNIVERSOS_BASE || '../').replace(/\/?$/, '/');   // los universos viven junto a kpweb (misma sesión)
  const ENEAGRAMA = {
    // 0 = el centro: Micelator, el micelio que une los nueve puntos (cada idea, una misión)
    0: { id: 'micelator', nombre: 'Micelator', archivo: 'micelator.html', color: '#FFD75A', c2: '#5CFFA0', txt: 'El micelio del centro: mapas de ideas donde cada nodo puede volverse misión.' },
    9: { id: 'musicosmos', nombre: 'Musicosmos', archivo: 'index.html', color: '#A87FFF', c2: '#3FD0FF', txt: 'El universo musical. El centro de todo.' },
    1: { id: 'guardianes', nombre: 'Guardianes', archivo: 'guardianes2/index.html', color: '#FF8A3D', c2: '#7A2BFF', txt: 'Killer Pendiente 2: el juego. Cazar voluntad en el umbral.' },
    2: { id: 'kairos', nombre: 'Kairós', archivo: 'tiempo.html', color: '#5AD1FF', c2: '#C8A2FF', txt: 'La cápsula del tiempo: hablarle a tu yo futuro.' },
    3: { id: 'planetafunk', nombre: 'Planeta Funk', archivo: 'aerocosmos.html', color: '#66FF99', c2: '#FFB347', txt: 'Vuelo libre sobre el núcleo funk.' },
    4: { id: 'kalpa', nombre: 'Kalpa', archivo: 'kalpa.html', color: '#FF6A5A', c2: '#38E1FF', txt: 'El túnel: dejarse llevar a la deriva.' },
    5: { id: 'sagitario', nombre: 'Sagitario A*', archivo: 'sinfonia_gravitacional.html', color: '#D9C8FF', c2: '#FF9A3C', txt: 'La sinfonía gravitacional del agujero negro.' },
    6: { id: 'mundointerior', nombre: 'Mundo Interior', archivo: 'mundointerior_completo.html', color: '#00E5CC', c2: '#7B3FE4', txt: 'Los paneles del mundo interior.' },
    7: { id: 'pikitipu', nombre: 'Pikitipu', archivo: 'pikitipu2.html', color: '#B8FF5A', c2: '#FF6FD8', txt: '' },
    8: { id: 'sol', nombre: 'Sol de Voluntad', archivo: 'chamalnquimyst.html', color: '#FFCC55', c2: '#FF7A2A', txt: 'Durakinesis: el sol de la voluntad.' },
  };
  const LINEAS_ENEA = [[9, 3], [3, 6], [6, 9], [1, 4], [4, 2], [2, 8], [8, 5], [5, 7], [7, 1]];
  function puntoEnea(n, r) { const a = (-90 + 40 * (n % 9)) * Math.PI / 180; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; }
  function urlUniverso(u) {
    const p = new URLSearchParams();
    if (yo) p.set('aspecto', yo);
    const a = st.aspectos && st.aspectos[yo]; if (a && a.pv != null) p.set('pv', String(Math.round(a.pv)));
    return UNIVERSOS_BASE + u.archivo + (p.toString() ? '?' + p : '');
  }
  // Entrar a un universo = abrirlo en SU propia ventana y dejar a Killer Pendiente flotando en chico
  // (la mini KP: timer, la siguiente batalla y lo que viene; ⤢ la devuelve a tamaño completo).
  //  · PC (Chrome/Edge): ventana aparte + mini KP en Document PiP, encima de todo.
  //    El navegador pide un toque para cada ventana nueva: si al abrir la mini se "gasta" el toque
  //    y bloquea el universo, la mini muestra «Entrar a … ↗» y con ese toque entra.
  //  · Android con KP instalada: el universo se abre en el navegador (otra app, otra ventana),
  //    no encima de KP; la mini queda como video flotante. Tocarla devuelve la app.
  //  · iPhone y el resto: otra pestaña, y la mini si el navegador la permite.
  const enAndroidApp = () => /Android/i.test(navigator.userAgent) && matchMedia('(display-mode: standalone)').matches;
  function rasgosVentana() {
    const W = screen.availWidth || 1280, H = screen.availHeight || 800;
    const w = Math.round(Math.min(1600, W * 0.82)), h = Math.round(Math.min(1000, H * 0.86));
    return `popup=yes,width=${w},height=${h},left=${Math.round((W - w) / 2)},top=${Math.round((H - h) / 2)}`;
  }
  function irAUniverso(u) {
    const url = new URL(urlUniverso(u), location.href).href;
    const soporta = Flotante.soporte();
    const pedido = { nombre: u.nombre, url, color: u.color, ventana: 'kp-universo-' + u.id, rasgos: Flotante.esMovil ? '' : rasgosVentana() };
    const usarMini = pref.miniUniversos !== false && !!soporta;
    if (usarMini) Flotante.mini(true);
    if (enAndroidApp()) {
      if (usarMini) { Flotante.preparar(); Flotante.abrir(); }
      const sin = url.replace(/^https?:\/\//, '');
      location.href = `intent://${sin}#Intent;scheme=https;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(url)};end`;
      setTimeout(() => { if (document.visibilityState === 'visible') window.open(url, '_blank'); }, 1800);   // no salió: pestaña nueva
      return;
    }
    if (usarMini && !Flotante.abierto() && soporta === 'doc') {
      // primero la mini (necesita el toque); después el universo
      Flotante.universo(pedido);
      Flotante.abrir().then((ok) => {
        if (!ok) { Flotante.mini(false); abrirVentanaUniverso(pedido, u); return; }
        if (!Flotante.abrirUniverso()) avisar('◱ Toca «Entrar a ' + u.nombre + ' ↗» en la mini ventana', 5000);
        else avisar('✶ ' + u.nombre + ' en su ventana · KP sigue flotando', 3500);
      });
      return;
    }
    abrirVentanaUniverso(pedido, u);
    if (usarMini && !Flotante.abierto()) { Flotante.preparar(); Flotante.abrir(); }
  }
  function abrirVentanaUniverso(pedido, u) {
    let w = null;
    try { w = window.open(pedido.url, pedido.ventana, pedido.rasgos); } catch (e) { }
    if (w) { try { w.opener = null; w.focus(); } catch (e) { } avisar('✶ ' + u.nombre + ' en su propia ventana', 3500); }
    else avisar('El navegador bloqueó la ventana de ' + u.nombre + '. Permite ventanas emergentes para este sitio.', 6000);
  }
  // ◱ en la cabecera: la mini KP cuando quieras (sin entrar a ningún universo)
  async function abrirMiniKP() {
    if (!Flotante.soporte()) { avisar('Este navegador no permite ventanas flotantes. Usa Chrome.'); return; }
    if (Flotante.esMini()) { Flotante.mini(false); avisar('Mini KP cerrada'); return; }
    Flotante.mini(true);
    if (Flotante.soporte() !== 'doc') Flotante.preparar();
    if (timer) Flotante.pintar(estadoFlotante());
    const ok = await Flotante.abrir();
    if (!ok) { Flotante.mini(false); avisar('No se pudo abrir la mini ventana'); }
  }
  $('#b-mini').onclick = abrirMiniKP;
  // El eneagrama completo (círculo, triángulo 9-3-6 y héxada 1-4-2-8-5-7) siempre dibujado.
  // Los universos se ENCIENDEN cuando kpweb tiene conexión viva con la nube (los universos te reconocerán);
  // al tocar uno se activan sus posibilidades: sus líneas, sus vecinos y el botón para entrar.
  const ENEAGRAMAS = new Set();
  function svgEneagrama() {
    const R = 150;
    const lineas = LINEAS_ENEA.map(([a, b]) => { const [x1, y1] = puntoEnea(a, R), [x2, y2] = puntoEnea(b, R);
      const c = `x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"`;
      return `<line class="en-linea" data-a="${a}" data-b="${b}" ${c}/><line class="en-flujo" data-a="${a}" data-b="${b}" ${c}/>`; }).join('');
    const grads = [], nodos = [];
    for (let n = 1; n <= 9; n++) {
      const u = ENEAGRAMA[n], [x, y] = puntoEnea(n, R), [lx, ly] = puntoEnea(n, R + 30), [nx, ny] = puntoEnea(n, R - 27);
      const ancla = lx < 185 ? 'end' : lx > 215 ? 'start' : 'middle';
      if (!u) { nodos.push(`<g class="en-vacio" data-n="${n}"><circle cx="${x}" cy="${y}" r="9"/><text class="en-num" x="${nx}" y="${ny + 4}">${n}</text></g>`); continue; }
      grads.push(`<radialGradient id="eg${n}" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="${u.color}"/><stop offset="1" stop-color="${u.c2}"/></radialGradient>`);
      nodos.push(`<g class="en-nodo" data-n="${n}" tabindex="0" role="button" aria-label="${esc(u.nombre)}" style="--c:${u.color};--d:${(n * 0.61).toFixed(2)}s">
        <circle class="en-halo" cx="${x}" cy="${y}" r="24" fill="${u.color}"/>
        <circle class="en-anillo" cx="${x}" cy="${y}" r="21"/>
        <circle class="en-bola" cx="${x}" cy="${y}" r="15" fill="url(#eg${n})"/>
        <text class="en-num" x="${nx}" y="${ny + 4}">${n}</text>
        <text class="en-nombre" x="${lx}" y="${ly + 5}" text-anchor="${ancla}">${esc(u.nombre)}</text></g>`);
    }
    // el centro: Micelator, con hifas finas hacia cada punto
    const m = ENEAGRAMA[0];
    const hifas = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => { const [x, y] = puntoEnea(n, R - 24);
      return `<line class="en-hifa" data-a="0" data-b="${n}" x1="200" y1="200" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('');
    if (m) {
      grads.push(`<radialGradient id="eg0" cx="40%" cy="36%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="${m.color}"/><stop offset="1" stop-color="${m.c2}"/></radialGradient>`);
      nodos.push(`<g class="en-nodo en-centro" data-n="0" tabindex="0" role="button" aria-label="${esc(m.nombre)}" style="--c:${m.color};--d:0s">
        <circle class="en-halo" cx="200" cy="200" r="27" fill="${m.color}"/>
        <circle class="en-anillo" cx="200" cy="200" r="24"/>
        <circle class="en-bola" cx="200" cy="200" r="17" fill="url(#eg0)"/>
        <text class="en-nombre" x="200" y="244" text-anchor="middle">${esc(m.nombre)}</text></g>`);
    }
    return `<svg class="eneagrama" viewBox="-70 -20 540 440" role="group" aria-label="Eneagrama de los universos">
        <defs>${grads.join('')}</defs>
        <circle class="en-circulo" cx="200" cy="200" r="${R}"/>${hifas}${lineas}${nodos.join('')}</svg>`;
  }
  function montarEneagrama(cont) {
    cont.innerHTML = `<div class="en-estado" aria-live="polite"></div>${svgEneagrama()}
      <div class="en-elegido"><span class="sub">Toca un universo para ver sus caminos</span></div>`;
    const raiz = cont.querySelector('.eneagrama');
    let sel = null;
    const elegir = (n) => {
      sel = n; const u = ENEAGRAMA[n];
      const vecinos = new Set(); LINEAS_ENEA.forEach(([a, b]) => { if (a === n) vecinos.add(b); if (b === n) vecinos.add(a); });
      if (n === 0) [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach((m) => vecinos.add(m)); else vecinos.add(0);   // el micelio toca a todos
      raiz.classList.add('con-eleccion');
      cont.querySelectorAll('.en-nodo, .en-vacio').forEach((g) => { const m = +g.dataset.n; g.classList.toggle('sel', m === n); g.classList.toggle('vecino', vecinos.has(m)); });
      cont.querySelectorAll('.en-linea, .en-flujo, .en-hifa').forEach((l) => l.classList.toggle('viva', +l.dataset.a === n || +l.dataset.b === n));
      raiz.style.setProperty('--sel', u.color);
      const caminos = [...vecinos].map((m) => ENEAGRAMA[m] ? ENEAGRAMA[m].nombre : '·' + m).join(' · ');
      cont.querySelector('.en-elegido').innerHTML = `<div class="en-tit" style="--c:${u.color}"><b>${n === 0 ? '◎' : n}</b>${esc(u.nombre)}</div>${u.txt ? `<p class="sub">${esc(u.txt)}</p>` : ''}
        <p class="en-caminos">Caminos: ${esc(caminos)}</p>
        <button class="primario en-ir">Entrar a ${esc(u.nombre)} ↗</button>
        <p class="en-pista">o tócalo otra vez · se abre en su ventana y KP queda flotando en chico</p>`;
      cont.querySelector('.en-ir').onclick = () => irAUniverso(u);
    };
    // Primer toque: elige y muestra sus caminos. Segundo toque sobre el mismo (rápido o lento,
    // corto o mantenido): entra. Se mide el toque a mano para que un toque largo en el celular
    // no se pierda en el menú contextual.
    const tocar = (n) => { if (sel === n) irAUniverso(ENEAGRAMA[n]); else elegir(n); };
    cont.querySelectorAll('.en-nodo').forEach((g) => {
      const n = +g.dataset.n;
      let ini = null, hecho = 0;
      g.addEventListener('pointerdown', (ev) => { ini = { x: ev.clientX, y: ev.clientY, id: ev.pointerId }; });
      g.addEventListener('pointerup', (ev) => {
        if (!ini || ev.pointerId !== ini.id) return;
        const lejos = Math.hypot(ev.clientX - ini.x, ev.clientY - ini.y) > 14; ini = null;
        if (lejos) return;
        hecho = performance.now(); tocar(n);
      });
      g.addEventListener('pointercancel', () => { ini = null; });
      g.addEventListener('contextmenu', (ev) => ev.preventDefault());
      g.addEventListener('click', () => { if (performance.now() - hecho > 600) tocar(n); });   // teclado / lectores de pantalla
      g.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tocar(n); } };
    });
    // en el celular el video de la mini se prepara antes, así al entrar se abre al tiro
    if (Flotante.esMovil && pref.miniUniversos !== false && (Flotante.soporte() === 'video' || Flotante.soporte() === 'webkit')) Flotante.preparar();
    ENEAGRAMAS.add(cont); encenderEneagramas();
  }
  // ¿Hay conexión viva con Firebase? (no basta con tener internet: la última lectura vino del servidor)
  function encenderEneagramas() {
    const on = !!st.nubeViva && navigator.onLine;
    ENEAGRAMAS.forEach((c) => {
      if (!c.isConnected) { ENEAGRAMAS.delete(c); return; }
      const r = c.querySelector('.eneagrama'); if (r) r.classList.toggle('encendido', on);
      const e = c.querySelector('.en-estado');
      if (e) { e.classList.toggle('on', on); e.textContent = on ? '● Conectado a la nube · los universos te reconocen' : '◌ Sin conexión con la nube · los universos abrirán sin tus pendientes'; }
    });
  }
  function abrirConexiones() {
    abrirHoja(`<h2>Conexiones</h2><p class="sub">Elige un universo. Se abre en su propia ventana y Killer Pendiente te acompaña en chico, flotando.</p><div class="en-montaje"></div>`,
      (h) => montarEneagrama(h.querySelector('.en-montaje')));
  }
  $('#b-conexiones').onclick = abrirConexiones;
  $('#b-conexiones-ser').onclick = abrirConexiones;

  // ══ TIMER ════════════════════════════════════════════════════════
  // timer = {id, total, fin, tipo:'tarea'|'dos'|'recompensa', nombre, sono}
  // sesiones[id] = {inicio, distracciones}  — una extensión no reinicia la sesión (igual que KP)
  let timer = null, sesiones = {}, wakeLock = null, alientoT = 0;
  const kT = () => 'kp_timer_' + llaveLocal(), kS = () => 'kp_ses_' + llaveLocal();
  function guardarTimer() { try { timer ? localStorage.setItem(kT(), JSON.stringify(timer)) : localStorage.removeItem(kT()); } catch (e) { } }
  function cargarSesiones() { try { sesiones = JSON.parse(localStorage.getItem(kS()) || '{}') || {}; } catch (e) { sesiones = {}; } }
  function guardarSesiones() { try { localStorage.setItem(kS(), JSON.stringify(sesiones)); } catch (e) { } }
  function reanudarTimer() {
    try { const t = JSON.parse(localStorage.getItem(kT()) || 'null'); if (t && t.fin) { if (t.ajena && !st.ajenas[t.id]) st.ajenas[t.id] = t.ajena; timer = t; mostrarFoco(); arrancarReloj(); } } catch (e) { }
  }

  function pedirPermisos() {
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { }
  }

  function iniciarTarea(t, tipo) {
    if (timer) { avisar('Ya hay un timer corriendo'); mostrarFoco(); return; }
    const s0 = sesiones[t.id];             // una sesión abandonada hace más de 12 h no cuenta
    if (!s0 || ahoraMs() - s0.inicio > 12 * 3600000) { sesiones[t.id] = { inicio: ahoraMs(), distracciones: 0 }; guardarSesiones(); }
    const seg = tipo === 'dos' ? SEG_CALENTAMIENTO : Math.max(1, (t.time || 25)) * 60;
    const tm = { id: t.id, total: seg, fin: ahoraMs() + seg * 1000, tipo, nombre: t.name };
    if (esAjena(t.id)) { tm.ajena = Object.assign({}, t); tm.nombre = t.name + ' · ' + t.aspecto; }   // sobrevive a recargar la página
    abrirTimer(tm);
  }
  // Orden "inicia …" que llega desde fuera (voz por Google, el puente): la tarea trae iniciar:{ms, origen}.
  // El primer dispositivo con kpweb abierto la toma, arranca el timer desde el momento en que se dijo y la borra.
  const VIGENCIA_ORDEN = 30 * 60000;
  // Órdenes «inicia» para otro aspecto (desde Musicosmos, Sagitario A*…): kpweb se cambia a ese aspecto y la enciende
  // ◈ De todos: pendientes de los demás aspectos, para iniciarlos desde aquí
  let oidosAjenos = {};
  function escucharAjenas() {
    Object.keys(st.aspectos).forEach((a) => {
      if (a === yo || a === 'Dios' || oidosAjenos[a]) return;
      oidosAjenos[a] = db.collection('aspectos').doc(a).collection('tareas').where('completed', '==', false).onSnapshot((s) => {
        Object.keys(st.ajenas).forEach((k) => { if (st.ajenas[k].aspecto === a && !st.ajenas[k].completed && !(timer && timer.id === k)) delete st.ajenas[k]; });
        s.docs.forEach((d) => { const t = d.data(); if (!t._borrada && !t.mega && !esPremio(t)) st.ajenas[d.id] = Object.assign({ id: d.id, aspecto: a }, t); });
        if (st.filtro === 'ajenas') pintarCampo();
      }, () => { });
    });
  }
  let ordenesAjenas = {};
  function escucharOrdenesAjenas() {
    Object.keys(st.aspectos).forEach((a) => {
      if (a === yo || ordenesAjenas[a]) return;
      ordenesAjenas[a] = db.collection('aspectos').doc(a).collection('tareas').where('iniciar.ms', '>', 0)
        .onSnapshot((s) => s.docs.forEach((d) => ordenAjena(a, Object.assign({ id: d.id }, d.data()))), () => { });
    });
  }
  async function ordenAjena(asp, t) {
    const o = t.iniciar; if (!o || !o.ms || t.completed || ahoraMs() - o.ms > VIGENCIA_ORDEN) return;
    const k = 'kp_cambio_' + t.id + '_' + o.ms;
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { }
    if (timer) { avisar('Llegó «inicia ' + t.name + '» para ' + asp + ', pero ya hay un timer corriendo', 6000); return; }
    avisar('◈ Cambiando a ' + asp + ' para iniciar «' + t.name + '»', 4000);
    if (await cambiarA(asp)) return;          // al entrar, ordenesDeInicio() la toma y enciende el timer
    const v = await opcionesHoja('Iniciar «' + t.name + '»', 'Es una tarea de ' + asp + ', que todavía no ha entrado en este dispositivo. Entra una vez y desde ahí el cambio será solo.',
      [{ t: 'Entrar como ' + asp, v: 1, pri: 1 }, { t: 'Ahora no', v: 0 }]);
    if (!v) return;
    entradaExplicita = true; await auth.signOut(); mostrarFormulario();
    $('#e-correo').value = asp; setTimeout(() => $('#e-clave').focus(), 50);
  }
  function ordenesDeInicio() {
    Object.values(st.tareas).forEach((t) => {
      const o = t.iniciar;
      if (!o || !o.ms || t.completed) return;
      const k = 'kp_orden_' + t.id + '_' + o.ms;
      let vista = false; try { vista = !!localStorage.getItem(k); localStorage.setItem(k, '1'); } catch (e) { }
      refTarea(t.id).update({ iniciar: FV.delete(), _mod: ahoraMs() }).catch(() => { });
      if (vista || ahoraMs() - o.ms > VIGENCIA_ORDEN) return;
      if (timer) { avisar('Llegó «inicia ' + t.name + '», pero ya hay un timer corriendo', 6000); return; }
      const s0 = sesiones[t.id];
      if (!s0 || ahoraMs() - s0.inicio > 12 * 3600000) { sesiones[t.id] = { inicio: o.ms, distracciones: 0 }; guardarSesiones(); }
      const seg = Math.max(1, (t.time || 25)) * 60;
      let fin = o.ms + seg * 1000;
      if (fin - ahoraMs() < 60000) fin = ahoraMs() + seg * 1000;   // si llegó muy tarde, parte de cero
      abrirTimer({ id: t.id, total: seg, fin, tipo: 'tarea', nombre: t.name });
      avisar('◆ Iniciada por voz: ' + t.name, 5000);
    });
  }
  // Al volver a la app (pantalla encendida, otra pestaña, vuelve la red): despertar el canal en vivo
  let ultimoDespertar = 0;
  function despertarRed() {
    if (!db || !yo || ahoraMs() - ultimoDespertar < 5000) return;
    ultimoDespertar = ahoraMs();
    db.disableNetwork().then(() => db.enableNetwork()).catch(() => { });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') despertarRed(); });
  window.addEventListener('online', despertarRed);
  window.addEventListener('focus', despertarRed);

  function abrirTimer(tm) {
    timer = tm; guardarTimer();
    pedirPermisos();
    mostrarFoco(); arrancarReloj();
    if (pref.flotar && Flotante.soporte()) abrirFlotante(true);
  }
  function arrancarReloj() { Reloj.iniciar(tick); tick(); configurarMediaSession(); }

  async function abrirFlotante(alIniciar) {
    if (!timer) return;
    if (Flotante.soporte() === 'video' || Flotante.soporte() === 'webkit') Flotante.preparar();
    Flotante.pintar(estadoFlotante());
    const ok = await Flotante.abrir();
    if (ok && Flotante.esMovil) minimizarFoco();
    else if (!ok && !alIniciar) avisar('Este navegador no permite la ventana flotante. Usa Chrome.');
  }
  function configurarMediaSession() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: timer ? timer.nombre : 'Killer Pendiente', artist: yo || 'Killer Pendiente', album: 'Killer Pendiente' });
      navigator.mediaSession.setActionHandler('enterpictureinpicture', () => abrirFlotante(false));
    } catch (e) { }
    // En Android la ventana flotante es un video: sus únicos botones son los de multimedia.
    // ⏭ (siguiente) = listo · ⏮ (anterior) = me distraje
    try { navigator.mediaSession.setActionHandler('nexttrack', () => pulsarListo()); } catch (e) { }
    try { navigator.mediaSession.setActionHandler('previoustrack', () => anotarDistraccion('rapido')); } catch (e) { }
    try { navigator.mediaSession.setActionHandler('play', () => { }); navigator.mediaSession.setActionHandler('pause', () => { }); } catch (e) { }
  }

  function restaSeg() { return timer ? Math.max(0, Math.ceil((timer.fin - ahoraMs()) / 1000)) : 0; }
  function estadoFlotante() {
    const r = restaSeg();
    return { nombre: timer ? timer.nombre : '', resta: r, total: timer ? timer.total : 1, color: colorDe(yo), aspecto: yo, final: !!(timer && r === 0), tipo: timer ? timer.tipo : '' };
  }
  function tick() {
    if (!timer) { Reloj.detener(); return; }
    const resta = restaSeg();
    pintarTimer(resta);
    Flotante.pintar(estadoFlotante());
    if (!$('#foco').classList.contains('oculto') && ahoraMs() - alientoT > 45000) rotarAliento();
    if (resta === 0 && !timer.sono) {
      timer.sono = true; guardarTimer(); gong(); notificarFin();
      setTimeout(() => finalizarPorReloj(), 1500);
    }
  }
  function pintarTimer(resta = restaSeg()) {
    if (!timer) return;
    const frac = timer.total ? resta / timer.total : 0;
    const col = resta === 0 ? 'var(--alerta)' : frac <= 0.2 ? 'var(--alerta)' : frac <= 0.5 ? 'var(--tension)' : 'var(--asp)';
    $('#f-reloj').textContent = mmss(resta);
    $('#f-arco').style.strokeDashoffset = (678.6 * (1 - frac)).toFixed(1);
    $('#f-arco').style.stroke = col;
    $('#foco').classList.toggle('final', resta === 0);
    $('#fo-nombre').textContent = timer.nombre;
    $('#f-tipo').textContent = timer.tipo === 'recompensa' ? 'Recompensa' : timer.tipo === 'dos' ? 'Umbral · 2 minutos' : 'Combate';
    $('#p-reloj').textContent = mmss(resta); $('#p-nombre').textContent = timer.nombre;
    document.title = `${mmss(resta)} · ${timer.nombre}`;
  }
  function rotarAliento() { alientoT = ahoraMs(); $('#f-aliento').textContent = azar(ALIENTO); }

  function mostrarFoco() {
    if (!timer) return;
    const rec = timer.tipo === 'recompensa';
    $('#f-distraccion').classList.toggle('oculto', rec);
    $('#f-listo').textContent = rec ? 'terminar' : 'listo';
    $('#foco').classList.remove('oculto'); $('#pildora').classList.add('oculto');
    rotarAliento(); pintarTimer(); pedirPantalla();
  }
  function minimizarFoco() {
    if (!timer) return;
    $('#foco').classList.add('oculto'); $('#pildora').classList.remove('oculto'); soltarPantalla();
  }
  function ocultarTodoTimer() {
    $('#foco').classList.add('oculto'); $('#pildora').classList.add('oculto'); soltarPantalla();
    document.title = 'Killer Pendiente';
  }
  async function pedirPantalla() {
    if (!pref.pantalla || !('wakeLock' in navigator) || wakeLock) return;
    try { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } catch (e) { }
  }
  function soltarPantalla() { try { if (wakeLock) wakeLock.release(); } catch (e) { } wakeLock = null; }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (timer && !$('#foco').classList.contains('oculto')) pedirPantalla();
      if (pendienteAlVolver) { const f = pendienteAlVolver; pendienteAlVolver = null; f(); }
    } else if (timer && pref.flotar && !Flotante.abierto()) {
      Flotante.abrir().catch(() => { });         // solo funciona si el navegador lo permite sin gesto
    }
  });

  $('#f-minimizar').onclick = minimizarFoco;
  $('#pildora').onclick = mostrarFoco;
  $('#f-flotar').onclick = () => abrirFlotante(false);
  $('#f-cerrar').onclick = async () => {
    if (timer && timer.tipo === 'recompensa') { cerrarTimer(); return; }
    if (await opcionesHoja('Cerrar el timer', 'La tarea queda pendiente. ¿Cerrar?', [{ t: 'Cerrar timer', v: 1 }, { t: 'Seguir', v: 0, pri: 1 }])) cerrarTimer();
  };
  $('#f-listo').onclick = () => pulsarListo();
  $('#f-distraccion').onclick = () => anotarDistraccion(false);
  Flotante.alAccion((a) => {
    if (a === 'listo') pulsarListo();
    else if (a === 'distraccion') anotarDistraccion(true);
    else if (a === 'otra') { st.sugerida += 1; pintarAhora(); Flotante.refrescarMini(); }
    else if (/^(iniciar|dos):/.test(a)) {                       // desde la mini KP
      const [tipo, id] = a.split(':'), t = tareaPorId(id);
      if (t && !t.completed) iniciarTarea(t, tipo === 'dos' ? 'dos' : 'tarea');
    }
  });
  // Lo que muestra la mini KP cuando no hay timer: la siguiente batalla y lo que viene
  Flotante.datosMini(() => {
    if (!yo) return null;
    const a = miAspecto(), c = candidatas(), t = sugerida();
    const corto = (x) => x && { id: x.id, nombre: x.name, prioridad: x.priority || 'C', min: x.time || 0, xp: x.xp || 0 };
    return { aspecto: yo, color: colorDe(yo), pv: a.pv || 0, mu: a.mu || 0, hoy: completadasHoy().length,
      ahora: corto(t), lista: c.filter((x) => !t || x.id !== t.id).slice(0, 6).map(corto) };
  });

  function cerrarTimer(mantenerFlotante) {
    Reloj.detener();
    const tm = timer; timer = null; guardarTimer();
    ocultarTodoTimer();
    if (!mantenerFlotante) Flotante.cerrar();
    ['enterpictureinpicture', 'nexttrack', 'previoustrack', 'play', 'pause'].forEach((a) => { try { navigator.mediaSession.setActionHandler(a, null); } catch (e) { } });
    return tm;
  }

  async function notificarTexto(titulo, cuerpo) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) reg.showNotification(titulo, { body: cuerpo, tag: 'kp-timer', requireInteraction: true, icon: 'icono-192.png', badge: 'icono-192.png' });
      else new Notification(titulo, { body: cuerpo, tag: 'kp-timer' });
    } catch (e) { }
  }
  async function notificarFin() {
    if (document.visibilityState === 'visible' && !Flotante.abierto()) return;
    const titulo = '¡Tiempo!', cuerpo = (timer && timer.nombre) ? `${timer.nombre} · vuelve a Killer Pendiente` : 'Vuelve a Killer Pendiente';
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) reg.showNotification(titulo, { body: cuerpo, tag: 'kp-timer', requireInteraction: true, vibrate: [300, 120, 300], icon: 'icono-192.png', badge: 'icono-192.png' });
      else new Notification(titulo, { body: cuerpo, tag: 'kp-timer' });
    } catch (e) { }
  }

  // si el cierre ocurre con la app en segundo plano (celular), la pregunta espera a que vuelvas
  let pendienteAlVolver = null;
  function cuandoVisible(fn) {
    if (document.visibilityState === 'visible' || Flotante.interactivo()) fn();
    else pendienteAlVolver = fn;
  }

  function finalizarPorReloj() {
    if (!timer) return;
    const tm = timer;
    if (tm.tipo === 'recompensa') { cerrarTimer(); cuandoVisible(() => { avisar('Recompensa disfrutada 🎁'); }); return; }
    if (tm.tipo === 'dos') { cuandoVisible(() => finUmbral(tm)); return; }
    // terminó por el reloj: sin bono por adelantarse (fracción 0)
    cerrarTimer(true);
    cuandoVisible(() => preguntarCompletada(tm.id, 0));
  }

  async function finUmbral(tm) {
    const t = tareaPorId(tm.id);
    const T = Math.max(1, (t && t.time) || 25) * 60, ses = sesiones[tm.id];
    const usado = ses ? Math.round((ahoraMs() - ses.inicio) / 1000) : SEG_CALENTAMIENTO;
    const queda = Math.max(60, T - usado);
    const v = await preguntaFlex('El umbral está cruzado', 'Dos minutos y ya estás dentro. ¿Sigues?',
      [{ t: `Seguir (${Math.round(queda / 60)} min)`, v: 'seguir', pri: 1 }, { t: 'Lo terminé', v: 'listo' }, { t: 'Dejarlo por ahora', v: 'dejar' }]);
    if (!timer || timer.id !== tm.id) return;
    if (v === 'seguir') {
      timer = { id: tm.id, total: queda, fin: ahoraMs() + queda * 1000, tipo: 'tarea', nombre: tm.nombre, ajena: tm.ajena };
      guardarTimer(); mostrarFoco(); arrancarReloj();
    } else if (v === 'listo') {
      cerrarTimer(true); cerrarTareaDesdeListo(tm.id, T, usado);
    } else { cerrarTimer(); avisar('Queda en el campo. Sin castigo: vuelve cuando quieras.'); }
  }

  // ── [listo] ──
  async function pulsarListo() {
    if (!timer) return;
    const tm = timer;
    if (tm.tipo === 'recompensa') { cerrarTimer(); avisar('Recompensa disfrutada 🎁'); return; }
    const t = tareaPorId(tm.id);
    if (document.visibilityState !== 'visible' && !Flotante.interactivo()) {
      const sosp = listoSospechoso(tm.id);      // se congela el momento del ⏭, no el de volver a la app
      let fr;
      if (tm.tipo === 'dos') {
        const T = Math.max(1, (t && t.time) || 25) * 60, ses = sesiones[tm.id];
        const usado = ses ? Math.round((ahoraMs() - ses.inicio) / 1000) : SEG_CALENTAMIENTO - restaSeg();
        fr = Math.max(0, (T - usado) / T);
      } else fr = tm.total ? restaSeg() / tm.total : 0;
      const pregunta = sosp != null ? () => preguntarDonde(tm.id, sosp) : () => preguntarCompletada(tm.id, fr);
      cerrarTimer(true);
      Flotante.pintar(Object.assign(estadoFlotante(), { nombre: tm.nombre, resta: 0, total: 1, aviso: '✓ Listo · abre KP' }));
      notificarTexto('✓ Listo', `Abre Killer Pendiente para cerrar «${tm.nombre}»`);
      pendienteAlVolver = pregunta;
      return;
    }
    if (tm.tipo === 'dos') {              // durante el umbral: la fracción se mide contra el tiempo real de la tarea
      const T = Math.max(1, (t && t.time) || 25) * 60, ses = sesiones[tm.id];
      const usado = ses ? Math.round((ahoraMs() - ses.inicio) / 1000) : SEG_CALENTAMIENTO - restaSeg();
      cerrarTimer(true); cerrarTareaDesdeListo(tm.id, T, usado); return;
    }
    // v8.27: "listo" a los pocos segundos = probablemente se hizo en la vida
    const sosp = listoSospechoso(tm.id);
    if (sosp != null) {
      const r = await preguntaFlex('Cerrada muy rápido', `Apretaste listo a los ${Math.floor(sosp)} s. ¿La hiciste antes o recién?`, [{ t: '🌿 La hice antes', v: 'antes' }, { t: '⚡ Recién, muy rápido', v: 'recien', pri: 1 }]);
      if (!timer || timer.id !== tm.id) return;
      if (r === undefined) return;                       // cerró la pregunta: el timer sigue
      cerrarTimer(true); cierreRapido(tm.id, sosp, r); return;
    }
    const fraccion = tm.total ? restaSeg() / tm.total : 0;
    cerrarTimer(true);
    preguntarCompletada(tm.id, fraccion);
  }
  function listoSospechoso(id) {
    const ses = sesiones[id], t = tareaPorId(id);
    if (!ses || !t) return null;
    const trans = (ahoraMs() - ses.inicio) / 1000;
    const total = (parseFloat(t.time) || 0) * 60;
    return trans < Math.max(CIERRE_DETECTADO_SEG, CIERRE_DETECTADO_FRACCION * total) ? trans : null;
  }
  // Cierre detectado como rápido: una sola pregunta y se cierra (kp828: "antes" = en la vida, sin multiplicador;
  // "recién" = aquí, sin bono por adelantarse). No se pregunta "¿Completaste?": apretar listo ya lo dice.
  function cierreRapido(id, sosp, r) {
    const t = tareaPorId(id); if (!t || t.completed) { Flotante.cerrar(); return; }
    if (r === 'antes') completar(t, 0, 'vida', { detectado: true, cuando: 'antes', segundos: Math.floor(sosp) });
    else if (r === 'recien') completar(t, 0, 'timer');
    else Flotante.cerrar();
  }
  async function preguntarDonde(id, sosp) {
    const r = await preguntaFlex('Cerrada muy rápido', `Apretaste listo a los ${Math.floor(sosp)} s. ¿La hiciste antes o recién?`, [{ t: '🌿 La hice antes', v: 'antes' }, { t: '⚡ Recién, muy rápido', v: 'recien', pri: 1 }]);
    cierreRapido(id, sosp, r);
  }
  async function cerrarTareaDesdeListo(id, T, usado) {
    const sosp = listoSospechoso(id);
    if (sosp != null) { preguntarDonde(id, sosp); return; }
    preguntarCompletada(id, Math.max(0, (T - usado) / T));
  }

  // ── distracción (sin castigo: se anota y se vuelve) ──
  function anotarDistraccion(desdeFlotante) {
    if (!timer || timer.tipo === 'recompensa') return;
    const id = timer.id;
    const rapido = desdeFlotante === 'rapido' || (document.visibilityState !== 'visible' && !Flotante.interactivo());
    const registrar = async (txt) => {
      const t = tareaPorId(id);
      if (sesiones[id]) { sesiones[id].distracciones = (sesiones[id].distracciones || 0) + 1; guardarSesiones(); }
      if (t) {
        const lista = (t.distractions || []).concat([{ text: txt, timestamp: fechaISO(), task_name: t.name }]);
        await guardarCampos(id, { distractions: lista });
      }
    };
    if (rapido) {                         // desde el ⏮ del PiP del celular: se anota sin texto y sigue el timer
      registrar('(anotada desde la ventana flotante)');
      Flotante.mensaje('Anotado · vuelve a la hoja', 2500);
      if (navigator.vibrate) navigator.vibrate(40);
      return;
    }
    if (desdeFlotante && Flotante.interactivo()) {
      registrar('(anotada desde la ventana flotante)');
      Flotante.preguntar('Anotado', azar(ALIENTO), [{ t: 'Volver al combate', v: 1, pri: 1 }]);
      return;
    }
    abrirHoja(`<h2>Me distraje</h2><p class="sub">${esc(azar(ALIENTO))}</p><textarea id="d-texto" rows="3" placeholder="¿Qué te distrajo? (opcional)"></textarea>
      <div class="botones"><button class="primario" id="d-guardar">Anotar y volver</button></div>`, (h) => {
      setTimeout(() => h.querySelector('#d-texto').focus(), 50);
      h.querySelector('#d-guardar').onclick = async () => { const txt = h.querySelector('#d-texto').value.trim(); cerrarHoja(); await registrar(txt); avisar('Anotado. Volver es el entrenamiento.'); };
    });
  }

  // ── ¿Completaste la tarea? (igual que KP) ──
  async function preguntarCompletada(id, fraccion) {
    for (let i = 0; i < 20 && !tareaPorId(id); i++) await new Promise((r) => setTimeout(r, 250));
    const t = tareaPorId(id); if (!t) { Flotante.cerrar(); return; }
    const t0 = ahoraMs();
    const si = await preguntaFlex('Tarea Completa', '¿Completaste la tarea?', [{ t: 'Sí', v: true, pri: 1 }, { t: 'No', v: false }]);
    const segPregunta = Math.round((ahoraMs() - t0) / 100) / 10;
    if (si === undefined) { Flotante.cerrar(); return; }            // cerró sin responder: queda pendiente
    if (si) { completar(t, fraccion, 'timer'); return; }
    const delays = (t.delays || 0) + 1;
    const dt = (t.delay_times || []).slice();
    await guardarCampos(id, { delays, delay_times: dt });
    const extra = await pedirMinutos('Tiempo Adicional', '¿Cuánto tiempo adicional necesitas? (en minutos)');
    const segTotal = Math.round((ahoraMs() - t0) / 100) / 10;
    const reg = (t.tiempo_sin_accion_seg || []).concat([{ pregunta_seg: segPregunta, total_seg: segTotal, respondio_tiempo: extra != null, fecha: new Date().toISOString().slice(0, 19) }]);
    const cambios = { tiempo_sin_accion_seg: reg };
    if (extra) cambios.delay_times = dt.concat([extra]);
    await guardarCampos(id, cambios);
    if (extra) { abrirTimer({ id, total: extra * 60, fin: ahoraMs() + extra * 60000, tipo: 'tarea', nombre: t.name }); }
    else { Flotante.cerrar(); avisar('Queda en el campo. Vuelve cuando quieras.'); }
  }

  // ── cierre "en mi vida" ──
  function cerrarEnVida(id, detectadoSeg) {
    const t = tareaPorId(id); if (!t || t.completed) { Flotante.cerrar(); return; }
    const grupos = [['¿Cuándo?', 'cuando', ['recién', 'hoy más temprano', 'ayer o antes'], 0],
      ['¿Cuánto te tomó?', 'duracion', ['menos de lo estimado', 'lo estimado', 'más'], 1],
      ['¿Te distrajiste?', 'distracciones', ['0', '1–2', 'varias'], 0]];
    if (Flotante.interactivo()) {
      (async () => {
        const datos = {};
        for (const [tit, k, ops] of grupos) {
          const v = await Flotante.preguntar('🌿 ' + tit, t.name, ops.map((o) => ({ t: o, v: o })));
          if (v === undefined) return;
          datos[k] = v;
        }
        datos.detectado = detectadoSeg != null;
        completar(t, 0, 'vida', datos);
      })();
      return;
    }
    const sel = {}; grupos.forEach(([, k, ops, d]) => { sel[k] = ops[d]; });
    abrirHoja(`<h2>🌿 ${esc(t.name)}</h2>
      ${detectadoSeg != null ? `<p class="sub">Lo cerraste a los ${Math.floor(detectadoSeg)} s de iniciar el timer.</p>` : ''}
      <p class="sub">Lo que haces fuera de KP es lo que importa. Solo cuéntale cómo fue:</p>
      ${grupos.map(([tit, k, ops]) => `<label>${tit}</label><div class="opciones" data-g="${k}">${ops.map((o) => `<button data-v="${esc(o)}" class="${sel[k] === o ? 'sel' : ''}">${esc(o)}</button>`).join('')}</div>`).join('')}
      <div class="botones"><button class="primario" id="v-ok">Registrar</button><button id="v-no">Cancelar</button></div>`, (h) => {
      h.querySelectorAll('[data-g]').forEach((g) => g.onclick = (ev) => {
        const b = ev.target.closest('[data-v]'); if (!b) return;
        sel[g.dataset.g] = b.dataset.v; g.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b));
      });
      h.querySelector('#v-no').onclick = cerrarHoja;
      h.querySelector('#v-ok').onclick = () => { cerrarHoja(); completar(t, 0, 'vida', Object.assign({ detectado: detectadoSeg != null }, sel)); };
    });
  }

  // ── completar (reglas de kp828.complete_task) ──
  async function completar(t, fraccion, modo, datosVida) {
    if (t.mega) { vencerMega(modo, datosVida); return; }            // v8.27: es el jefe final
    if (esAjena(t.id)) { completarAjena(t, fraccion, modo); return; }
    let xp = t.xp || 0, m = 1;
    if (modo !== 'vida') { m = multiplicadorCalibracion(t, fraccion); if (m !== 1) xp = Math.round(xp * m); }
    const antes = nivel(miAspecto().pv || 0).n;
    const ses = sesiones[t.id]; delete sesiones[t.id]; guardarSesiones();
    const tarea = { completed: true, color: 'orange', date_completed: fechaKP(), modo_cierre: modo || (ses ? 'timer' : 'otro'),
      total_time: (t.time || 0) + (t.delay_times || []).reduce((a, b) => a + b, 0), _mod: ahoraMs() };
    if (m !== 1) tarea.xp_otorgado_calibracion = xp;
    if (modo === 'vida' && datosVida) tarea.cierre_vida = datosVida;
    if (modo === 'timer' && ses) tarea.tiempo_medido_min = Math.round((ahoraMs() - ses.inicio) / 6000) / 10;
    const lote = db.batch();
    lote.set(refTarea(t.id), tarea, { merge: true });
    lote.set(refYo(), { pv: FV.increment(xp), pv_canjeables: FV.increment(xp), _mod: ahoraMs() }, { merge: true });
    lote.set(db.collection('pulsos').doc(), {
      type: 'TASK_COMPLETE', event_id: uuid().replace(/-/g, ''), pv: xp, user: yo, user_color: colorDe(yo),
      task_name: t.name || '', task_id: t.id, priority: t.priority || 'C', days_delayed: diasDesde(t.date_added),
      timestamp: new Date().toISOString(), origen: 'celular', _mod: ahoraMs()
    });
    try { await lote.commit(); } catch (e) { avisar('No se pudo guardar: ' + e.message, 5000); return; }
    if (t.weekly_goal) {                       // objetivo semanal: todos los aspectos ganan los Pv (Dios no)
      otros().forEach((u) => {
        db.collection('aspectos').doc(u).update({ pv: FV.increment(xp), _mod: ahoraMs() }).catch(() => { });
        refTarea(t.id, u).update({ completed: true, color: 'orange', date_completed: tarea.date_completed, _mod: ahoraMs() }).catch(() => { });
      });
    }
    celebrar(t, xp, m, antes);
  }

  // ◈ Tarea de otro aspecto iniciada desde aquí: se cierra en su dueño y SUS Pv suben
  //   (con cuentas ligadas las reglas solo dejan marcarla completada y sumar Pv; nada más)
  async function completarAjena(t, fraccion, modo) {
    const dueno = t.aspecto;
    let xp = t.xp || 0, m = 1;
    if (modo !== 'vida') { m = multiplicadorCalibracion(t, fraccion); if (m !== 1) xp = Math.round(xp * m); }
    delete sesiones[t.id]; guardarSesiones();
    const cierre = { completed: true, color: 'orange', date_completed: fechaKP(), _mod: ahoraMs() };
    if (cuenta) Object.assign(cierre, { modo_cierre: modo || 'timer', cerrada_por: yo });
    const refA = db.collection('aspectos').doc(dueno);
    try {
      await refTarea(t.id, dueno).update(cierre);
      if (xp > 0) await refA.set({ pv: FV.increment(xp), pv_canjeables: FV.increment(xp), _mod: ahoraMs() }, { merge: true });
      db.collection('pulsos').add({
        type: 'TASK_COMPLETE', event_id: uuid().replace(/-/g, ''), pv: xp, user: dueno, por: yo, user_color: colorDe(dueno),
        task_name: t.name || '', task_id: t.id, priority: t.priority || 'C', days_delayed: diasDesde(t.date_added),
        timestamp: new Date().toISOString(), origen: 'celular', _mod: ahoraMs()
      }).catch(() => { });
    } catch (e) { avisar('No se pudo cerrar en ' + dueno + ': ' + (e.code || e.message), 6000); return; }
    st.ajenas[t.id] = Object.assign({}, t, cierre);
    if (st.filtro === 'ajenas') pintarCampo();
    Flotante.celebrar(`<b>+${xp} Pv</b>para ${esc(dueno)}`);
    abrirHoja(`<div class="detona"><p class="toro">¡Ese es mi toro! 🐂</p><div class="mas-pv">+${xp.toLocaleString('es-CL')} Pv</div>
      <p>para <b style="color:${esc(colorDe(dueno))}">${esc(dueno)}</b></p><p class="frase-final">${esc(azar(CIERRE))}</p></div>
      <div class="botones"><button class="primario" id="c-ok">Volver</button></div>`, (h) => { h.querySelector('#c-ok').onclick = cerrarHoja; });
  }

  function celebrar(t, xp, m, antes) {
    const extra = m > 1 ? `⚡ Bono x${+m.toFixed(2)} por terminar antes` : m < 1 ? `⏳ x${+m.toFixed(2)} por tiempo extra pedido` : '';
    Flotante.celebrar(`<b>+${xp} Pv</b>¡Ese es mi toro! 🐂`);
    const york = Math.random() < 0.12;
    st.sugerida = 0;
    abrirHoja(`<div class="detona">
      ${t.weekly_goal ? '<p class="toro">¡VAMOS CTM!!</p><p>¡Objetivo Semanal Completado!</p>' : '<p class="toro">¡Ese es mi toro! 🐂</p>'}
      <div class="mas-pv" id="cuenta">+0</div>
      <p>¡Poder Personal sumado!</p>${extra ? `<p class="sub">${esc(extra)}</p>` : ''}
      <p class="frase-final">${esc(azar(CIERRE))}</p>
      ${york ? `<div class="york">▸ TRANSMISIÓN · 2044 · YORK<br>${esc(azar(YORK))}</div>` : ''}
      </div>
      <label>Una palabra de cierre (opcional)<input id="c-palabra" maxlength="40" placeholder="¿Cómo quedó el cuerpo?"></label>
      <div class="botones"><button class="primario" id="c-sig">Siguiente batalla →</button><button id="c-ok">Respirar y volver</button></div>`, (h) => {
      const el = h.querySelector('#cuenta'), t0 = performance.now(), dur = reducido ? 1 : 900;
      const paso = (ts) => { const k = Math.min(1, (ts - t0) / dur); el.textContent = '+' + Math.round(xp * (1 - Math.pow(1 - k, 3))).toLocaleString('es-CL') + ' Pv'; if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
      const palabra = async () => { const p = h.querySelector('#c-palabra').value.trim(); if (p) await refTarea(t.id).set({ palabra_cierre: p, _mod: ahoraMs() }, { merge: true }); };
      h.querySelector('#c-sig').onclick = async () => { await palabra(); cerrarHoja(); irA('ahora'); };
      h.querySelector('#c-ok').onclick = async () => { await palabra(); cerrarHoja(); };
    });
    setTimeout(() => {
      const despues = nivel(miAspecto().pv || 0).n;
      if (despues > antes) avisar(`¡Felicitaciones! ¡Has subido al nivel ${despues}!`, 4500);
    }, 1400);
  }

  // ── recompensas: se usan (sin Pv), igual que KP ──
  async function usarRecompensa(t) {
    await refTarea(t.id).set({ completed: true, date_completed: fechaKP(), _mod: ahoraMs() }, { merge: true });
    if ((t.time || 0) > 0) abrirTimer({ id: t.id, total: t.time * 60, fin: ahoraMs() + t.time * 60000, tipo: 'recompensa', nombre: t.name });
    else avisar(`¡Has usado '${t.name}'!`);
  }

  // ══ chat ═════════════════════════════════════════════════════════
  $$('#red-pestanas [data-red]').forEach((b) => b.onclick = () => {
    st.red = b.dataset.red;
    $$('#red-pestanas [data-red]').forEach((x) => x.classList.toggle('activa', x === b));
    $('#red-chat').classList.toggle('oculto', st.red !== 'chat'); $('#red-correo').classList.toggle('oculto', st.red !== 'correo');
    if (st.red === 'chat') { marcarLeido(st.sala); pintarChat(true); }
  });
  function mensajesSala(sala) {
    if (sala === 'General') return st.general.slice();
    const id = [yo, sala].sort().join('_');
    return Object.values(st.privEnv).concat(Object.values(st.privRec)).filter((m) => m.chat_id === id).sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
  }
  function noLeidos(sala) {
    const visto = ((miAspecto().leidos) || {})[sala] || '';
    return mensajesSala(sala).filter((m) => m.sender !== yo && String(m.timestamp) > visto).length;
  }
  const chatVisible = () => st.panel === 'red' && st.red === 'chat';
  function avisosRed() {
    const hayChat = ['General'].concat(otros()).some((s) => noLeidos(s) && !(s === st.sala && chatVisible()));
    const hayCorreo = Object.values(st.correosRec).some((m) => !m.read);
    $('#n-chat2').classList.toggle('oculto', !hayChat); $('#n-correo2').classList.toggle('oculto', !hayCorreo);
    $('#n-red').classList.toggle('oculto', !(hayChat || hayCorreo));
  }
  function pintarSalas() {
    if (!yo) return;
    const salas = ['General'].concat(otros());
    $('#chat-salas').innerHTML = salas.map((s) => `<button data-sala="${esc(s)}" class="${s === st.sala ? 'activa' : ''}">${esc(s)}${noLeidos(s) && s !== st.sala ? '<i class="aviso"></i>' : ''}</button>`).join('');
    $('#chat-salas').querySelectorAll('button').forEach((b) => b.onclick = () => { st.sala = b.dataset.sala; marcarLeido(st.sala); pintarSalas(); pintarChat(true); });
    avisosRed();
  }
  function pintarChat(alFinal) {
    if (!yo) return;
    const caja = $('#chat-mensajes');
    const abajo = alFinal || caja.scrollHeight - caja.scrollTop - caja.clientHeight < 60;
    caja.innerHTML = mensajesSala(st.sala).map((m) => `<div class="msj ${m.sender === yo ? 'mio' : ''}">
      ${m.sender === yo ? '' : `<div class="de" style="color:${esc(colorDe(m.sender))}">${esc(m.sender)}</div>`}
      ${m.imagen && /^data:image\//.test(m.imagen) ? `<img class="foto" src="${esc(m.imagen)}" alt="imagen" loading="lazy">` : ''}
      ${m.message ? `<div>${esc(m.message)}</div>` : ''}<div class="hora">${esc(String(m.timestamp).slice(5, 16))}</div></div>`).join('') || '<p class="sub">Sin mensajes todavía.</p>';
    if (abajo) caja.scrollTop = caja.scrollHeight;
    if (chatVisible() && noLeidos(st.sala)) marcarLeido(st.sala);
    avisosRed();
  }
  function marcarLeido(sala) {
    const ult = mensajesSala(sala).map((m) => String(m.timestamp)).sort().pop();
    if (!ult || (((miAspecto().leidos) || {})[sala] || '') >= ult) return;
    refYo().set({ leidos: { [sala]: ult } }, { merge: true });
  }
  // ── imágenes en el chat: botón, Ctrl+V (pantallazo) o arrastrar. Viajan dentro del mensaje
  //    como JPEG liviano (máx. 1280 px), igual que en KP del PC, para no depender de otro servicio.
  let adjunto = null;
  async function comprimirImagen(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
      const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      let q = 0.85, d = c.toDataURL('image/jpeg', q);
      while (d.length > 600000 && q > 0.4) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
      return d;
    } finally { URL.revokeObjectURL(url); }
  }
  function ponerAdjunto(d) {
    adjunto = d || null;
    const a = $('#chat-adjunto');
    a.innerHTML = d ? `<img src="${d}" alt=""><span>Imagen lista para enviar</span><button type="button" id="chat-quitar">Quitar</button>` : '';
    a.classList.toggle('oculto', !d);
    if (d) a.querySelector('#chat-quitar').onclick = () => ponerAdjunto(null);
  }
  async function tomarImagen(blob) {
    if (!blob || !/^image\//.test(blob.type)) return false;
    try { ponerAdjunto(await comprimirImagen(blob)); $('#chat-texto').focus(); } catch (e) { avisar('No se pudo leer la imagen'); }
    return true;
  }
  $('#chat-img').onclick = () => $('#chat-archivo').click();
  $('#chat-archivo').onchange = (ev) => { const f = ev.target.files[0]; ev.target.value = ''; tomarImagen(f); };
  $('#chat-texto').addEventListener('paste', (ev) => {
    const it = Array.from((ev.clipboardData && ev.clipboardData.items) || []).find((i) => i.type.startsWith('image/'));
    if (it) { ev.preventDefault(); tomarImagen(it.getAsFile()); }
  });
  $('#red-chat').addEventListener('dragover', (ev) => { if (Array.from(ev.dataTransfer.items || []).some((i) => i.type.startsWith('image/'))) ev.preventDefault(); });
  $('#red-chat').addEventListener('drop', (ev) => {
    const f = Array.from(ev.dataTransfer.files || []).find((x) => x.type.startsWith('image/'));
    if (f) { ev.preventDefault(); tomarImagen(f); }
  });
  $('#chat-mensajes').addEventListener('click', (ev) => {
    const img = ev.target.closest('img.foto'); if (!img) return;
    abrirHoja(`<img class="foto-grande" src="${img.getAttribute('src')}" alt="imagen"><div class="botones"><button id="i-cerrar">Cerrar</button></div>`,
      (h) => { h.querySelector('#i-cerrar').onclick = cerrarHoja; h.querySelector('.foto-grande').onclick = cerrarHoja; });
  });

  $('#f-chat').onsubmit = async (ev) => {
    ev.preventDefault();
    const txt = $('#chat-texto').value.trim(); if (!txt && !adjunto) return;
    $('#chat-texto').value = '';
    const m = { sender: yo, timestamp: fechaISO(), message: txt, read: false, _mod: ahoraMs() };
    if (adjunto) { m.imagen = adjunto; ponerAdjunto(null); }
    if (st.sala === 'General') await db.collection('chat_general').add(m);
    else await db.collection('chat_privado').add(Object.assign(m, { chat_id: [yo, st.sala].sort().join('_'), recipient: st.sala }));
  };
  $('#chat-texto').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); $('#f-chat').requestSubmit(); } });

  // ══ correo ═══════════════════════════════════════════════════════
  function pintarCorreos() {
    const lista = (st.bandeja === 'entrada' ? Object.values(st.correosRec) : Object.values(st.correosEnv)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    $('#l-correos').innerHTML = lista.map((m) => `<li class="correo ${st.bandeja === 'entrada' && !m.read ? 'nuevo' : ''}" data-id="${esc(m.id)}">
      <div class="c1"><span>${esc(st.bandeja === 'entrada' ? 'De: ' + m.sender : 'Para: ' + m.recipient)}</span><span>${esc(String(m.date).slice(0, 16))}</span></div>
      <div class="asunto">${esc(m.subject || '(sin asunto)')}</div></li>`).join('') || '<li class="sub">No hay correos.</li>';
    avisosRed();
  }
  $$('[data-bandeja]').forEach((b) => b.onclick = () => {
    st.bandeja = b.dataset.bandeja; $$('[data-bandeja]').forEach((x) => x.classList.toggle('activa', x === b)); pintarCorreos();
  });
  $('#l-correos').onclick = (ev) => {
    const li = ev.target.closest('.correo'); if (!li) return;
    const lista = Object.values(st.correosRec).concat(Object.values(st.correosEnv));
    const correo = lista.find((x) => x.id === li.dataset.id); if (!correo) return;
    if (correo.recipient === yo && !correo.read) {
      const docId = Object.keys(st.correosRec).find((k) => st.correosRec[k].id === correo.id);
      if (docId) db.collection('correos').doc(docId).update({ read: true, _mod: ahoraMs() });
    }
    abrirHoja(`<h2>${esc(correo.subject || '(sin asunto)')}</h2>
      <p class="sub">De: ${esc(correo.sender)} · Para: ${esc(correo.recipient)}<br>${esc(correo.date)}</p>
      <div class="cuerpo-correo">${esc(correo.body)}</div>
      <div class="botones">${correo.recipient === yo ? '<button class="primario" id="m-resp">Responder</button>' : ''}<button id="m-cerrar">Cerrar</button></div>`, (h) => {
      h.querySelector('#m-cerrar').onclick = cerrarHoja;
      if (h.querySelector('#m-resp')) h.querySelector('#m-resp').onclick = () => redactar(correo);
    });
  };
  function redactar(resp) {
    const para = otros();
    abrirHoja(`<h2>${resp ? 'Responder' : 'Nuevo correo'}</h2>
      <label>Para<select id="m-para">${para.map((u) => `<option ${resp && resp.sender === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></label>
      <label>Cc</label><div>${para.map((u) => `<label class="marca"><input type="checkbox" class="m-cc" value="${esc(u)}"> ${esc(u)}</label>`).join('')}</div>
      <label>Asunto<input id="m-asunto" value="${esc(resp ? 'Re: ' + (resp.subject || '') : '')}"></label>
      <label>Mensaje<textarea id="m-cuerpo" rows="7">${esc(resp ? `\n\n--- ${resp.sender} escribió (${resp.date}) ---\n${resp.body}` : '')}</textarea></label>
      <p id="m-error" class="error"></p>
      <div class="botones"><button class="primario" id="m-enviar">Enviar</button><button id="m-cancelar">Cancelar</button></div>`, (h) => {
      h.querySelector('#m-cancelar').onclick = cerrarHoja;
      h.querySelector('#m-enviar').onclick = async () => {
        const destino = new Set([h.querySelector('#m-para').value]);
        h.querySelectorAll('.m-cc:checked').forEach((c) => destino.add(c.value));
        destino.delete(yo);
        if (!destino.size) { h.querySelector('#m-error').textContent = 'Elige un destinatario.'; return; }
        const lote = db.batch(), fecha = fechaISO();
        destino.forEach((rec) => {
          const id = uuid();
          lote.set(db.collection('correos').doc(id), { id, sender: yo, recipient: rec, subject: h.querySelector('#m-asunto').value, body: h.querySelector('#m-cuerpo').value, date: fecha, read: false, _mod: ahoraMs() });
        });
        await lote.commit(); cerrarHoja(); avisar('Correo enviado');
      };
    });
  }
  $('#b-redactar').onclick = () => redactar(null);


  // ══ bitácoras (mismo formato que KP: {username, entry, date "YYYY-mm-dd HH:MM"}; Gran Bitácora + type general|dream) ══
  const BIT = {
    personal: { col: 'bitacora', st: 'bitP', desc: 'Tu bitácora. Solo la ve tu aspecto.' },
    cosmica: { col: 'bitacora_cosmica', st: 'bitC', desc: 'Bitácora cósmica: compartida entre todos los aspectos. Cada uno firma la suya.' },
    gran: { col: 'gran_bitacora', st: 'bitG', desc: 'Gran Bitácora Universal: el registro central que comparten todos los aspectos. Notas y sueños.' }
  };
  function fechaBit(d = new Date()) { return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}`; }
  function pintarBitacora() {
    if (!yo) return;
    const b = BIT[st.bit];
    $('#bit-desc').textContent = b.desc;
    $('#bit-modo').classList.toggle('oculto', st.bit !== 'gran');
    const sueno = st.bit === 'gran' && st.bitModo === 'dream';
    $('#bit-sueno').classList.toggle('oculto', !sueno);
    $('#bit-texto').placeholder = sueno ? 'Describe el sueño…' : st.bit === 'gran' ? 'Una nota para la Gran Bitácora…' : 'Escribe…';
    const q = st.bitBuscar.toLowerCase();
    const lista = Object.entries(st[b.st]).map(([id, e]) => Object.assign({ _id: id }, e))
      .filter((e) => st.bit !== 'gran' || (e.type || 'general') === st.bitModo)
      .filter((e) => !q || String(e.entry || '').toLowerCase().includes(q))
      .sort((a, c) => String(c.date).localeCompare(String(a.date)));
    $('#bit-lista').innerHTML = lista.map((e) => {
      const mio = st.bit === 'personal' || (st.bit === 'cosmica' ? e.username === yo : e.autor === yo);
      const autor = st.bit === 'gran' ? (e.autor || e.username || 'Yo') : st.bit === 'cosmica' ? (e.username || '') : '';
      const largo = String(e.entry || '').length > 260;
      return `<li data-id="${esc(e._id)}" class="${e.type === 'dream' ? 'sueno' : ''}">
        <div class="bit-cab"><span>${esc(e.date || '')}</span>${autor ? `<b style="color:${esc(colorDe(e.autor || e.username || ''))}">${esc(autor)}</b>` : ''}</div>
        <div class="bit-txt ${largo ? 'corto' : ''}">${esc(e.entry)}</div>
        ${mio ? '<button class="bit-borrar" data-borrar="1" aria-label="Eliminar entrada">×</button>' : ''}</li>`;
    }).join('') || `<li class="sub">${q ? 'Nada coincide con la búsqueda.' : 'Todavía no hay entradas.'}</li>`;
  }
  $$('#bit-pestanas [data-bit]').forEach((x) => x.onclick = () => {
    st.bit = x.dataset.bit; $$('#bit-pestanas [data-bit]').forEach((y) => y.classList.toggle('activa', y === x)); pintarBitacora();
  });
  $$('#bit-modo [data-modo]').forEach((x) => x.onclick = () => {
    st.bitModo = x.dataset.modo; $$('#bit-modo [data-modo]').forEach((y) => y.classList.toggle('activa', y === x)); pintarBitacora();
  });
  $('#bit-claridad').oninput = () => { $('#bit-clar-n').textContent = $('#bit-claridad').value; };
  $('#bit-buscar').oninput = () => { st.bitBuscar = $('#bit-buscar').value.trim(); pintarBitacora(); };
  $('#f-bit').onsubmit = async (ev) => {
    ev.preventDefault();
    const texto = $('#bit-texto').value.trim();
    const b = BIT[st.bit];
    let doc;
    if (st.bit === 'gran' && st.bitModo === 'dream') {
      const tit = $('#bit-titulo').value.trim();
      if (!tit || !texto) { avisar('El título y la descripción no pueden estar vacíos'); return; }
      doc = { username: 'Yo', autor: yo, entry: `[SUEÑO] ${tit} (Claridad: ${$('#bit-claridad').value}/10)\n\n${texto}`, date: fechaBit(), type: 'dream' };
    } else {
      if (!texto) { avisar('La entrada no puede estar vacía'); return; }
      doc = st.bit === 'gran' ? { username: 'Yo', autor: yo, entry: texto, date: fechaBit(), type: 'general' } : { username: yo, entry: texto, date: fechaBit() };
    }
    doc._mod = ahoraMs(); doc.origen = 'web';
    try { await db.collection(b.col).add(doc); } catch (e) { avisar('No se pudo guardar: ' + e.message, 5000); return; }
    $('#bit-texto').value = ''; $('#bit-titulo').value = ''; $('#bit-claridad').value = 5; $('#bit-clar-n').textContent = '5';
    tic(); avisar(doc.type === 'dream' ? 'Sueño registrado en la Gran Bitácora' : 'Entrada guardada');
  };

  // ── traer bitácoras desde KP del PC (.cegg o los json de KP). Ids fijos por entrada: importar dos veces no duplica ──
  function hashTxt(str) {                 // cyrb53
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }
  function leerJSONdeKP(txt) {
    const a = txt.indexOf('<<<DATA-START>>>'), b = txt.indexOf('<<<DATA-END>>>');
    return JSON.parse(a >= 0 ? txt.slice(a + 16, b > a ? b : undefined) : txt);
  }
  function entradasDeArchivo(nombre, datos) {
    const out = { personal: [], cosmica: [], gran: [] };
    const n = nombre.toLowerCase();
    if (Array.isArray(datos)) {
      if (n.includes('cosmic')) out.cosmica = datos;
      else if (n.includes('gran') || datos.some((e) => e && e.type)) out.gran = datos;
      else out.personal = datos;
    } else if (datos && typeof datos === 'object') {
      const pg = datos.perfil_global || {};
      out.gran = pg.gran_bitacora_universal || datos.gran_bitacora_universal || [];
      const pu = datos.perfiles_usuarios || {};
      const mio = pu[yo] || {};
      out.personal = ((mio.datos_cualitativos || {}).bitacora_personal || []).map((e) => Object.assign({ username: yo }, e));
      if (Array.isArray(datos.bitacora_cosmica)) out.cosmica = datos.bitacora_cosmica;
    }
    out.personal = out.personal.filter((e) => e && e.entry && (e.username || yo) === yo);   // la personal es solo tuya
    out.cosmica = out.cosmica.filter((e) => e && e.entry);
    out.gran = out.gran.filter((e) => e && e.entry);
    return out;
  }
  $('#bit-archivo').onchange = async (ev) => {
    const archivos = [...ev.target.files]; ev.target.value = '';
    if (!archivos.length) return;
    const todo = { personal: [], cosmica: [], gran: [] };
    for (const f of archivos) {
      try {
        const e = entradasDeArchivo(f.name, leerJSONdeKP(await f.text()));
        Object.keys(todo).forEach((k) => todo[k].push(...e[k]));
      } catch (e) { avisar(`No pude leer ${f.name}: ${e.message}`, 5000); }
    }
    const docs = [];
    todo.personal.forEach((e) => docs.push(['bitacora', 'bitP', { username: yo, entry: String(e.entry), date: e.date || '' }]));
    todo.cosmica.forEach((e) => docs.push(['bitacora_cosmica', 'bitC', { username: e.username || yo, entry: String(e.entry), date: e.date || '' }]));
    todo.gran.forEach((e) => docs.push(['gran_bitacora', 'bitG', { username: e.username || 'Yo', entry: String(e.entry), date: e.date || '', type: e.type || 'general' }]));
    let nuevas = 0, ya = 0, fallas = 0;
    avisar(`Trayendo ${docs.length} entradas…`, 2500);
    for (let i = 0; i < docs.length; i += 400) {
      const lote = db.batch(); let enLote = 0;
      docs.slice(i, i + 400).forEach(([col, clave, d]) => {
        const id = 'kp-' + hashTxt(col + '|' + d.username + '|' + d.date + '|' + d.entry);
        if (st[clave][id]) { ya++; return; }
        lote.set(db.collection(col).doc(id), Object.assign(d, { importado: true, origen: 'kp-pc', _mod: ahoraMs() }));
        enLote++;
      });
      if (!enLote) continue;
      try { await lote.commit(); nuevas += enLote; } catch (e) { fallas += enLote; console.warn('[KP] importar', e.message); }
    }
    if (fallas && !nuevas) avisar('Firebase no aceptó las entradas: publica las reglas nuevas de firestore.rules y vuelve a intentar.', 7000);
    else avisar(`Bitácoras: ${nuevas} entradas nuevas${ya ? ` · ${ya} ya estaban` : ''}${fallas ? ` · ${fallas} con error` : ''}`, 5000);
    tic();
  };
  $('#bit-lista').onclick = async (ev) => {
    const li = ev.target.closest('li[data-id]'); if (!li) return;
    if (ev.target.dataset.borrar) {
      if (!(await opcionesHoja('Eliminar entrada', '¿Eliminar esta entrada de la bitácora?', [{ t: 'Eliminar', v: 1 }, { t: 'Cancelar', v: 0, pri: 1 }]))) return;
      try { await db.collection(BIT[st.bit].col).doc(li.dataset.id).delete(); avisar('Entrada eliminada'); } catch (e) { avisar('No se pudo eliminar: ' + e.message, 5000); }
      return;
    }
    const t = li.querySelector('.bit-txt.corto'); if (t) t.classList.remove('corto');
  };


  // ══ MEGA TASK — el jefe final (kp828 v8.27): una sola, visible para todos los aspectos ══
  const MEGA_MULTIPLICADORES = [[2, 50], [3, 30], [5, 15], [7, 5]];
  const MEGA_HP_MAX = 100, MEGA_GOLPE_FASE = 15, MEGA_HP_MIN_VIVO = 10, MEGA_FRACCION_FASE = 0.2;
  const refMega = () => db.collection('mega').doc('estado');
  function tareaPorId(id) {
    const m = st.mega.activa;
    return st.tareas[id] || st.ajenas[id] || (m && m.id === id ? Object.assign({}, m) : null);
  }
  async function guardarCampos(id, cambios) {
    const m = st.mega.activa;
    if (esAjena(id) && !cuenta) {          // en otro aspecto solo se puede cerrar la tarea: el resto queda en esta sesión
      Object.assign(st.ajenas[id], cambios); return;
    }
    if (m && m.id === id) {
      const nuevo = Object.assign({}, m, cambios); st.mega.activa = nuevo;
      await refMega().set({ activa: nuevo, _mod: ahoraMs() }, { merge: true });
    } else await refTarea(id).set(Object.assign({}, cambios, { _mod: ahoraMs() }), { merge: true });
  }
  function tirarMultiplicador() {
    const total = MEGA_MULTIPLICADORES.reduce((a, [, p]) => a + p, 0);
    let r = Math.random() * total;
    for (const [m, p] of MEGA_MULTIPLICADORES) { if ((r -= p) < 0) return m; }
    return 2;
  }
  const aspectosReales = () => Object.keys(st.aspectos).filter((u) => u !== 'Dios');
  async function repartirATodos(cant) {                 // los Pv del jefe van a todos los aspectos por igual
    if (cant <= 0) return;
    const lote = db.batch();
    aspectosReales().forEach((u) => {
      const cambios = { pv: FV.increment(cant), _mod: ahoraMs() };
      if (u === yo) cambios.pv_canjeables = FV.increment(cant);
      lote.set(db.collection('aspectos').doc(u), cambios, { merge: true });
    });
    await lote.commit();
  }
  const faseActual = (m) => { const f = (m.fases || []).find((x) => !x.hecha); return f ? f.nombre : null; };
  function pintarMega() {
    const m = st.mega.activa, fr = $('#mega-franja');
    if (!fr) return;
    fr.classList.toggle('oculto', !m);
    if (!m) return;
    const hp = +m.hp || 0, max = +m.hp_max || MEGA_HP_MAX;
    $('#mega-nombre').textContent = m.name || '';
    $('#mega-sub').textContent = `Próxima fase: ${faseActual(m) || 'agrega una fase'}  ·  ${diasDesde(m.mega_desde)} d como jefe  ·  toca para atacar`;
    $('#mega-vida').style.width = Math.max(2, 100 * hp / max) + '%';
    if (!$('#hoja').classList.contains('oculto') && $('#hoja').dataset.mega) hojaMega(true);
  }
  $('#mega-franja').onclick = () => hojaMega();

  async function pedirTexto(titulo, texto, placeholder, tipo = 'text') {
    return new Promise((res) => {
      let listo = false;
      abrirHoja(`<h2>${esc(titulo)}</h2><p class="sub">${esc(texto)}</p><input id="h-txt" type="${tipo}" ${tipo === 'number' ? 'min="1" inputmode="numeric"' : ''} placeholder="${esc(placeholder || '')}">
        <div class="botones"><button class="primario" id="h-ok">Aceptar</button><button id="h-no">Cancelar</button></div>`, (h) => {
        setTimeout(() => h.querySelector('#h-txt').focus(), 50);
        const fin = (v) => { listo = true; cerrarHoja(); res(v); };
        h.querySelector('#h-ok').onclick = () => fin(h.querySelector('#h-txt').value.trim());
        h.querySelector('#h-txt').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); fin(h.querySelector('#h-txt').value.trim()); } };
        h.querySelector('#h-no').onclick = () => fin(null);
      }, () => { if (!listo) res(null); });
    });
  }

  async function declararMega(t) {
    if (t.completed) return;
    if (t.weekly_goal) { avisar('Un Objetivo Semanal ya es de todos los aspectos. Quítale la marca semanal primero.', 4500); return; }
    if (timer && timer.id === t.id) { avisar('Termina primero el timer de este pendiente.'); return; }
    if (st.mega.activa) {
      const actual = st.mega.activa.name || '';
      const ok = await opcionesHoja('Solo puede haber un jefe final', `La Mega Task actual es «${actual}». ¿Destronarla? Vuelve a la lista de su aspecto con sus fases.`,
        [{ t: 'Destronar y coronar la nueva', v: 1 }, { t: 'Cancelar', v: 0, pri: 1 }]);
      if (!ok || !(await destronarMega(true))) return;
    }
    let xp = t.xp;
    if (!(Number.isInteger(xp) && xp > 0)) {
      const v = await pedirTexto('Mega Task', '¿Cuántos Pv vale este jefe? Al vencerlo se multiplican x2, x3, x5 o x7 para todos.', 'Pv', 'number');
      xp = parseInt(v, 10); if (!(xp > 0)) return;
    }
    const fase1 = await pedirTexto('Primera fase', 'El jefe se vence por fases. ¿Cuál es el primer paso mínimo (unos 5 minutos)? Puedes dejarlo vacío y agregarlas después.', 'Ej: escribir 3 líneas pidiendo el informe');
    const mega = Object.assign({}, t, {
      xp, time: parseInt(t.time, 10) || 25, mega: true, mega_dueno: yo, mega_desde: fechaKP(),
      hp: MEGA_HP_MAX, hp_max: MEGA_HP_MAX, completed: false,
      fases: fase1 ? [{ nombre: fase1, hecha: false }] : []
    });
    delete mega._borrada; delete mega._mod;
    const lote = db.batch();
    lote.set(refMega(), { activa: mega, historial: st.mega.historial || [], _mod: ahoraMs() });
    lote.set(refTarea(t.id), { _borrada: true, _mod: ahoraMs() });
    await lote.commit();
    st.mega.activa = mega;
    avisar('👑 Nueva Mega Task: ' + (t.name || ''), 3500);
    irA('ahora');
  }

  async function destronarMega(silencioso) {
    const m = st.mega.activa; if (!m) return true;
    if (timer && timer.id === m.id) { avisar('Hay un timer corriendo para el jefe: termínalo primero.'); return false; }
    const dueno = m.mega_dueno || yo;
    if (dueno !== yo) { avisar(`Solo ${dueno} puede destronarla (vuelve a su lista).`, 4000); return false; }
    if (!silencioso && !(await opcionesHoja('Destronar', '¿Devolver la Mega Task a una tarea normal? Sus fases quedan guardadas.', [{ t: 'Destronar', v: 1 }, { t: 'Cancelar', v: 0, pri: 1 }]))) return false;
    const normal = Object.assign({}, m); ['mega', 'hp', 'hp_max'].forEach((k) => delete normal[k]);
    normal.fases_mega = normal.fases || []; delete normal.fases; normal.completed = false; normal._mod = ahoraMs();
    const lote = db.batch();
    lote.set(refTarea(m.id), normal);
    lote.set(refMega(), { activa: null, _mod: ahoraMs() }, { merge: true });
    await lote.commit();
    st.mega.activa = null;
    if (!silencioso) avisar('La Mega Task volvió a tu lista');
    return true;
  }

  async function megaAgregarFase(nombre) {
    nombre = (nombre || '').trim(); const m = st.mega.activa;
    if (!nombre || !m) return;
    await guardarCampos(m.id, { fases: (m.fases || []).concat([{ nombre, hecha: false }]) });
    tic();
  }

  async function megaFaseCumplida(idx) {
    const m = st.mega.activa; if (!m) return;
    const fases = (m.fases || []).map((f) => Object.assign({}, f));
    if (!(idx >= 0 && idx < fases.length) || fases[idx].hecha) return;
    Object.assign(fases[idx], { hecha: true, fecha: fechaKP(), aspecto: yo });
    const hp = Math.max(MEGA_HP_MIN_VIVO, (+m.hp || MEGA_HP_MAX) - MEGA_GOLPE_FASE);
    const golpe = Math.max(1, Math.round((+m.xp || 0) * MEGA_FRACCION_FASE));
    await guardarCampos(m.id, { fases, hp });
    await repartirATodos(golpe);
    avisar(`⚔ Golpe al jefe · vida ${hp}/${m.hp_max || MEGA_HP_MAX} · +${golpe} Pv para cada aspecto`, 4500);
  }

  async function vencerMega(modo, datos) {
    const m = st.mega.activa; if (!m) return;
    const ses = sesiones[m.id]; delete sesiones[m.id]; guardarSesiones();
    const base = +m.xp || 0, mult = tirarMultiplicador(), premio = base * mult;
    const vencida = Object.assign({}, m, { completed: true, hp: 0, multiplicador: mult, modo_cierre: modo || 'timer',
      date_completed: fechaKP(), vencido_por: yo });
    if (ses) vencida.tiempo_medido_min = Math.round((ahoraMs() - ses.inicio) / 6000) / 10;
    if (datos) vencida.cierre_vida = datos;
    const historial = (st.mega.historial || []).concat([vencida]).slice(-50);
    try {
      await refMega().set({ activa: null, historial, _mod: ahoraMs() });
      await repartirATodos(premio);
    } catch (e) { avisar('No se pudo guardar: ' + e.message, 5000); return; }
    st.mega.activa = null;
    const n = aspectosReales().length;
    Flotante.celebrar(`<b>x${mult}</b>👑 ¡Jefe vencido!`, 3200);
    abrirHoja(`<div class="detona mega-victoria">
      <p class="toro">👑 ¡JEFE FINAL VENCIDO!</p>
      <p class="frase-final">«${esc(m.name)}»</p>
      <p>La suerte tiró</p><div class="mas-pv mult">x${mult}</div>
      <div class="mas-pv" id="cuenta">+0</div>
      <p>para cada uno de los ${n} aspectos</p>
      ${Math.random() < 0.5 ? `<div class="york">▸ TRANSMISIÓN · 2044 · YORK<br>${esc(azar(YORK))}</div>` : ''}
      </div><div class="botones"><button class="primario" id="c-ok">Volver al campo</button></div>`, (h) => {
      const el = h.querySelector('#cuenta'), t0 = performance.now(), dur = reducido ? 1 : 1400;
      const paso = (ts) => { const k = Math.min(1, (ts - t0) / dur); el.textContent = '+' + Math.round(premio * (1 - Math.pow(1 - k, 3))).toLocaleString('es-CL') + ' Pv'; if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
      h.querySelector('#c-ok').onclick = () => { cerrarHoja(); irA('ahora'); };
    });
  }

  function hojaMega(refrescar) {
    const m = st.mega.activa;
    if (!m) { if (refrescar) cerrarHoja(); return; }
    const fases = m.fases || [];
    const html = `<div class="mega-hoja"><h2>👑 ${esc(m.name)}</h2>
      <p class="sub">Vida ${m.hp}/${m.hp_max || MEGA_HP_MAX} · ${m.xp} Pv base · al vencerlo x2, x3, x5 o x7 para todos · ${diasDesde(m.mega_desde)} d como jefe${m.mega_dueno ? ' · de ' + esc(m.mega_dueno) : ''}</p>
      <div class="mega-barra"><i style="width:${Math.max(2, 100 * (+m.hp || 0) / (m.hp_max || MEGA_HP_MAX))}%"></i></div>
      <label>Fases (cada una le quita vida al jefe y da Pv a todos)</label>
      <ul class="mega-fases">${fases.map((f, i) => `<li class="${f.hecha ? 'hecha' : ''}"><span>${esc(f.nombre)}${f.hecha && f.aspecto ? ` <small>· ${esc(f.aspecto)}</small>` : ''}</span>${f.hecha ? '<b>✓</b>' : `<button data-fase="${i}">⚔ Cumplida</button>`}</li>`).join('') || '<li class="sub">Sin fases todavía. Agrega un primer paso mínimo.</li>'}</ul>
      <div class="fila"><input id="mf-nueva" placeholder="Nueva fase (unos 5 minutos)"><button id="mf-agregar" style="flex:0 0 auto">➕ Fase</button></div>
      <div class="botones">
        <button class="primario" id="m-timer">⏱ Atacar con timer</button>
        <button id="m-vida">🌿 Lo vencí en mi vida</button>
        <button id="m-destronar">Destronar</button>
      </div></div>`;
    const montar = (h) => {
      h.dataset.mega = '1';
      h.querySelectorAll('[data-fase]').forEach((b) => b.onclick = () => megaFaseCumplida(+b.dataset.fase));
      const agregar = () => { const v = h.querySelector('#mf-nueva').value; megaAgregarFase(v); };
      h.querySelector('#mf-agregar').onclick = agregar;
      h.querySelector('#mf-nueva').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); agregar(); } };
      h.querySelector('#m-timer').onclick = () => { cerrarHoja(); iniciarTarea(tareaPorId(m.id), 'tarea'); };
      h.querySelector('#m-vida').onclick = () => { cerrarHoja(); cerrarEnVida(m.id, null); };
      h.querySelector('#m-destronar').onclick = async () => { cerrarHoja(); await destronarMega(false); };
    };
    if (refrescar) { $('#hoja').innerHTML = html; montar($('#hoja')); }
    else abrirHoja(html, montar, () => { delete $('#hoja').dataset.mega; });
  }


  // ══ ECONOMÍA: Banco Tagua Tagua y Botica (reglas de kp828) ══════════════════
  // · Canje: 30 Pv canjeables = 1 Mu (conversion_rate de KP). Baja pv_canjeables y sube pv_canjeados; el nivel no cambia.
  // · Premios: se compran con Mu y quedan como recompensa pendiente (prioridad R), igual que purchase_reward de KP.
  // · Objetos para los mundos: se compran con Mu y van a la bolsa (aspectos/{yo}/inventario). Los universos los
  //   consumen con kp-nube.js (Pikitipu los come, Musicosmos abre portales, Mundo Interior guarda Kairós).
  const TASA_PV_MU = 30;
  const MUNDOS_BOTICA = {
    pikitipu: { nombre: '🌿 Pikitipu', desc: 'Comida y regalos. Se los das desde la bolsa 🎒 de Pikitipu.', url: '../pikitipu2.html' },
    musicosmos: { nombre: '🌀 Musicosmos', desc: 'Para viajar entre universos sin gastar Mu en el momento.', url: '../index.html' },
    mundointerior: { nombre: '⏳ Mundo Interior', desc: 'Cápsulas y semillas para tu mundo interior.', url: '../mundointerior_completo.html' }
  };
  const CATALOGO = [
    { id: 'frutilla', mundo: 'pikitipu', emoji: '🍓', nombre: 'Frutilla del bosque', precio: 2, efectos: { e: 8, h: 4 }, desc: 'Un bocado dulce que le da energía.' },
    { id: 'miel_ulmo', mundo: 'pikitipu', emoji: '🍯', nombre: 'Miel de ulmo', precio: 4, efectos: { e: 12, l: 6 }, desc: 'Energía y cariño en una cucharada.' },
    { id: 'changle', mundo: 'pikitipu', emoji: '🍄', nombre: 'Changle encantado', precio: 6, efectos: { e: 6, h: 10, b: 4 }, desc: 'Hongo del bosque húmedo: lo pone feliz.' },
    { id: 'ovillo', mundo: 'pikitipu', emoji: '🧶', nombre: 'Ovillo para jugar', precio: 5, efectos: { h: 14, b: 6 }, desc: 'Un rato de juego que fortalece el vínculo.' },
    { id: 'copihues', mundo: 'pikitipu', emoji: '💐', nombre: 'Ramo de copihues', precio: 8, efectos: { l: 14, b: 10 }, desc: 'Un regalo que recuerda.' },
    { id: 'brasa', mundo: 'pikitipu', emoji: '🔥', nombre: 'Brasa de dragón', precio: 10, efectos: { d: 20, e: 6 }, desc: 'Para cuando es Hakuryū: aviva su fuego.' },
    { id: 'portal_propio', mundo: 'musicosmos', emoji: '🌀', nombre: 'Portal propio', precio: 2, efectos: {}, desc: 'Abre un portal frente a ti sin pagar en el momento.' },
    { id: 'kairos', mundo: 'mundointerior', emoji: '⏳', nombre: 'Kairós', precio: 5, efectos: {}, desc: 'Cápsula de tiempo para un mensaje a tu yo futuro.' },
    { id: 'semilla_estelar', mundo: 'mundointerior', emoji: '🌱', nombre: 'Semilla estelar', precio: 3, efectos: {}, desc: 'Se planta en tu mundo interior y crece con tus cierres.' }
  ];
  const ICO_EF = { e: '💫', h: '💚', b: '💜', l: '💛', d: '🔥' };

  function fechaCorta(iso) { const d = new Date(iso); return isNaN(d) ? '' : `${dos(d.getDate())}-${dos(d.getMonth() + 1)} ${dos(d.getHours())}:${dos(d.getMinutes())}`; }
  function registrarMov(tx, mov) { tx.set(refYo().collection('movimientos').doc(), Object.assign({ fecha: new Date().toISOString(), _mod: ahoraMs() }, mov)); }

  // ── Banco ──
  function pintarBanco() {
    if (!yo) return;
    const a = miAspecto(), pvc = a.pv_canjeables || 0;
    $('#bc-pvc').textContent = pvc.toLocaleString('es-CL');
    $('#bc-mu-saldo').textContent = (a.mu || 0).toLocaleString('es-CL') + ' Mu';
    const n = Math.max(0, parseInt($('#bc-cant').value, 10) || 0), costo = n * TASA_PV_MU;
    $('#bc-costo').textContent = n ? `= ${costo.toLocaleString('es-CL')} Pv canjeables` + (costo > pvc ? ' · no alcanza' : '') : '';
    $('#bc-canjear').disabled = !n || costo > pvc;
    const movs = Object.values(st.movs).sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)));
    $('#bc-movs').innerHTML = movs.map((m) => {
      const t = m.tipo === 'canje' ? ['🔁 Canje', `${(-m.pv || 0).toLocaleString('es-CL')} Pv → Mu`]
        : m.tipo === 'compra' ? [`${m.emoji || '🛍'} ${m.nombre || 'Compra'}`, 'Botica']
          : m.tipo === 'premio' ? [`🎁 ${m.nombre || 'Premio'}`, 'Premio']
            : m.tipo === 'uso' ? [`${m.emoji || '✦'} ${m.nombre || 'Objeto'}`, 'usado' + (m.destino ? ' en ' + m.destino : '')]
              : [`◆ ${m.motivo || 'Gasto'}`, m.mundo || 'universo'];
      const val = m.mu ? `<span class="${m.mu > 0 ? 'mas' : 'menos'}">${m.mu > 0 ? '+' : ''}${m.mu} Mu</span>` : '<span class="sub">—</span>';
      return `<li><span>${esc(t[0])}<small>${esc(t[1])} · ${esc(fechaCorta(m.fecha))}</small></span>${val}</li>`;
    }).join('') || '<li class="sub">Todavía no hay movimientos.</li>';
  }
  $('#bc-cant').oninput = pintarBanco;
  $('#bc-rapidos').onclick = (ev) => {
    const b = ev.target.closest('[data-n]'); if (!b) return;
    const max = Math.floor((miAspecto().pv_canjeables || 0) / TASA_PV_MU);
    $('#bc-cant').value = b.dataset.n === 'max' ? Math.max(0, max) : b.dataset.n; pintarBanco();
  };
  $('#bc-canjear').onclick = async () => {
    const n = parseInt($('#bc-cant').value, 10);
    if (!(n > 0)) { avisar('La cantidad de Mu debe ser mayor que 0.'); return; }
    const costo = n * TASA_PV_MU;
    $('#bc-canjear').disabled = true;
    try {
      const r = await db.runTransaction(async (tx) => {
        const d = await tx.get(refYo()), a = d.exists ? d.data() : {};
        const pvc = a.pv_canjeables || 0;
        if (pvc < costo) return { ok: false, pvc };
        tx.set(refYo(), { pv_canjeables: pvc - costo, pv_canjeados: (a.pv_canjeados || 0) + costo, mu: (a.mu || 0) + n, _mod: ahoraMs() }, { merge: true });
        registrarMov(tx, { tipo: 'canje', pv: -costo, mu: n });
        return { ok: true };
      });
      if (!r.ok) avisar(`Para ${n} Mu necesitas ${costo} Pv canjeables y tienes ${r.pvc}. Te alcanza para ${Math.floor(r.pvc / TASA_PV_MU)} Mu.`, 5000);
      else { tic(); avisar(`Canjeaste ${costo.toLocaleString('es-CL')} Pv por ${n} Mu. ¡A comprar!`, 3500); $('#bc-cant').value = 1; }
    } catch (e) { avisar('No se pudo canjear: ' + e.message, 5000); }
    pintarBanco();
  };

  // ── Botica ──
  $$('#bo-pestanas [data-bo]').forEach((b) => b.onclick = () => {
    st.bo = b.dataset.bo; $$('#bo-pestanas [data-bo]').forEach((x) => x.classList.toggle('activa', x === b));
    ['mundos', 'premios', 'bolsa'].forEach((k) => $('#bo-' + k).classList.toggle('oculto', k !== st.bo));
  });
  function pintarBotica() {
    if (!yo) return;
    const mu = miAspecto().mu || 0;
    $('#bo-mu').textContent = mu.toLocaleString('es-CL') + ' Mu';
    $('#bo-mundos').innerHTML = Object.entries(MUNDOS_BOTICA).map(([k, m]) => `<section class="mundo-sec"><h3>${esc(m.nombre)}</h3><p class="sub">${esc(m.desc)}</p>
      <div class="objetos">${CATALOGO.filter((o) => o.mundo === k).map((o) => {
        const tengo = (st.inv[o.id] && st.inv[o.id].cantidad) || 0;
        const ef = Object.entries(o.efectos || {}).map(([e, v]) => `<span>${ICO_EF[e] || ''}+${v}</span>`).join('');
        return `<div class="objeto"><span class="emo">${o.emoji}</span><b>${esc(o.nombre)}</b><p>${esc(o.desc)}</p>
          ${ef ? `<div class="ef">${ef}</div>` : ''}${tengo ? `<span class="tengo">en tu bolsa: ${tengo}</span>` : ''}
          <button data-comprar="${o.id}" class="${mu >= o.precio ? 'primario' : ''}" ${mu >= o.precio ? '' : 'disabled'}>${o.precio} Mu</button></div>`;
      }).join('')}</div></section>`).join('') +
      `<p class="sub">¿Te falta Mu? <button class="enlace" data-ir="banco">Canjea Pv en el Banco →</button></p>`;
    const premios = (st.premios || []).slice().sort((a, b) => (b.cost || 0) - (a.cost || 0));
    $('#bo-lista-premios').innerHTML = premios.map((p, i) => `<li class="tarea premio-it"><div class="info"><b>${esc(p.name)}</b><small>${p.cost} Mu${p.duration ? ' · ' + p.duration + ' min' : ''}</small></div>
      <button data-premio="${i}" class="${mu >= (p.cost || 0) ? 'primario' : ''}" ${mu >= (p.cost || 0) ? '' : 'disabled'}>Comprar</button>
      <button data-borrar-premio="${i}" class="icono" aria-label="Eliminar premio">×</button></li>`).join('') || '<li class="sub">Sin premios todavía. Agrega los tuyos abajo.</li>';
    st._premiosOrden = premios;
    const bolsa = Object.entries(st.inv).map(([id, v]) => Object.assign({ id }, v)).filter((i) => (i.cantidad || 0) > 0);
    $('#bo-lista-bolsa').innerHTML = bolsa.map((i) => { const m = MUNDOS_BOTICA[i.mundo] || {};
      return `<li class="tarea premio-it"><span class="emo" style="font-size:28px">${i.emoji || '✦'}</span><div class="info"><b>${esc(i.nombre)} ×${i.cantidad}</b><small>${esc(m.nombre || '')}</small></div>
        ${m.url ? `<a class="enlace" href="${m.url}" target="_blank" rel="noopener">Abrir mundo →</a>` : ''}</li>`; }).join('') || '<li class="sub">Tu bolsa está vacía. Compra algo en «Para los mundos».</li>';
    if (st.panel === 'banco') pintarBanco();
  }
  $('#p-botica').addEventListener('click', async (ev) => {
    const ir = ev.target.closest('[data-ir]'); if (ir && ir.closest('#bo-mundos')) { irA(ir.dataset.ir); return; }
    const bc = ev.target.closest('[data-comprar]'); if (bc) { comprarObjeto(CATALOGO.find((o) => o.id === bc.dataset.comprar)); return; }
    const bp = ev.target.closest('[data-premio]'); if (bp) { comprarPremio(st._premiosOrden[+bp.dataset.premio]); return; }
    const bb = ev.target.closest('[data-borrar-premio]');
    if (bb) {
      const p = st._premiosOrden[+bb.dataset.borrarPremio];
      if (!(await opcionesHoja('Eliminar premio', `¿Eliminar «${p.name}» de la Botica?`, [{ t: 'Eliminar', v: 1 }, { t: 'Cancelar', v: 0, pri: 1 }]))) return;
      const lista = (st.premios || []).filter((x) => !(x.name === p.name && x.cost === p.cost && (x.duration || 0) === (p.duration || 0)));
      await db.collection('botica').doc('premios').set({ lista, _mod: ahoraMs() });
    }
  });
  async function cobrarMu(precio, alCobrar) {          // transacción: descuenta Mu solo si alcanza
    return db.runTransaction(async (tx) => {
      const d = await tx.get(refYo()), mu = (d.exists && d.data().mu) || 0;
      if (mu < precio) return { ok: false, mu };
      tx.set(refYo(), { mu: mu - precio, _mod: ahoraMs() }, { merge: true });
      await alCobrar(tx);
      return { ok: true, mu: mu - precio };
    });
  }
  async function comprarObjeto(o) {
    if (!o) return;
    try {
      const refItem = refYo().collection('inventario').doc(o.id);
      const r = await cobrarMu(o.precio, async (tx) => {
        const d = await tx.get(refItem);
        tx.set(refItem, { emoji: o.emoji, nombre: o.nombre, efectos: o.efectos || {}, mundo: o.mundo, cantidad: ((d.exists && d.data().cantidad) || 0) + 1, _mod: ahoraMs() }, { merge: true });
        registrarMov(tx, { tipo: 'compra', mu: -o.precio, item: o.id, nombre: o.nombre, emoji: o.emoji, mundo: o.mundo });
      });
      if (!r.ok) { avisar(`Te faltan ${o.precio - r.mu} Mu. Canjea Pv en el Banco.`, 4000); return; }
      tic(); avisar(`${o.emoji} ${o.nombre} a tu bolsa · quedan ${r.mu} Mu`, 3000);
      db.collection('pulsos').add({ type: 'COMPRA', event_id: uuid().replace(/-/g, ''), user: yo, user_color: colorDe(yo),
        item: { id: o.id, emoji: o.emoji, nombre: o.nombre, efectos: o.efectos || {} }, timestamp: new Date().toISOString(), origen: 'celular', _mod: ahoraMs() }).catch(() => { });
    } catch (e) { avisar('No se pudo comprar: ' + e.message, 5000); }
  }
  async function comprarPremio(p) {
    if (!p) return;
    try {
      const r = await cobrarMu(p.cost || 0, async (tx) => { registrarMov(tx, { tipo: 'premio', mu: -(p.cost || 0), nombre: p.name }); });
      if (!r.ok) { avisar(`Te faltan ${(p.cost || 0) - r.mu} Mu. Canjea Pv en el Banco.`, 4000); return; }
      await crearTarea({ name: `Recompensa: ${p.name}`, xp: 0, time: p.duration || 0, priority: 'R', is_reward: true, large: false, weekly_goal: false });
      tic(); avisar(`🎁 «${p.name}» quedó en tus pendientes · quedan ${r.mu} Mu`, 3500);
    } catch (e) { avisar('No se pudo comprar: ' + e.message, 5000); }
  }
  $('#f-premio').onsubmit = async (ev) => {
    ev.preventDefault();
    const name = $('#pr-nombre').value.trim(), cost = parseInt($('#pr-costo').value, 10), duration = Math.max(0, parseInt($('#pr-min').value, 10) || 0);
    if (!name || !(cost > 0)) { avisar('Ponle nombre y un costo en Mu mayor que 0.'); return; }
    await db.collection('botica').doc('premios').set({ lista: (st.premios || []).concat([{ name, cost, duration }]), _mod: ahoraMs() });
    $('#pr-nombre').value = ''; $('#pr-costo').value = ''; $('#pr-min').value = 0; tic(); avisar('Premio agregado a la Botica');
  };
  $('#pr-archivo').onchange = async (ev) => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    try {
      const nuevos = JSON.parse(await f.text()).filter((x) => x && x.name && +x.cost > 0).map((x) => ({ name: String(x.name), cost: +x.cost, duration: +x.duration || 0 }));
      const clave = (x) => x.name + '|' + x.cost + '|' + (x.duration || 0);
      const ya = new Set((st.premios || []).map(clave));
      const suma = nuevos.filter((x) => !ya.has(clave(x)));
      await db.collection('botica').doc('premios').set({ lista: (st.premios || []).concat(suma), _mod: ahoraMs() });
      avisar(`Premios: ${suma.length} nuevos${nuevos.length - suma.length ? ` · ${nuevos.length - suma.length} ya estaban` : ''}`, 4000);
    } catch (e) { avisar('No pude leer ese archivo: ' + e.message, 5000); }
  };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('#p-taller [data-ir], #p-banco [data-ir], #p-botica .volver, #p-enea .volver'); if (b) { tic(); irA(b.dataset.ir); }
  });

  // ══ zazen ════════════════════════════════════════════════════════
  let zazen = null;
  function guardarZazen() { try { zazen ? localStorage.setItem('kp_zazen_' + llaveLocal(), JSON.stringify(zazen)) : localStorage.removeItem('kp_zazen_' + llaveLocal()); } catch (e) { } }
  function reanudarZazen() { try { const z = JSON.parse(localStorage.getItem('kp_zazen_' + llaveLocal()) || 'null'); if (z) { zazen = z; correrZazen(); } } catch (e) { } }
  function pintarZazen() {
    const n = Object.keys(st.dhana).length, dias = diasZazen(), d = new Date(); let html = '';
    for (let i = 6; i >= 0; i--) {
      const x = new Date(d); x.setDate(d.getDate() - i);
      const k = `${x.getFullYear()}-${dos(x.getMonth() + 1)}-${dos(x.getDate())}`;
      html += `<i class="${dias.has(k) ? 'si' : ''}" title="${k}"></i>`;
    }
    $('#z-semana').innerHTML = html;
    $('#z-resumen').textContent = `${dhanaTotal()} $D · ${n} ${n === 1 ? 'sesión' : 'sesiones'} · racha ${racha()} días`;
  }
  function correrZazen() {
    $('#z-iniciar').disabled = true;
    clearInterval(correrZazen._i);
    correrZazen._i = setInterval(() => {
      const resta = Math.max(0, Math.ceil((zazen.fin - ahoraMs()) / 1000));
      $('#z-reloj').textContent = mmss(resta);
      if (resta === 0) { gong(); cerrarZazen(); }
    }, 250);
  }
  async function cerrarZazen() {
    if (!zazen) return;
    clearInterval(correrZazen._i);
    const z = zazen; zazen = null; guardarZazen();
    $('#z-iniciar').disabled = false;
    $('#z-reloj').textContent = `${dos($('#z-minutos').value || 5)}:00`;
    const real = Math.min(z.plan, Math.round((ahoraMs() - z.inicio) / 1000));
    if (real < 5) return;
    const d = new Date(z.inicio);
    const fecha = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
    await db.collection('dhana').add({ aspecto: yo, fecha, contexto: 'voluntaria', plan_seg: z.plan, real_seg: real, completa: real >= z.plan, _mod: ahoraMs() });
    avisar(`Zazen registrado: ${Math.floor(real / 60)} min ${real % 60} s`);
  }
  $('#z-iniciar').onclick = () => {
    if (zazen) return;
    const min = parseInt($('#z-minutos').value, 10);
    if (!(min > 0)) { avisar('Por favor, ingresa una duración válida.'); return; }
    zazen = { plan: min * 60, inicio: ahoraMs(), fin: ahoraMs() + min * 60000 };
    guardarZazen(); gong(); correrZazen();
  };
  $('#z-detener').onclick = () => cerrarZazen();
  $('#z-minutos').oninput = () => { if (!zazen) $('#z-reloj').textContent = `${dos($('#z-minutos').value || 0)}:00`; };

  // ══ ajustes ══════════════════════════════════════════════════════
  function pintarAjustes() {
    $('#aj-flotar').checked = !!pref.flotar; $('#aj-mini').checked = pref.miniUniversos !== false; $('#aj-sonido').checked = !!pref.sonido; $('#aj-pantalla').checked = !!pref.pantalla;
    const s = Flotante.soporte();
    $('#aj-pip-info').textContent = s === 'doc' ? 'Ventana flotante: completa, con botones (este navegador de PC la soporta).'
      : s ? 'Ventana flotante: el timer flota sobre cualquier app. Al terminar llega una notificación; responde al volver.'
        : 'Este navegador no tiene ventana flotante. En Android y PC usa Chrome; en iPhone, Safari.';
  }
  [['#aj-flotar', 'flotar'], ['#aj-mini', 'miniUniversos'], ['#aj-sonido', 'sonido'], ['#aj-pantalla', 'pantalla']].forEach(([s, k]) => $(s).onchange = () => { pref[k] = $(s).checked; guardarPref(); });

  // ══ huevo cósmico (.cegg) ═══════════════════════════════════════
  function huevo() {
    const a = miAspecto(), nv = nivel(a.pv || 0), tareas = Object.values(st.tareas), sesionesZ = Object.values(st.dhana);
    return {
      version: 'cegg-web-1', origen: 'app web KP', generado: new Date().toISOString(),
      perfil_arquetipo: { nombre: yo, color_hex: colorDe(yo), nivel_actual: nv.n, xp_en_nivel_actual: nv.resto, xp_para_siguiente_nivel: nv.sig },
      metricas: { pv_total: a.pv || 0, pv_canjeables: a.pv_canjeables || 0, mu: a.mu || 0, dhana: dhanaTotal(), sesiones_zazen: sesionesZ.length, racha_zazen: racha(),
        tareas_pendientes: tareas.filter((t) => !t.completed).length, tareas_completadas: tareas.filter((t) => t.completed).length },
      tareas, zazen: sesionesZ.map((s) => ({ fecha: s.fecha, contexto: s.contexto, plan_seg: s.plan_seg, real_seg: s.real_seg, completa: s.completa }))
    };
  }
  let huevoT = null;
  function guardarHuevoLuego() {
    if (!yo) return;
    clearTimeout(huevoT);
    huevoT = setTimeout(() => {
      let h = huevo();
      if (JSON.stringify(h).length > 900000) h = Object.assign(h, { tareas: h.tareas.filter((t) => !t.completed) });
      if (!st.desdeCopia) Respaldo.guardar(h);          // copia local primero: carpeta + interna, con o sin señal
      db.collection('huevos').doc(yo).set(Object.assign(h, { _mod: ahoraMs() })).catch((e) => console.warn('[KP] huevo', e.message));
    }, 3000);
  }
  $('#b-cegg').onclick = () => {
    const blob = new Blob([JSON.stringify(huevo(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `HuevoCosmico_${yo}.cegg`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  // ══ PWA ══════════════════════════════════════════════════════════
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { });
    navigator.serviceWorker.addEventListener && navigator.serviceWorker.addEventListener('message', (e) => { if (e.data === 'kp-foco' && timer) mostrarFoco(); });
  }

  window.KP_WEB = { st, nivel, presion, multiplicadorCalibracion, interpretar, get yo() { return yo; }, get timer() { return timer; }, sesiones: () => sesiones,
    // para las herramientas del Taller (Eneagramator): los mismos datos, hojas, sonidos y fechas de la app
    get db() { return db; }, get FV() { return FV; }, colorDe, otros, avisar, abrirHoja, cerrarHoja, opcionesHoja, gong, campanas, tic, esc, uuid,
    fechaKP, fechaDia, fechaBit, diasDesde, irA, notificarTexto, reducido,
    alAccionKP: (a) => { if (a === 'listo') pulsarListo(); else if (a === 'distraccion') anotarDistraccion(true); } };
  iniciar();
})();
