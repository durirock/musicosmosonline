/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// biblioteca.js: el núcleo de los preceptos. Un trébol de luz en el centro del cráter, las diez piedras que lo rodean
// y una práctica breve: lo veo, me perdono, vuelvo al presente, me prometo, y vuelvo.
// Se entra tocando el trébol del menú (tecla L), o acercándose a una piedra o al trébol del cráter.
// Avisa a quien lleve los niveles con el evento 'dk-buena-accion'. No guarda qué reconoció la persona, solo cuántas veces practicó.
import { THREE, sin, cos, PI, TAU, hypot, damp, mat, malla } from './base.js';
import * as M from './mundo.js'; import * as S from './sonido.js'; import { Joya, VER } from './efectos.js';
import { PREC, tx, L } from './textos.js'; import { SALAS, GB, VOCES } from './linajes.js'; import { DIEZ, CITAS, TB, PUERTAS } from './preceptos.js';
const $ = (i) => document.getElementById(i), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const svg = (p, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${p}</svg>`;
const HOJA = 'M12 11.500C9.200 9.700 7.600 8 7.600 6a2.300 2.300 0 0 1 4.400-.9A2.300 2.300 0 0 1 16.400 6c0 2-1.600 3.700-4.400 5.500z', TREBOL = `<path d="${HOJA}"/><path d="${HOJA}" transform="rotate(120 12 11.500)"/><path d="${HOJA}" transform="rotate(240 12 11.500)"/><path d="M12 11.500c.3 4 1 7 2.800 10"/>`;
const X = '<path d="M5 5l14 14M19 5L5 19"/>', ATRAS = '<path d="M14.500 5l-7 7 7 7"/>';
const PASO = ['<path d="M4 12c2.500-4 5-6 8-6s5.500 2 8 6c-2.500 4-5 6-8 6s-5.500-2-8-6z"/><circle cx="12" cy="12" r="2.500"/>', '<path d="M12 19.500C7 15.500 4.500 12.700 4.500 9.300A3.900 3.900 0 0 1 12 7.800a3.900 3.900 0 0 1 7.500 1.500c0 3.400-2.500 6.200-7.500 10.200z"/>', '<circle cx="12" cy="12" r="1.500"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="8.500"/>', '<path d="M12 21v-9M12 13c-4 0-6-2-6-6 4 0 6 2 6 6zM12 11.500c0-3 1.500-5.500 6-5.500 0 4-2 6-6 6"/>', TREBOL];

const HB = []; let A = null, caja = null, nuc = null, gota = null, junto = -1, br = { value: .5 }, volverFoco = null;
const TR = () => A.PR.tr || (A.PR.tr = {}); // se mira cada vez: el avance cambia con el usuario
const abierta = () => !!caja && !caja.hidden, C0 = () => M.LUG.crater;

const CSS = `
#bib{position:fixed;inset:0;z-index:5;overflow:auto;-webkit-overflow-scrolling:touch;background:radial-gradient(circle at 50% 46%,#04121ae6,#040b11f2 70%);color:var(--p);text-align:center;padding:max(12px,env(safe-area-inset-top)) 16px max(20px,env(safe-area-inset-bottom));display:flex;flex-direction:column;animation:bibE .5s}@keyframes bibE{from{opacity:0}}
#bib .ar{display:flex;justify-content:space-between;flex:none}#bib .ib{background:#ffffff10}#bib .ce{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:100%;max-width:720px;margin:0 auto}
#bib h2{font:500 clamp(26px,5vw,38px)/1.15 var(--m);margin:0;outline:0;text-wrap:balance}#bib p{margin:0;max-width:44ch;text-wrap:balance}#bib .fr{font:400 clamp(18px,2.6vw,22px)/1.45 var(--m)}#bib .su{color:var(--s);font-size:16px}#bib .no{color:var(--s);font-size:14px;line-height:1.5;max-width:58ch}
#bib svg{fill:none;stroke:currentColor;stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round}
#bib .ru{--R:min(41vw,30vh,250px);position:relative;width:calc(var(--R)*2 + 78px);max-width:100%;height:calc(var(--R)*2 + 92px);margin:4px 0}#bib .ru>button{position:absolute;left:calc(50% + var(--x)*(var(--R) - 6px));top:calc(50% + var(--y)*var(--R));transform:translate(-50%,-50%);width:84px;min-height:78px;padding:2px;display:grid;justify-items:center;align-content:center;gap:2px;color:#dfe6e4;font:400 14px/1.15 var(--m)}
#bib .ru>button svg{width:46px;height:46px;padding:9px;border-radius:50%;background:#0b1f26;transition:background .25s,box-shadow .25s}#bib .ru>button.ya{color:var(--v)}#bib .ru>button.ya svg{box-shadow:0 0 0 1px var(--v),0 0 16px -2px var(--v)}#bib .ru>button:hover svg,#bib .ru>button:focus-visible svg{background:#17424a}
#bib .nu{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:calc(var(--R)*.86);height:calc(var(--R)*.86);color:var(--v);opacity:var(--k);filter:drop-shadow(0 0 14px #6df0a488)}#bib .nu svg{width:100%;height:100%;stroke-width:.5;fill:#6df0a420}
#bib .se svg{width:54px;height:54px;color:var(--v)}
#bib .tr{position:relative;width:min(344px,92vw);height:326px;margin:0}#bib .tr::before{content:"";position:absolute;left:50%;top:176px;height:150px;width:26px;border-left:2px solid #6df0a477;border-radius:60% 0 0 40%}
#bib .tr button{position:absolute;width:164px;height:164px;padding:20px;border-radius:50%;display:grid;place-items:center;font:500 17px/1.25 var(--m);color:#eafff2;background:radial-gradient(circle at 50% 40%,#1c5a41,#0d3529 78%);box-shadow:inset 0 0 0 1px #6df0a455;transition:transform .25s,box-shadow .25s;text-wrap:balance}#bib .tr button:nth-child(1){left:calc(50% - 82px);top:0}#bib .tr button:nth-child(2){left:0;top:140px}#bib .tr button:nth-child(3){right:0;top:140px}#bib .tr button:hover,#bib .tr button:focus-visible{transform:scale(1.04);box-shadow:inset 0 0 0 1.5px var(--v),0 0 30px -6px var(--v);z-index:1}
#bib .en{position:relative;width:min(236px,34vh);aspect-ratio:1;flex:none;padding:0;border-radius:50%;color:var(--v)}#bib .en>svg{position:absolute;inset:0;width:100%;height:100%}#bib .en .fo{stroke:#ffffff1c;stroke-width:5}#bib .en .tz{stroke:var(--p);stroke-width:5;stroke-dasharray:100;stroke-dashoffset:var(--d);transition:stroke-dashoffset 1.3s ease}#bib .en .gl{inset:31%;width:38%;height:38%}#bib .en i{position:absolute;inset:16%;border-radius:50%;background:radial-gradient(#6df0a43d,#5fe3ff14 70%,#0000);transform:scale(.5);opacity:0}#bib .en.so i{opacity:1;animation:bibS 9s ease-in-out infinite}@keyframes bibS{0%,100%{transform:scale(.45)}42%,46%{transform:scale(1.25)}}
#bib .pa{min-height:290px;display:grid;gap:10px;justify-items:center;align-content:start}#bib .pa>*{animation:bibE .9s}#bib .pr{color:#c9ffdd}
#bib figure{margin:4px 0 0;padding:0;max-width:50ch}#bib blockquote{font:400 16px/1.45 var(--m);color:#d8d3c4;margin:0}#bib figcaption{font-size:13px;line-height:1.35;color:var(--s);margin-top:3px;text-wrap:balance}
#bib .bo{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}#bib .bo button{min-height:48px;padding:8px 20px;border-radius:26px;background:#ffffff17;font:400 17px var(--m)}#bib .bo .su_{background:var(--p);color:#0a1418}
#bib .pu{width:100%;max-width:460px;text-align:left}#bib .pu h3{font:500 20px var(--m);color:var(--c);margin:8px 0 4px}#bib .pu a{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 4px;color:var(--p);text-decoration:none;border-top:1px solid #ffffff1c}#bib .pu a span{flex:1;font-size:15px;line-height:1.35;color:var(--s)}#bib .pu a b{display:block;font:500 19px/1.3 var(--m);color:var(--p)}#bib .pu a svg{flex:none;width:22px;height:22px;color:var(--c)}#bib .pu a:hover b{color:var(--c)}
#bib .fi_{margin-top:-8px}#bib .ve{--D:min(56vw,34vh,290px);position:relative;width:calc(var(--D)*1.62);max-width:100%;height:var(--D);margin:6px 0}#bib .ve button{position:absolute;top:0;width:var(--D);height:var(--D);border-radius:50%;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;padding:0 0 0 11%;text-align:left;background:radial-gradient(circle,#5fe3ff14,#5fe3ff30);box-shadow:inset 0 0 0 1.5px var(--z);transition:background .3s,box-shadow .3s}#bib .ve button:nth-child(1){left:0}#bib .ve button:nth-child(2){right:0;align-items:flex-end;text-align:right;padding:0 11% 0 0;background:radial-gradient(circle,#ff6db414,#ff6db430);box-shadow:inset 0 0 0 1.5px var(--a)}#bib .ve b{font:500 clamp(22px,4.6vw,30px)/1.1 var(--m)}#bib .ve span{font-size:14px;line-height:1.3;max-width:min(104px,46%);color:#dfe6e4}#bib .ve button:nth-child(3){left:50%;top:50%;transform:translate(-50%,-50%);width:calc(var(--D)*.36);height:calc(var(--D)*.62);padding:0;align-items:center;border-radius:50%;background:#6df0a42e;box-shadow:0 0 34px -6px var(--v);color:var(--v)}#bib .ve svg{width:62%}#bib .ve button:hover,#bib .ve button:focus-visible{box-shadow:inset 0 0 0 2.5px currentColor,0 0 34px -4px currentColor}
#bib .ot{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%;max-width:440px}#bib .ot button{min-height:84px;display:grid;justify-items:center;align-content:center;gap:5px;font:400 16px/1.2 var(--m);color:var(--p)}#bib .ot svg{width:44px;height:44px;padding:8px;border-radius:50%;background:#0b1f26;color:var(--c,var(--v))}#bib .ot button:hover svg{background:#17424a}
#bib .hi{list-style:none;margin:4px 0;padding:0;text-align:left;position:relative}#bib .hi li{position:relative;padding:4px 0 4px 26px;display:flex;flex-wrap:wrap;gap:0 10px;align-items:baseline}#bib .hi li::before{content:"";position:absolute;left:3px;top:12px;width:9px;height:9px;border-radius:50%;background:var(--c);box-shadow:0 0 10px var(--c)}#bib .hi li:not(:last-child)::after{content:"";position:absolute;left:7px;top:21px;bottom:-12px;width:1px;background:var(--c);opacity:.5}#bib .hi b{font:500 18px/1.35 var(--m)}#bib .hi span{font-size:14px;color:var(--s)}
#bib .hj{width:100%;max-width:520px;text-align:left}#bib details{border-top:1px solid #ffffff1c}#bib summary{list-style:none;cursor:pointer;min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:12px;font:500 19px/1.25 var(--m)}#bib summary::-webkit-details-marker{display:none}#bib summary i{flex:none;font:400 13px var(--g);color:var(--c)}#bib details p{max-width:none;font:400 17px/1.5 var(--m);padding:0 0 14px;text-wrap:pretty}#bib details figure{margin:0;max-width:none;padding-bottom:14px}#bib details blockquote{font-size:18px;color:var(--p)}
#bib .pt{display:flex;gap:26px;color:var(--c)}#bib .pt svg{width:54px;height:54px;fill:currentColor;stroke:none}#bib .bo a{min-height:48px;display:flex;align-items:center;padding:8px 20px;border-radius:26px;background:#ffffff17;color:var(--p);text-decoration:none;font:400 17px var(--m)}
#tre{position:absolute;left:50%;top:max(35vh,150px);transform:translateX(-50%);display:flex;align-items:center;gap:9px;min-height:50px;padding:6px 20px 6px 14px;border-radius:26px;background:#0b2a22e0;color:#d9ffe8;font:500 17px var(--m);box-shadow:inset 0 0 0 1px #6df0a477;white-space:nowrap}#tre svg{width:26px;height:26px;fill:none;stroke:var(--v);stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round}
@media (min-aspect-ratio:1/1){#bib .ru{--R:min(25vh,250px)}#tre{top:41vh}}
@media (max-height:480px){#bib .ve{--D:min(44vw,54vh)}#bib .ru{--R:min(36vw,36vh)}#bib .ru>button{font-size:0;min-height:48px;width:48px}#bib .pa{min-height:0}#bib .en{width:120px}}`;

/* ═══ en el mundo ═══ El trébol flota entre dos hebras de luz, calipso y magenta, que suben enlazadas: así se ve de lejos la biblioteca */
const gH_ = () => { const n = 160, P = [], I = []; for (let i = 0; i <= n; i++) for (const s of [0, 1]) P.push(i / n, s, 0); for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
const hoja = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-.42, .28, -.62, .52, -.62, .80); s.bezierCurveTo(-.62, 1.16, -.12, 1.20, 0, .88); s.bezierCurveTo(.12, 1.20, .62, 1.16, .62, .80); s.bezierCurveTo(.62, .52, .42, .28, 0, 0); return new THREE.ShapeGeometry(s, 20); };
function sembrar() {
  const c = C0(), y = M.hG(c.x, c.z); gota = new Joya(VER, c.x, y + 2.7, c.z);
  const m = mat({ op: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, u: { k: br }, v: 'out vec2 q;void main(){q=position.xy;vec3 p=position;p.z+=.16*dot(p.xy,p.xy)+.03*sin(T*1.4+p.y*3.);fin((modelMatrix*vec4(p,1.)).xyz);}', f: 'in vec2 q;uniform float k;void main(){float v=smoothstep(.035,.0,abs(q.x))+.5*smoothstep(.03,0.,abs(fract((q.y-abs(q.x)*.7)*6.)-.5)*.16),b=smoothstep(.30,.0,abs(length(q-vec2(0.,.62))-.50));vec3 c=vec3(.10,.95,.45)*(.34+.42*v+.55*b)+vec3(.7,1.,.8)*exp(-dot(q,q)*9.)*.8;sal=vec4(c*k,1.);}' });
  nuc = new THREE.Group(); const g = hoja(); for (let i = 0; i < 3; i++) { const h = malla(g, m, nuc); h.rotation.z = i / 3 * TAU; h.renderOrder = 7; } nuc.position.set(c.x, y + 2.7, c.z); nuc.scale.setScalar(1.5); gota.m.parent.add(nuc);
  const g2 = gH_(); [[0, [.03, .72, 1]], [PI, [1, .16, .62]]].forEach(([f, c_]) => { const h = malla(g2, mat({ op: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, u: { C: { value: new THREE.Vector3(...c_) }, O: { value: new THREE.Vector3(c.x, y - .4, c.z) }, F: { value: f } }, v: 'uniform vec3 O;uniform float F;out vec2 q;void main(){q=position.xy;float a=F+position.x*9.4+T*.12,r=4.6-1.5*sin(position.x*3.1416);vec3 w=O+vec3(cos(a)*r,position.x*22.,sin(a)*r);w.y+=(position.y-.5)*(.7+.35*sin(position.x*20.-T));fin(w);}', f: 'in vec2 q;uniform vec3 C;void main(){float b=1.-abs(q.y-.5)*2.;sal=vec4((C*.7*b+vec3(1.)*pow(b,8.)*.35)*smoothstep(0.,.06,q.x)*pow(1.-q.x,1.2)*(.75+.35*sin(q.x*40.-T*2.)),1.);}' })); h.renderOrder = 7; HB.push(h); });
}
function iniciar(a) { A = a; document.head.append(el(`<style>${CSS}</style>`)); sembrar(); }
/* late con su propio cuadro, para no tocar el bucle del mundo */
let tU = 0, late = null; const latir = (t) => { requestAnimationFrame(latir); const dt = Math.min(.05, (t - tU) / 1000); tU = t; if (late.G.fase === 'mundo' && !document.hidden) { if (!A) iniciar(late); tick(dt); } };
function tick(dt) {
  const { J, G, TEN } = A, c = C0(), d = hypot(J.p.x - c.x, J.p.z - c.z), ve = d < 620; nuc.visible = ve; gota.ver(ve); for (const h of HB) h.visible = ve; const n = Object.keys(TR()).length;
  if (ve) { gota.upd(G.t, 0); nuc.position.y = gota.m.position.y; nuc.rotation.y = G.t * .35; br.value = damp(br.value, .45 + n * .07 + (d < 7 ? .5 : 0), 2, dt); nuc.updateMatrixWorld(true); }
  let q = -1; if (!abierta() && !J.sen && !G.crear) { if (d < 6 && J.p.y - nuc.position.y < 5) q = 10; else if (d < 80) for (const p of TEN) if (p.p.distanceTo(J.p) < 4.6) { q = p.i; break; } } if (q !== junto) { junto = q; ofrecer(); }
}
function ofrecer() { const v = $('tre'); if (v) v.remove(); if (junto < 0) return; const b = el(`<button id="tre">${svg(junto > 9 ? TREBOL : DIEZ[junto].g)}<span>${tx(junto > 9 ? GB.tit : TB.estudiar)}</span></button>`), i = junto; b.onclick = () => abrir(i > 9 ? undefined : i); $('hud').append(b); }
export function boton(top, a) { if (!late) { late = a; requestAnimationFrame(latir); } const b = el(`<button id="bPre" class="ib" title="${tx(TB.boton)}" aria-label="${tx(TB.boton)}">${svg(TREBOL)}</button>`); b.onclick = () => abrir(); top.insertBefore(b, top.children[2] || null); if (junto >= 0) ofrecer(); }

/* ═══ la práctica ═══ */
export function abrir(i) {
  if (!A) return; if (!caja) { caja = el('<div id="bib" role="dialog" aria-modal="true" hidden></div>'); document.body.append(caja); } if (caja.hidden) { volverFoco = document.activeElement; A.alAbrir(); } caja.hidden = false; S.encender(); if ($('tre')) $('tre').remove(); junto = -1; S.campana(.14, 261); i === undefined ? gran() : precepto(i);
}
export function cerrar() { if (!abierta()) return; caja.hidden = true; caja.innerHTML = ''; if (volverFoco && volverFoco.isConnected && volverFoco !== document.body) volverFoco.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); }
addEventListener('keydown', (e) => {
  if (!abierta()) { if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && A && A.G.fase === 'mundo' && !A.G.crear && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); abrir(junto >= 0 && junto < 10 ? junto : undefined); } return; }
  e.stopPropagation(); if (e.key === 'Escape' || (e.code === 'KeyL' && !e.repeat)) { e.preventDefault(); cerrar(); }
  if (e.key === 'Tab') { const f = [...caja.querySelectorAll('button,a')], a = document.activeElement; if (e.shiftKey ? a === f[0] || !f.includes(a) : a === f[f.length - 1]) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
}, true);
function vista(atras, html) {
  caja.innerHTML = `<div class="ar">${atras ? `<button class="ib at" title="${tx(TB.atras)}" aria-label="${tx(TB.atras)}">${svg(ATRAS)}</button>` : '<span></span>'}<button class="ib ci" title="${tx(TB.cerrar)}" aria-label="${tx(TB.cerrar)}">${svg(X)}</button></div><div class="ce">${html}</div>`;
  caja.scrollTop = 0; caja.querySelector('.ci').onclick = cerrar; if (atras) caja.querySelector('.at').onclick = atras; const h = caja.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } return caja.querySelector('.ce');
}
const cita = (k) => { const c = CITAS[k] && CITAS[k][L]; return c ? `<figure><blockquote>${L === 'es' ? '«' : '“'}${c[0].replace(/«/g, '“').replace(/»/g, '”')}${L === 'es' ? '»' : '”'}</blockquote><figcaption>${c[1]}</figcaption></figure>` : ''; };
/* la entrada: dos círculos que se cruzan. A un lado el zen, al otro el aikido; donde se tocan, la visión junta */
const VIVAS = (k) => SALAS[k].hojas.filter((h) => !h.revisar);
const PUNTOS = (n) => { let q = ''; for (let i = 0; i < n; i++) { const a = i / n * TAU - PI / 2, r = n === 1 ? 0 : n === 2 ? 4 : 8; q += `<circle cx="${(12 + cos(a) * r).toFixed(1)}" cy="${(12 + sin(a) * r).toFixed(1)}" r="1.4"/>`; } return q; };
const SIG = { lobos: '<path d="M5 4l3.500 4h7L19 4v8.500L12 20l-7-7.500zM9.300 12v.1M14.700 12v.1M12 16v.1"/>', uno: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="1.600"/>' };
function gran() {
  const C = vista(null, `<h2>${tx(GB.tit)}</h2><p class="fr">${tx(GB.sub)}</p><p class="su fi_">${tx(GB.firma)}</p><div class="ve"><button data-k="zen"><b>${tx(SALAS.zen.t)}</b><span>${tx(SALAS.zen.s)}</span></button><button data-k="aikido"><b>${tx(SALAS.aikido.t)}</b><span>${tx(SALAS.aikido.s)}</span></button><button data-k="juntas" title="${tx(SALAS.juntas.t)}" aria-label="${tx(SALAS.juntas.t)}">${svg(TREBOL)}</button></div>
    <div class="ot"><button data-k="diez">${svg(TREBOL)}<span>${tx(TB.tit)}</span></button><button data-k="uno" style="--c:${SALAS.uno.c}">${svg(SIG.uno)}<span>${tx(SALAS.uno.t)}</span></button><button data-k="lobos" style="--c:${SALAS.lobos.c}">${svg(SIG.lobos)}<span>${tx(SALAS.lobos.t)}</span></button></div>
    <div class="bo"><button class="su_ ca">${tx(GB.camino)}</button><button class="ir">${tx(TB.ir)}</button></div>`);
  C.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { S.cuerda({ zen: 0, juntas: 2, aikido: 4 }[b.dataset.k] ?? 6, 0, .1); b.dataset.k === 'diez' ? rueda() : sala(b.dataset.k); }; });
  C.querySelector('.ca').onclick = () => maestros(gran); C.querySelector('.ir').onclick = () => { cerrar(); const c = C0(); A.viajar(c.x, c.z + 9, c.x, c.z); };
}
function sala(k) {
  const s = SALAS[k], C = vista(gran, `<h2>${tx(s.t)}</h2><p class="su">${tx(s.s)}</p>${s.puntos ? `<div class="pt">${s.puntos.map((n) => svg(PUNTOS(n))).join('')}</div>` : ''}${s.hilo ? `<ol class="hi" aria-label="${tx(GB.hilo)}">${s.hilo.map(([n, d]) => `<li><b>${n}</b><span>${tx(d)}</span></li>`).join('')}</ol>` : ''}<div class="hj">${VIVAS(k).map((h, i) => `<details name="hj" ${i ? '' : 'open'}><summary>${tx(h.t)}<i>${tx(VOCES[h.v])}</i></summary>${h.v === 'c' ? `<figure><blockquote>${L === 'es' ? '«' : '“'}${tx(h.p)}${L === 'es' ? '»' : '”'}</blockquote><figcaption>${tx(h.ref)}</figcaption></figure>` : `<p>${tx(h.p)}</p>`}</details>`).join('')}</div><div class="bo"></div>`), B = C.querySelector('.bo');
  C.style.setProperty('--c', s.c); const pon = (t, f) => { const b = el('<button></button>'); b.textContent = tx(t); b.onclick = f; B.append(b); };
  if (s.sentar) { pon(TB.tit, rueda); pon(GB.sentar, () => { cerrar(); if (!A.J.sen) A.sentar(); }); } if (s.lobos) B.append(el(`<a href="../lobos/">${tx(GB.lobos)}</a>`)); if (k === 'zen' || k === 'aikido' || k === 'juntas') pon(GB.camino, () => maestros(() => sala(k)));
}
function rueda() {
  const n = Object.keys(TR()).length, C = vista(gran, `<h2>${tx(TB.tit)}</h2><p class="su">${tx(TB.sub)}</p><div class="ru"><div class="nu" style="--k:${.4 + n * .06}">${svg(TREBOL)}</div></div><div class="bo"><button class="ma">${tx(TB.maestro)}</button></div>${cita('inicio')}<p class="no">${tx(TB.nota)}</p>`), R = C.querySelector('.ru');
  DIEZ.forEach((p, i) => { const a = i / 10 * TAU - PI / 2, b = el(`<button class="${TR()[i] ? 'ya' : ''}" style="--x:${cos(a).toFixed(3)};--y:${sin(a).toFixed(3)}">${svg(p.g)}<span>${tx(p.n)}</span></button>`); b.onclick = () => { S.cuerda(i, 0, .1); precepto(i); }; R.append(b); });
  C.querySelector('.ma').onclick = () => maestros(rueda);
}
function precepto(i) {
  const p = DIEZ[i], C = vista(rueda, `<div class="se">${svg(p.g)}</div><h2>${tx(p.n)}</h2><p class="fr">${tx(PREC[i])}</p><p class="su">${tx(TB.donde)}</p><div class="tr"></div>${cita(i)}`), T = C.querySelector('.tr');
  p.h.forEach((h) => { const b = el('<button></button>'); b.textContent = tx(h[0]); b.onclick = () => practicar(i, h); T.append(b); });
}
function practicar(i, h) {
  const C = vista(() => precepto(i), `<button class="en"><svg viewBox="0 0 100 100"><path class="fo" d="M62 9A43 43 0 1 0 84 23"/><path class="tz" pathLength="100" d="M62 9A43 43 0 1 0 84 23"/></svg><i></i>${svg('', 'gl')}</button><div class="pa" aria-live="polite"></div>`), E = C.querySelector('.en'), P = C.querySelector('.pa'); let k = 0, t0 = 0;
  const pon = () => {
    E.style.setProperty('--d', 100 - (k + 1) * 20); E.classList.toggle('so', k === 2); E.querySelector('.gl').innerHTML = PASO[k]; E.setAttribute('aria-label', tx(TB.pasos[k]) + ' ' + tx(TB.sigue)); t0 = performance.now();
    P.innerHTML = `<h2>${tx(TB.pasos[k])}</h2>` + [`<p class="fr pr">${tx(h[0])}.</p><p class="su">${tx(TB.ver)}</p><p class="su">${tx(TB.sigue)}</p>`, cita('perdono'), `<p class="su">${tx(TB.soplo)}</p>${cita('presente')}`, `<p class="fr pr">${tx(h[1])}</p>${cita('prometo')}`, `<p class="fr">${tx(TB.repara)}</p>`][k];
    S.campana(.12 + k * .02, [196, 220, 174, 261, 130][k]); if (k === 4) fin();
  };
  const fin = () => {
    const { J } = A, tr = TR(), primera = !tr[i]; tr[i] = (tr[i] || 0) + 1; A.guardar(); if (M.hG(J.p.x, J.p.z) > .3) M.florecer(J.p.x, J.p.z, 7);
    for (const tipo of primera ? ['reparar', 'precepto'] : ['reparar']) dispatchEvent(new CustomEvent('dk-buena-accion', { detail: { tipo, n: 1 } }));
    E.disabled = true; caja.querySelector('.at').onclick = rueda; const B = el(`<div class="bo"><button class="su_">${tx(TB.cerrar)}</button><button>${tx(TB.maestro)}</button><button>${tx(TB.otro)}</button></div>`); B.children[0].onclick = cerrar; B.children[1].onclick = () => maestros(rueda); B.children[2].onclick = rueda; P.append(B);
  };
  E.onclick = () => { if (k > 3 || performance.now() - t0 < 700) return; k++; pon(); }; pon(); E.focus({ preventScroll: true });
}
function maestros(atras) {
  vista(atras, `<h2>${tx(TB.mTit)}</h2><p class="fr">${tx(TB.mSub)}</p><div class="pu">${PUERTAS.map((g) => `<section style="--c:${g.c}"><h3>${tx(g.t)}</h3>${g.l.map(([n, d, u]) => `<a href="${u}" target="_blank" rel="noopener"><span><b>${n}</b>${tx(d)}</span>${svg('<path d="M10 6H5.500v12.500H18V14M13.500 4.500h6v6M19.500 4.500l-9 9"/>')}</a>`).join('')}</section>`).join('')}</div>`);
}
