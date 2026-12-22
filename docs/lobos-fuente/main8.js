
/* ====== LA MANADA EN LÍNEA — otros lobos de verdad, en el mismo bosque ======
   Como Musicosmos: un WebSocket al mismo servidor de Render (server.js + manada.js).
   Identidad anónima: un nombre que eliges y el pelaje con que te verán; nada más viaja.
   Canales: fogatas públicas de 16 lobos (se abre otra cuando se llena) o una sala con nombre y clave.
   Viajan: dónde estás y cómo te mueves (6 veces por segundo), tus aullidos, las notas que tocas,
   un llamado a alguien en particular y, si los dos encienden el micrófono, la voz (WebRTC, de navegador a navegador). */
const RED = { ws: null, on: false, quiere: false, id: null, sala: '', publica: true, cupo: 16, otros: new Map(), espera: 2000, envT: 0, sinRed: false,
  voz: { on: false, st: null, pcs: new Map() }, haces: [], cfg: (() => { try { return JSON.parse(localStorage.getItem('lobos_red') || '{}'); } catch (_) { return {}; } })() };
const RTX = {
  es: { titulo: 'Manada en línea', sub: 'Entra al mismo bosque que otras personas: se ven, se llaman, aúllan y tocan blues juntos.', nombre: 'Tu nombre en la manada', pel: 'Tu pelaje', sala: 'Sala privada (opcional)', salaPh: 'nombre de la sala', clave: 'clave', claveNota: 'Sin sala, entras a una fogata pública. Con sala y clave, solo entra quien las sepa (la abre quien llega primero).',
    entrar: 'Entrar a la manada', salir: 'Salir', conectando: 'Buscando la manada…', fuera: 'No hay conexión con la manada ahora. Reintentando con calma…', claveMal: 'Esa sala ya existe y la clave no coincide.', llena: 'La sala está llena.',
    en: (s, n, c) => `${s} · ${n} de ${c} lobos`, solo: 'Por ahora estás solo en esta fogata. Aúlla: si alguien entra, te escuchará.', llamar: 'Llamar', ir: 'Ir', voz: 'Hablar con voz', vozOff: 'Apagar la voz', vozNota: 'La voz se oye entre quienes encienden el micrófono, más fuerte cuanto más cerca.', vozNo: 'No se pudo abrir el micrófono.', vozHttp: 'La voz necesita una conexión segura (https). En la wifi de la casa toquen y aúllen juntos; la voz funciona en musicosmosonline.com.',
    priv: 'Anónimo: no pedimos correo ni guardamos nada. Los demás ven tu nombre y tu lobo.', llega: (n) => `${n} llegó al bosque.`, va: (n) => `${n} se fue.`, teLlama: (n) => `${n} te llama. Sigue el haz de luz.`, llamaste: (n) => `Llamaste a ${n}.`, hay: (n) => `Hay ${n} ${n === 1 ? 'lobo' : 'lobos'} en línea. Abre la manada (🐺) para encontrarte con ${n === 1 ? 'él' : 'ellos'}.`, boton: 'Manada en línea', cerrar: 'Cerrar' },
  en: { titulo: 'Pack online', sub: 'Enter the same forest as other people: see each other, call each other, howl and play blues together.', nombre: 'Your name in the pack', pel: 'Your coat', sala: 'Private room (optional)', salaPh: 'room name', clave: 'key', claveNota: 'Without a room you join a public campfire. With a room and key, only those who know them get in (the first to arrive opens it).',
    entrar: 'Join the pack', salir: 'Leave', conectando: 'Looking for the pack…', fuera: 'No connection to the pack right now. Retrying calmly…', claveMal: 'That room already exists and the key does not match.', llena: 'The room is full.',
    en: (s, n, c) => `${s} · ${n} of ${c} wolves`, solo: 'You are alone at this campfire for now. Howl: if someone comes, they will hear you.', llamar: 'Call', ir: 'Go', voz: 'Talk with voice', vozOff: 'Turn voice off', vozNota: 'Voice is heard among those who turn on the microphone, louder the closer you are.', vozNo: 'Could not open the microphone.', vozHttp: 'Voice needs a secure connection (https). On the home wifi, play and howl together; voice works on musicosmosonline.com.',
    priv: 'Anonymous: no email, nothing stored. Others see your name and your wolf.', llega: (n) => `${n} arrived in the forest.`, va: (n) => `${n} left.`, teLlama: (n) => `${n} is calling you. Follow the beam of light.`, llamaste: (n) => `You called ${n}.`, hay: (n) => `${n} ${n === 1 ? 'wolf is' : 'wolves are'} online. Open the pack (🐺) to meet them.`, boton: 'Pack online', cerrar: 'Close' } };
