/* ══════════════════════════════════════════════════════════════════════════
   5 · la luna que cambia y las juntas de Lobos
   En luna llena, Lobos de distintas jaurías se juntan alrededor de un fuego.
   Nadie manda: cada uno llega con sus colores y juntos forman un organismo
   consciente (lo contrario de la Bestia, que suma células sin alma).
   Al llegar sueltan la forma de la ciudad: blues, danza y el juego de los
   hombres hasta el amanecer. Damián está ahí.
   ══════════════════════════════════════════════════════════════════════════ */
const CICLO = 2.17;                                // días del bosque por ciclo lunar: luna nueva la primera noche, llena a los 10 minutos
const FASE = { f: .5, dias: 0, sync: false, lugar: '', lat: null, lon: null, real: null };
try { FASE.sync = localStorage.getItem('lobos_sync') === '1'; } catch (_) {}
const ilum = (f) => .5 - .5 * Math.cos(f * 6.2832);
function nombreFase(f) { const i = Math.round(((f % 1) + 1) % 1 * 8) % 8; return TX[LANG].fases[i]; }
/* el cielo real: la fase de la luna por la fecha, y la hora del sol por el lugar */
const edadLunar = (ms = Date.now()) => { const jd = ms / 864e5 + 2440587.5; return (((jd - 2451550.1) / 29.530588853) % 1 + 1) % 1; };
function diaReal(ms = Date.now()) {
  const d = new Date(ms), lon = FASE.lon ?? (-d.getTimezoneOffset() / 60) * 15, lat = FASE.lat ?? 0;
  const doy = Math.floor((ms - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5), decl = -23.44 * Math.cos(6.2832 * (doy + 10) / 365) * Math.PI / 180;
  const cH = clamp(-Math.tan(lat * Math.PI / 180) * Math.tan(decl), -1, 1), largo = 2 * Math.acos(cH) * 180 / Math.PI / 15;   // horas de luz
  const mediodia = 12 - lon / 15, sale = mediodia - largo / 2, utc = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
  const desde = ((utc - sale) % 24 + 24) % 24; return desde < largo ? desde / largo * .5 : .5 + (desde - largo) / (24 - largo) * .5; }
async function sincronizar(on) {
  FASE.sync = on; try { localStorage.setItem('lobos_sync', on ? '1' : '0'); } catch (_) {} pintarOpts();
  if (!on) { FASE.dias = 0; FASE.base = FASE.f; toast(tt('syncOff'), 5200); return; }
  if (FASE.lat == null) { try { const c = new AbortController(), to = setTimeout(() => c.abort(), 3500); const r = await fetch('https://ipapi.co/json/', { signal: c.signal }); clearTimeout(to);
    const j = await r.json(); if (typeof j.latitude === 'number') { FASE.lat = j.latitude; FASE.lon = j.longitude; FASE.lugar = j.city || ''; } } catch (_) {} }
  const e = edadLunar(), dias = Math.abs(e - .5) < .035 ? 0 : Math.round((((.5 - e) % 1) + 1) % 1 * 29.53);
  toast(tt('syncOn', L({ es: nombreFase(e), en: nombreFase(e) }), FASE.lugar, dias), 8000); }
$('bSync').onclick = () => sincronizar(!FASE.sync);
/* el tiempo del bosque: lo llama ambiente() cada cuadro */
function relojLunar(dt) {
  if (FASE.sync) { S.dayT = diaReal(); FASE.f = edadLunar(); return; }
  FASE.dias += dt / DIA; FASE.f = (((FASE.base ?? 0) + (FASE.dias - .345) / CICLO) % 1 + 1) % 1; }

/* ====== las personas: Lobos que soltaron la forma de la ciudad ====== */
const FUEGO_U = { uFP: { value: new THREE.Vector3(0, -999, 0) }, uFI: { value: 0 } };
const matHumano = new THREE.MeshLambertMaterial({ vertexColors: true });
matHumano.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, FUEGO_U, { uRim: RIM });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uFP;varying vec3 vPv;varying vec3 vFv;').replace('#include <project_vertex>', '#include <project_vertex>\nvPv=mvPosition.xyz;vFv=(viewMatrix*vec4(uFP,1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFI;uniform vec3 uRim;varying vec3 vPv;varying vec3 vFv;').replace('#include <opaque_fragment>',
    `vec3 tf=vFv-vPv;float df=length(tf);float lf=max(dot(normalize(normal),tf/df),0.)*.85+.15;outgoingLight+=diffuseColor.rgb*vec3(1.,.5,.2)*lf*uFI/(1.+df*df*.05);
     outgoingLight+=uRim*pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.4)*.5;
     #include <opaque_fragment>`); };
