
/* ====== LA BANDA DE LA MANADA — un mismo pulso para todos, y loops que se quedan sonando ======
   Quien pulsa «Llevar el pulso» comparte su banda (tono, forma, tempo, afinación y en qué tiempo va).
   Los demás la siguen al mismo compás, con la hora del servidor como reloj común.
   Un loop graba lo que tocas durante 2 o 4 compases y lo repite sobre el pulso; en la manada lo oyen todos.
   Sin manada, los loops funcionan igual para ti solo: un pedal de loops sobre la banda. */
const PULSO = { lider: false, sigo: null, desfase: 0, rtt: 1e9, envT: 0, ultimo: 0 };
const LOOPS = { mios: null, todos: new Map(), grab: null, compases: 4, max: 96 };
const PTX = {
  es: { pulso: 'Llevar el pulso', pulsoOff: 'Dejar de llevar el pulso', pulsoNota: 'Tu banda (tono, forma, tempo) suena igual y al mismo compás para toda la manada.', sigues: (n) => `Siguiendo el pulso de ${n}`,
    lidera: 'Llevas el pulso de la manada.', grabar: (c) => `Grabar loop (${c} compases)`, espera: 'Empieza en el próximo compás…', grabando: (s) => `Grabando… ${s}`, borrar: 'Borrar mi loop', loopListo: 'Loop listo: se repite sobre la banda.', loops: (n) => `${n} ${n === 1 ? 'loop sonando' : 'loops sonando'}`, loopDe: (n) => `${n} dejó un loop sonando.`, compases: 'compases', vacio: 'No tocaste nada: el loop quedó vacío.' },
  en: { pulso: 'Lead the beat', pulsoOff: 'Stop leading the beat', pulsoNota: 'Your band (key, form, tempo) plays the same and in time for the whole pack.', sigues: (n) => `Following ${n}'s beat`,
    lidera: 'You lead the pack’s beat.', grabar: (c) => `Record loop (${c} bars)`, espera: 'Starts on the next bar…', grabando: (s) => `Recording… ${s}`, borrar: 'Delete my loop', loopListo: 'Loop ready: it repeats over the band.', loops: (n) => `${n} ${n === 1 ? 'loop playing' : 'loops playing'}`, loopDe: (n) => `${n} left a loop playing.`, compases: 'bars', vacio: 'You played nothing: the loop is empty.' } };
const pt = (k, ...a) => { const v = PTX[LANG][k] ?? PTX.es[k]; return typeof v === 'function' ? v(...a) : v; };

/* --- reloj común: la hora del servidor --- */
const horaRed = () => Date.now() + PULSO.desfase;
function pedirHora() { if (!RED.ws || RED.ws.readyState !== 1) return; try { RED.ws.send(JSON.stringify({ type: 'MANADA_HORA', c: Date.now() })); } catch (_) {} }
setInterval(() => { if (RED.on) pedirHora(); }, 10000);
/* --- en qué tiempo va la banda (en pulsos, con decimales) --- */
function pulsoAhora() { if (!AC || !BL.on) return null; const spb = 60 / BL.tempo; return BL.beat - (BL.nextT - AC.currentTime) / spb; }
function enviarPulso() { const b = pulsoAhora(); if (b == null) return; const spb = 60 / BL.tempo;
  redEnviar({ g: 'pulso', k: { t0: Math.round(horaRed() - b * spb * 1000), tempo: BL.tempo, tonica: BL.tonica, forma: BL.forma, feel: BL.feel, la: BL.la, escala: BL.escala } }); }
setInterval(() => { if (PULSO.lider && RED.on) { if (!BL.on) { BL.canal = true; bluesEmpieza(); } enviarPulso(); } }, 1500);
function seguirPulso(o, k) {
  if (PULSO.lider) { if (RED.id < o.id) return; PULSO.lider = false; }         // si dos llevan el pulso, lo conserva uno solo
  PULSO.sigo = o.id; PULSO.ultimo = performance.now(); initAudio();
  const cambio = k.tempo !== BL.tempo || k.tonica !== BL.tonica || k.forma !== BL.forma || k.feel !== BL.feel || k.la !== BL.la;
  Object.assign(BL, { tempo: k.tempo | 0 || 86, tonica: (k.tonica | 0) % 12, forma: k.forma || '12', feel: k.feel || 'shuffle', la: k.la | 0 || 440, escala: k.escala || BL.escala, usuario: true }); BL.key = raiz();
  if (!BL.canal) { BL.canal = true; pintarOpts(); }
  if (!BL.on) bluesEmpieza();
  const spb = 60 / BL.tempo, bf = (horaRed() - k.t0) / 1000 / spb, ahora = pulsoAhora();
  if (ahora == null || Math.abs(ahora - bf) * spb > .04) { const nb = Math.floor(bf) + 1; BL.beat = nb; BL.bar = Math.floor(nb / 4); BL.nextT = AC.currentTime + (nb - bf) * spb; }
  if (cambio && banda.classList.contains('open')) pintarBanda(); }
