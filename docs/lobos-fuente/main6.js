/* ══════════════════════════════════════════════════════════════════════════
   6 · la cabaña por dentro (primera persona), el libro, la vista del lobo
       y el canal de blues para tocar encima
   ══════════════════════════════════════════════════════════════════════════ */

/* ====== el libro: se lee en la luna llena o junto al fuego, y recuerda la página ====== */
const RUTA_LIBRO = 'libro/', PDF = RUTA_LIBRO + 'la-ultima-batalla-de-los-lobos.pdf', EPUB = RUTA_LIBRO + 'la-ultima-batalla-de-los-lobos.epub';
/* dos libros de Giorgio: el de los lobos (2018) y uno mucho más antiguo, IDIL (2006) */
const LIBROS = {
  lobos: { js: 'libro.js', v: 'LIBRO_DATA', pdf: PDF, epub: EPUB, portada: 'portada.jpg', clave: 'lobos_pag', t: AUTOR.libro, sub: `${AUTOR.nombre} · ${AUTOR.anio}` },
  programas: { js: 'programas.js', v: 'PROGRAMAS_DATA', pdf: RUTA_LIBRO + 'programas-2020-giorgio-tamburini.pdf', epub: RUTA_LIBRO + 'programas-2020-giorgio-tamburini.epub', portada: null, clave: 'lobos_pag_prog', t: 'Los programas de 2020', sub: 'Giorgio M. Tamburini · YouTube' },
  idil: { js: 'idil.js', v: 'IDIL_DATA', pdf: RUTA_LIBRO + 'idil-giorgio-tamburini.pdf', epub: null, portada: 'idil-portada.jpg', clave: 'lobos_pag_idil', t: 'IDIL', sub: 'Giorgio M. Tamburini' } };
for (const b of Object.values(LIBROS)) { b.datos = null; b.cargando = null; try { b.pag = +(localStorage.getItem(b.clave) || 0); } catch (_) { b.pag = 0; } }
const LIBRO = { id: 'lobos', get B() { return LIBROS[this.id]; }, get datos() { return this.B.datos; }, get pag() { return this.B.pag; }, set pag(v) { this.B.pag = v; }, get epub() { return !!this.B.epub; } };
// el texto viaja en libro/*.js (funciona también abriendo el archivo directo, sin servidor)
function cargarLibro(id) { const B = LIBROS[id || LIBRO.id]; if (B.datos) return Promise.resolve(B.datos); if (!B.cargando) B.cargando = new Promise((ok, mal) => { if (window[B.v]) return ok(B.datos = window[B.v]);
  const sc = document.createElement('script'); sc.src = RUTA_LIBRO + B.js; sc.onload = () => window[B.v] ? ok(B.datos = window[B.v]) : mal(); sc.onerror = () => { B.cargando = null; mal(); }; document.head.appendChild(sc); }); return B.cargando; }
const lector = document.createElement('div'); lector.id = 'lector';
lector.innerHTML = `<div class="hoja"><header><div><b id="lTit">${esc(AUTOR.libro)}</b><small id="lSub">${esc(AUTOR.nombre)} · ${AUTOR.anio}</small></div>
  <div class="hd"><button id="lModo"></button><button class="ib" id="lX"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></header>
  <select id="lC"></select><article id="lT"></article>
  <footer><button class="ib" id="lP"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><input type="range" id="lR" min="1" max="126" value="1"><span id="lN"></span>
  <button class="ib" id="lS"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></footer>
  <div class="baja"><a id="lPdf" download></a><a id="lEpub" download></a></div></div>`;