matHumano.customProgramCacheKey = () => 'humano';
const solido = (g, c) => grad(g, c, c, 0, 1);
/* el poncho es tela: cae desde el cuello sobre los hombros y se mueve con el cuerpo (un resorte por persona) */
function matPoncho() { const u = { uSw: { value: new THREE.Vector2() }, uPT: { value: 0 }, uPh: { value: Math.random() * 6 } }, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { matHumano.onBeforeCompile(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uSw;uniform float uPT,uPh;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float wq=smoothstep(1.4,.55,position.y);float wq2=wq*wq;float an=atan(position.x,position.z);
        transformed.x+=uSw.x*wq2+sin(uPT*2.3+an*2.+position.y*7.+uPh)*.014*wq;transformed.z+=uSw.y*wq2+cos(uPT*1.9+an*3.+position.y*6.+uPh)*.012*wq;
        transformed.y+=length(uSw)*wq2*.18;`); };
  m.customProgramCacheKey = () => 'poncho'; m.userData.u = u; return m; }
function geoPoncho(o) { const largo = !!o.largo, pts = [[.07, 1.5], [.13, 1.475], [.22, 1.44], [.3, 1.38], [.37, 1.29], [.42, 1.17], [.455, 1.03], [.475, .9]];
  if (largo) pts.push([.49, .76], [.5, .6], [.505, .46]);
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 20).scale(1, 1, .7);
  return grad(g, o.poncho, o.poncho2 || o.poncho, 0, 1, (k, x, y) => { const b = largo ? .46 : .9, fr = C(o.franja || '#d8b46a');
    if (y < b + .03) k.multiplyScalar(.8);                                   // el borde, más oscuro
    else if ((y > b + .07 && y < b + .1) || (y > b + .14 && y < b + .155)) k.copy(fr);   // dos guardas cerca del borde
    else if (y > 1.43 && y < 1.455) k.copy(fr).multiplyScalar(.85);          // el cuello
    else if (Math.abs(x) < .025 && y > 1.1) k.copy(fr).multiplyScalar(.7); }); }
function humano(o) {
  const root = new THREE.Group(), cuerpo = new THREE.Group(); root.add(cuerpo); const P = [], piel = o.piel;
  const piernas = new THREE.Group(); piernas.position.y = .86; root.add(piernas); const pg = [];
  [-1, 1].forEach((s) => { pg.push(solido(new THREE.CylinderGeometry(.075, .06, .84, 14).translate(s * .09, -.42, 0), o.pan || '#2b2b30')); pg.push(solido(elip(.07, .05, .13, s * .09, -.86, .04, 16), o.zap || '#2a2018')); });
  piernas.add(new THREE.Mesh(unir(pg), matHumano));
  P.push(grad(new THREE.CylinderGeometry(o.f ? .145 : .175, o.f ? .165 : .17, .56, 18).translate(0, 1.14, 0), o.ropa, o.ropa2 || o.ropa, 0, 1));
  if (o.vest) P.push(grad(new THREE.CylinderGeometry(.165, .36, .8, 18, 1, true).translate(0, .62, 0), o.vest, o.vest2 || o.vest, 0, 1, (k, x, y) => { if (o.vest2 && Math.floor(y * 18) % 5 === 0) k.copy(C(o.vest2)); }));
  if (o.chal) P.push(solido(new THREE.TorusGeometry(.19, .075, 6, 14).rotateX(Math.PI / 2).translate(0, 1.37, 0), o.chal), solido(new THREE.ConeGeometry(.2, .32, 8, 1, true).rotateX(Math.PI).translate(0, 1.18, -.12).scale(1, 1, .7), o.chal));
  P.push(solido(new THREE.CylinderGeometry(.05, .06, .1, 14).translate(0, 1.46, 0), piel), solido(elip(.105, .125, .11, 0, 1.6, 0, 20), piel));
  const pc = o.pc || '#2a2018', cap = elip(.115, .075, .117, 0, 1.665, -.012, 20);
  if (o.pelo === 'largo') P.push(solido(cap, pc), solido(elip(.125, .25, .1, 0, 1.49, -.06, 20), pc));
  else if (o.pelo === 'mono') P.push(solido(cap, pc), solido(elip(.065, .065, .065, 0, 1.7, -.1, 16), pc));
  else if (o.pelo === 'trenza') P.push(solido(cap, pc), solido(new THREE.CylinderGeometry(.03, .045, .42, 12).translate(0, 1.38, -.11), pc));
  else if (o.pelo !== 'no') P.push(solido(cap, pc));
  if (o.barba) P.push(solido(elip(.075, .065, .05, 0, 1.52, .075, 16), o.barba));
  if (o.som === 'chino') P.push(grad(unir([new THREE.ConeGeometry(.4, .19, 22, 1).translate(0, 1.795, 0), new THREE.CylinderGeometry(.1, .1, .03, 18).translate(0, 1.72, 0)]), '#c9a86a', '#7a5a34', 0, 1, (k, x, y) => { if (Math.floor(Math.hypot(x, 0) * 40) % 3 === 0) k.multiplyScalar(.85); }));   // sombrero de arrocero, de paja trenzada
  if (o.som === 'ala') P.push(grad(unir([new THREE.CylinderGeometry(.27, .27, .014, 28).translate(0, 1.71, 0), new THREE.CylinderGeometry(.115, .128, .13, 20).translate(0, 1.78, 0), new THREE.CylinderGeometry(.13, .13, .03, 20).translate(0, 1.728, 0)]).rotateX(-.1).translate(0, .017, .17), o.somC || '#3a2e22', '#2a2016', 0, 1, (k, x, y) => { if (y > 1.72 && y < 1.75) k.copy(C('#6a4a2a')); }));
  if (o.pipa) P.push(solido(new THREE.CylinderGeometry(.006, .007, .13, 8).rotateX(1.25).translate(.035, 1.515, .155), '#2a1a10'), solido(new THREE.CylinderGeometry(.021, .016, .05, 12).translate(.04, 1.52, .215), '#5a3018'));
  if (o.som === 'lana') P.push(solido(elip(.122, .095, .122, 0, 1.69, 0, 20), o.gorro || '#5a3a3a'));
  cuerpo.add(new THREE.Mesh(unir(P), matHumano)); const poncho = null;
  const brazos = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * (o.f ? .19 : .215), 1.37, 0); cuerpo.add(g);
    g.add(new THREE.Mesh(unir([solido(new THREE.CylinderGeometry(.055, .045, .6, 14).translate(0, -.3, 0), o.manga || o.ropa), solido(elip(.045, .055, .045, 0, -.63, 0, 14), piel)]), matHumano)); return g; });
  if (o.inst) { const I = instrumento(o.inst); if (I) cuerpo.add(I); }
  root.scale.setScalar(o.alto || 1); const H = { root, cuerpo, piernas, brazos, o, ph: Math.random() * 6, poncho }; if (o.poncho) crearManta(H);
  if (o.pipa) { H.brasa = new THREE.Mesh(new THREE.CircleGeometry(.017, 12).rotateX(-Math.PI / 2).translate(.04, 1.546, .215), new THREE.MeshBasicMaterial({ color: 0xff6a20 })); cuerpo.add(H.brasa); }
  return H;
}
function instrumento(t) {
  if (t === 'guitarra' || t === 'bajo') { const k = t === 'bajo' ? 1.15 : 1, g = unir([grad(elip(.17 * k, .2 * k, .055, 0, 0, 0, 12), '#c7863e', '#6a3a1a', 0, 1), solido(new THREE.BoxGeometry(.05, .62 * k, .03).translate(0, .38 * k, .02), '#3a2414'), solido(elip(.05, .05, .02, 0, 0, .05, 8), '#1a1410')]);
    const m = new THREE.Mesh(g, matHumano); m.position.set(-.02, 1.05, .2); m.rotation.z = 1.05; return m; }
  if (t === 'armonica') { const m = new THREE.Mesh(solido(new THREE.BoxGeometry(.11, .03, .03), '#c8ccd0'), matHumano); m.position.set(0, 1.53, .13); return m; }
  return null; }
function animarHumano(H, dt, modo) {
  const T = S.T, ph = H.ph, k = 1 - Math.exp(-dt * 6), B = H.brazos, c = H.cuerpo, pi = H.piernas;
  let y = 0, rx = 0, ry = 0, ax = [0, 0], az = [-.08, .08], sit = 0;
  const swing = (BL.tempo || 86) / 60 * 3.1416;   // medio ciclo por pulso: el cuerpo va con la música
  switch (modo) {
    case 'baila': y = Math.abs(Math.sin(T * swing + ph)) * .09; ry = Math.sin(T * swing * .5 + ph) * .45; ax = [-.5 + Math.sin(T * swing + ph) * .3, -.5 - Math.sin(T * swing + ph) * .3]; az = [-1.3 - Math.sin(T * swing * .5 + ph) * .6, 1.3 + Math.sin(T * swing * .5 + ph + 1) * .6]; break;
    case 'juego': { const f = Math.sin(T * 1.3 + (JUNTA.n || 0)) * (H.lado ? -1 : 1); y = -.04 + Math.abs(f) * .02; rx = .5 + f * .16; ry = Math.sin(T * 2.1 + ph) * .12; ax = [-1.45 + Math.sin(T * 4 + ph) * .12, -1.35 - Math.sin(T * 3.3 + ph) * .12]; az = [-.18, .18]; break; }   // forcejean: brazos en los hombros del otro, empujan y ceden
    case 'guitarra': y = Math.abs(Math.sin(T * swing)) * .035; ax = [-1.1 + Math.sin(T * swing * .5) * .08, -.7 + Math.abs(Math.sin(T * swing * 2)) * .45]; az = [-.75, -.35]; rx = .08 + Math.sin(T * swing) * .07; ry = Math.sin(T * swing * .25 + ph) * .25; break;
    case 'bajo': y = Math.abs(Math.sin(T * swing)) * .03; ax = [-1.15 + Math.sin(T * swing * .5) * .1, -.8 + Math.abs(Math.sin(T * swing)) * .3]; az = [-.7, -.3]; rx = .05 + Math.sin(T * swing * .5) * .08; ry = Math.sin(T * swing * .25) * .2; break;
    case 'armonica': y = Math.abs(Math.sin(T * swing)) * .04; ax = [-2.45 + Math.sin(T * swing * .5) * .15, -2.45 + Math.sin(T * swing * .5) * .15]; az = [-.42 + Math.sin(T * 3) * .08, .42 - Math.sin(T * 3) * .08]; rx = -.12 + Math.sin(T * swing * .5) * .16; ry = Math.sin(T * .9 + ph) * .45; break;
    case 'cajon': sit = 1; ax = [-.5 + Math.abs(Math.sin(T * swing)) * .6, -.5 + Math.abs(Math.cos(T * swing)) * .6]; az = [-.3, .3]; rx = .25 + Math.abs(Math.sin(T * swing)) * .1; ry = Math.sin(T * swing * .25) * .15; break;
    case 'piano': sit = 1; ax = [-1.25 + Math.sin(T * 9 + ph) * .06, -1.25 + Math.sin(T * 7.3) * .06]; az = [-.12 + Math.sin(T * 1.3) * .1, .12 + Math.sin(T * 1.1) * .1]; rx = .12 + Math.sin(T * swing * .5) * .05; ry = Math.sin(T * .6) * .12; break;
    case 'hongo': sit = 1; rx = .18; ax = [-.35, -.35]; az = [.22, -.22]; y = Math.sin(T * .7) * .006; break;
    case 'sentado': sit = 1; rx = .08 + Math.sin(T * swing * .5 + ph) * .06; ry = Math.sin(T * .4 + ph) * .25; ax = [-.4, -.4]; az = [-.1, .1];
      if (Math.sin(T * .37 + ph * 3) > .6) { ax = [-1.1, -1.1]; az = [-.25 + Math.abs(Math.sin(T * swing * 2)) * .2, .25 - Math.abs(Math.sin(T * swing * 2)) * .2]; } break;     // aplaude
    case 'camina': y = Math.abs(Math.sin(T * 6 + ph)) * .04; ax = [Math.sin(T * 6 + ph) * .45, -Math.sin(T * 6 + ph) * .45]; break;
  }
  c.rotation.x += (rx - c.rotation.x) * k; c.rotation.y += (ry - c.rotation.y) * k;
  // el torso se inclina desde la cadera, no desde los pies: así nunca se separa de las piernas
  H.ty = (H.ty ?? 0) + ((y - sit * .42) - (H.ty ?? 0)) * k; const hip = .86 + H.ty; c.position.y = H.ty + hip * (1 - Math.cos(c.rotation.x)); c.position.z = -hip * Math.sin(c.rotation.x);
  pi.position.y += ((.86 - sit * .42) - pi.position.y) * k; pi.rotation.x += ((modo === 'camina' ? Math.sin(T * 6 + ph) * .3 : -sit * 1.57) - pi.rotation.x) * k;
  B.forEach((b, i) => { b.rotation.x += (ax[i] - b.rotation.x) * k; b.rotation.z += (az[i] - b.rotation.z) * k; });
  if (H.manta) mantaUpdate(H, dt, sit);
  if (H.brasa) pipaUpdate(H, dt);
}
/* quiénes llegan: lobos y lobas de distintas jaurías, cada uno con sus colores */
const GENTE = [
  { rol: 'guitarra', f: 1, piel: '#c99a7a', pelo: 'largo', pc: '#1c1612', ropa: '#7a2e2a', manga: '#7a2e2a', vest: '#9b3b2e', vest2: '#d8a24a', inst: 'guitarra' },
  { rol: 'bajo', piel: '#b98a68', pelo: 'corto', barba: '#3a2a1e', som: 'lana', gorro: '#3d5a7a', ropa: '#2f4a3a', pan: '#2a2a33', inst: 'bajo', alto: 1.05 },
  { rol: 'cajon', piel: '#8a5e44', pelo: 'corto', pc: '#141010', ropa: '#c4a24a', pan: '#3b3430' },
  { rol: 'armonica', f: 1, piel: '#e0b898', pelo: 'trenza', pc: '#6a3a1e', ropa: '#e2d6c0', chal: '#5b8a9a', vest: '#3f5f7a', inst: 'armonica', alto: .96 },
  { rol: 'baila', f: 1, piel: '#d4a080', pelo: 'largo', pc: '#8a3a1e', ropa: '#e0b25a', vest: '#c9683a', vest2: '#7a2e1e', alto: .97 },
  { rol: 'baila', piel: '#a87a5a', pelo: 'corto', poncho: '#6b4a2e', franja: '#d8b46a', pan: '#2b2620' },
  { rol: 'baila', f: 1, piel: '#c08868', pelo: 'mono', pc: '#2a1a12', ropa: '#4a6a3a', chal: '#a33a5a', vest: '#4a6a3a', alto: .95 },
  { rol: 'baila', piel: '#e2c0a0', pelo: 'corto', pc: '#6a4a2a', barba: '#6a4a2a', ropa: '#3a6a8a', pan: '#2b2b2b', alto: 1.04 },
  { rol: 'baila', f: 1, piel: '#f0d0b4', pelo: 'largo', pc: '#c9a86a', ropa: '#6a3a7a', vest: '#6a3a7a', vest2: '#c9a0d8' },
  { rol: 'baila', f: 1, piel: '#9a6a4a', pelo: 'corto', pc: '#101010', ropa: '#2a8a7a', pan: '#1f2a33', alto: .98 },
  { rol: 'sentado', piel: '#b08060', pelo: 'corto', som: 'lana', gorro: '#8a2e2a', poncho: '#2c3e5c', franja: '#c94a3a' },
  { rol: 'sentado', f: 1, piel: '#e0b898', pelo: 'largo', pc: '#d0d0d0', ropa: '#5a2e2e', chal: '#c97a3a', vest: '#5a2e2e', alto: .93 },
  { rol: 'juego', piel: '#c49a78', pelo: 'corto', pc: '#3a2a1a', ropa: '#5a5a3a', pan: '#2e2a24' },
  { rol: 'juego', piel: '#a07050', pelo: 'corto', pc: '#141414', barba: '#141414', ropa: '#7a6a5a', pan: '#2a2a2a', alto: 1.03 },
  { rol: 'damian', piel: '#c8a080', pelo: 'corto', pc: '#2a2420', barba: '#2a2420', poncho: '#4a3a2c', franja: '#8a6a3a', som: 'chino', pipa: 1, pan: '#2a2620', alto: 1.06 },
];
const ABRIGOS = ['padre', 'blanco', 'canela', 'negro', 'madre', 'rojizo', 'plata', 'pardo'];

/* ====== el claro de la junta ====== */
const JUNTA = { lista: [], sitio: null, n: -1, activa: false, construida: false, G: null, p: 0, vista: false, cerca: false, humanos: false, llamadoT: 8, dam: null, fuego: 0, amanecio: false, acel: 1, oido: false, ultLun: -1 };
function sitiosJunta() { if (JUNTA.cands) return JUNTA.cands; const c = [];
  for (let z = -440; z <= 440; z += 16) for (let x = -440; x <= 440; x += 16) { const h = hGrid(W, x, z); if (h < 3 || h > 42) continue; if (pendiente(x, z) > .1 || hayAgua(x, z, 16)) continue;
    const di = Math.hypot(x - INICIO.x, z - INICIO.z), dc = Math.hypot(x - lugar.cabana.x, z - lugar.cabana.z); if (di < 60 || dc < 70) continue;
    if (F.stones.some((s) => Math.hypot(s.x - x, s.z - z) < 24)) continue; const dn = campo(W, W.dens, x, z); c.push({ x, z, h, sc: -dn * 40 - pendiente(x, z) * 80 - Math.abs(di - 200) * .05 }); }
  c.sort((a, b) => b.sc - a.sc); const out = []; for (const p of c) { if (out.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 110)) out.push(p); if (out.length >= 12) break; }
  JUNTA.cands = out.length ? out : [{ x: INICIO.x + 60, z: INICIO.z + 80, h: hGrid(W, INICIO.x + 60, INICIO.z + 80) }]; return JUNTA.cands; }
function despejar(cx, cz, r) {   // el claro: los árboles se apartan
  const m4 = new THREE.Matrix4(), cero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const im of F.chunks) { if (Math.abs(im.userData.cx - cx) > 260 || Math.abs(im.userData.cz - cz) > 260) continue; let toc = false;
    for (let k = 0; k < im.count; k++) { im.getMatrixAt(k, m4); const e = m4.elements; if (Math.hypot(e[12] - cx, e[14] - cz) < r) { im.setMatrixAt(k, cero); toc = true; } } if (toc) im.instanceMatrix.needsUpdate = true; }
  for (const [k, a] of F.coll) { const b = []; for (let i = 0; i < a.length; i += 3) if (Math.hypot(a[i] - cx, a[i + 1] - cz) >= r) b.push(a[i], a[i + 1], a[i + 2]); F.coll.set(k, b); } }
function construirJunta(s) {
  if (JUNTA.G) { scene.remove(JUNTA.G); }
  despejar(s.x, s.z, 17); const G = new THREE.Group(), y0 = hGrid(W, s.x, s.z); G.position.set(s.x, y0, s.z); scene.add(G); JUNTA.G = G; JUNTA.sitio = { x: s.x, z: s.z, y: y0 };
  const mL = new THREE.MeshLambertMaterial({ color: 0x4a3424 }), mP = new THREE.MeshLambertMaterial({ color: 0x5b5752 });
  const piso = new THREE.Mesh(new THREE.CircleGeometry(3.1, 24).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a2018 })); piso.position.y = .04; G.add(piso);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, r = new THREE.Mesh(new THREE.DodecahedronGeometry(.36, 0), mP); r.position.set(Math.cos(a) * 1.55, .16, Math.sin(a) * 1.55); r.scale.set(1, .7, 1); G.add(r); }
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 2, 6), mL); l.rotation.z = 1.2; l.rotation.y = i * 1.26; l.position.y = .45; G.add(l); }
  // la llama grande
  const llama = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uK: { value: 1 } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uK;varying vec2 vUv;${NOISE2}void main(){vec2 p=vUv;float n=vn2(vec2(p.x*4.,p.y*3.-uTime*3.2))*.6+vn2(vec2(p.x*9.,p.y*6.-uTime*5.6))*.4;
     float w=(1.-p.y)*.44+.04;float f=smoothstep(w,w*.25,abs(p.x-.5)+(n-.5)*.2*p.y)*smoothstep(1.,.15,p.y+n*.28);vec3 c=mix(vec3(1.,.22,.02),vec3(1.,.86,.42),f*f);gl_FragColor=vec4(c*f*1.7*uK,1.);}` });
  JUNTA.llamas = []; for (let i = 0; i < 4; i++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.6), llama); pl.position.y = 1.75; pl.rotation.y = i * .785; G.add(pl); JUNTA.llamas.push(pl); } JUNTA.matLlama = llama;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: 0xff9040, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.position.y = 2; halo.scale.setScalar(16); G.add(halo); JUNTA.halo = halo;
  if (Q.tier >= 1) { const pl = new THREE.PointLight(0xff9a4a, 0, 32, 1.5); pl.position.y = 2; G.add(pl); JUNTA.luz = pl; }
  colAdd(s.x, s.z, 1.9);
  // troncos para sentarse y el escenario de troncos
  const ang = Math.atan2(INICIO.x - s.x, INICIO.z - s.z) + Math.PI; JUNTA.ang = ang;   // el escenario mira hacia quien llega
  const pos = (a, r) => ({ x: Math.sin(ang + a) * r, z: Math.cos(ang + a) * r });
  [[1.3, 6.4], [2.0, 6.4], [-1.3, 6.4], [-2.0, 6.4], [3.1, 6.6], [-3.1, 6.6]].forEach(([a, r]) => { const p = pos(a, r), t = new THREE.Mesh(new THREE.CylinderGeometry(.24, .26, 2.2, 7), mL); t.rotation.z = Math.PI / 2; t.rotation.y = -(ang + a); t.position.set(p.x, .24, p.z); G.add(t); });
  const es = pos(0, 10.5); for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, 4.6, 7), mL); t.rotation.z = Math.PI / 2; t.rotation.y = -ang; t.position.set(es.x + Math.sin(ang) * (i - 2.5) * .34, .17, es.z + Math.cos(ang) * (i - 2.5) * .34); G.add(t); }
  // el piano de Damián, en un extremo del escenario
  const pp = pos(.32, 11.2), piano = new THREE.Group(); piano.position.set(pp.x, .34, pp.z); piano.rotation.y = ang + Math.PI + .32; G.add(piano);
  const mPi = new THREE.MeshLambertMaterial({ color: 0x24160e }); const caja = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, .55), mPi); caja.position.set(0, .58, -.12); piano.add(caja);
  const tecl = new THREE.Mesh(new THREE.BoxGeometry(1.3, .05, .22), new THREE.MeshLambertMaterial({ color: 0xece6d8 })); tecl.position.set(0, .74, .24); piano.add(tecl);
  const banca = new THREE.Mesh(new THREE.BoxGeometry(.7, .08, .3), mPi); banca.position.set(0, .42, .72); piano.add(banca);
  const cajon = new THREE.Mesh(new THREE.BoxGeometry(.34, .44, .34), new THREE.MeshLambertMaterial({ color: 0x9a6a3a })); const cp = pos(-.22, 11.3); cajon.position.set(cp.x, .56, cp.z); G.add(cajon);
  // chispas que suben del fuego
  const n = 70, A = new Float32Array(n); for (let i = 0; i < n; i++) A[i] = i / n; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); sg.setAttribute('aT', new THREE.BufferAttribute(A, 1));
  const chis = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uMap: { value: HALO }, uK: { value: 1 } },
    vertexShader: `attribute float aT;uniform float uTime;varying float vA;void main(){float t=fract(aT*7.13+uTime*.32);vec3 p=vec3(sin(aT*91.+t*5.)*(.4+t*1.6),.6+t*7.,cos(aT*57.+t*4.)*(.4+t*1.6));vA=(1.-t)*smoothstep(0.,.1,t);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=min(14.,(2.+3.*fract(aT*3.7))*(40./-mv.z));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform sampler2D uMap;uniform float uK;varying float vA;void main(){float a=texture2D(uMap,gl_PointCoord).a*vA*uK;gl_FragColor=vec4(vec3(1.,.62,.25)*a,a);}` }));
  chis.frustumCulled = false; G.add(chis); JUNTA.chispas = chis;
  // la gente (y su forma de lobo)
  JUNTA.lista.forEach((q) => { scene.remove(q.H.root); scene.remove(q.L.root); });
  let ib = 0, id = 0, is = 0, ij = 0;
  JUNTA.lista = GENTE.map((o, i) => { const H = humano(o), Lb = cuadrupedo('lobo', PELAJES[ABRIGOS[i % ABRIGOS.length]], { s: o.f ? .94 : 1.02 }); H.root.visible = Lb.root.visible = false; scene.add(H.root); scene.add(Lb.root);
    let a = 0, r = 0; if (o.rol === 'guitarra' || o.rol === 'bajo' || o.rol === 'cajon' || o.rol === 'armonica') { a = [-.1, .08, -.22, .2][ib++]; r = o.rol === 'cajon' ? 11.0 : 10.4; }
    else if (o.rol === 'baila') { a = id++ / 6 * 6.2832; r = 3.9; } else if (o.rol === 'sentado') { a = [1.65, -1.65][is++]; r = 6.0; } else if (o.rol === 'juego') { a = 2.55 + ij++ * .2; r = 8.6; } else { a = 3.45; r = 2.85; }
    const q = { o, H, L: Lb, a, r, st: 'lejos', pos: new THREE.Vector3(), yaw: 0, v: 0, y: 0, llega: rand(0, 26), dirVa: ang + a + rand(-.6, .6), viaje: 0 }; if (o.rol === 'damian') JUNTA.dam = q; return q; });
  JUNTA.construida = true;
}
const puntoJ = (a, r) => ({ x: JUNTA.sitio.x + Math.sin(JUNTA.ang + a) * r, z: JUNTA.sitio.z + Math.cos(JUNTA.ang + a) * r });
/* cada junta es distinta: la noche se parte en tramos y cada uno tiene su agenda.
   Damián siempre empieza como hongo junto al fuego y termina al piano; lo de entremedio cambia */
