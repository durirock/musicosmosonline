/* ══════════════════════════════════════════════════════════════════════════
   6 · la cabaña por dentro (primera persona), el libro, la vista del lobo
       y el canal de blues para tocar encima
   ══════════════════════════════════════════════════════════════════════════ */

/* ====== el libro: se lee en la luna llena o junto al fuego, y recuerda la página ====== */
const LIBRO = { datos: null, pag: 0, cargando: null, epub: false };
try { LIBRO.pag = +(localStorage.getItem('lobos_pag') || 0); } catch (_) {}
const RUTA_LIBRO = 'libro/', PDF = RUTA_LIBRO + 'la-ultima-batalla-de-los-lobos.pdf', EPUB = RUTA_LIBRO + 'la-ultima-batalla-de-los-lobos.epub';
LIBRO.epub = true;
// el texto viaja en libro/libro.js (funciona también abriendo el archivo directo, sin servidor)
function cargarLibro() { if (LIBRO.datos) return Promise.resolve(LIBRO.datos); if (!LIBRO.cargando) LIBRO.cargando = new Promise((ok, mal) => { if (window.LIBRO_DATA) return ok(LIBRO.datos = window.LIBRO_DATA);
  const sc = document.createElement('script'); sc.src = RUTA_LIBRO + 'libro.js'; sc.onload = () => window.LIBRO_DATA ? ok(LIBRO.datos = window.LIBRO_DATA) : mal(); sc.onerror = () => { LIBRO.cargando = null; mal(); }; document.head.appendChild(sc); }); return LIBRO.cargando; }
const lector = document.createElement('div'); lector.id = 'lector';
lector.innerHTML = `<div class="hoja"><header><div><b>${esc(AUTOR.libro)}</b><small>${esc(AUTOR.nombre)} · ${AUTOR.anio}</small></div>
  <button class="ib" id="lX"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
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
body.sentado #casaUI{display:flex}#casaUI button{font:500 14px var(--sans);color:#fff3dc;padding:10px 18px;border-radius:99px;border:1px solid rgba(255,190,110,.55);background:rgba(40,22,10,.7)}
#mira{position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:rgba(255,240,210,.7);z-index:6;display:none;pointer-events:none}
body.casa:not(.sentado) #mira{display:block}
#bVista,#bBlues{font:600 12px var(--sans)}`;
document.head.appendChild(css6);
function abrirLibro() { cargarLibro().then(() => { pintarPagina(); lector.classList.add('open'); }).catch(() => toast(tt('libroError'), 4000)); }
function pintarPagina() { const D = LIBRO.datos, P = D.paginas, n = P.length; LIBRO.pag = clamp(LIBRO.pag, 0, n - 1); try { localStorage.setItem('lobos_pag', LIBRO.pag); } catch (_) {}
  const sel = $('lC'); if (!sel.options.length) { sel.innerHTML = `<option value="0">${esc(tt('inicioLibro'))}</option>` + D.capitulos.map(([t, p]) => `<option value="${p}">${esc(t)}</option>`).join(''); sel.onchange = () => { LIBRO.pag = +sel.value; pintarPagina(); }; }
  let cap = 0; D.capitulos.forEach(([t, p], i) => { if (p <= LIBRO.pag) cap = i + 1; }); sel.selectedIndex = cap;
  $('lT').innerHTML = (LIBRO.pag === 0 ? `<img class="portada" src="${RUTA_LIBRO}portada.jpg" alt="">` : '') + P[LIBRO.pag].map(([k, h]) => k === 'h' ? `<p class="t">${h}</p>` : `<p>${h}</p>`).join(''); $('lT').scrollTop = 0;
  $('lR').max = n; $('lR').value = LIBRO.pag + 1; $('lN').textContent = tt('pagina', LIBRO.pag + 1, n); $('lPdf').textContent = tt('bajarPdf'); $('lPdf').href = PDF; $('lEpub').textContent = LIBRO.epub ? tt('bajarEpub') : ''; $('lEpub').href = EPUB; }
