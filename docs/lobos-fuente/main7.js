/* ══════════════════════════════════════════════════════════════════════════
   7 · la banda para tocar encima, Jack en la junta, bajo el agua y el andar en primera persona
   ══════════════════════════════════════════════════════════════════════════ */
/* ====== el panel de la banda: tono, forma, pulso, afinación, escala y tu instrumento ====== */
const NOMBRES_NOTA = { es: ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'], en: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] };
const banda = document.createElement('div'); banda.id = 'banda'; document.body.appendChild(banda);
const css7 = document.createElement('style'); css7.textContent = `
#banda{position:fixed;right:calc(14px + env(safe-area-inset-right,0px));top:calc(64px + var(--st));width:min(380px,calc(100vw - 28px));max-height:calc(100vh - 150px);overflow:auto;z-index:16;display:none;padding:16px 18px;border-radius:18px;
  border:1px solid rgba(255,190,110,.4);background:linear-gradient(170deg,rgba(30,18,10,.94),rgba(16,26,22,.94));color:#f6ecd8;font:13px/1.4 var(--sans);box-shadow:0 20px 60px -20px #000;overscroll-behavior:contain}
#banda.open{display:block;animation:aparece .4s ease-out}
#banda h3{margin:0 0 2px;font:italic 500 24px var(--serif)}#banda .acorde{font:600 30px var(--serif);color:#ffcf7a;margin:6px 0 2px}#banda .compas{font-size:12px;letter-spacing:.12em;color:#d8c8a8}
#banda .barra{display:flex;gap:3px;margin:8px 0 10px}#banda .barra i{flex:1;height:6px;border-radius:3px;background:rgba(255,220,160,.15)}#banda .barra i.on{background:#ffb050}
#banda label{display:grid;grid-template-columns:110px 1fr auto;align-items:center;gap:8px;margin:7px 0}#banda select,#banda input[type=range]{width:100%}
#banda select{background:rgba(255,240,220,.08);color:#f6ecd8;border:1px solid rgba(255,210,150,.3);border-radius:8px;padding:5px}
#banda .mutes{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#banda .mutes button,#banda .on{font:500 12px var(--sans);padding:6px 11px;border-radius:99px;border:1px solid rgba(255,200,140,.45);background:rgba(255,190,110,.14);color:#fff3dc}
#banda .mutes button[aria-pressed=false]{opacity:.4;text-decoration:line-through}#banda .on[aria-pressed=true]{background:#ffb050;color:#2a1608}
#banda .pads{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin:10px 0}#banda .pads button{height:42px;border-radius:9px;border:1px solid rgba(255,210,150,.35);background:rgba(255,230,190,.08);color:#fff3dc;font:600 12px var(--sans);touch-action:none}
#banda .pads button.b{background:rgba(120,170,255,.16)}#banda .pads button:active,#banda .pads button.toca{background:#ffb050;color:#2a1608}
#banda .nota{font-size:12px;color:#d8c8a8;margin-top:4px}#banda .x{position:absolute;top:10px;right:10px;width:34px;height:34px}
#instPill{position:fixed;left:50%;top:calc(14px + var(--st));transform:translateX(-50%);z-index:30;padding:6px 14px;border-radius:99px;background:rgba(30,18,10,.8);border:1px solid rgba(255,200,140,.4);color:#ffe8c4;font:500 12px var(--sans);letter-spacing:.06em;opacity:0;transition:opacity .6s;pointer-events:none}
#instPill.on{opacity:1}
#bajoAgua{position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;transition:opacity .4s;background:radial-gradient(ellipse at 50% 30%,rgba(60,140,150,.35),rgba(4,40,50,.8))}`;
document.head.appendChild(css7);
{ const p = document.createElement('div'); p.id = 'instPill'; document.body.appendChild(p); const a = document.createElement('div'); a.id = 'bajoAgua'; document.body.appendChild(a); }
const opt = (v, t, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${esc(t)}</option>`;
function pintarBanda() { const T = TX[LANG], N = NOMBRES_NOTA[LANG];
  banda.innerHTML = `<button class="ib x" id="bnX"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h3>${esc(T.bandaT)}</h3>
  <button class="on" id="bnOn" aria-pressed="${!!(BL.canal || BL.on)}">${esc(BL.canal || BL.on ? T.bandaSuena : T.bandaCalla)}</button>
  <div class="acorde" id="bnAc">—</div><div class="compas" id="bnCo"></div><div class="barra" id="bnBa"></div>
  <label>${esc(T.bTono)}<select id="bnTono">${N.map((n, i) => opt(i, n, i === BL.tonica)).join('')}</select></label>
  <label>${esc(T.bForma)}<select id="bnForma">${Object.entries(T.formas).map(([k, v]) => opt(k, v, k === BL.forma)).join('')}</select></label>
  <label>${esc(T.bFeel)}<select id="bnFeel">${Object.entries(T.feels).map(([k, v]) => opt(k, v, k === BL.feel)).join('')}</select></label>
  <label>${esc(T.bTempo)}<input type="range" id="bnTempo" min="50" max="150" value="${BL.tempo}"><span id="bnTv">${BL.tempo}</span></label>
  <label>${esc(T.bLa)}<input type="range" id="bnLa" min="415" max="466" value="${BL.la}"><span id="bnLv">${BL.la} Hz</span></label>
  <label>${esc(T.bEscala)}<select id="bnEsc">${Object.entries(T.escalas).map(([k, v]) => opt(k, v, k === BL.escala)).join('')}</select></label>
  <label>${esc(T.bYo)}<select id="bnYo">${Object.entries(T.instrumentos).map(([k, v]) => opt(k, v, k === BL.yo)).join('')}</select></label>
  <div class="compas">${esc(T.bSuenan)}</div><div class="mutes">${['armonica', 'piano', 'guitarra', 'bajo', 'bateria'].map((k) => `<button data-m="${k}" aria-pressed="${!BL.mute[k]}">${esc(T.instrumentos[k] || T.bBateria)}</button>`).join('')}</div>
  <div class="pads" id="bnPads"></div><div class="nota">${esc(T.bAyuda)}</div>`;
  const cambia = () => { BL.usuario = true; BL.key = raiz(); guardaBanda(); pads(); };
  $('bnX').onclick = () => banda.classList.remove('open'); $('bnOn').onclick = () => { canalBlues(); pintarBanda(); };
  $('bnTono').onchange = (e) => { BL.tonica = +e.target.value; cambia(); }; $('bnForma').onchange = (e) => { BL.forma = e.target.value; BL.bar = 0; cambia(); };
  $('bnFeel').onchange = (e) => { BL.feel = e.target.value; if (BL.feel === 'lento' && BL.tempo > 80) { BL.tempo = 62; pintarBanda(); } cambia(); };
  $('bnTempo').oninput = (e) => { BL.tempo = +e.target.value; $('bnTv').textContent = BL.tempo; cambia(); }; $('bnLa').oninput = (e) => { BL.la = +e.target.value; $('bnLv').textContent = BL.la + ' Hz'; cambia(); };
  $('bnEsc').onchange = (e) => { BL.escala = e.target.value; cambia(); }; $('bnYo').onchange = (e) => { BL.yo = e.target.value; cambia(); };
  banda.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { const k = b.dataset.m; BL.mute[k] = !BL.mute[k]; b.setAttribute('aria-pressed', !BL.mute[k]); guardaBanda(); });
  pads(); }
function notaYo(i) { const E = ESCALAS[BL.escala] || ESCALAS.blues, oct = Math.floor(i / E.length), base = BL.yo === 'bajo' ? 36 : BL.yo === 'guitarra' ? 52 : 60; return base + BL.tonica + E[i % E.length] + 12 * oct; }
function pads() { const P = $('bnPads'); if (!P) return; const E = ESCALAS[BL.escala] || ESCALAS.blues, n = Math.min(14, E.length * 2 + 1), N = NOMBRES_NOTA[LANG];
  P.innerHTML = Array.from({ length: n }, (_, i) => { const m = notaYo(i), blue = BL.escala === 'blues' && E[i % E.length] === 6; return `<button data-i="${i}" class="${blue ? 'b' : ''}">${N[m % 12]}</button>`; }).join('');
  P.querySelectorAll('button').forEach((b) => b.onpointerdown = (e) => { e.preventDefault(); initAudio(); tocarYo(notaYo(+b.dataset.i), .85); b.classList.add('toca'); setTimeout(() => b.classList.remove('toca'), 160); }); }
function abrirBanda() { initAudio(); cargarInstrumentos(); pintarBanda(); banda.classList.add('open'); }
/* tu instrumento: armónica, piano, guitarra o bajo, con muestras reales */
function tocarYo(m, vel = .8) { if (!AC) return; const t = AC.currentTime + .005, g = salidaToca(), ins = BL.yo;
  const ok = ins === 'armonica' ? muestra('armonica', m, t, { g: .55 * vel, dur: .9, dest: g, vib: 12, att: .03, lp: 3600 })
    : ins === 'piano' ? muestra('piano', m, t, { g: .7 * vel, dur: 2.2, dest: g, lp: 6000 })
    : ins === 'guitarra' ? muestra('guitarra', m, t, { g: .7 * vel, dur: 1.6, dest: g, lp: 4200 })
    : muestra('bajo', m, t, { g: .8 * vel, dur: 1.2, dest: g, lp: 1800 });
  if (!ok) notaPiano(m, vel); const bn = $('bnAc'); if (bn && banda.classList.contains('open')) { const ul = banda.querySelector('.nota'); if (ul) ul.dataset.u = NOMBRES_NOTA[LANG][m % 12]; } }
setInterval(() => { if (!banda.classList.contains('open')) return; const F = FORMAS[BL.forma] || FORMAS['12'], N = NOMBRES_NOTA[LANG], ch = BL.acorde ?? 0, ro = (BL.tonica + ch) % 12, gr = { 0: 'I', 5: 'IV', 7: 'V', 8: 'bVI' }[ch] || 'I';
  const menor = BL.forma === 'menor' && (ch === 0 || ch === 5); $('bnAc').textContent = `${menor ? gr.toLowerCase() : gr}${menor ? 'm7' : '7'} · ${N[ro]}${menor ? 'm7' : '7'}`;
  $('bnCo').textContent = BL.on ? tt('bCompas', (BL.compasN ?? 0) + 1, F.length, BL.tempo) : tt('bQuieta');
  const ba = $('bnBa'); if (ba.children.length !== F.length) ba.innerHTML = F.map(() => '<i></i>').join(''); [...ba.children].forEach((e, i) => e.classList.toggle('on', i === BL.compasN)); }, 120);

/* ====== Jack: al llegar a la junta el lobo sigma suelta su forma ====== */
const JACK = { H: null, on: false, tocando: false, inst: {} }; window._JACK = JACK;
function crearJack() { JACK.H = humano({ piel: '#d0a888', pelo: 'corto', pc: '#bdbab2', barba: '#c8c4bc', poncho: '#5a4430', franja: '#c9a46a', ropa: '#3a3a3a', pan: '#2a2622', alto: 1.04 });
  JACK.H.cuerpo.children[0].geometry.scale(1, 1, 1); const largo = new THREE.Mesh(grad(new THREE.ConeGeometry(.56, .95, 14, 1, true).translate(0, .98, 0), '#5a4430', '#4a3624', 0, 1, (k, x, y) => { if (Math.floor((y - .5) * 14) % 4 === 1) k.copy(C('#c9a46a')); }), matHumano);
  JACK.H.cuerpo.add(largo); ['guitarra', 'armonica'].forEach((k) => { const m = instrumento(k); m.visible = false; JACK.H.cuerpo.add(m); JACK.inst[k] = m; });
  JACK.H.root.visible = false; scene.add(JACK.H.root); }
function jackUpdate(dt) {
  if (!JACK.H) crearJack(); const L0 = LOBO, J = JUNTA, d = J.sitio ? Math.hypot(L0.pos.x - J.sitio.x, L0.pos.z - J.sitio.z) : 1e9;
  const quiere = J.activa && !J.amanecio && d < 13, sale = !J.activa || J.amanecio || d > 32;
  if (!LOBO.humano && quiere) { LOBO.humano = true; burst(L0.pos.x, L0.y, L0.pos.z, 0xbfe8a0); toast(tt('juntaJack'), 7000); }
  else if (LOBO.humano && sale) { LOBO.humano = false; JACK.tocando = false; burst(L0.pos.x, L0.y, L0.pos.z, 0xffd27a); }
  JACK.H.root.visible = !!LOBO.humano && !CAM.fp; if (LOBO.A) LOBO.A.root.visible = !LOBO.humano && !CAM.fp;
  if (!LOBO.humano) return;
  if (JACK.tocando) { const P = puntoJ(-.36, 10.2); L0.pos.x = damp(L0.pos.x, P.x, 3, dt); L0.pos.z = damp(L0.pos.z, P.z, 3, dt); L0.yaw = dampAng(L0.yaw, Math.atan2(J.sitio.x - P.x, J.sitio.z - P.z), 3, dt);
    if (K.w || K.a || K.s || K.d || STK.id !== null) { if (!TOCA.on) JACK.tocando = false; } }
  const H = JACK.H; H.root.position.set(L0.pos.x, L0.y, L0.pos.z); H.root.rotation.y = L0.yaw;
  for (const k in JACK.inst) JACK.inst[k].visible = JACK.tocando && BL.yo === k;
  animarHumano(H, dt, JACK.tocando ? (BL.yo === 'bajo' ? 'bajo' : BL.yo) : L0.v > .4 ? 'camina' : 'pie'); }
function tocarConBanda() { JACK.tocando = true; BL.cerca = true; TOCA.on = true; abrirBanda(); toast(tt('juntaToca'), 7000); }

/* ====== bajo el agua ====== */
function aguaUpdate() { const c = camera.position, abajo = c.y < -.08 && hGrid(W, c.x, c.z) < -.3 && S.phase === 'forest'; $('bajoAgua').style.opacity = abajo ? 1 : 0;
  if (abajo) { scene.fog.color.setRGB(.05, .2, .22); scene.fog.density = .06; }
  if (abajo !== AGUA.abajo) { AGUA.abajo = abajo; if (AC) AU.m.gain.setTargetAtTime((S.sound ? .9 : 0) * (abajo ? .45 : 1), AC.currentTime, .2); if (abajo) toast(tt('buceo'), 3500); } }
const AGUA = { abajo: false };

/* ====== andar en primera persona: el cuerpo se siente ====== */
const FPV = { fov: 62, paso: 0 };
function pisada(v) { if (!AC || !S.sound) return; const t = AC.currentTime, g = CAM.fp ? .03 : .012; ruido(t, .06, 180 + Math.random() * 60, 1.2, g * (v > 7 ? 1.4 : 1)); ruido(t + .01, .05, 2600 + Math.random() * 1500, 1.5, g * .35); }
setInterval(() => { if (!AC || S.phase !== 'forest' || !LOBO.A) return; if (LOBO.v > 9 && !LOBO.swim) ruido(AC.currentTime, .16, 900, .8, CAM.fp ? .018 : .006); }, 420);   // el jadeo al galopar
window.LOBOS.banda = abrirBanda; window.LOBOS.tocar = tocarConBanda; if (window.LOBOS.dbg) Object.assign(window.LOBOS.dbg, { JACK, INST });

/* ====== el cielo del bosque: las tres lunas del planeta (la llena del libro, la del misterio del humano y la conjetural) ====== */
const LUNAS = { g: null, l: [] };
function lunasCielo() {
  const G = new THREE.Group(); G.renderOrder = -5; scene.add(G); LUNAS.g = G;
  const holo = canvasTex((x, s) => { x.fillStyle = 'rgba(10,40,30,.5)'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(140,255,190,.95)'; x.lineWidth = 2;
    for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(0, i * s / 8); x.lineTo(s, i * s / 8); x.stroke(); } for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(i * s / 16, 0); x.lineTo(i * s / 16, s); x.stroke(); }
    x.fillStyle = 'rgba(190,255,215,.9)'; for (let i = 0; i < 8; i++) x.fillRect((i % 4) * s / 4 + 8, Math.floor(i / 4) * s / 2 + s / 6, s / 4 - 16, s / 7); }, 256);
  const blog = canvasTex((x, s) => { const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, '#2a8a8a'); g.addColorStop(1, '#0e4a52'); x.fillStyle = g; x.fillRect(0, 0, s, s);
    x.fillStyle = 'rgba(255,214,130,.85)'; for (let i = 0; i < 22; i++) { const y = 14 + i * (s - 28) / 22; x.fillRect(18 + (i % 3) * 9, y, s - 40 - (i * 37) % 60, 3); } }, 256);
  [{ map: holo, r: 24, d: 640, w: .021, inc: .5, ph: 1.2, add: true }, { map: blog, r: 19, d: 600, w: -.017, inc: -.35, ph: 3.9 }].forEach((o) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(o.r, 40, 28), new THREE.MeshBasicMaterial({ map: o.map, transparent: true, depthWrite: false, fog: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.frustumCulled = false; m.renderOrder = -5; G.add(m); LUNAS.l.push(Object.assign(o, { m })); });
  const bt = document.createElement('button'); bt.className = 'ib'; bt.id = 'bToca'; bt.style.display = 'none'; bt.dataset.l = 'tocarBanda';
  bt.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14 3l6 6-3 1-6 6a3 3 0 1 1-2-2l6-6z"/><circle cx="7" cy="17" r="1"/></svg>'; bt.onclick = () => tocarConBanda(); $('dockR').prepend(bt); }
function cieloUpdate(dt) { if (!LUNAS.g) lunasCielo(); LUNAS.g.position.copy(camera.position); const dia = 1 - ENV.night;
  for (const o of LUNAS.l) { const a = S.dayT * 6.2832 * 3 * o.w * 40 + o.ph + S.T * o.w * .2, el = .25 + Math.sin(a) * .55;
    o.m.position.set(Math.cos(a) * o.d * Math.cos(el), Math.sin(el) * o.d * .8 + o.d * .12, Math.sin(a + o.inc) * o.d * .6 - o.d * .25); o.m.rotation.y += dt * .05;
    o.m.material.opacity = (o.add ? .55 : .9) * (1 - dia * .45) * sst(-.05, .08, o.m.position.y / o.d); }
  const bt = $('bToca'); if (bt) bt.style.display = LOBO.humano ? '' : 'none'; }