const ASIENTOS = [[1.3, 6.4], [2.0, 6.4], [-1.3, 6.4], [-2.0, 6.4], [3.1, 6.6], [-3.1, 6.6], [1.65, 6.0], [-1.65, 6.0], [2.6, 6.5], [-2.6, 6.5]];
const esBanda = (q) => /guitarra|bajo|cajon|armonica/.test(q.o.rol);
function planJunta() { const L = JUNTA.lista, R = Math.random, n = 3 + Math.floor(R() * 2), cortes = [0];
  for (let i = 1; i < n; i++) cortes.push(i / n + (R() - .5) * .12); cortes.push(1.01); JUNTA.cortes = cortes; JUNTA.giro = (R() < .5 ? -1 : 1) * (.07 + R() * .08);
  L.forEach((q) => { q.agenda = []; q.ra = 3.3 + R() * 1.4; q.aa = R() * 6.2832; q.H.ph = R() * 6.2832; q.dirVa = JUNTA.ang + R() * 6.2832; });
  const D = JUNTA.dam, extras = L.filter((q) => !esBanda(q) && q !== D && !q.fuera), banda = L.filter(esBanda);
  const resto = ['juego', 'baila', 'sentado'].sort(() => R() - .5); if (D) { D.agenda = [{ modo: 'hongo' }]; for (let i = 1; i < n; i++) D.agenda.push({ modo: resto[(i - 1) % 3] }); D.pianoP = .58 + R() * .2; }
  for (let t = 0; t < n; t++) { const libres = ASIENTOS.slice().sort(() => R() - .5), asiento = () => libres.pop() || [R() * 6.2832, 6.8];
    const descansa = R() < .55 ? banda[Math.floor(R() * banda.length)] : null;
    banda.forEach((q) => { q.agenda[t] = q === descansa ? (R() < .5 ? { modo: 'baila' } : { modo: 'sentado', seat: asiento() }) : { modo: q.o.rol }; });
    const damJuega = D && D.agenda[t].modo === 'juego'; if (D && D.agenda[t].modo === 'sentado') D.agenda[t].seat = asiento(); if (damJuega) D.agenda[t].lado = 0;
    const jug = extras.filter((q) => R() < (q.o.rol === 'juego' ? .55 : .3)).slice(0, damJuega ? 1 : 2);
    if (damJuega && !jug.length && extras.length) jug.push(extras[Math.floor(R() * extras.length)]);
    extras.forEach((q) => { const tend = q.o.rol === 'baila' ? .72 : q.o.rol === 'juego' ? .35 : .22;
      if (jug.includes(q) && (jug.length === 2 || damJuega)) q.agenda[t] = { modo: 'juego', lado: damJuega ? 1 : jug.indexOf(q) };
      else q.agenda[t] = R() < tend ? { modo: 'baila' } : { modo: 'sentado', seat: asiento() }; }); } }