$('lX').onclick = () => lector.classList.remove('open'); $('lP').onclick = () => { LIBRO.pag--; pintarPagina(); }; $('lS').onclick = () => { LIBRO.pag++; pintarPagina(); };
$('lR').oninput = (e) => { LIBRO.pag = +e.target.value - 1; pintarPagina(); };
addEventListener('keydown', (e) => { if (!lector.classList.contains('open')) return; if (e.key === 'ArrowRight') { LIBRO.pag++; pintarPagina(); } else if (e.key === 'ArrowLeft') { LIBRO.pag--; pintarPagina(); } else if (e.key === 'Escape') lector.classList.remove('open'); e.stopPropagation(); }, true);
// en la luna llena (el archivo del libro): leer y descargar
const archLib = document.createElement('div'); archLib.id = 'archLib'; document.body.appendChild(archLib);
setInterval(() => { const on = ARCH_ACTIVO === ARCH_LIBRO && ARCH_LIBRO.opened && !lector.classList.contains('open'); document.body.classList.toggle('libroOn', on);
  const clave = LANG + LIBRO.pag + LIBRO.epub; if (on && archLib.dataset.l !== clave) { archLib.dataset.l = clave; archLib.innerHTML = `<button id="aLeer">${esc(tt('leerLibro'))}${LIBRO.pag ? ' · ' + tt('pagina', LIBRO.pag + 1, '') : ''}</button><a href="${PDF}" download>${esc(tt('bajarPdf'))}</a>${LIBRO.epub ? `<a href="${EPUB}" download>${esc(tt('bajarEpub'))}</a>` : ''}`; $('aLeer').onclick = abrirLibro; } }, 400);