document.body.appendChild(lector);
const css6 = document.createElement('style'); css6.textContent = `
#lector{position:fixed;inset:0;z-index:26;display:none;place-items:center;background:radial-gradient(ellipse at 50% 60%,rgba(40,20,8,.55),rgba(4,10,6,.85))}
#lector.open{display:grid;animation:aparece .5s ease-out}
#lector .hoja{position:relative;width:min(720px,94vw);height:min(86vh,980px);display:flex;flex-direction:column;border-radius:16px;background:linear-gradient(170deg,#f3ead6,#e9dcc0);color:#2a2014;box-shadow:0 30px 90px -20px #000,inset 0 0 60px rgba(120,80,30,.18)}
#lector header{display:flex;justify-content:space-between;align-items:center;padding:16px 18px 6px 26px;border-bottom:1px solid rgba(90,60,20,.18)}
#lector header b{font:600 18px var(--serif);display:block}#lector header small{font:12px var(--sans);letter-spacing:.12em;color:#7a5a30}
#lector .ib{background:rgba(60,40,15,.08);color:#4a3418;border-color:rgba(90,60,20,.3);box-shadow:none}
#lector .hd{display:flex;gap:10px;align-items:center}#lModo{font:500 13px var(--sans);color:#5a3a14;padding:6px 14px;border-radius:99px;border:1px solid rgba(110,70,20,.4);background:rgba(255,250,235,.5);cursor:pointer}
/* leer con el libro en el regazo: dos páginas abiertas, vistas desde arriba, a la luz del fuego */
#lector.regazo{background:radial-gradient(ellipse at 50% 120%,rgba(255,140,60,.28),rgba(20,10,4,.9) 60%)}
#lector.regazo .hoja{width:min(1200px,98vw);height:min(90vh,900px);background:transparent;box-shadow:none;transform:perspective(1600px) rotateX(16deg) translateY(2vh);transform-origin:50% 90%}
#lector.regazo header,#lector.regazo footer,#lector.regazo .baja,#lector.regazo #lC{background:rgba(243,234,214,.92);border-radius:12px}
#lector.regazo header{margin-bottom:8px}#lector.regazo #lT{display:grid;grid-template-columns:1fr 1fr;gap:0;padding:0;overflow:hidden;border-radius:6px;box-shadow:0 40px 80px -20px #000}
#lector.regazo #lT .pg{overflow:auto;padding:26px 30px 22px;font-size:17px;background:linear-gradient(90deg,#efe3c6,#f6eedb 70%,#e2d2ae);position:relative}
#lector.regazo #lT .pg.der{background:linear-gradient(270deg,#efe3c6,#f6eedb 70%,#e2d2ae)}
#lector.regazo #lT .pg.izq::after{content:"";position:absolute;top:0;right:0;bottom:0;width:38px;background:linear-gradient(90deg,transparent,rgba(80,50,20,.28))}
#lector.regazo #lT .pg.der::before{content:"";position:absolute;top:0;left:0;bottom:0;width:38px;background:linear-gradient(270deg,transparent,rgba(80,50,20,.28))}
#lector.regazo #lT .nro{display:block;text-align:center;font:12px var(--sans);color:#8a6a40;margin-top:10px;text-indent:0}
#lector.regazo.pasa #lT{animation:pasaHoja .45s ease-out}@keyframes pasaHoja{0%{opacity:.35;transform:rotateY(-8deg)}100%{opacity:1;transform:none}}
@media (max-width:700px){#lector.regazo #lT .pg{padding:14px 14px;font-size:14px}}
#lC{margin:8px 26px 0;font:14px var(--serif);background:rgba(255,250,235,.6);color:#4a3418;border:1px solid rgba(90,60,20,.3);border-radius:8px;padding:6px 8px}
#lT .portada{display:block;margin:6px auto 18px;max-width:min(320px,70%);border-radius:6px;box-shadow:0 10px 30px -10px rgba(40,20,0,.6)}
#lT{flex:1;overflow:auto;padding:18px 34px 10px;font:19px/1.62 var(--serif);text-align:justify;hyphens:auto;overscroll-behavior:contain}
#lT p{margin:0 0 .8em;text-indent:1.3em}#lT p.t{text-indent:0;font-weight:600;font-size:22px;text-align:left;margin-top:.4em}
#lector footer{display:flex;align-items:center;gap:12px;padding:10px 18px}#lR{flex:1;accent-color:#9a6a2a}#lN{font:13px var(--sans);color:#7a5a30;min-width:70px;text-align:center}
#lector .baja{display:flex;gap:10px;justify-content:center;padding:0 0 14px}#lector .baja a{font:500 13px var(--sans);color:#6a4a1e;text-decoration:none;padding:6px 14px;border-radius:99px;border:1px solid rgba(110,70,20,.35)}
#lector .baja a:empty{display:none}
#archLib{position:fixed;z-index:13;left:50%;bottom:calc(22px + var(--sb));transform:translateX(-50%);display:none;gap:10px}
body.libroOn #archLib{display:flex}#archLib button,#archLib a{font:500 14px var(--sans);letter-spacing:.06em;color:#fff6df;padding:10px 18px;border-radius:99px;border:1px solid rgba(227,172,78,.6);background:rgba(30,50,30,.72);text-decoration:none;cursor:pointer}
body.casa #lcol,body.casa #dockR,body.casa #rcol{display:none}
#casaUI{position:fixed;z-index:7;left:50%;bottom:calc(30px + var(--sb));transform:translateX(-50%);display:none;gap:10px}
body.sentado #casaUI{display:flex}#casaUI{flex-wrap:wrap;justify-content:center;width:min(94vw,700px)}#casaUI button{font:500 14px var(--sans);color:#fff3dc;padding:10px 18px;border-radius:99px;border:1px solid rgba(255,190,110,.55);background:rgba(40,22,10,.7)}
@media (max-width:620px){#casaUI{gap:6px}#casaUI button{font-size:12px;padding:8px 12px}}body.sentado .stick,body.sentado #stick{display:none!important}
#mira{position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:rgba(255,240,210,.7);z-index:6;display:none;pointer-events:none}
body.casa:not(.sentado) #mira{display:block}
#bVista,#bBlues{font:600 12px var(--sans)}`;
document.head.appendChild(css6);
function abrirLibro(id) { if (typeof id === 'string' && LIBROS[id]) LIBRO.id = id; else LIBRO.id = 'lobos'; cargarLibro().then(() => { pintarPagina(); lector.classList.add('open'); }).catch(() => toast(tt('libroError'), 4000)); }
function pintarPagina() { const B = LIBRO.B, D = B.datos, P = D.paginas, n = P.length; LIBRO.pag = clamp(LIBRO.pag, 0, n - 1); try { localStorage.setItem(B.clave, LIBRO.pag); } catch (_) {}
  $('lTit').textContent = B.t; $('lSub').textContent = B.sub; lector.dataset.libro = LIBRO.id;
  const sel = $('lC'); if (sel.dataset.libro !== LIBRO.id) { sel.dataset.libro = LIBRO.id; sel.innerHTML = `<option value="0">${esc(tt('inicioLibro'))}</option>` + D.capitulos.map(([t, p]) => `<option value="${p}">${esc(t)}</option>`).join(''); sel.onchange = () => { LIBRO.pag = +sel.value; pintarPagina(); }; }
  sel.style.display = D.capitulos.length ? '' : 'none';
  let cap = 0; D.capitulos.forEach(([t, p], i) => { if (p <= LIBRO.pag) cap = i + 1; }); sel.selectedIndex = cap;
  const pinta = (i) => i >= n ? '' : (i === 0 && B.portada ? `<img class="portada" src="${RUTA_LIBRO}${B.portada}" alt="">` : '') + P[i].map(([k, h]) => k === 'h' ? `<p class="t">${h}</p>` : `<p>${h}</p>`).join('');
  if (LECTURA.regazo) { if (LIBRO.pag % 2) LIBRO.pag--; $('lT').innerHTML = `<div class="pg izq">${pinta(LIBRO.pag)}<span class="nro">${LIBRO.pag + 1}</span></div><div class="pg der">${pinta(LIBRO.pag + 1)}<span class="nro">${LIBRO.pag + 2 <= n ? LIBRO.pag + 2 : ''}</span></div>`; lector.classList.remove('pasa'); void lector.offsetWidth; lector.classList.add('pasa'); }
  else { $('lT').innerHTML = pinta(LIBRO.pag); $('lT').scrollTop = 0; }
  lector.classList.toggle('regazo', LECTURA.regazo); $('lModo').textContent = LECTURA.regazo ? tt('lecturaUna') : tt('lecturaDos');
  $('lR').max = n; $('lR').value = LIBRO.pag + 1; $('lN').textContent = tt('pagina', LIBRO.pag + 1, n); $('lPdf').textContent = tt('bajarPdf'); $('lPdf').href = B.pdf; $('lEpub').textContent = B.epub ? tt('bajarEpub') : ''; $('lEpub').href = B.epub || '#'; }