function lugarDe(q, p) {
  const C = JUNTA.cortes || [0, 1.01]; let t = 0; while (t < C.length - 2 && p >= C[t + 1]) t++;
  let A = (q.agenda && q.agenda[t]) || { modo: esBanda(q) ? q.o.rol : 'sentado', seat: [q.a, 6.3] };
  if (q === JUNTA.dam && p >= (q.pianoP || .7)) A = { modo: 'piano' };
  const modo = A.modo; let P, yaw;
  if (modo === 'baila') { const a = q.aa + S.T * JUNTA.giro; P = puntoJ(a, q.ra); yaw = JUNTA.ang + a + Math.sign(JUNTA.giro) * Math.PI / 2; }
  else if (modo === 'sentado') { const st = A.seat || [q.a, 6.3]; P = puntoJ(st[0], st[1]); yaw = Math.atan2(JUNTA.sitio.x - P.x, JUNTA.sitio.z - P.z); }
  else if (modo === 'juego') { const c = puntoJ(2.7, 8.6), fi = S.T * .32 + Math.sin(S.T * .7 + (JUNTA.n || 0)) * .7, sg = A.lado ? 1 : -1, emp = Math.sin(S.T * 1.3 + (JUNTA.n || 0)) * .16;   // giran juntos, uno empuja y el otro cede
    q.H.lado = A.lado; const dx = Math.sin(fi), dz = Math.cos(fi), r0 = .46 + emp * sg * 0; P = { x: c.x + dx * (sg * r0 + emp), z: c.z + dz * (sg * r0 + emp) }; yaw = Math.atan2(-dx * sg, -dz * sg); }
  else if (modo === 'hongo') { P = puntoJ(3.45, 2.85); yaw = Math.atan2(JUNTA.sitio.x - P.x, JUNTA.sitio.z - P.z); }
  else if (modo === 'piano') { P = puntoJ(.32, 10.3); yaw = JUNTA.ang + .64; }
  else { P = puntoJ(q.a, q.r); yaw = Math.atan2(JUNTA.sitio.x - P.x, JUNTA.sitio.z - P.z); }
  return { x: P.x, z: P.z, yaw, modo }; }