const rt = (k, ...a) => { const v = RTX[LANG][k] ?? RTX.es[k]; return typeof v === 'function' ? v(...a) : v; };
const PEL_RED = ['sigma', 'blanco', 'negro', 'rojizo', 'plata', 'canela', 'crema', 'pardo'].filter((k) => PELAJES[k]);
const PEL_NOM = { es: { sigma: 'gris (sigma)', blanco: 'blanco', negro: 'negro', rojizo: 'rojizo', plata: 'plata', canela: 'canela', crema: 'crema', pardo: 'pardo' }, en: { sigma: 'grey (sigma)', blanco: 'white', negro: 'black', rojizo: 'reddish', plata: 'silver', canela: 'cinnamon', crema: 'cream', pardo: 'brown' } };
const guardarRed = () => { try { localStorage.setItem('lobos_red', JSON.stringify(RED.cfg)); } catch (_) {} };
if (!RED.cfg.nombre) { RED.cfg.nombre = 'Lobo ' + Math.random().toString(36).slice(2, 6); guardarRed(); }
if (!RED.cfg.pel) RED.cfg.pel = 'sigma';
function urlRed() { const q = new URLSearchParams(location.search).get('relay'); if (q && /^wss?:\/\//.test(q)) return q;
  if (mismoServidor()) return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  return 'wss://musicosmosonline.com'; }
/* la página la sirve nuestro server.js (en Render o en tu computador, por la wifi de la casa): la manada vive en el mismo lugar */
function mismoServidor() { if (!/^https?:$/.test(location.protocol)) return false; const h = location.hostname;
  return /musicosmosonline|chamalnquimyst|wildmedicine/.test(h) || !/github\.io$|pages\.dev$|netlify|vercel/.test(h); }

/* ---- interfaz: un botón en la columna derecha y un panel ---- */
(function () {
  const css = document.createElement('style'); css.textContent = `
#red{position:fixed;right:76px;top:64px;z-index:60;width:min(340px,calc(100vw - 96px));max-height:calc(100vh - 90px);overflow:auto;padding:16px 16px 14px;border-radius:18px;background:rgba(10,20,16,.86);backdrop-filter:blur(10px);border:1px solid rgba(190,230,170,.22);color:#eef7e0;font:14px/1.4 system-ui,sans-serif;display:none;box-shadow:0 18px 50px -20px #000}
#red.open{display:block}#red h3{margin:0 0 4px;font-size:17px;letter-spacing:.02em}#red p{margin:6px 0;color:#c7d8bd;font-size:12.5px}#red label{display:block;margin:10px 0 3px;font-size:12px;color:#a9c29b}
#red input,#red select{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:1px solid rgba(190,230,170,.25);background:rgba(0,0,0,.35);color:#eef7e0;font:inherit}
#red .dos{display:flex;gap:6px}#red .dos input{flex:1}#red button.rb{margin-top:10px;padding:9px 12px;border-radius:12px;border:1px solid rgba(190,230,170,.35);background:rgba(120,180,100,.22);color:#eef7e0;font:inherit;cursor:pointer}
#red button.rb:hover{background:rgba(140,200,110,.35)}#red .est{margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.05);font-size:13px}
#red ul{list-style:none;margin:8px 0 0;padding:0}#red li{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.07)}#red li b{flex:1;font-weight:600}#red li i{width:10px;height:10px;border-radius:50%;flex:none}
#red li button{padding:4px 9px;border-radius:9px;border:1px solid rgba(190,230,170,.3);background:transparent;color:#eef7e0;cursor:pointer;font:12px system-ui}#red li .mic{font-size:12px;opacity:.8}
#red .x{position:absolute;right:10px;top:8px;background:none;border:0;color:#cfe;font-size:20px;cursor:pointer}#bRed.vivo::after{content:attr(data-n);position:absolute;right:-3px;top:-3px;min-width:16px;height:16px;border-radius:8px;background:#7fd38a;color:#062;font:700 10px/16px system-ui;text-align:center;padding:0 3px}
.redNom{position:fixed;left:0;top:0;pointer-events:none;z-index:5;transform:translate(-50%,-100%);font:600 12px system-ui,sans-serif;color:#f3fbe8;text-shadow:0 1px 3px #000,0 0 8px #000;white-space:nowrap}
.redNom.habla::before{content:'🎙 '}
@media (max-width:640px){#red{right:8px;left:8px;width:auto;top:56px}}`;
  document.head.appendChild(css);
  const b = document.createElement('button'); b.className = 'ib'; b.id = 'bRed'; b.title = rt('boton'); b.setAttribute('aria-label', rt('boton'));
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 19c0-3 1.6-5 4-5.6M19 19c0-3-1.6-5-4-5.6"/><circle cx="12" cy="9" r="3.2"/><path d="M8.6 20c0-2.6 1.5-4.3 3.4-4.3s3.4 1.7 3.4 4.3"/><circle cx="6" cy="10.6" r="2"/><circle cx="18" cy="10.6" r="2"/></svg>';
  const col = $('rcol'); if (col) col.insertBefore(b, $('bO')); else document.body.appendChild(b);
  const P = document.createElement('div'); P.id = 'red'; document.body.appendChild(P);
  b.onclick = () => { P.classList.toggle('open'); pintarRed(); };
  P.addEventListener('keydown', (e) => e.stopPropagation()); P.addEventListener('keyup', (e) => e.stopPropagation());
})();
function pintarRed() {
  const P = $('red'); if (!P || !P.classList.contains('open')) return; const c = RED.cfg;
  const lista = [...RED.otros.values()].map((o) => `<li><i style="background:${PELAJES[o.pel]?.top || '#888'};box-shadow:0 0 0 2px ${PELAJES[o.pel]?.bot || '#ccc'}"></i><b>${escR(o.nombre)}</b>${o.voz ? '<span class="mic">🎙</span>' : ''}<button data-ll="${o.id}">${rt('llamar')}</button><button data-ir="${o.id}">${rt('ir')}</button></li>`).join('');
  const est = !RED.quiere ? '' : RED.on ? `<div class="est">${escR(rt('en', RED.sala, RED.otros.size + 1, RED.cupo))}${RED.otros.size ? '' : `<p>${rt('solo')}</p>`}</div><ul>${lista}</ul>
      <button class="rb" id="redVoz">${RED.voz.on ? rt('vozOff') : rt('voz')}</button><p>${rt('vozNota')}</p>` : `<div class="est">${RED.msg || rt('conectando')}</div>`;
  P.innerHTML = `<button class="x" id="redX" aria-label="${rt('cerrar')}">×</button><h3>${rt('titulo')}</h3><p>${rt('sub')}</p>
    ${RED.quiere ? '' : `<label>${rt('nombre')}</label><input id="redN" maxlength="24" value="${escR(c.nombre)}">
    <label>${rt('pel')}</label><select id="redP">${PEL_RED.map((k) => `<option value="${k}"${k === c.pel ? ' selected' : ''}>${PEL_NOM[LANG][k] || k}</option>`).join('')}</select>
    <label>${rt('sala')}</label><div class="dos"><input id="redS" maxlength="32" placeholder="${rt('salaPh')}" value="${escR(c.sala || '')}"><input id="redK" type="password" maxlength="64" placeholder="${rt('clave')}" autocomplete="off"></div><p>${rt('claveNota')}</p>`}
    ${est}<button class="rb" id="redGo">${RED.quiere ? rt('salir') : rt('entrar')}</button><p>${rt('priv')}</p>`;
  $('redX').onclick = () => P.classList.remove('open');
  $('redGo').onclick = () => { if (RED.quiere) redSalir(); else { c.nombre = ($('redN').value.trim() || c.nombre).slice(0, 24); c.pel = $('redP').value; c.sala = $('redS').value.trim(); RED.clave = $('redK').value; guardarRed(); redEntrar(); } };
  const v = $('redVoz'); if (v) v.onclick = () => vozAlternar();
  P.querySelectorAll('[data-ll]').forEach((x) => x.onclick = () => redLlamar(x.dataset.ll));
  P.querySelectorAll('[data-ir]').forEach((x) => x.onclick = () => redIr(x.dataset.ir));
}
const escR = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function insignia() { const b = $('bRed'); if (!b) return; b.classList.toggle('vivo', RED.on); b.dataset.n = RED.otros.size + 1; }

/* ---- conexión ---- */
function redEntrar() { RED.quiere = true; RED.msg = ''; RED.cfg.auto = 1; guardarRed(); conectarRed(); pintarRed(); }
function redSalir() { RED.quiere = false; RED.cfg.auto = 0; guardarRed(); vozApagar(); try { RED.ws && RED.ws.send(JSON.stringify({ type: 'MANADA_CHAO' })); } catch (_) {} const w = RED.ws; RED.ws = null; RED.on = false; if (w) { w.onclose = null; w.close(); }
  RED.otros.forEach((o) => quitarOtro(o)); RED.otros.clear(); insignia(); pintarRed(); }
function conectarRed() {
  if (!RED.quiere || RED.ws) return; let ws; try { ws = new WebSocket(urlRed()); } catch (_) { return; } RED.ws = ws;
  ws.onopen = () => { RED.espera = 2000; ws.send(JSON.stringify({ type: 'MANADA_HOLA', univ: 'lobos', nombre: RED.cfg.nombre, pel: RED.cfg.pel, sala: RED.cfg.sala || '', clave: RED.clave || '' })); };
  ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch (_) { return; } if (m && typeof m.type === 'string' && m.type.startsWith('MANADA')) recibirRed(m); };
  ws.onclose = ws.onerror = () => { if (RED.ws !== ws) return; RED.ws = null; const estaba = RED.on; RED.on = false; RED.otros.forEach((o) => quitarOtro(o)); RED.otros.clear(); vozCortar(); insignia();
    if (RED.quiere) { RED.msg = rt('fuera'); pintarRed(); setTimeout(conectarRed, RED.espera); RED.espera = Math.min(60000, RED.espera * 2); } if (estaba) pintarRed(); };
}
function redEnviar(o) { if (!RED.on || !RED.ws || RED.ws.readyState !== 1) return; try { RED.ws.send(JSON.stringify(Object.assign({ type: 'MANADA' }, o))); } catch (_) {} }
function recibirRed(m) {
  if (m.type === 'MANADA_NO') { RED.quiere = false; RED.msg = ''; const w = RED.ws; RED.ws = null; if (w) { w.onclose = null; w.close(); } toast(m.por === 'clave' ? rt('claveMal') : rt('llena'), 6000); pintarRed(); return; }
  if (m.type === 'MANADA_SI') { RED.on = true; RED.id = m.id; RED.sala = m.sala; RED.publica = m.publica; RED.cupo = m.cupo || 16; (m.presentes || []).forEach((p) => { const o = otro(p.id, p); if (p.e) estadoOtro(o, p.e, true); });
    insignia(); pintarRed(); if (RED.voz.on) vozAnunciar(); return; }
  if (m.type === 'MANADA_RTC') { vozSenal(m.de, m.s); return; }
  if (m.type !== 'MANADA' || !m.id || m.id === RED.id) return;
  if (m.g === 'adios') { const o = RED.otros.get(m.id); if (o) { quitarOtro(o); RED.otros.delete(m.id); vozCortarCon(m.id); toast(rt('va', o.nombre), 3500); insignia(); pintarRed(); } return; }
  const nuevo = !RED.otros.has(m.id), o = otro(m.id, m);
  if (m.nombre) { o.nombre = m.nombre; if (o.tag) o.tag.textContent = o.nombre; }
  if (m.pel && m.pel !== o.pel) { o.pel = m.pel; if (o.A) { scene.remove(o.A.root); o.A = null; } }
  if (nuevo || m.g === 'llega') { toast(rt('llega', o.nombre), 4500); insignia(); pintarRed(); }
  if (m.e) estadoOtro(o, m.e);
  if (m.g === 'aulla') aullidoOtro(o);
  if (m.g === 'nota' && Array.isArray(m.k)) notaOtro(o, m.k);
  if (m.g === 'llama') { haz(o, 30); aullidoOtro(o, 1); toast(rt('teLlama', o.nombre), 9000); }
  if (m.g === 'voz') { o.voz = !!m.k; pintarRed(); if (o.voz && RED.voz.on && RED.id < o.id) vozLlamar(o.id); if (!o.voz) vozCortarCon(o.id); }
}