const LECTURA = { regazo: false }; try { LECTURA.regazo = localStorage.getItem('lobos_regazo') === '1'; } catch (_) {}
const paso = () => LECTURA.regazo ? 2 : 1;
$('lModo').onclick = () => { LECTURA.regazo = !LECTURA.regazo; try { localStorage.setItem('lobos_regazo', LECTURA.regazo ? '1' : '0'); } catch (_) {} pintarPagina(); };
$('lX').onclick = () => lector.classList.remove('open'); $('lP').onclick = () => { LIBRO.pag -= paso(); pintarPagina(); }; $('lS').onclick = () => { LIBRO.pag += paso(); pintarPagina(); };
$('lR').oninput = (e) => { LIBRO.pag = +e.target.value - 1; pintarPagina(); };
addEventListener('keydown', (e) => { if (!lector.classList.contains('open')) return; if (e.key === 'ArrowRight') { LIBRO.pag += paso(); pintarPagina(); } else if (e.key === 'ArrowLeft') { LIBRO.pag -= paso(); pintarPagina(); } else if (e.key === 'Escape') lector.classList.remove('open'); e.stopPropagation(); }, true);
// en la luna llena (el archivo del libro): leer y descargar
const archLib = document.createElement('div'); archLib.id = 'archLib'; document.body.appendChild(archLib);
setInterval(() => { const on = ARCH_ACTIVO === ARCH_LIBRO && ARCH_LIBRO.opened && !lector.classList.contains('open'); document.body.classList.toggle('libroOn', on);
  const lp = LIBROS.lobos.pag, clave = LANG + lp; if (on && archLib.dataset.l !== clave) { archLib.dataset.l = clave; archLib.innerHTML = `<button id="aLeer">${esc(tt('leerLibro'))}${lp ? ' · ' + tt('pagina', lp + 1, '') : ''}</button><a href="${PDF}" download>${esc(tt('bajarPdf'))}</a><a href="${EPUB}" download>${esc(tt('bajarEpub'))}</a><button id="aIdil">${esc(tt('leerIdil'))}</button>`; $('aLeer').onclick = () => abrirLibro('lobos'); $('aIdil').onclick = () => abrirLibro('idil'); } }, 400);