function burst(x, y, z, col) { if (!GOTAS.p) return; GOTAS.pts.material.color.set(col); for (let k = 0; k < 18; k++) { const i = GOTAS.i, a = Math.random() * 6.2832; GOTAS.p.set([x + Math.cos(a) * .4, y + .4 + Math.random() * 1.2, z + Math.sin(a) * .4], i * 3); GOTAS.v.set([Math.cos(a) * 1.4, 1 + Math.random() * 2.4, Math.sin(a) * 1.4], i * 3); GOTAS.t[i] = 0; GOTAS.i = (i + 1) % GOTAS.n; } }

/* ====== cada cuadro ====== */
function juntaUpdate(dt) {
  // cada noche tiene su número; en luna llena la junta es grande, otras noches a veces hay una más chica que se oye a lo lejos
  const lun = Math.floor(FASE.sync ? Date.now() / 864e5 + (S.dayT > .5 ? 0 : -1) : FASE.dias + .4);
  const llena = Math.abs(FASE.f - .5) < (FASE.sync ? .035 : .1), noche = ENV.night > .3 || (ENV.dusk > .4 && UF.uSun.value.x < 0);
  const hoy = true, quiere = hoy && noche;   // todas las noches hay una fogata de blues; en luna llena, la gran junta
  if (quiere && !JUNTA.activa) { if (JUNTA.ultLun !== lun) { JUNTA.grande = llena; const cs = sitiosJunta(), P0 = LOBO.pos; const cerca = cs.slice().sort((a, b) => Math.abs(Math.hypot(a.x - P0.x, a.z - P0.z) - 150) - Math.abs(Math.hypot(b.x - P0.x, b.z - P0.z) - 150)); construirJunta(cerca[lun % Math.min(2, cerca.length)]); JUNTA.oido = true; JUNTA.llamadoT = 3; JUNTA.ultLun = lun; JUNTA.vista = false; JUNTA.amanecio = false; JUNTA.humanos = false; JUNTA.lista.forEach((q, i) => { q.st = 'lejos'; q.llega = rand(0, 26); q.fuera = !llena && ![0, 1, 2, 3, 4, 5, 7, 10, 14].includes(i); }); planJunta();
      if (llena) setTimeout(() => granAullido(), 1500); setTimeout(() => grabacionLejana(), 9000); }
    JUNTA.activa = true; JUNTA.t = 0; }
  if (!JUNTA.construida) return;
  const sit = JUNTA.sitio, d = Math.hypot(LOBO.pos.x - sit.x, LOBO.pos.z - sit.z);
  JUNTA.p = clamp((((S.dayT - .47) % 1) + 1) % 1 / .55, 0, 1);
  if (JUNTA.activa && (!quiere || JUNTA.p > .97) && !JUNTA.amanecio) { JUNTA.amanecio = true; JUNTA.lista.forEach((q) => { if (q.st === 'humano') { q.st = 'parte'; q.viaje = 0; q.cambia = rand(5, 11); q.dirVa = Math.atan2(q.pos.x - JUNTA.sitio.x, q.pos.z - JUNTA.sitio.z) + rand(-.4, .4); } else if (q.st !== 'lejos') q.st = 'va'; }); if (d < 90) toast(tt('juntaAmanecer'), 7000); BL.on = false; }
  if (JUNTA.amanecio && JUNTA.lista.every((q) => q.st === 'lejos' || q.fuera)) JUNTA.activa = false;
  // el fuego
  JUNTA.fuego = damp(JUNTA.fuego, JUNTA.activa && !JUNTA.amanecio ? 1 : JUNTA.activa ? .25 : 0, .6, dt); JUNTA.G.visible = d < 260 && JUNTA.fuego > .02;
  JUNTA.matLlama.uniforms.uK.value = JUNTA.fuego; JUNTA.halo.material.opacity = .55 * JUNTA.fuego * (.9 + Math.sin(S.T * 11) * .1); JUNTA.chispas.material.uniforms.uK.value = JUNTA.fuego;
  JUNTA.llamas.forEach((l, i) => l.rotation.y = i * .785 + Math.sin(S.T * 1.7 + i) * .08);
  if (JUNTA.luz) JUNTA.luz.intensity = (40 + Math.sin(S.T * 13) * 5) * JUNTA.fuego;
  FUEGO_U.uFP.value.set(sit.x, sit.y + 1.4, sit.z); FUEGO_U.uFI.value = 3.2 * JUNTA.fuego * (.9 + Math.sin(S.T * 12) * .06 + Math.sin(S.T * 7.7) * .04);
  // el llamado: un aullido con quiebre de blues que dice hacia dónde
  if (JUNTA.activa && !JUNTA.amanecio && d > 55) { JUNTA.llamadoT -= dt; if (JUNTA.llamadoT < 0) { JUNTA.llamadoT = rand(20, 34);
    aullido({ f0: rand(390, 440), forma: 'blues', dur: 4.8, vib: 4.8 }, { gain: clamp(.55 - d / 900, .16, .5), lp: clamp(4200 - d * 6, 900, 4200), wet: .85, pan: panDe(sit) }); JUNTA.oido = true;
    if (!JUNTA.avisoLlamado) { JUNTA.avisoLlamado = true; setTimeout(() => toast(tt('juntaLlamado'), 6500), 2500); } } }
  if (JUNTA.activa && d < 70 && !JUNTA.vista) { JUNTA.vista = true; toast(tt('juntaCerca'), 6500); coro(JUNTA.lista.slice(0, 4).map((q, i) => ({ voz: { f0: 300 + i * 70, forma: ['plano', 'sube', 'quiebre', 'blues'][i], dur: 3.4, vib: 5 }, pos: sit, cria: false, set howlT(v) {} })), .2); }
  if (d < 16 && JUNTA.activa && !S.found.has('junta')) { S.found.add('junta'); save(); campanas(); badge(); }
  // el tiempo corre más rápido si te echas junto al fuego
  JUNTA.acel = 1;   // la noche de la junta dura lo que dura: no se adelanta al sentarse
  // la gente
  const vis = d < 150; let llegando = false;
  for (const q of JUNTA.lista) {
    const meta = lugarDe(q, JUNTA.p), H = q.H, Lb = q.L;
    if (q.fuera) { q.H.root.visible = q.L.root.visible = false; continue; }
    if (q.st === 'lejos' && JUNTA.activa && !JUNTA.amanecio) { q.llega -= dt; if (q.llega < 0) { q.llegaT = 0; const a = q.dirVa, r = 48; q.pos.set(sit.x + Math.sin(a) * r, 0, sit.z + Math.cos(a) * r); q.y = suelo(q.pos.x, q.pos.z); q.st = 'llega'; } }
    if (q.st === 'llega') { llegando = true; const dx = meta.x - q.pos.x, dz = meta.z - q.pos.z, dd = Math.hypot(dx, dz); q.v = damp(q.v, dd > 1 ? 7 : 0, 3, dt); q.yaw = dampAng(q.yaw, Math.atan2(dx, dz), 5, dt);
      q.pos.x += Math.sin(q.yaw) * q.v * dt; q.pos.z += Math.cos(q.yaw) * q.v * dt; colPush(q.pos, .4); q.y = damp(q.y, suelo(q.pos.x, q.pos.z), 10, dt);
      q.llegaT += dt; if (q.v < 1.5 && dd > 2) { q.yaw += dt * 2.2; }   // si un árbol lo frena, lo rodea
      if (dd < 1.4 || q.llegaT > 16) { q.st = 'humano'; q.pos.set(meta.x, 0, meta.z); burst(q.pos.x, q.y, q.pos.z, 0xbfe8a0); if (d < 60 && !JUNTA.humanos) { JUNTA.humanos = true; setTimeout(() => toast(tt('juntaHumanos'), 7000), 1200); } } }
    else if (q.st === 'humano') { const dx = meta.x - q.pos.x, dz = meta.z - q.pos.z, dd = Math.hypot(dx, dz); const anda = dd > 1.1 && !(meta.modo === 'baila' && dd < 1.7);
      if (anda) { q.yaw = dampAng(q.yaw, Math.atan2(dx, dz), 5, dt); q.pos.x += Math.sin(q.yaw) * Math.min(2.2, dd * 2) * dt; q.pos.z += Math.cos(q.yaw) * Math.min(2.2, dd * 2) * dt; }
      else { q.pos.x = damp(q.pos.x, meta.x, 4, dt); q.pos.z = damp(q.pos.z, meta.z, 4, dt); q.yaw = dampAng(q.yaw, meta.yaw, 4, dt); }
      q.y = hGrid(W, q.pos.x, q.pos.z) + (meta.modo === 'piano' ? .34 : meta.modo === 'cajon' ? .36 : 0); q.modo = anda ? 'camina' : meta.modo;
      if (JUNTA.humanos === false && d < 60) { JUNTA.humanos = true; } }
    else if (q.st === 'parte') { q.viaje += dt; q.yaw = dampAng(q.yaw, q.dirVa, 2, dt); q.pos.x += Math.sin(q.yaw) * 1.3 * dt; q.pos.z += Math.cos(q.yaw) * 1.3 * dt; colPush(q.pos, .35); q.y = hGrid(W, q.pos.x, q.pos.z); q.modo = 'camina';
      if (q.viaje > q.cambia) { q.st = 'va'; q.viaje = 0; burst(q.pos.x, q.y, q.pos.z, 0xffd27a); } }
    else if (q.st === 'va') { if (!q.L.root.visible && q.H.root.visible) { burst(q.pos.x, q.y, q.pos.z, 0xffd27a); }
      q.viaje += dt; q.v = damp(q.v, 8.5, 2, dt); q.yaw = dampAng(q.yaw, q.dirVa, 3, dt); q.pos.x += Math.sin(q.yaw) * q.v * dt; q.pos.z += Math.cos(q.yaw) * q.v * dt; colPush(q.pos, .4); q.y = damp(q.y, suelo(q.pos.x, q.pos.z), 10, dt);
      if (q.viaje > 1.2 && q.viaje < 1.3 && Math.random() < .5) aullido({ f0: rand(320, 520), forma: ['plano', 'sube', 'quiebre'][Math.floor(rand(0, 3))], dur: 3, vib: 5 }, { gain: .2, lp: 2400, wet: .8, pan: panDe(q.pos) });
      if (q.viaje > 16) { q.st = 'lejos'; } }
    const esH = q.st === 'humano' || q.st === 'parte', esL = q.st === 'llega' || q.st === 'va';
    H.root.visible = vis && esH; Lb.root.visible = vis && esL;
    if (H.root.visible) { H.root.position.set(q.pos.x, q.y, q.pos.z); H.root.rotation.y = q.yaw; animarHumano(H, dt, q.modo || 'sentado'); }
    if (Lb.root.visible) { Lb.root.position.set(q.pos.x, q.y, q.pos.z); Lb.root.rotation.y = q.yaw; animar(Lb, dt, q.v, { pant: q.v > 6 ? 1 : 0 }); }
  }
  // la música: suena desde el claro, más fuerte y más clara al acercarse
  const tocan = JUNTA.activa && !JUNTA.amanecio && JUNTA.lista.filter((q) => q.st === 'humano' && esBanda(q) && q.modo === q.o.rol).length >= 2;
  if (tocan && !BL.on && AC) bluesEmpieza(); if (!tocan && !BL.canal) BL.on = false;
  BL.piano = JUNTA.dam && JUNTA.dam.st === 'humano' && JUNTA.dam.modo === 'piano';
  if (BL.g) { const kj = Math.pow(clamp(1 - d / 170, 0, 1), 1.5), lejos = JUNTA.activa && !JUNTA.amanecio ? .05 : 0; BL.cerca = kj > .25;
    if (kj > .3 && BL.on && !BL.oido) { BL.oido = true; try { localStorage.setItem('lobos_blues', '1'); } catch (_) {} pintarOpts(); setTimeout(() => toast(tt('canalDisp'), 7000), 20000); }
    const k = Math.max(kj, lejos, BL.canal ? .7 : 0) * (BL.on && (S.phase === 'forest' || S.phase === 'casa') ? 1 : 0); BL.g.gain.setTargetAtTime(k * .95, AC.currentTime, .5); BL.lp.frequency.setTargetAtTime(500 + 9000 * k * k, AC.currentTime, .5);
    if (AU.mus) AU.mus.gain.setTargetAtTime((S.music ? .2 : 0) * AU.duck * (1 - k * .85), AC.currentTime, .8); }
}
/* luna llena: todas las manadas aúllan a la vez, una gran invitación */
function granAullido() { if (S.phase !== 'forest') return; toast(tt('juntaLlena'), 7500); const J = JUNTA.sitio;
  F.fogatas.forEach((f, i) => setTimeout(() => { aullido({ f0: 300 + (i * 53) % 280, forma: ['plano', 'sube', 'quiebre', 'blues'][i % 4], dur: rand(3, 4.6), vib: 4.6 + (i % 3) * .5 }, { gain: .2, lp: 1300, wet: .95, pan: panDe(f) }); VECINOS.pulsos.push({ f, t: 0 }); f.k = 1; }, 600 + i * rand(500, 1100)));
  setTimeout(() => aullido({ f0: 410, forma: 'blues', dur: 5.2, vib: 4.8 }, { gain: .4, lp: 2600, wet: .85, pan: panDe(J) }), 6500); JUNTA.oido = true; }
