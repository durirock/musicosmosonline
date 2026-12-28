/* ============================================================================
   EL ENCUENTRO · otras personas en el mismo Planeta Funk
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   Usa la Manada (manada.js en server.js), la misma de Lobos, Yemanyá y Durakinesis.
   Viaja solo un nombre elegido, dónde estás, cómo te mueves y qué felino llevas; nada se guarda.
   No hay chat. Sin conexión, el planeta sigue entero.

   Cómo se ve a alguien: de lejos, una columna de luz de su color y su nombre; en el radar y en
   el mapa, un punto. De cerca, su felino si anda en tierra o su vela si vuela.
   ?relay=ws://…  cambia el servidor (para probar).
   ========================================================================== */
const Encuentro = window.Encuentro = (function () {
'use strict';
const T = {
  es: { gente: 'Encuentros y mapas', nombre: 'Tu nombre', ir: 'Ir', solo: 'Nadie más por ahora', busca: 'Buscando a otros…', azar: 'Al azar', nucleo: 'en el núcleo', llega: 'Acaba de llegar', hay: n => n === 1 ? 'Hay alguien más aquí' : `Hay ${n} personas más aquí`, quien: 'Viajero', cerrar: 'Cerrar', mapa: 'Mapa' },
  en: { gente: 'People and maps', nombre: 'Your name', ir: 'Go', solo: 'No one else for now', busca: 'Looking for others…', azar: 'Random', nucleo: 'in the core', llega: 'Just arrived', hay: n => n === 1 ? 'Someone else is here' : `${n} more people are here`, quien: 'Traveler', cerrar: 'Close', mapa: 'Map' }
}, t = k => (T[Entrada.idioma()] || T.en)[k];
const lim = THREE.MathUtils.clamp, num = (v, d) => Number.isFinite(+v) ? +v : d, texto = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>&"]/g, '').trim().slice(0, n);
const giro = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
const otros = new Map(), F = []; let ws = null, on = false, mio = '', pausa = 4000, tE = 0, ult = '', piel = null, pidePiel = false, tP = 0;
let nombre = ''; try { nombre = texto(localStorage.getItem('planetafunk.nombre'), 24); } catch (_) {} if (!nombre) nombre = t('quien') + ' ' + (10 + Math.floor(Math.random() * 90));

/* ══ LA CONEXIÓN ═══════════════════════════════════════════════════════════ */
function url() {
  const q = new URLSearchParams(location.search).get('relay'); if (q && /^wss?:\/\//.test(q)) return q; const h = location.hostname;
  if (/musicosmosonline|chamalnquimyst|wildmedicine/.test(h) || /^(localhost$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  return 'wss://musicosmosonline.com';
}
const manda = o => { if (on && ws && ws.readyState === 1) ws.send(JSON.stringify(Object.assign({ type: 'MANADA' }, o))); };
function conecta() {
  let s; try { s = new WebSocket(url()); } catch (_) { return; } ws = s;
  s.onopen = () => s.send(JSON.stringify({ type: 'MANADA_HOLA', univ: 'planetafunk', nombre, pel: 'funk', sala: '', clave: '' }));
  s.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m && typeof m.type === 'string') recibe(m); };
  s.onclose = () => { if (ws !== s) return; ws = null; on = false; [...otros.keys()].forEach(sale); pinta(); setTimeout(conecta, pausa); pausa = Math.min(60000, pausa * 2); };
}
function recibe(m) {
  if (m.type === 'MANADA_SI') {
    if (m.univ !== 'planetafunk') { pausa = 60000; ws.close(); return; }     // un servidor anterior no conoce este mundo y nos sentaría con los lobos
    on = true; mio = m.id; pausa = 4000; ult = ''; (m.presentes || []).forEach(p => llega(p.id, p.nombre, p.e)); if (otros.size) pkToast(t('hay')(otros.size), t('gente'), '#fde68a'); pinta(); return;
  }
  if (m.type !== 'MANADA' || !m.id || m.id === mio) return; if (m.g === 'adios') { sale(m.id); pinta(); return; }
  const nuevo = !otros.has(m.id), o = llega(m.id, m.nombre, m.e); if (m.g === 'llega') { ult = ''; if (nuevo) pkToast(o.n, t('llega'), o.css); } if (nuevo || m.nombre) pinta();
}
function llega(id, n, e) {
  let o = otros.get(id);
  if (!o) { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; o = { id, n: t('quien'), hue: h, css: `hsl(${h},85%,68%)`, p: new THREE.Vector3(), q: new THREE.Vector3(), w: new THREE.Vector3(), yaw: 0, qy: 0, wy: 0, v: 0, m: '', t: 0, d: 1e9 }; otros.set(id, o); traePiel(); }
  if (n) o.n = texto(n, 24) || o.n;
  if (e && typeof e === 'object') {
    const a = performance.now(), dt = (a - o.t) / 1000, x = lim(num(e.x, 0), -1e7, 1e7), y = lim(num(e.y, 0), -500, 20000), z = lim(num(e.z, 0), -1e7, 1e7), r = giro(num(e.r, 0));
    const salto = !o.m || dt > 3 || Math.hypot(x - o.q.x, z - o.q.z) > 400; if (salto) { o.w.set(0, 0, 0); o.wy = 0; o.p.set(x, y, z); o.yaw = r; } else { const k = 1 / Math.max(.1, dt); o.w.set((x - o.q.x) * k, (y - o.q.y) * k, (z - o.q.z) * k); o.wy = giro(r - o.qy) * k; }
    o.q.set(x, y, z); o.qy = r; o.t = a; o.v = lim(num(e.v, 0), 0, 40); o.m = ['libre', 'vela', 'tierra', 'hondo'].includes(e.m) ? e.m : 'libre'; o.f = Felino.ESPECIES[e.f] ? e.f : 'pantera'; o.mundo = ['dibujos', 'mixto', 'procedural'].includes(e.w) ? e.w : 'dibujos';
  }
  return o;
}
function sale(id) {
  const o = otros.get(id); if (!o) return; otros.delete(id); if (o.gato) { o.gato.f.grupo.visible = false; o.gato.de = null; }
  if (o.luz) { scene.remove(o.luz); [o.haz.material, o.halo.material, o.rot.material.map, o.rot.material].forEach(x => x.dispose()); } if (o.vela) { scene.remove(o.vela); o.vela.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose(); }); }
}
/* lo mío: seis veces por segundo, y solo si algo cambió */
const sup = new THREE.Vector3();
function cuenta(dt) {
  tE -= dt; if (tE > 0 || !on) return; tE = .16; const h = window.Hondo && Hondo.dentro, P = camera.position; if (!h) sup.copy(P); const g = isWalking && window.PF && PF.gato;
  const e = { x: +sup.x.toFixed(1), y: +sup.y.toFixed(1), z: +sup.z.toFixed(1), r: +giro(g ? PF.GA.yaw : cameraRotY).toFixed(2), v: g ? +PF.GA.v.toFixed(1) : 0, m: h ? 'hondo' : isWalking ? 'tierra' : isParagliding ? 'vela' : 'libre', w: TINTA.MODE }; if (g) e.f = PF.gato.nombre;
  const s = JSON.stringify(e); if (s === ult) return; ult = s; manda({ g: 'e', e });
}

/* ══ CÓMO SE VE A ALGUIEN ══════════════════════════════════════════════════ */
let geoHaz = null, texHalo = null;
function luces(o) {
  if (!geoHaz) {
    geoHaz = new THREE.CylinderGeometry(1, 1, 1, 12, 6, true); geoHaz.translate(0, .5, 0); const y = geoHaz.attributes.position, c = new Float32Array(y.count * 3); for (let i = 0; i < y.count; i++) c.fill(Math.pow(1 - y.getY(i), 1.6), i * 3, i * 3 + 3); geoHaz.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.22, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); texHalo = new THREE.CanvasTexture(k);
  }
  const col = new THREE.Color().setHSL(o.hue / 360, .85, .62), G = o.luz = new THREE.Group(), base = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false };
  o.haz = new THREE.Mesh(geoHaz, new THREE.MeshBasicMaterial(Object.assign({ color: col, vertexColors: true, side: THREE.DoubleSide }, base))); o.halo = new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({ map: texHalo, color: col }, base)));
  const c = document.createElement('canvas'); c.width = 384; c.height = 96; o.lienzo = c; const tx = new THREE.CanvasTexture(c); tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter;
  o.rot = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, fog: false, sizeAttenuation: false, toneMapped: false })); o.rot.center.set(.5, 0); o.rot.renderOrder = 50; G.add(o.haz, o.halo, o.rot); scene.add(G);
}
const metros = d => d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km';
function rotula(o) {
  const s = o.n + '|' + (o.m === 'hondo' ? t('nucleo') : o.d < 40 ? '' : metros(o.d)); if (s === o.dicho) return; o.dicho = s; const g = o.lienzo.getContext('2d'), [a, b] = s.split('|'); g.clearRect(0, 0, 384, 96); g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 9;
  g.font = "600 34px 'Segoe UI', system-ui, sans-serif"; g.fillStyle = '#fffaf0'; for (let i = 0; i < 2; i++) g.fillText(a, 192, b ? 40 : 76, 370); if (b) { g.font = "500 25px 'Segoe UI', system-ui, sans-serif"; g.fillStyle = o.css; for (let i = 0; i < 2; i++) g.fillText(b, 192, 76, 370); } o.rot.material.map.needsUpdate = true;
}
const TOPE = IS_MOBILE ? 1 : 3;          // felinos de otros a la vez: los más cercanos
function traePiel() { if (piel || pidePiel) return; pidePiel = true; fetch('funk/felino.bin').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { piel = b; }).catch(() => { pidePiel = false; }); }
function reparte() {                       // a quién le toca cuerpo de felino
  const c = [...otros.values()].filter(o => o.m === 'tierra' && o.d < 260).sort((a, b) => a.d - b.d).slice(0, TOPE);
  F.forEach(g => { if (g.de && !c.includes(g.de)) { g.f.grupo.visible = false; g.de.gato = null; g.de = null; } }); if (!piel) return;
  for (const o of c) { if (o.gato) continue; let g = F.find(x => !x.de); if (!g) { g = { f: Felino.crear(THREE, piel, { ligero: true }), de: null, sp: '' }; scene.add(g.f.grupo); F.push(g); } g.de = o; o.gato = g; g.f.S.y = null; g.f.grupo.visible = true; }
}
const suelo = (x, z) => Math.max(noise.get(x, z), SEA_LEVEL - .52);
function cuadro(dt) {
  cuenta(dt); if (!otros.size) return; const P = camera.position, a = performance.now(), ojo = _vs.eye, dentro = window.Hondo && Hondo.dentro; tP -= dt; const lento = tP <= 0; if (lento) tP = .5;
  otros.forEach(o => {
    if (!o.m) return; if (!o.luz) luces(o); const ed = Math.min(.35, (a - o.t) / 1000), k = 1 - Math.exp(-dt * 9), y0 = o.yaw;
    o.p.x += (o.q.x + o.w.x * ed - o.p.x) * k; o.p.y += (o.q.y + o.w.y * ed - o.p.y) * k; o.p.z += (o.q.z + o.w.z * ed - o.p.z) * k; o.yaw = giro(o.yaw + giro(o.qy + o.wy * ed - o.yaw) * k); o.gi = (o.gi || 0) + (giro(o.yaw - y0) / Math.max(.004, dt) - (o.gi || 0)) * Math.min(1, dt * 6);
    const s = suelo(o.p.x, o.p.z), pie = o.m === 'tierra' || o.m === 'hondo', y = pie ? s + .8 : Math.max(s + 2, o.p.y); o.d = Math.hypot(o.p.x - P.x, y - P.y, o.p.z - P.z);
    const de = Math.hypot(o.p.x - ojo.x, y - ojo.y, o.p.z - ojo.z), cae = CURV_U.value * ((o.p.x - ojo.x) ** 2 + (o.p.z - ojo.z) ** 2), cerca = THREE.MathUtils.smoothstep(o.d, 60, 420);
    o.luz.visible = !dentro; o.luz.position.set(o.p.x, y - cae, o.p.z); const ra = lim(de * .0022, .5, 24); o.haz.scale.set(ra, lim(de * .32, 160, 2600), ra); o.haz.material.opacity = .5 * cerca; o.haz.visible = cerca > .01;
    const cuerpo = (o.m === 'tierra' && o.gato) || (o.m === 'vela' && o.d < 1500), ha = o.m === 'libre' ? Math.max(2.4, de * .016) : Math.max(1.2, de * .012); o.halo.visible = !cuerpo || o.d > 140; o.halo.scale.setScalar(ha); o.halo.material.opacity = .9;
    o.rot.scale.set(.30, .075, 1).multiplyScalar(IS_MOBILE ? 1.25 : 1); o.rot.position.y = o.m === 'vela' && de < 300 ? 9.5 : (pie ? 1 : 1.2) + de * .012; if (lento || !o.dicho) rotula(o);
    if (o.m === 'vela' && o.d < 1500 && !o.vela) { o.vela = buildPilotModel(); const c = new THREE.Color().setHSL(o.hue / 360, .75, .55); o.vela.traverse(m => { if (m.material && m.material.color && m.material.color.getHex() === 0xf97316) m.material.color.copy(c); }); scene.add(o.vela); }
    if (o.vela) { o.vela.visible = o.m === 'vela' && o.d < 1500 && !dentro; o.vela.position.set(o.p.x, y - 1 - cae, o.p.z); o.vela.rotation.set(0, o.yaw, lim(o.gi * .6, -.7, .7), 'YXZ'); }
    if (o.gato) { const g = o.gato; if (g.sp !== o.f) { g.f.especie(o.f); g.sp = o.f; } g.f.grupo.visible = !dentro; g.f.cuadro(dt, { x: o.p.x, z: o.p.z, yaw: o.yaw, v: o.v, giro: o.gi, suelo, y: s, aire: false, vy: 0, mira: 0, cam: ojo }); }
  });
  if (lento) { reparte(); if (panel.classList.contains('abre')) distancias(); }
}
/* en el radar: el borde guarda la dirección de quien está más lejos */
function radar(g, c, R, P, aPantalla, dpr) {
  otros.forEach(o => { if (!o.m) return; const dx = o.p.x - P.x, dz = o.p.z - P.z, r = Math.min(.95, Math.hypot(dx, dz) / RADAR.range) * R, a = aPantalla(bearingOf(dx, dz)); g.fillStyle = o.css; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = dpr; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 3.4 * dpr, 0, 7); g.fill(); g.stroke(); });
}
function mapa(g, aPx, n) {
  otros.forEach(o => { if (!o.m) return; const [x, y] = aPx(o.p.x, o.p.z), a = lim(x, 9, n - 9), b = lim(y, 9, n - 9); g.fillStyle = o.css; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(a, b, 6, 0, 7); g.fill(); g.stroke(); g.font = '600 12px "Segoe UI", sans-serif'; g.textAlign = a > n - 90 ? 'right' : 'left'; const tx = a + (a > n - 90 ? -11 : 11); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(o.n, tx, b + 4); g.fillStyle = '#fff'; g.fillText(o.n, tx, b + 4); });
}
function irA(o) {
  return Entrada.viaja(async () => {
    if (!o.m || !otros.has(o.id)) return null;
    if (o.mundo !== TINTA.MODE) { let antes = null; try { antes = localStorage.getItem('aerocosmos.mundo'); } catch (_) {} tintaSetMode(o.mundo); try { antes === null ? localStorage.removeItem('aerocosmos.mundo') : localStorage.setItem('aerocosmos.mundo', antes); } catch (_) {} const s = document.getElementById('cfg-mundo'); if (s) s.value = o.mundo; }   // su mundo, solo por esta visita
    const f = TINTA.MODE === 'procedural' ? null : tintaCellFile(Math.round(o.q.x / TINTA.CELL), Math.round(o.q.z / TINTA.CELL)); if (f && !TINTA.byFile.has(f)) await Promise.race([tintaAdd(f), new Promise(r => setTimeout(r, 6000))]);
    const l = o.m === 'vela' ? 45 : o.m === 'libre' ? 30 : 11, x = o.q.x + Math.sin(o.qy) * l, z = o.q.z + Math.cos(o.qy) * l, pie = o.m === 'tierra' || o.m === 'hondo', y = Math.max(suelo(x, z) + 5, pie ? 0 : o.q.y + 2), yo = pie ? suelo(o.q.x, o.q.z) + 1 : o.q.y;
    return { x, y, z, yaw: o.qy, pitch: Math.atan2(yo - y, l) };          // a su espalda, mirando lo mismo que mira
  });
}