/* ====== la vista del lobo: tercera o primera persona ====== */
CAM.fp = false; $('bVista').onclick = () => vista(); $('bBlues').onclick = () => abrirBanda();
function vista(fp) { CAM.fp = fp ?? !CAM.fp; const b = $('bVista'); if (b) b.setAttribute('aria-pressed', CAM.fp); toast(CAM.fp ? tt('vistaFP') : tt('vistaTP'), 2600); }
addEventListener('keydown', (e) => { if (S.phase === 'forest' && e.key.toLowerCase() === 'v' && !e.target.closest('input')) vista(); });
function camaraPrimera(dt) {   // los ojos del lobo
  const L0 = LOBO, A = LOBO.A;
  if (A.glb) { ojoLobo(A, tv); tv.x += Math.sin(L0.yaw) * .12; tv.z += Math.cos(L0.yaw) * .12; tv.y += .06; }
  else { const f = .62 * A.s, hy = Math.max(L0.y, -.5) + 1.02 + L0.howl * .25 - L0.sniff * .35 - (L0.drink || 0) * .45, bob = Math.sin(A.ph * 12.566) * .025 * clamp(L0.v / 4, 0, 1); tv.set(L0.pos.x + Math.sin(L0.yaw) * f, hy + bob, L0.pos.z + Math.cos(L0.yaw) * f); }
  camera.position.lerp(tv, 1 - Math.exp(-dt * 20));
  // un lobo no levanta la vista al cielo andando: la cabeza va al frente. Solo al aullar mira la luna
  const p = clamp(-CAM.pitch * .7 + .12, -.85, .3) + L0.howl * .95; tv2.set(camera.position.x + Math.sin(CAM.yaw) * Math.cos(p) * 10, camera.position.y + Math.sin(p) * 10, camera.position.z + Math.cos(CAM.yaw) * Math.cos(p) * 10); camera.lookAt(tv2);
  LOBO.A.root.visible = false; }