function juntaCerca(P) { if (!JUNTA.construida || !JUNTA.activa || JUNTA.amanecio) return null; const D = JUNTA.dam;
  if (D && D.st === 'humano' && Math.hypot(D.pos.x - P.x, D.pos.z - P.z) < 3.4) return { tipo: 'damian' };
  if (Math.hypot(JUNTA.sitio.x - P.x, JUNTA.sitio.z - P.z) < 6.2) return { tipo: 'fuego' }; return null; }
function abrirJunta() { S.card = { junta: true }; pintarCard(); $('card').classList.add('open'); chime(true); }
function abrirDamian() { S.card = { damian: true }; pintarCard(); $('card').classList.add('open'); chime(true); }
function cardJunta(c) { const J = TX[LANG];
  if (c.damian) { const m = MANADA.find((x) => x.n === 'Damián'); return `<div class="k">${esc(L(m.s))}</div><h2>Damián</h2><blockquote>${esc(L(m.q))}</blockquote><p>${esc(L(m.d))}</p><h4>${esc(J.estaNoche)}</h4><p>${esc(J.damianExtra)}</p>`; }
  return `<div class="k">${esc(J.juntaCap)}</div><h2>${esc(J.juntaT)}</h2><blockquote>«${esc(J.juntaQ)}»</blockquote><h4>${esc(tt('mirar'))}</h4><p>${esc(J.juntaN)}</p>`; }