/* ══ EL PANEL ══════════════════════════════════════════════════════════════ */
const css = document.createElement('style'); css.textContent = `
#pf-gente{display:none;position:fixed;top:75px;right:20px;z-index:2147483002;width:min(330px,calc(100vw - 16px));max-height:calc(100vh - 110px);overflow-y:auto;padding:14px;border-radius:14px;color:#e6ebf2;background:rgba(9,13,22,.86);border:1px solid rgba(255,255,255,.15);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font:13px/1.35 'Segoe UI',system-ui,sans-serif}
#pf-gente.abre{display:block}body.movil #pf-gente{left:8px;right:8px;top:52px;width:auto;max-height:72vh}
#pf-gente input{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.35);color:#fff;font:600 14px 'Segoe UI',system-ui,sans-serif}
#pf-gente .cab{display:flex;gap:8px;align-items:center}#pf-gente button{cursor:pointer;color:inherit;font:inherit;background:none;border:0}#pf-gente .x{min-width:40px;height:40px;font-size:22px;opacity:.75}
#pf-gente .fila{display:flex;align-items:center;gap:10px;padding:7px 2px;border-bottom:1px solid rgba(255,255,255,.08)}#pf-gente .fila i{width:11px;height:11px;border-radius:50%;flex:none}#pf-gente .fila b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pf-gente .fila span{opacity:.7;font-size:12px}
#pf-gente .fila button{padding:8px 15px;border-radius:9px;border:1px solid rgba(251,191,36,.6);color:#fde68a;font-weight:600}#pf-gente .nadie{padding:12px 2px;opacity:.65}
#pf-gente .album{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:7px;margin-top:12px}#pf-gente .album button{aspect-ratio:1;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:#1a2233 center/cover;font:600 17px Georgia,serif;color:#b9c4d6}#pf-gente .album button:hover,#pf-gente .album button:focus-visible{border-color:#fbbf24}#pf-gente .album .azar{color:#fde68a;font-size:26px}
#btn-gente{position:relative}#btn-gente[data-n]::after{content:attr(data-n);position:absolute;right:-5px;top:-6px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#fbbf24;color:#1c1303;font:700 10px/17px system-ui;letter-spacing:0;text-align:center}
body.movil .top-buttons #btn-gente.vivo{display:flex!important}`; document.head.appendChild(css);
const panel = document.createElement('div'); panel.id = 'pf-gente'; panel.setAttribute('role', 'dialog'); document.body.appendChild(panel);
const boton = document.createElement('div'); boton.className = 'icon-btn'; boton.id = 'btn-gente'; boton.setAttribute('role', 'button'); boton.tabIndex = 0; boton.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="8.500" cy="8" r="3.200"/><path d="M2.500 19.500c0-3.600 2.500-6 6-6s6 2.400 6 6"/><circle cx="17" cy="9.500" r="2.500"/><path d="M17.200 14.300c2.600.1 4.300 1.900 4.300 4.700"/></svg>';
boton.title = t('gente'); boton.setAttribute('aria-label', t('gente')); panel.setAttribute('aria-label', t('gente'));
const barra = document.querySelector('.top-buttons'); barra.insertBefore(boton, document.getElementById('btn-hondo'));
const el = (tag, cl, tx) => { const e = document.createElement(tag); if (cl) e.className = cl; if (tx) e.textContent = tx; return e; };
const cab = el('div', 'cab'), campo = el('input'), cierra = el('button', 'x', '×'), lista = el('div'), album = el('div', 'album'); campo.maxLength = 24; campo.value = nombre; campo.placeholder = t('nombre'); campo.setAttribute('aria-label', t('nombre')); cierra.setAttribute('aria-label', t('cerrar')); cab.append(campo, cierra); panel.append(cab, lista, album);
function abre(v) { const a = panel.classList.toggle('abre', v); boton.classList.toggle('active-btn', a); if (a) { ['settings-panel', 'music-panel', 'radio-panel'].forEach(i => { const p = document.getElementById(i); if (p && getComputedStyle(p).display !== 'none') p.style.display = 'none'; }); ['btn-settings', 'btn-music', 'btn-radio'].forEach(i => { const b = document.getElementById(i); if (b) b.classList.remove('active-btn'); }); barra.classList.remove('open'); pinta(); hojas(); } else campo.blur(); }
boton.addEventListener('click', e => { e.stopPropagation(); abre(); }); boton.addEventListener('keydown', e => { if (e.key === 'Enter') abre(); }); cierra.addEventListener('click', () => abre(false));
['keydown', 'keyup', 'mousedown', 'wheel', 'touchstart', 'touchmove', 'pointerdown', 'click'].forEach(k => panel.addEventListener(k, e => { if (e.key === 'Escape') abre(false); e.stopPropagation(); }, { passive: true }));   // lo que pasa en el panel no mueve el mundo
campo.addEventListener('keydown', e => { if (e.key === 'Enter') campo.blur(); });
campo.addEventListener('change', () => { nombre = texto(campo.value, 24) || nombre; campo.value = nombre; try { localStorage.setItem('planetafunk.nombre', nombre); } catch (_) {} manda({ g: 'nombre', nombre }); });
function pinta() {
  if (otros.size) boton.dataset.n = otros.size; else delete boton.dataset.n; boton.classList.toggle('vivo', otros.size > 0); if (!panel.classList.contains('abre')) return; lista.textContent = '';
  if (!otros.size) { lista.append(el('div', 'nadie', on ? t('solo') : t('busca'))); return; }
  otros.forEach(o => { const f = el('div', 'fila'), i = el('i'), b = el('button', '', t('ir')); i.style.background = o.css; o.km = el('span'); b.addEventListener('click', () => { abre(false); irA(o); }); f.append(i, el('b', '', o.n), o.km, b); lista.append(f); }); distancias();
}
function distancias() { otros.forEach(o => { if (o.km) o.km.textContent = !o.m ? '' : o.m === 'hondo' ? t('nucleo') : metros(o.d); }); }
function hojas() {
  album.textContent = ''; const pon = (tx, ti, f, cl) => { const b = el('button', cl, tx); b.title = ti; b.setAttribute('aria-label', ti); b.addEventListener('click', () => { abre(false); Entrada.irAMapa(f); }); album.append(b); return b; }; pon('✦', t('azar'), null, 'azar');
  TINTA.FILES.forEach((f, i) => { const m = Entrada.album[f], b = pon(m ? '' : String(i + 1), t('mapa') + ' ' + (i + 1), f); if (m) b.style.backgroundImage = `url(${m})`; });
}
window.addEventListener('load', async () => { while (document.prerendering || !TINTA.ready || typeof scene === 'undefined' || !scene) await new Promise(r => setTimeout(r, 300)); setTimeout(conecta, 1200); });
return { cuadro, radar, mapa, irA, otros, get on() { return on; } };
})();