/* ====== canal de blues: después de la primera junta, la banda queda como pista para tocar encima ====== */
BL.canal = false; BL.oido = false; try { BL.oido = localStorage.getItem('lobos_blues') === '1'; } catch (_) {}
function canalBlues(on) { BL.canal = on ?? !BL.canal; pintarOpts(); if (BL.canal) { initAudio(); if (!BL.g || !BL.on) bluesEmpieza(); toast(tt('canalOn', NOTAS[BL.key % 12], BL.tempo), 7000); pedirMidi(); } else toast(tt('canalOff'), 3000); }
const NOTAS = ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
// tocar: teclado MIDI (como en Musicosmos) o el teclado del computador en modo tocar (T)
const TOCA = { on: false, g: null, midi: false };
function salidaToca() { if (!TOCA.g && AC) { TOCA.g = AC.createGain(); TOCA.g.gain.value = .9; TOCA.g.connect(AU.m); const r = AC.createGain(); r.gain.value = .3; TOCA.g.connect(r).connect(AU.rv); } return TOCA.g; }
function notaPiano(m, vel = .8) { if (!AC) return; const t = AC.currentTime + .005, g = salidaToca(); const o = AC.createOscillator(), o2 = AC.createOscillator(), o3 = AC.createOscillator(), gg = AC.createGain(), g2 = AC.createGain(), lp = AC.createBiquadFilter();
  o.type = 'triangle'; o2.type = 'sine'; o3.type = 'sine'; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2.001; o3.frequency.value = hz(m) * 3.003; g2.gain.value = .25; lp.type = 'lowpass'; lp.frequency.value = 1800 + vel * 3500;
  const dec = 2.4 - (m - 48) * .02; gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(.16 * vel, t + .005); gg.gain.exponentialRampToValueAtTime(.0005, t + Math.max(.6, dec));
  o.connect(lp); o2.connect(g2).connect(lp); o3.connect(g2); lp.connect(gg).connect(g); [o, o2, o3].forEach((x) => { x.start(t); x.stop(t + dec + .1); }); }
function pedirMidi() { if (TOCA.midi || !navigator.requestMIDIAccess) return; navigator.requestMIDIAccess().then((acc) => { TOCA.midi = true; const atar = () => acc.inputs.forEach((inp) => { inp.onmidimessage = (ev) => { const [st, n, v] = ev.data; if ((st & 0xf0) === 0x90 && v > 0) tocarYo(n, v / 127); }; });
  atar(); acc.onstatechange = atar; if (acc.inputs.size) toast(tt('midiOk'), 3500); }).catch(() => {}); }
const TECLAS = 'zxcvbnm,.-asdfghjklñ'.split('');
addEventListener('keydown', (e) => { if (e.repeat || S.phase !== 'forest') return; const k = e.key.toLowerCase();
  if (k === 't' && !e.target.closest('input,textarea,select')) { if (TOCA.on || BL.canal || BL.on) { TOCA.on = !TOCA.on; if (!TOCA.on && typeof JACK !== 'undefined') JACK.tocando = false; toast(TOCA.on ? tt('tocaOn') : tt('tocaOff'), 4200); } e.stopPropagation(); return; }   // la T siempre apaga el teclado, haya o no banda
  if (!TOCA.on) return; const i = TECLAS.indexOf(k); if (i < 0) return; e.stopPropagation(); e.preventDefault(); initAudio();
  tocarYo(notaYo(i)); }, true);


/* la transcripción de cada programa: se abre aparte, en el libro de los programas */
function abrirPrograma(i) { cargarLibro('programas').then((D) => { const c = D.capitulos[i]; if (c) LIBROS.programas.pag = c[1]; abrirLibro('programas'); }).catch(() => toast(tt('libroError'), 4000)); }
document.addEventListener('click', (e) => { const b = e.target.closest('.trx'); if (!b) return; e.preventDefault(); e.stopPropagation(); abrirPrograma(+b.dataset.v); }, true);