/* ====== blues: una banda de verdad (muestras reales) que sigue la forma, el tono y el pulso ======
   formas: 12 compases, 12 con cambio rápido, 8 compases y blues menor · feel: shuffle, lento (12/8) o recto
   bajo que camina con aproximación cromática, guitarra boogie (quinta-sexta-séptima), batería, piano con
   voicings de séptima y trecena (charleston) y armónica que pregunta y responde con la escala de blues */
const BL = { on: false, g: null, lp: null, beat: 0, bar: 0, tempo: 86, nextT: 0, tonica: 9, key: 45, sw: .66, nota: 3, piano: false, canal: false, oido: false,
  forma: '12', feel: 'shuffle', escala: 'blues', la: 440, yo: 'armonica', mute: { armonica: false, piano: false, guitarra: false, bajo: false, bateria: false }, usuario: false };
try { const g = JSON.parse(localStorage.getItem('lobos_banda') || 'null'); if (g) { Object.assign(BL, g, { on: false, canal: false }); BL.usuario = true; } } catch (_) {}
const guardaBanda = () => { try { localStorage.setItem('lobos_banda', JSON.stringify({ tonica: BL.tonica, forma: BL.forma, feel: BL.feel, tempo: BL.tempo, escala: BL.escala, la: BL.la, yo: BL.yo, mute: BL.mute })); } catch (_) {} };
const FORMAS = { '12': [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], '12r': [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], '8': [0, 0, 5, 5, 0, 7, 0, 7], menor: [0, 0, 0, 0, 5, 5, 0, 0, 8, 7, 0, 7] };
const ESCALAS = { blues: [0, 3, 5, 6, 7, 10], mayor: [0, 2, 3, 4, 7, 9], pentaMenor: [0, 3, 5, 7, 10], mixolidia: [0, 2, 4, 5, 7, 9, 10], dorica: [0, 2, 3, 5, 7, 9, 10] };
const ESC_BL = [0, 3, 5, 6, 7, 10, 12, 15, 17, 19];
const raiz = () => 40 + ((BL.tonica - 4 + 12) % 12);          // de Mi2 a Re#3: donde suena el bajo
/* muestras reales */
const INST = { base: 'instrumentos/', listo: {}, buf: {}, cargando: false, n: 0, total: 0,
  lista: { piano: ['C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5'], guitarra: ['E2', 'Fs2', 'A2', 'Cs2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'],
    bajo: ['E1', 'G1', 'As1', 'Cs2', 'E2', 'G2', 'As2', 'Cs3', 'E3', 'G3'], armonica: ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'A4', 'C5', 'D5'], bateria: ['kick', 'snare', 'hihat', 'tom1'] } };
const SEMI = { C: 0, Cs: 1, D: 2, Ds: 3, E: 4, F: 5, Fs: 6, G: 7, Gs: 8, A: 9, As: 10, B: 11 };
const midiDe = (n) => { const m = /^([A-G]s?)(\d)$/.exec(n); return m ? 12 * (+m[2] + 1) + SEMI[m[1]] : null; };
function cargarInstrumentos() { if (INST.cargando || !AC) return; INST.cargando = true; const pill = $('instPill'); const todo = [];
  for (const [ins, ns] of Object.entries(INST.lista)) { INST.buf[ins] = new Map(); for (const n of ns) todo.push([ins, n]); } INST.total = todo.length; INST.n = 0; pill.classList.add('on'); pill.textContent = tt('instCarga', 0, INST.total);
  let fallas = 0;
  Promise.all(todo.map(([ins, n]) => fetch(INST.base + ins + '/' + n + '.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((ab) => AC.decodeAudioData(ab)).then((b) => { INST.buf[ins].set(ins === 'bateria' ? n : midiDe(n), b); })
    .catch(() => { fallas++; }).finally(() => { INST.n++; pill.textContent = tt('instCarga', INST.n, INST.total); })))
    .then(() => { for (const k in INST.buf) INST.listo[k] = INST.buf[k].size > 0; pill.textContent = fallas >= INST.total ? tt('instLocal') : tt('instListos'); setTimeout(() => pill.classList.remove('on'), fallas >= INST.total ? 6000 : 2500); }); }
const detuneLa = () => 1200 * Math.log2(BL.la / 440);
function muestra(ins, m, t, { g = .5, dur = 1, pan = 0, lp = 6000, dest = BL.g, bend = 0, vib = 0, att = .004 } = {}) {
  const M = INST.buf[ins]; if (!M || !M.size) return false; let best = null, bd = 99; for (const k of M.keys()) { const d = Math.abs(k - m); if (d < bd) { bd = d; best = k; } }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), gg = AC.createGain(); s.buffer = M.get(best); s.playbackRate.value = Math.pow(2, (m - best) / 12); s.detune.value = detuneLa();
  if (bend) { s.detune.setValueAtTime(detuneLa() - bend * 100, t); s.detune.linearRampToValueAtTime(detuneLa(), t + .12 + Math.random() * .08); }
  if (vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 5.2; lg.gain.value = vib; l.connect(lg).connect(s.detune); l.start(t + .15); l.stop(t + dur + .3); }
  f.type = 'lowpass'; f.frequency.value = lp; gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + att); gg.gain.setValueAtTime(g, t + dur * .85); gg.gain.linearRampToValueAtTime(0, t + dur + .08);
  s.connect(f).connect(gg); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; gg.connect(p).connect(dest); } else gg.connect(dest); s.start(t); s.stop(t + dur + .15); return true; }
function golpeReal(n, t, g, pan = 0) { const b = INST.buf.bateria && INST.buf.bateria.get(n); if (!b) return false; const s = AC.createBufferSource(), gg = AC.createGain(); s.buffer = b; gg.gain.value = g; s.connect(gg);
  if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; gg.connect(p).connect(BL.g); } else gg.connect(BL.g); s.start(t); return true; }
function bluesEmpieza() { if (!AC) return; if (!BL.g) { BL.g = AC.createGain(); BL.g.gain.value = 0; BL.lp = AC.createBiquadFilter(); BL.lp.type = 'lowpass'; BL.lp.frequency.value = 800;
  BL.g.connect(BL.lp); BL.lp.connect(AU.m); const s = AC.createGain(); s.gain.value = .22; BL.lp.connect(s).connect(AU.rv);
  BL.ruido = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = BL.ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; setInterval(bluesTick, 80); }
  cargarInstrumentos(); BL.on = true; BL.nextT = AC.currentTime + .2; BL.beat = 0; BL.bar = 0;
  if (!BL.usuario) { BL.tempo = Math.round(rand(76, 96)); BL.tonica = [9, 7, 4, 2, 0][Math.floor(rand(0, 5))]; BL.forma = Math.random() < .25 ? '12r' : Math.random() < .12 ? 'menor' : '12'; BL.feel = Math.random() < .2 ? 'lento' : 'shuffle'; }
  BL.key = raiz(); }
/* respaldo sintetizado (si las muestras no llegan, por ejemplo abriendo el archivo sin servidor) */
const BLc = new Map();
function cuerda(m, dur, brillo = .5) { const k = m + '|' + dur + '|' + brillo; let b = BLc.get(k); if (b) return b; const sr = AC.sampleRate, n = Math.floor(sr * dur), N = Math.max(2, Math.round(sr / hz(m)));
  b = AC.createBuffer(1, n, sr); const d = b.getChannelData(0), r = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { lp = lp * (1 - brillo) + (Math.random() * 2 - 1) * brillo; r[i] = lp; }
  const dec = .996 + brillo * .003; let j = 0; for (let i = 0; i < n; i++) { const a = r[j], c = r[(j + 1) % N]; d[i] = a; r[j] = (a + c) * .5 * dec; j = (j + 1) % N; } BLc.set(k, b); return b; }