/* ====== la vista del lobo: tercera o primera persona ====== */
CAM.fp = false; $('bVista').onclick = () => vista(); $('bBlues').onclick = () => canalBlues();
function vista(fp) { CAM.fp = fp ?? !CAM.fp; const b = $('bVista'); if (b) b.setAttribute('aria-pressed', CAM.fp); toast(CAM.fp ? tt('vistaFP') : tt('vistaTP'), 2600); }
addEventListener('keydown', (e) => { if (S.phase === 'forest' && e.key.toLowerCase() === 'v' && !e.target.closest('input')) vista(); });
function camaraPrimera(dt) {   // los ojos del lobo
  const L0 = LOBO, f = .62 * LOBO.A.s, hy = Math.max(L0.y, -.5) + 1.02 + L0.howl * .25 - L0.sniff * .35 - (L0.drink || 0) * .45;
  const bob = Math.sin(LOBO.A.ph * 12.566) * .025 * clamp(L0.v / 4, 0, 1);
  tv.set(L0.pos.x + Math.sin(L0.yaw) * f, hy + bob, L0.pos.z + Math.cos(L0.yaw) * f); camera.position.lerp(tv, 1 - Math.exp(-dt * 20));
  const p = -CAM.pitch * .7 + .12 + L0.howl * .9; tv2.set(camera.position.x + Math.sin(CAM.yaw) * Math.cos(p) * 10, camera.position.y + Math.sin(p) * 10, camera.position.z + Math.cos(CAM.yaw) * Math.cos(p) * 10); camera.lookAt(tv2);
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
function pedirMidi() { if (TOCA.midi || !navigator.requestMIDIAccess) return; navigator.requestMIDIAccess().then((acc) => { TOCA.midi = true; const atar = () => acc.inputs.forEach((inp) => { inp.onmidimessage = (ev) => { const [st, n, v] = ev.data; if ((st & 0xf0) === 0x90 && v > 0) notaPiano(n, v / 127); }; });
  atar(); acc.onstatechange = atar; if (acc.inputs.size) toast(tt('midiOk'), 3500); }).catch(() => {}); }
const TECLAS = 'zxcvbnm,.-asdfghjklñ'.split('');
addEventListener('keydown', (e) => { if (e.repeat || S.phase !== 'forest') return; const k = e.key.toLowerCase();
  if (k === 't' && (BL.canal || BL.on)) { TOCA.on = !TOCA.on; toast(TOCA.on ? tt('tocaOn') : tt('tocaOff'), 4200); e.stopPropagation(); return; }
  if (!TOCA.on) return; const i = TECLAS.indexOf(k); if (i < 0) return; e.stopPropagation(); e.preventDefault(); initAudio();
  const esc8 = [0, 3, 5, 6, 7, 10]; notaPiano(BL.key + 12 + esc8[i % 6] + 12 * Math.floor(i / 6)); }, true);

/* ====== la cabaña por dentro: primera persona, el fuego, la silla, la pipa y el libro ====== */
const CASA = { scene: null, cam: null, yaw: Math.PI, pitch: 0, pos: new THREE.Vector3(0, 1.62, 1.6), sentado: false, sk: 0, objs: [], humo: null, brasa: 0, fumarT: 0, luz: null, llamas: [], crepT: 0 };
function construirCasa() {
  const Sc = new THREE.Scene(); Sc.background = new THREE.Color(0x0b0705); Sc.fog = new THREE.FogExp2(0x0b0705, .04); CASA.scene = Sc;
  CASA.cam = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, .05, 60); CASA.cam.rotation.order = 'YXZ'; Sc.add(CASA.cam);
  Sc.add(new THREE.HemisphereLight(0x8a7a68, 0x2a1e14, .9));
  const madera = texMadera(); madera.wrapS = madera.wrapT = THREE.RepeatWrapping; madera.repeat.set(3, 2);
  const tabl = canvasTex((x, s) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#6a4a30', '#5e4128', '#734f33', '#634530'][i % 4]; x.fillRect(0, i * s / 8, s, s / 8); x.fillStyle = 'rgba(20,10,5,.5)'; x.fillRect(0, i * s / 8, s, 2); } }, 256); tabl.wrapS = tabl.wrapT = THREE.RepeatWrapping; tabl.repeat.set(3, 3);
  const mW = new THREE.MeshLambertMaterial({ map: madera, color: 0xb8a690 }), mF = new THREE.MeshLambertMaterial({ map: tabl }), mPi = new THREE.MeshLambertMaterial({ color: 0x6d655c }), mOs = new THREE.MeshLambertMaterial({ color: 0x3a2618 }), mCu = new THREE.MeshLambertMaterial({ color: 0x5a2e1a });
  const box = (w, h, d, m, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; Sc.add(b); return b; };
  const W = 6, D = 5, H = 2.9;
  box(W, .1, D, mF, 0, -.05, 0); box(W, .1, D, mW, 0, H, 0);
  box(W, H, .12, mW, 0, H / 2, -D / 2); box(W, H, .12, mW, 0, H / 2, D / 2); box(.12, H, D, mW, -W / 2, H / 2, 0); box(.12, H, D, mW, W / 2, H / 2, 0);
  for (let i = -2; i <= 2; i++) box(.18, .2, D, mOs, i * 1.2, H - .12, 0);
  // la chimenea de piedra con su fuego
  box(1.9, 1.3, .3, mPi, 0, .65, -D / 2 + .15); box(1.1, .82, .04, new THREE.MeshBasicMaterial({ color: 0x120804 }), 0, .45, -D / 2 + .32); [-.75, .75].forEach((x) => box(.4, 1.3, .55, mPi, x, .65, -D / 2 + .3));
  box(1.1, .45, .55, mPi, 0, 1.08, -D / 2 + .3); box(1.2, 1.6, .5, mPi, 0, 2.1, -D / 2 + .25); box(2.1, .12, .75, mOs, 0, 1.36, -D / 2 + .38); box(2.0, .08, .7, mPi, 0, .04, -D / 2 + .9);
  const llama = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;${NOISE2}void main(){vec2 p=vUv;float n=vn2(vec2(p.x*4.,p.y*3.-uTime*3.))*.6+vn2(vec2(p.x*9.,p.y*6.-uTime*5.5))*.4;float w=(1.-p.y)*.44+.04;float f=smoothstep(w,w*.25,abs(p.x-.5)+(n-.5)*.2*p.y)*smoothstep(1.,.15,p.y+n*.28);gl_FragColor=vec4(mix(vec3(1.,.25,.03),vec3(1.,.85,.45),f*f)*f*1.6,1.);}` });
  for (let i = 0; i < 3; i++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(.8, .75), llama); pl.position.set(0, .46, -D / 2 + .62); pl.rotation.y = i * 1.05; Sc.add(pl); CASA.llamas.push(pl); }
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .7, 6), mOs); l.rotation.z = 1.4; l.rotation.y = i * 1.1; l.position.set(0, .16, -D / 2 + .62); Sc.add(l); }
  CASA.luz = new THREE.PointLight(0xff9248, 3, 14, 1.4); CASA.luz.position.set(0, .7, -D / 2 + 1); Sc.add(CASA.luz);
  // el sillón junto al fuego, la mesita con el libro y la pipa, la alfombra
  const sil = new THREE.Group(); sil.position.set(1.15, 0, -.9); sil.rotation.y = -.75; Sc.add(sil); const sb = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mCu); b.position.set(x, y, z); sil.add(b); };
  sb(.85, .42, .8, 0, .25, 0); sb(.85, .8, .16, 0, .75, .4); sb(.14, .55, .8, -.43, .45, 0); sb(.14, .55, .8, .43, .45, 0); CASA.silla = { x: 1.15, z: -.9 };
  box(.55, .05, .55, mOs, 2.0, .58, -.25); box(.06, .56, .06, mOs, 2.0, .29, -.25);
  const libro = box(.26, .06, .36, new THREE.MeshLambertMaterial({ color: 0x6a1e18 }), 1.98, .64, -.25, .3); CASA.libro = libro;
  const tasa = new THREE.Mesh(new THREE.CylinderGeometry(.05, .045, .1, 12), new THREE.MeshLambertMaterial({ color: 0xd8d0c0 })); tasa.position.set(2.12, .66, -.42); Sc.add(tasa);
  const alf = new THREE.Mesh(new THREE.CircleGeometry(1.2, 28).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x7a3a22 })); alf.position.set(.3, .01, -1.1); Sc.add(alf);
  // la estantería, las máscaras de Jack y una guitarra para el blues
  box(.35, 2, 1.6, mOs, -W / 2 + .2, 1, -1.2); for (let i = 0; i < 18; i++) box(.22, .26 + (i % 3) * .05, .07, new THREE.MeshLambertMaterial({ color: [0x7a2e2a, 0x2f4a3a, 0xc4a24a, 0x3d5a7a, 0x5a3a2a][i % 5] }), -W / 2 + .26, .55 + Math.floor(i / 6) * .55, -1.9 + (i % 6) * .25);
  [[-.9, 0x8a5a2a], [.9, 0x5a3a2a]].forEach(([x, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 10, 0, Math.PI).scale(1, 1.35, .5), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, 1.95, -D / 2 + .08); Sc.add(m); });
  const gui = new THREE.Group(); gui.position.set(W / 2 - .1, 1.3, .4); gui.rotation.set(0, -Math.PI / 2, .15); Sc.add(gui); const gm = new THREE.MeshLambertMaterial({ color: 0xa0662e }); const cu = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10).scale(1, 1.25, .25), gm); gui.add(cu); const ma = new THREE.Mesh(new THREE.BoxGeometry(.06, .6, .03), mOs); ma.position.y = .5; gui.add(ma);
  // la ventana: el bosque de afuera, según la hora
  CASA.ventana = new THREE.MeshBasicMaterial({ color: 0x223040 }); const v = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .8), CASA.ventana); v.position.set(-W / 2 + .07, 1.6, .8); v.rotation.y = Math.PI / 2; Sc.add(v);
  box(.08, .06, 1.2, mOs, -W / 2 + .08, 1.6, .8); box(.08, .9, .06, mOs, -W / 2 + .08, 1.6, .8);
  // la dedicatoria en un marco, junto a la puerta; la puerta
  const carta = canvasTex((x, s) => { x.fillStyle = '#efe4cc'; x.fillRect(0, 0, s, s); x.fillStyle = '#4a3418'; x.font = `italic ${s * .07}px Georgia,serif`; x.textAlign = 'center'; ['Para Jack,', 'con enorme cariño,', 'de su hermano', 'Damián'].forEach((t, i) => x.fillText(t, s / 2, s * (.28 + i * .15))); }, 256);
  const marco = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshLambertMaterial({ map: carta })); marco.position.set(W / 2 - .07, 1.6, 1.7); marco.rotation.y = -Math.PI / 2; Sc.add(marco); box(.05, .56, .56, mOs, W / 2 - .05, 1.6, 1.7);
  box(1.05, 2.05, .06, new THREE.MeshLambertMaterial({ color: 0x2a1c12 }), 0, 1.03, D / 2 - .05);
  CASA.puntos = [{ id: 'silla', x: 1.15, z: -.9, r: 1.3 }, { id: 'libro', x: 1.98, z: -.25, r: 1.1 }, { id: 'carta', x: 2.6, z: 1.7, r: 1.2 }, { id: 'puerta', x: 0, z: 2.2, r: 1.1 }, { id: 'guitarra', x: 2.6, z: .4, r: 1.1 }];
  // el humo de la pipa
  const n = 90, P = new Float32Array(n * 3), A = new Float32Array(n), V = new Float32Array(n * 3); A.fill(9); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 1));
  CASA.humo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMap: { value: HALO } },
    vertexShader: `attribute float aA;varying float vA;void main(){vA=clamp(1.-aA/5.,0.,1.)*smoothstep(0.,.3,aA);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(140.,(20.+aA*40.)*(1./-mv.z)*6.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform sampler2D uMap;varying float vA;void main(){float a=texture2D(uMap,gl_PointCoord).a*vA*.28;gl_FragColor=vec4(vec3(.82,.8,.78),a);}` })); CASA.humo.frustumCulled = false; Sc.add(CASA.humo); CASA.hV = V; CASA.hi = 0;
  // la pipa, en la mano (pegada a la cámara)
  const pipa = new THREE.Group(); pipa.position.set(.22, -.24, -.5); pipa.rotation.set(.1, -.4, 0); CASA.cam.add(pipa);
  const mpi = new THREE.MeshLambertMaterial({ color: 0x4a2a16 }); const taza = new THREE.Mesh(new THREE.CylinderGeometry(.035, .028, .075, 14), mpi); taza.position.set(.0, .03, -.12); pipa.add(taza);
  const caño = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .2, 8), new THREE.MeshLambertMaterial({ color: 0x1a120c })); caño.rotation.x = Math.PI / 2 - .25; caño.position.set(0, 0, -.03); pipa.add(caño);
  const mano = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10).scale(1, .8, 1.4), new THREE.MeshLambertMaterial({ color: 0xc89878 })); mano.position.set(.03, -.015, -.1); pipa.add(mano);
  CASA.brasaM = new THREE.Mesh(new THREE.CircleGeometry(.028, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a10 })); CASA.brasaM.position.set(0, .068, -.12); pipa.add(CASA.brasaM);
  CASA.pipa = pipa; pipa.visible = false;
  const ui = document.createElement('div'); ui.id = 'casaUI'; ui.innerHTML = `<button id="cFuma"></button><button id="cLee"></button><button id="cPar"></button>`; document.body.appendChild(ui);
  const mira = document.createElement('div'); mira.id = 'mira'; document.body.appendChild(mira);
  $('cFuma').onclick = fumar; $('cLee').onclick = abrirLibro; $('cPar').onclick = () => sentarse(false);
}
function entrarCasa() { if (!CASA.scene) construirCasa(); S.phase = 'casa'; TQ.q.length = 0; CASA.pos.set(0, 1.62, 1.6); CASA.yaw = 0; CASA.pitch = -.05; CASA.sentado = false; document.body.classList.add('casa'); $('near').classList.remove('show'); CERCA = null;
  $('fade').style.opacity = 1; setTimeout(() => { $('fade').style.opacity = 0; }, 60); chime(true); toast(tt('casaEntra'), 6500); if (!S.found.has('cabana')) { S.found.add('cabana'); save(); badge(); } resize(); }
function salirCasa() { sentarse(false); S.phase = 'forest'; document.body.classList.remove('casa', 'sentado'); const c = lugar.cabana; LOBO.pos.set(c.x, 0, c.z - 5.5); LOBO.y = suelo(LOBO.pos.x, LOBO.pos.z); LOBO.yaw = Math.PI; CAM.yaw = Math.PI; chime(false); resize(); }
function sentarse(on) { CASA.sentado = on; document.body.classList.toggle('sentado', on); if (CASA.pipa) CASA.pipa.visible = on; if (on) { $('cFuma').textContent = tt('fumar'); $('cLee').textContent = tt('leerLibro'); $('cPar').textContent = tt('pararse'); toast(tt('casaSienta'), 6000); } }
function fumar() { if (CASA.fumarT > 0) return; CASA.fumarT = 3.4; if (AC) { const t = AC.currentTime; for (let i = 0; i < 10; i++) ruido(t + .2 + i * .09 + Math.random() * .05, .05, 2600 + Math.random() * 1500, 3, .03); } }
function humo(x, y, z, n, vy) { const P = CASA.humo.geometry.attributes.position, A = CASA.humo.geometry.attributes.aA; for (let k = 0; k < n; k++) { const i = CASA.hi; P.setXYZ(i, x + (Math.random() - .5) * .04, y, z + (Math.random() - .5) * .04); A.setX(i, 0); CASA.hV.set([(Math.random() - .5) * .08, vy * (.6 + Math.random() * .6), (Math.random() - .5) * .08], i * 3); CASA.hi = (i + 1) % P.count; } }
/* el mirar dentro de la cabaña usa los mismos gestos que afuera */
cv.addEventListener('pointermove', (e) => { if (S.phase !== 'casa' || e.pointerId !== LOOK.id) return; });
addEventListener('pointerdown', (e) => { if (S.phase !== 'casa' || e.target.closest('button,#lector,#card,a,.stick')) return; CASA.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => { const L2 = CASA.look; if (S.phase !== 'casa' || !L2 || e.pointerId !== L2.id) return; const dx = e.clientX - L2.x, dy = e.clientY - L2.y; L2.x = e.clientX; L2.y = e.clientY; const k = e.pointerType === 'touch' ? .006 : .004;
  CASA.yaw -= dx * k; CASA.pitch = clamp(CASA.pitch - dy * k, -1.1, 1.1); });
addEventListener('pointerup', () => { CASA.look = null; });
addEventListener('keydown', (e) => { if (S.phase !== 'casa') return; const k = e.key.toLowerCase(); if (lector.classList.contains('open')) return;
  if (k === 'e' || k === 'enter') usarCasa(); if (k === 'f' && CASA.sentado) fumar(); if (k === 'l') abrirLibro(); if ((k === ' ' || k === 'escape') && CASA.sentado) { sentarse(false); e.preventDefault(); } });
function usarCasa() { const p = CASA.cerca; if (CASA.sentado) { fumar(); return; } if (!p) return;
  if (p.id === 'silla') sentarse(true); else if (p.id === 'libro') abrirLibro(); else if (p.id === 'carta') abrirCabana(); else if (p.id === 'puerta') salirCasa(); else if (p.id === 'guitarra') canalBlues(true); }
function casaUpdate(dt) {
  const C2 = CASA, cam = C2.cam;
  if (!C2.sentado) { const inp = S.card || lector.classList.contains('open') ? { x: 0, z: 0 } : entrada(), sp = 2.2 * dt, sy = Math.sin(C2.yaw), cy = Math.cos(C2.yaw);
    C2.pos.x = clamp(C2.pos.x + (-sy * inp.z + cy * inp.x) * sp, -2.6, 2.6); C2.pos.z = clamp(C2.pos.z + (-cy * inp.z - sy * inp.x) * sp, -1.6, 2.15); C2.pos.y = 1.62 + Math.sin(S.T * 7) * .012 * Math.min(1, Math.hypot(inp.x, inp.z));
    if (Math.hypot(C2.pos.x - C2.silla.x, C2.pos.z - C2.silla.z) < .6) { const a = Math.atan2(C2.pos.x - C2.silla.x, C2.pos.z - C2.silla.z); C2.pos.x = C2.silla.x + Math.sin(a) * .6; C2.pos.z = C2.silla.z + Math.cos(a) * .6; }
    C2.sk = damp(C2.sk, 0, 4, dt); }
  else C2.sk = damp(C2.sk, 1, 2.5, dt);
  // sentado: la cámara baja al sillón y mira el fuego
  const sx = C2.silla.x - .1, sz = C2.silla.z + .1, sy = 1.15;
  cam.position.set(lerp(C2.pos.x, sx, C2.sk), lerp(C2.pos.y, sy, C2.sk), lerp(C2.pos.z, sz, C2.sk));
  if (C2.sentado && C2.sk > .5 && !C2.look) { C2.yaw = dampAng(C2.yaw, Math.atan2(0 - sx, -2.1 - sz) + Math.PI + Math.sin(S.T * .1) * .08, 1.2, dt); C2.pitch = damp(C2.pitch, -.2, 1.2, dt); }
  cam.rotation.set(C2.pitch, C2.yaw, 0);
  // el fuego vive
  C2.luz.intensity = 3 + Math.sin(S.T * 11) * .4 + Math.sin(S.T * 6.3) * .35 + Math.random() * .2; C2.llamas.forEach((l, i) => l.rotation.y = i * 1.05 + Math.sin(S.T * 1.5 + i) * .1);
  C2.crepT -= dt; if (AC && C2.crepT < 0) { C2.crepT = rand(.08, .9); ruido(AC.currentTime, .03 + Math.random() * .05, 1800 + Math.random() * 3000, 2, .02 + Math.random() * .04, rand(-.3, .3)); }
  if (AU.wind) { AU.wind.g.gain.setTargetAtTime(.03, AC.currentTime, 1); AU.water.g.gain.setTargetAtTime(0, AC.currentTime, 1); }
  C2.ventana.color.copy(UF.uZen.value).lerp(UF.uHor.value, .5).multiplyScalar(1.4);
  // la pipa: al fumar la brasa se enciende; luego sale el humo
  if (C2.fumarT > 0) { C2.fumarT -= dt; const t = 3.4 - C2.fumarT; C2.brasa = t < 1.4 ? Math.min(1, t / .5) : Math.max(0, 1 - (t - 1.4)); C2.pipa.position.z = -.5 + (t < 1.4 ? .12 : 0) * Math.min(1, t / .3) * (t < 1.4 ? 1 : Math.max(0, 1 - (t - 1.4) * 3));
    if (t > 1.6 && t < 2.6) { tv.set(0, -.08, -.35).applyQuaternion(cam.quaternion).add(cam.position); humo(tv.x, tv.y, tv.z, 3, .35); } }
  else C2.brasa = damp(C2.brasa, .25, 1, dt);
  C2.brasaM.material.color.setRGB(1, .25 + C2.brasa * .5, .05).multiplyScalar(.35 + C2.brasa * .9);
  if (C2.sentado && Math.random() < dt * 5) { tv.set(0, .1, -.12); C2.pipa.localToWorld(tv); humo(tv.x, tv.y, tv.z, 1, .12); }
  const P = C2.humo.geometry.attributes.position, A = C2.humo.geometry.attributes.aA; for (let i = 0; i < P.count; i++) { const a = A.getX(i); if (a > 6) continue; A.setX(i, a + dt); P.setXYZ(i, P.getX(i) + C2.hV[i * 3] * dt + Math.sin(S.T + i) * .002, P.getY(i) + C2.hV[i * 3 + 1] * dt, P.getZ(i) + C2.hV[i * 3 + 2] * dt); }
  P.needsUpdate = true; A.needsUpdate = true;
  // lo que está cerca (o lo que se mira)
  let best = null, bd = 9; if (!C2.sentado) for (const p of C2.puntos) { const d = Math.hypot(p.x - C2.pos.x, p.z - C2.pos.z); if (d < p.r && d < bd) { bd = d; best = p; } }
  if (best !== C2.cerca) { C2.cerca = best; const n = $('near'); if (best) { $('nearB').textContent = { silla: '◡', libro: '❧', carta: '✉', puerta: '⌂', guitarra: '♪' }[best.id]; $('nearT').textContent = tt('casa_' + best.id); n.classList.add('show'); } else n.classList.remove('show'); }
  if (ACT) { ACT = false; if (S.card) cerrarCard(); else usarCasa(); }
  avisos(dt);
}
window.LOBOS.entrarCasa = () => entrarCasa(); window.LOBOS.vista = vista; window.LOBOS.libro = abrirLibro; window.LOBOS.canal = canalBlues; if (window.LOBOS.dbg) Object.assign(window.LOBOS.dbg, { CASA, sentarse, fumar });
window._CASA = CASA;