setInterval(() => { if (PULSO.sigo && performance.now() - PULSO.ultimo > 6000) PULSO.sigo = null; }, 2000);
function alternarPulso() { PULSO.lider = !PULSO.lider; if (PULSO.lider) { PULSO.sigo = null; initAudio(); if (!BL.canal) canalBlues(true); toast(pt('lidera'), 5000); enviarPulso(); } pintarRed(); pintarLoops(); }

/* --- loops --- */
function grabarLoop() { if (!AC) initAudio(); if (!BL.on) canalBlues(true); const b = pulsoAhora() ?? 0, ini = Math.ceil(b / 4 + .02) * 4;
  LOOPS.grab = { ini, L: LOOPS.compases * 4, ev: [] }; pintarLoops(); }
function anotarLoop(m, vel, ins) { const G = LOOPS.grab; if (!G) return; const b = pulsoAhora(); if (b == null || b < G.ini - .15 || b >= G.ini + G.L) return;
  if (G.ev.length < LOOPS.max) G.ev.push([Math.round((((b - G.ini) % G.L) + G.L) % G.L * 100) / 100, m | 0, Math.round(vel * 100), ins]); }
setInterval(() => { const G = LOOPS.grab; if (!G) return; const b = pulsoAhora(); if (b == null) return;
  if (b >= G.ini + G.L) { LOOPS.grab = null; if (!G.ev.length) { toast(pt('vacio'), 4000); pintarLoops(); return; }
    LOOPS.mios = { fase: G.ini % G.L, L: G.L, ev: G.ev }; LOOPS.todos.set('yo', Object.assign({ nombre: RED.cfg.nombre }, LOOPS.mios)); toast(pt('loopListo'), 5000); redEnviar({ g: 'loop', k: LOOPS.mios }); }
  pintarLoops(); }, 250);
function borrarLoop() { LOOPS.mios = null; LOOPS.grab = null; LOOPS.todos.delete('yo'); redEnviar({ g: 'loop', k: null }); pintarLoops(); }
/* el reproductor: agenda las notas de todos los loops en la ventana que viene, sobre el mismo pulso de la banda */
let loopHasta = -1;
setInterval(() => { if (!AC || !BL.on || !LOOPS.todos.size || (S.phase !== 'forest' && S.phase !== 'casa')) { loopHasta = -1; return; }
  const spb = 60 / BL.tempo, b0 = pulsoAhora(), b1 = b0 + .4 / spb, desde = loopHasta < b0 - 1 || loopHasta > b1 ? b0 : loopHasta; loopHasta = b1;
  LOOPS.todos.forEach((lp) => { if (!lp || !lp.ev) return; const L = lp.L || 16;
    lp.ev.forEach(([p, m, v, ins]) => { const n0 = Math.ceil((desde - lp.fase - p) / L), bt = lp.fase + p + n0 * L; if (bt < desde || bt >= b1) return;
      const t = AC.currentTime + (bt - b0) * spb; if (t < AC.currentTime) return; const c = { armonica: [.5, .9, 3600], piano: [.62, 2.2, 6000], guitarra: [.62, 1.6, 4200], bajo: [.74, 1.2, 1800] }[ins] || [.6, 1.6, 4200];
      if (!muestra(ins in INST.lista ? ins : 'guitarra', m, t, { g: c[0] * (v / 100) * .85, dur: c[1], lp: c[2], dest: salidaToca(), vib: ins === 'armonica' ? 12 : 0, att: ins === 'armonica' ? .03 : .004 })) notaPiano(m, v / 100 * .7); }); }); }, 120);

/* las notas que tocas: al loop que grabas */
{ const _ty2 = tocarYo; tocarYo = function (m, vel = .8) { _ty2(m, vel); anotarLoop(m, vel, BL.yo || 'guitarra'); }; }
/* lo que llega de la manada */
{ const _rr = recibirRed; recibirRed = function (m) {
    if (m && m.type === 'MANADA_HORA') { const ahora = Date.now(), rtt = ahora - m.c; if (rtt <= PULSO.rtt * 1.5 || rtt < 60) { PULSO.rtt = Math.min(PULSO.rtt, rtt); PULSO.desfase = m.t - (m.c + ahora) / 2; } return; }
    if (m && m.type === 'MANADA_SI') { PULSO.rtt = 1e9; setTimeout(pedirHora, 50); setTimeout(pedirHora, 400); setTimeout(pedirHora, 1200); setTimeout(() => { if (LOOPS.mios) redEnviar({ g: 'loop', k: LOOPS.mios }); }, 1500); }
    if (m && m.type === 'MANADA' && m.id && m.id !== RED.id) {
      const o = RED.otros.get(m.id);
      if (m.g === 'pulso' && m.k && o) { seguirPulso(o, m.k); }
      if (m.g === 'loop') { if (m.k && Array.isArray(m.k.ev)) { const nuevo = !LOOPS.todos.has(m.id); LOOPS.todos.set(m.id, { nombre: o ? o.nombre : '', fase: +m.k.fase || 0, L: clamp(+m.k.L || 16, 4, 32), ev: m.k.ev.slice(0, LOOPS.max) }); if (nuevo && o) toast(pt('loopDe', o.nombre), 5000); }
        else LOOPS.todos.delete(m.id); pintarLoops(); return; }
      if (m.g === 'adios') { LOOPS.todos.delete(m.id); if (PULSO.sigo === m.id) PULSO.sigo = null; } }
    _rr(m); }; }