function toca(buf, t, g, pan = 0) { const s = AC.createBufferSource(), gg = AC.createGain(); s.buffer = buf; gg.gain.value = g; s.connect(gg); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; gg.connect(p).connect(BL.g); } else gg.connect(BL.g); s.start(t); }
function golpe(t, f, q, g, dec, tipo = 'bandpass') { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), gg = AC.createGain(); s.buffer = BL.ruido; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q;
  gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(.0005, t + dec); s.connect(fl).connect(gg).connect(BL.g); s.start(t, Math.random() * .5, dec + .05); }
function bombo(t, g = .5) { if (golpeReal('kick', t, g * 1.3)) return; const o = AC.createOscillator(), gg = AC.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + .12); gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(gg).connect(BL.g); o.start(t); o.stop(t + .3); }
function caja(t, g = .2) { if (golpeReal('snare', t, g * 1.7, .1)) return; golpe(t, 1900, .8, g, .16); golpe(t, 220, 2, g * .6, .1, 'lowpass'); }
function plato(t, g = .045) { if (golpeReal('hihat', t, g * 3.2, -.25)) return; golpe(t, 7500, .7, g, .05, 'highpass'); }
function tecla(m, t, g, dec = 1.5) { if (muestra('piano', m, t, { g: g * 2.2, dur: dec, pan: -.35, lp: 5000 })) return; const o = AC.createOscillator(), o2 = AC.createOscillator(), gg = AC.createGain(), g2 = AC.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2.002; g2.gain.value = .3;
  gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + .006); gg.gain.exponentialRampToValueAtTime(.0006, t + dec); o.connect(gg); o2.connect(g2).connect(gg); gg.connect(BL.g); o.start(t); o2.start(t); o.stop(t + dec + .05); o2.stop(t + dec + .05); }
function soplo(m, t, dur, g, bend = 0) { if (muestra('armonica', m, t, { g: g * 2.6, dur, pan: .35, lp: 3200, bend, vib: dur > .5 ? 14 : 0, att: .03 })) return;
  const o = AC.createOscillator(), bp = AC.createBiquadFilter(), gg = AC.createGain(); o.type = 'square'; const f = hz(m); o.frequency.setValueAtTime(f * (bend ? .944 : 1), t); o.frequency.linearRampToValueAtTime(f, t + .1);
  bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = .8; gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + .035); gg.gain.linearRampToValueAtTime(0, t + dur); o.connect(bp).connect(gg).connect(BL.g); o.start(t); o.stop(t + dur + .05); }
function guita(m, t, dur, g, pan = .3) { if (muestra('guitarra', m, t, { g: g * 2.4, dur, pan, lp: 3000 })) return; toca(cuerda(m, Math.max(.2, dur), .6), t, g, pan); }
function bajo(m, t, dur, g) { if (muestra('bajo', m, t, { g: g * 1.6, dur, pan: -.1, lp: 1400 })) return; toca(cuerda(m, .75, .32), t, g, -.1); }
function bluesTick() { if (!AC || !BL.on || (S.phase !== 'forest' && S.phase !== 'casa')) return; const spb = 60 / BL.tempo; while (BL.nextT < AC.currentTime + .35) { compas(BL.nextT, spb); BL.nextT += spb; BL.beat++; if (BL.beat % 4 === 0) BL.bar++; } }
function compas(t, spb) {
  const F = FORMAS[BL.forma] || FORMAS['12'], nb = F.length, b = BL.beat % 4, bar = BL.bar % nb, ch = F[bar], chN = F[(bar + 1) % nb], R = BL.key + ch, menor = BL.forma === 'menor' && (ch === 0 || ch === 5);
  const sw = spb * (BL.feel === 'recto' ? .5 : .667), p = JUNTA.p || 0, vuelta = Math.floor(BL.bar / nb), M = BL.mute, ter = menor ? 3 : 4;
  BL.acorde = ch; BL.compasN = bar;
  // batería: bombo en 1 y 3, caja en 2 y 4, platillo en el shuffle (o tresillos en el lento)
  if (!M.bateria) { if (b === 0 || b === 2) bombo(t, .45); if (b === 3 && Math.random() < .25) bombo(t + sw, .22); if (b === 1 || b === 3) caja(t, .2);
    if (BL.feel === 'lento') { plato(t, .04); plato(t + spb / 3, .025); plato(t + 2 * spb / 3, .03); } else { plato(t, .045); plato(t + sw, .03); }
    if (bar === nb - 1 && b === 3) { golpeReal('tom1', t + sw * .5, .35) || golpe(t, 300, 2, .2, .2, 'lowpass'); caja(t + sw, .22); } }
  // el bajo camina: sube y baja por el acorde; en el último tiempo se acerca cromáticamente al próximo
  if (!M.bajo) { let paso = (bar % 2 === 0 ? [0, ter, 7, 9] : [10, 9, 7, ter])[b]; if (b === 3 && chN !== ch) paso = chN - ch + (Math.random() < .5 ? -1 : 1);
    bajo(R + paso, t, spb * .92, .55); if (BL.feel !== 'recto' && Math.random() < .25) bajo(R + paso + 12, t + sw, spb - sw, .25); }
  // la guitarra: boogie de quinta, sexta y séptima sobre la raíz, apagada con la palma
  if (!M.guitarra) { const dy = [7, 7, 9, 9, 10, 10, 9, 9][b * 2] ?? 7, dy2 = [7, 7, 9, 9, 10, 10, 9, 9][b * 2 + 1] ?? 7;
    [[0, dy], [sw, dy2]].forEach(([o, d], i) => { guita(R + 12, t + o, .2, .2 - i * .04, .3); guita(R + 12 + (bar % 2 ? d : [7, 9, 7, 9][b]), t + o + .008, .2, .17 - i * .04, .32); });
    // remate en la vuelta: línea cromática que baja hacia el acorde de quinta
    if (bar === nb - 2) guita(BL.key + 24 + 10 - b, t, spb * .9, .14, .4); }
  // la armónica pregunta en los compases 1-2, 5-6 y 9-10 y deja responder; con el canal encendido calla para ti
  const habla = ([0, 1, 4, 5, 8, 9].includes(bar) || (vuelta % 3 === 2 && Math.random() < .55)) && !(BL.canal && !BL.cerca) && !M.armonica;
  const dens = .5 + .3 * Math.sin(p * 3.1416) - (BL.piano ? .2 : 0);
  if (habla) [0, sw].forEach((o, k) => { if (Math.random() < dens) { const fin = (bar % 4 === 1) && b === 3; BL.nota = clamp(BL.nota + Math.round(rand(-2.2, 2.2)), 0, ESC_BL.length - 1);
    let n = ESC_BL[BL.nota]; if (fin) n = [0, ter, 7, 10][Math.floor(rand(0, 4))] + 12; const larga = fin || Math.random() < .18, blue = n % 12 === 3 || n % 12 === 6;
    soplo(BL.key + 24 + n, t + o, larga ? spb * 1.7 : (o ? spb - sw : sw) * .95, .1, blue ? 1 : 0); } });
  else if (!M.guitarra && [2, 3, 6, 7].includes(bar) && Math.random() < .35) { const n = ESC_BL[Math.floor(rand(2, 9))]; guita(BL.key + 24 + n, t + sw, spb * .6, .12, .45); }   // la guitarra responde
  // el piano (Damián): mano izquierda con raíz y séptima, derecha con 3-13-9 en charleston; tresillos de blues al soltar
  if (BL.piano && !M.piano) { if (b === 0 || b === 2) { tecla(R + 12, t, .05, 1.2); tecla(R + 22, t, .05, 1.2); }
    if (b === 0 || b === 1) [ter, 9, 14].forEach((iv) => tecla(R + 24 + iv, t + (b === 1 ? sw : 0), .045, .9));
    if (Math.random() < .4) { const tr = spb / 3; for (let i = 0; i < 3; i++) if (Math.random() < .7) tecla(BL.key + 36 + ESC_BL[Math.floor(rand(0, 8))], t + i * tr, .05, .7); } }
  if (bar === nb - 1 && b === 3 && !M.bateria) bombo(t + sw, .35);
}