/* ---- los otros: cuerpo, nombre, movimiento ---- */
function otro(id, d) {
  let o = RED.otros.get(id); if (o) return o;
  o = { id, nombre: d.nombre || 'Lobo', pel: d.pel || 'sigma', A: null, H: null, inst: {}, p: new THREE.Vector3(LOBO.pos.x, 0, LOBO.pos.z), q: null, yaw: 0, yq: 0, v: 0, st: {}, visto: performance.now(), voz: false, humano: false, casa: false, toca: 0 };
  const t = document.createElement('div'); t.className = 'redNom'; t.textContent = o.nombre; document.body.appendChild(t); o.tag = t;
  RED.otros.set(id, o); return o;
}
function quitarOtro(o) { if (o.A) scene.remove(o.A.root); if (o.H) scene.remove(o.H.root); if (o.tag) o.tag.remove(); if (o.hz) { scene.remove(o.hz); o.hz = null; } }
function estadoOtro(o, e, salto) {
  o.visto = performance.now(); const p = new THREE.Vector3(+e.x || 0, +e.y || 0, +e.z || 0);
  if (!o.q || salto || o.p.distanceTo(p) > 40) o.p.copy(p); o.q = p; o.yq = +e.r || 0; o.v = +e.v || 0;
  o.st = { sit: +e.s || 0, lie: +e.l || 0, howl: +e.w || 0, air: e.a ? 1 : 0, swim: e.n ? 1 : 0 };
  o.humano = !!e.h; o.casa = !!e.c; o.toca = e.t || 0; if (e.vz != null) o.voz = !!e.vz;
}
function poncheDe(pel) { const c = PELAJES[pel] || PELAJES.sigma; return { piel: '#c9a283', pelo: 'corto', pc: '#bdbab2', barba: '#c0bab0', poncho: c.top, poncho2: c.cara || c.bot, largo: true, franja: c.bot, som: 'ala', pipa: 1, ropa: '#3a3a3a', pan: '#2a2622', alto: 1.0 }; }
function redUpdate(dt) {
  if (!RED.otros.size) return; const ahora = performance.now(), fuera = S.phase !== 'forest';
  RED.otros.forEach((o) => {
    if (o.q) { o.p.x = damp(o.p.x, o.q.x, 7, dt); o.p.y = damp(o.p.y, o.q.y, 7, dt); o.p.z = damp(o.p.z, o.q.z, 7, dt); o.yaw = dampAng(o.yaw, o.yq, 8, dt); }
    const visible = !fuera && !o.casa && !!o.q && ahora - o.visto < 15000;
    if (!o.A && o.q) { o.A = cuadrupedo('lobo', PELAJES[o.pel] || PELAJES.sigma, { seed: (parseInt(o.id, 16) % 997) / 997, s: 1 }); scene.add(o.A.root); }
    if (o.humano && !o.H) { o.H = humano(poncheDe(o.pel)); ['guitarra', 'armonica', 'bajo'].forEach((k) => { const m = instrumento(k); m.visible = false; o.H.cuerpo.add(m); o.inst[k] = m; }); scene.add(o.H.root); }
    if (o.A) { o.A.root.visible = visible && !o.humano; if (o.A.root.visible) { o.A.root.position.copy(o.p); o.A.root.rotation.y = o.yaw; animar(o.A, dt, o.v, o.st); } }
    if (o.H) { o.H.root.visible = visible && o.humano; if (o.H.root.visible) { o.H.root.position.copy(o.p); o.H.root.rotation.y = o.yaw; for (const k in o.inst) o.inst[k].visible = o.toca === k;
      animarHumano(o.H, dt, o.toca ? (o.toca === 'bajo' ? 'bajo' : o.toca) : o.v > .4 ? 'camina' : 'pie'); } }
    if (o.hz) { o.hz.position.set(o.p.x, o.p.y, o.p.z); o.hzT -= dt; o.hz.material.opacity = Math.min(.45, o.hzT * .2) * (.75 + .25 * Math.sin(S.T * 4)) * clamp((Math.hypot(o.p.x - LOBO.pos.x, o.p.z - LOBO.pos.z) - 5) / 30, 0, 1); if (o.hzT <= 0) { scene.remove(o.hz); o.hz = null; } }
    // el nombre flota sobre la cabeza
    const t = o.tag; if (!t) return; const d = Math.hypot(o.p.x - LOBO.pos.x, o.p.z - LOBO.pos.z);
    if (!visible || d > 90) { t.style.display = 'none'; return; }
    V8.set(o.p.x, o.p.y + (o.humano ? 2.15 : 1.35), o.p.z).project(camera);
    if (V8.z > 1 || V8.z < -1) { t.style.display = 'none'; return; }
    t.style.display = ''; t.style.left = ((V8.x + 1) / 2 * innerWidth) + 'px'; t.style.top = ((1 - V8.y) / 2 * innerHeight) + 'px'; t.style.opacity = String(clamp(1.25 - d / 70, .25, 1)); t.classList.toggle('habla', !!o.hablando);
  });
  vozEspacio();
}
const V8 = new THREE.Vector3();
/* tu estado, seis veces por segundo (también desde la cabaña, para que sepan dónde estás) */
setInterval(() => {
  if (!RED.on) return; const L0 = LOBO, r2 = (x) => Math.round(x * 100) / 100, q = L0.quieto || 0;
  redEnviar({ e: { x: r2(L0.pos.x), y: r2(L0.y), z: r2(L0.pos.z), r: r2(L0.yaw), v: r2(L0.v), s: r2(q > 9 ? sst(9, 11, q) * (1 - sst(24, 27, q)) : 0), l: r2(sst(24, 28, q)), w: r2(L0.howl || 0),
    a: L0.air ? 1 : 0, n: L0.swim ? 1 : 0, h: L0.humano ? 1 : 0, c: S.phase === 'casa' ? 1 : 0, t: L0.humano && JACK.tocando ? BL.yo : 0, vz: RED.voz.on ? 1 : 0 } });
}, 166);