/* quien llega después oye los loops que ya suenan */
{ let n = 0; setInterval(() => { if (!RED.on) { n = 0; return; } if (RED.otros.size > n && LOOPS.mios) redEnviar({ g: 'loop', k: LOOPS.mios }); if (RED.otros.size > n && PULSO.lider) enviarPulso(); n = RED.otros.size; }, 1000); }

/* --- interfaz: una franja en el panel de la banda y otra en el de la manada --- */
(function () { const css = document.createElement('style'); css.textContent = `#loopsB{margin-top:10px;padding:10px;border-radius:12px;background:rgba(255,255,255,.05);display:flex;flex-wrap:wrap;gap:6px;align-items:center;font:13px system-ui}
#loopsB button,#loopsB select{padding:6px 10px;border-radius:10px;border:1px solid rgba(190,230,170,.35);background:rgba(120,180,100,.18);color:#eef7e0;font:inherit;cursor:pointer}#loopsB select{width:auto;flex:none}#loopsB .rec{background:rgba(200,60,50,.35)}#loopsB small{flex-basis:100%;opacity:.8}`; document.head.appendChild(css); })();
function pintarLoops() { if (typeof banda === 'undefined' || !banda.classList.contains('open')) return; let d = $('loopsB'); if (!d) { d = document.createElement('div'); d.id = 'loopsB'; ($('bnBa') || banda.querySelector('.pads') || banda).after(d); }
  const G = LOOPS.grab, b = pulsoAhora();
  const est = G ? (b != null && b >= G.ini ? pt('grabando', `${Math.min(LOOPS.compases, Math.floor((b - G.ini) / 4) + 1)}/${LOOPS.compases}`) : pt('espera')) : '';
  d.innerHTML = `<button id="lpRec" class="${G ? 'rec' : ''}">● ${G ? est : pt('grabar', LOOPS.compases)}</button><select id="lpC">${[2, 4, 8].map((c) => `<option value="${c}"${c === LOOPS.compases ? ' selected' : ''}>${c} ${pt('compases')}</option>`).join('')}</select>
    ${LOOPS.mios ? `<button id="lpDel">${pt('borrar')}</button>` : ''}${RED.on ? `<button id="lpPulso">${PULSO.lider ? pt('pulsoOff') : pt('pulso')}</button>` : ''}
    <small>${LOOPS.todos.size ? pt('loops', LOOPS.todos.size) : ''}${PULSO.sigo && RED.otros.get(PULSO.sigo) ? ' · ' + pt('sigues', escR(RED.otros.get(PULSO.sigo).nombre)) : ''}${PULSO.lider ? ' · ' + pt('lidera') : ''}</small>`;
  $('lpRec').onclick = () => { if (LOOPS.grab) { LOOPS.grab = null; pintarLoops(); } else grabarLoop(); };
  $('lpC').onchange = (e) => { LOOPS.compases = +e.target.value; pintarLoops(); };
  const x = $('lpDel'); if (x) x.onclick = borrarLoop; const p = $('lpPulso'); if (p) p.onclick = alternarPulso; }
{ const _pb = pintarBanda; pintarBanda = function () { _pb(); const r = $('red'); if (r) r.classList.remove('open'); const d = $('loopsB'); if (d) d.remove(); pintarLoops(); }; }
{ const _pr = pintarRed; pintarRed = function () { _pr(); const P = $('red'), v = $('redVoz'); if (!P || !v || !RED.on) return;
    const b = document.createElement('button'); b.className = 'rb'; b.textContent = PULSO.lider ? pt('pulsoOff') : pt('pulso'); b.onclick = alternarPulso; v.after(b);
    const n = document.createElement('p'); n.textContent = PULSO.sigo && RED.otros.get(PULSO.sigo) ? pt('sigues', RED.otros.get(PULSO.sigo).nombre) : pt('pulsoNota'); b.after(n); }; }
if (window.LOBOS.dbg) Object.assign(window.LOBOS.dbg, { PULSO, LOOPS, pulsoAhora, grabarLoop });