/* ---- sonidos que llegan: aullidos y notas, más suaves cuanto más lejos ---- */
function cercania(o) { const d = Math.hypot(o.p.x - LOBO.pos.x, o.p.z - LOBO.pos.z), a = Math.atan2(o.p.x - LOBO.pos.x, o.p.z - LOBO.pos.z);
  return { d, att: clamp(1 - d / 260, .1, 1), pan: clamp(Math.sin(a - CAM.yaw) * -.8, -.8, .8) }; }
function aullidoOtro(o, fuerte) { if (!AC) return; const c = cercania(o), h = parseInt(o.id, 16) || 1;
  aullido({ f0: 330 + (h % 90), forma: ['plano', 'quiebre', 'plano'][h % 3], dur: 3.2 + (h % 7) * .1, vib: 4.8 + (h % 5) * .3 }, { gain: (fuerte ? .7 : .55) * c.att, pan: c.pan, lp: c.d > 120 ? 1600 : 4200, wet: c.d > 60 ? .85 : .5 });
  o.st.howl = 1; setTimeout(() => { o.st.howl = 0; }, 3000); }
function notaOtro(o, k) { if (!AC) return; cargarInstrumentos(); const [m, vel, ins] = k, c = cercania(o), g = clamp((vel | 0) / 100, .05, 1) * c.att, t = AC.currentTime + .01;
  const cfg = { armonica: { g: .55, dur: .9, vib: 12, att: .03, lp: 3600 }, piano: { g: .7, dur: 2.2, lp: 6000 }, guitarra: { g: .7, dur: 1.6, lp: 4200 }, bajo: { g: .8, dur: 1.2, lp: 1800 } }[ins] || { g: .7, dur: 1.6, lp: 4200 };
  const ok = muestra(ins in INST.lista ? ins : 'guitarra', m | 0, t, Object.assign({}, cfg, { g: cfg.g * g, pan: c.pan, dest: salidaToca() }));
  if (!ok) notaPiano(m | 0, g * .8); }
/* tus aullidos y tus notas salen hacia la manada */
{ const _al = aullarLobo; aullarLobo = function () { _al(); redEnviar({ g: 'aulla' }); };
  const _ty = tocarYo; tocarYo = function (m, vel = .8) { _ty(m, vel); redEnviar({ g: 'nota', k: [m | 0, Math.round(vel * 100), BL.yo || 'guitarra'] }); };
  const _bu = bosqueUpdate; bosqueUpdate = function (dt) { _bu(dt); redUpdate(dt); }; }

/* ---- llamar a alguien: le llega tu aullido y ve un haz de luz donde estás ---- */
function haz(o, s) { if (o.hz) { o.hzT = s; return; } const c = PELAJES[o.pel] || PELAJES.sigma;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.35, .9, 70, 12, 1, true), new THREE.MeshBasicMaterial({ color: C(c.bot).lerp(C('#bff2c0'), .5), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.geometry.translate(0, 35, 0); m.frustumCulled = false; o.hz = m; o.hzT = s; scene.add(m); }
function redLlamar(id) { const o = RED.otros.get(id); if (!o) return; redEnviar({ g: 'llama', a: id }); haz(o, 20); toast(rt('llamaste', o.nombre), 4000); }
function redIr(id) { const o = RED.otros.get(id); if (!o || !o.q || o.casa) return; if (S.phase === 'casa' && typeof salirCasa === 'function') salirCasa();
  const a = Math.random() * 6.28, x = o.q.x + Math.sin(a) * 3, z = o.q.z + Math.cos(a) * 3; LOBO.pos.set(x, 0, z); LOBO.y = suelo(x, z); LOBO.yaw = Math.atan2(o.q.x - x, o.q.z - z); LOBO.v = 0;
  burst(x, LOBO.y, z, 0xbfe8a0); $('red').classList.remove('open'); }

/* ---- voz: WebRTC de navegador a navegador; el servidor solo pasa las señales ---- */
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
async function vozAlternar() { if (RED.voz.on) { vozApagar(); pintarRed(); return; }
  if (!window.isSecureContext || !navigator.mediaDevices) { toast(rt('vozHttp'), 8000); return; }
  try { RED.voz.st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (_) { toast(rt('vozNo'), 5000); return; }
  initAudio(); RED.voz.on = true; vozAnunciar(); pintarRed(); }
function vozAnunciar() { redEnviar({ g: 'voz', k: 1 }); RED.otros.forEach((o) => { if (o.voz && RED.id < o.id) vozLlamar(o.id); }); }
function vozApagar() { if (!RED.voz.on) return; RED.voz.on = false; redEnviar({ g: 'voz', k: 0 }); vozCortar(); if (RED.voz.st) RED.voz.st.getTracks().forEach((t) => t.stop()); RED.voz.st = null; }
function vozCortar() { RED.voz.pcs.forEach((_, id) => vozCortarCon(id)); }
function vozCortarCon(id) { const c = RED.voz.pcs.get(id); if (!c) return; RED.voz.pcs.delete(id); try { c.pc.close(); } catch (_) {} if (c.el) c.el.remove(); try { c.src && c.src.disconnect(); } catch (_) {} const o = RED.otros.get(id); if (o) o.hablando = false; }
function vozPar(id) {
  let c = RED.voz.pcs.get(id); if (c) return c; if (RED.voz.pcs.size >= 8) return null;
  const pc = new RTCPeerConnection(ICE); c = { pc, el: null, src: null, g: null, pan: null, an: null }; RED.voz.pcs.set(id, c);
  if (RED.voz.st) RED.voz.st.getTracks().forEach((t) => pc.addTrack(t, RED.voz.st));
  pc.onicecandidate = (e) => { if (e.candidate) senalRTC(id, { c: e.candidate }); };
  pc.ontrack = (e) => { const st = e.streams[0]; if (!st || c.el) return;
    c.el = new Audio(); c.el.srcObject = st; c.el.muted = true; c.el.play().catch(() => {});       // Chrome necesita el elemento para que el audio fluya
    if (AC) { c.src = AC.createMediaStreamSource(st); c.g = AC.createGain(); c.an = AC.createAnalyser(); c.an.fftSize = 256; c.pan = AC.createStereoPanner ? AC.createStereoPanner() : null;
      c.src.connect(c.an); c.src.connect(c.g); if (c.pan) c.g.connect(c.pan).connect(AU.m); else c.g.connect(AU.m); } else { c.el.muted = false; } };
  pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) vozCortarCon(id); };
  return c; }
function senalRTC(a, s) { if (!RED.ws || RED.ws.readyState !== 1) return; try { RED.ws.send(JSON.stringify({ type: 'MANADA_RTC', a, s })); } catch (_) {} }
async function vozLlamar(id) { if (!RED.voz.on) return; const c = vozPar(id); if (!c) return; try { const of = await c.pc.createOffer(); await c.pc.setLocalDescription(of); senalRTC(id, { d: c.pc.localDescription }); } catch (_) { vozCortarCon(id); } }
async function vozSenal(de, s) { if (!s || !RED.voz.on) return; const c = vozPar(de); if (!c) return;
  try { if (s.d) { await c.pc.setRemoteDescription(s.d); if (s.d.type === 'offer') { const an = await c.pc.createAnswer(); await c.pc.setLocalDescription(an); senalRTC(de, { d: c.pc.localDescription }); } }
    else if (s.c) await c.pc.addIceCandidate(s.c); } catch (_) {} }
const BUFV = new Uint8Array(128);
function vozEspacio() { if (!RED.voz.pcs.size || !AC) return;
  RED.voz.pcs.forEach((c, id) => { const o = RED.otros.get(id); if (!o || !c.g) return; const d = Math.hypot(o.p.x - LOBO.pos.x, o.p.z - LOBO.pos.z), a = Math.atan2(o.p.x - LOBO.pos.x, o.p.z - LOBO.pos.z);
    c.g.gain.setTargetAtTime(clamp(1.1 - d / 120, .3, 1.1), AC.currentTime, .2); if (c.pan) c.pan.pan.setTargetAtTime(clamp(Math.sin(a - CAM.yaw) * -.6, -.6, .6), AC.currentTime, .2);
    c.an.getByteTimeDomainData(BUFV); let e = 0; for (let i = 0; i < BUFV.length; i += 4) e = Math.max(e, Math.abs(BUFV[i] - 128)); o.hablando = e > 10; }); }

/* al entrar al bosque: si ya estabas en la manada, vuelves; si no, te cuenta si hay alguien */
{ let visto = false; setInterval(() => { if (visto || S.phase !== 'forest') return; visto = true;
    if (RED.cfg.auto) { redEntrar(); return; }
    if (!/^https?:/.test(location.protocol)) return;
    const base = mismoServidor() ? '' : 'https://musicosmosonline.com';
    fetch(base + '/health').then((r) => r.json()).then((j) => { const n = j && j.manada && j.manada.gente ? j.manada.gente.lobos | 0 : 0; if (n > 0) toast(rt('hay', n), 9000); }).catch(() => {}); }, 1500); }
addEventListener('pagehide', () => { try { RED.ws && RED.ws.send(JSON.stringify({ type: 'MANADA_CHAO' })); } catch (_) {} });
window.LOBOS.manada = { entrar: redEntrar, salir: redSalir, estado: () => ({ on: RED.on, id: RED.id, sala: RED.sala, otros: [...RED.otros.values()].map((o) => ({ id: o.id, nombre: o.nombre, pel: o.pel, x: o.p.x, z: o.p.z, voz: o.voz })) }) };
if (window.LOBOS.dbg) window.LOBOS.dbg.RED = RED;
