/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// biblioteca.js: el núcleo de los preceptos. Un trébol de luz en el centro del cráter, las diez piedras que lo rodean
// y una práctica breve: lo veo, me perdono, vuelvo al presente, me prometo, y vuelvo.
// Se entra tocando el trébol del menú (tecla L), o acercándose a una piedra o al trébol del cráter.
// Avisa a quien lleve los niveles con el evento 'dk-buena-accion'. No guarda qué reconoció la persona, solo cuántas veces practicó.
import { THREE, sin, cos, PI, TAU, hypot, damp, mat, malla } from './base.js';
import * as M from './mundo.js'; import * as S from './sonido.js'; import { Joya, VER } from './efectos.js';
import { PREC, tx, L } from './textos.js'; import { DIEZ, CITAS, TB, PUERTAS } from './preceptos.js';
const $ = (i) => document.getElementById(i), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const svg = (p, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${p}</svg>`;
const HOJA = 'M12 11.500C9.200 9.700 7.600 8 7.600 6a2.300 2.300 0 0 1 4.400-.9A2.300 2.300 0 0 1 16.400 6c0 2-1.600 3.700-4.400 5.500z', TREBOL = `<path d="${HOJA}"/><path d="${HOJA}" transform="rotate(120 12 11.500)"/><path d="${HOJA}" transform="rotate(240 12 11.500)"/><path d="M12 11.500c.3 4 1 7 2.800 10"/>`;
const X = '<path d="M5 5l14 14M19 5L5 19"/>', ATRAS = '<path d="M14.500 5l-7 7 7 7"/>';
const PASO = ['<path d="M4 12c2.500-4 5-6 8-6s5.500 2 8 6c-2.500 4-5 6-8 6s-5.500-2-8-6z"/><circle cx="12" cy="12" r="2.500"/>', '<path d="M12 19.500C7 15.500 4.500 12.700 4.500 9.300A3.900 3.900 0 0 1 12 7.800a3.900 3.900 0 0 1 7.500 1.500c0 3.400-2.500 6.200-7.500 10.200z"/>', '<circle cx="12" cy="12" r="1.500"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="8.500"/>', '<path d="M12 21v-9M12 13c-4 0-6-2-6-6 4 0 6 2 6 6zM12 11.500c0-3 1.500-5.500 6-5.500 0 4-2 6-6 6"/>', TREBOL];

let A = null, caja = null, nuc = null, gota = null, junto = -1, br = { value: .5 }, volverFoco = null;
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
#tre{position:absolute;left:50%;top:max(35vh,150px);transform:translateX(-50%);display:flex;align-items:center;gap:9px;min-height:50px;padding:6px 20px 6px 14px;border-radius:26px;background:#0b2a22e0;color:#d9ffe8;font:500 17px var(--m);box-shadow:inset 0 0 0 1px #6df0a477;white-space:nowrap}#tre svg{width:26px;height:26px;fill:none;stroke:var(--v);stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round}
@media (min-aspect-ratio:1/1){#bib .ru{--R:min(25vh,250px)}#tre{top:41vh}}
@media (max-height:480px){#bib .ru{--R:min(36vw,36vh)}#bib .ru>button{font-size:0;min-height:48px;width:48px}#bib .pa{min-height:0}#bib .en{width:120px}}`;

/* ═══ en el mundo ═══ */
const hoja = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-.42, .28, -.62, .52, -.62, .80); s.bezierCurveTo(-.62, 1.16, -.12, 1.20, 0, .88); s.bezierCurveTo(.12, 1.20, .62, 1.16, .62, .80); s.bezierCurveTo(.62, .52, .42, .28, 0, 0); return new THREE.ShapeGeometry(s, 20); };
function sembrar() {
  const c = C0(), y = M.hG(c.x, c.z); gota = new Joya(VER, c.x, y + 2.7, c.z);
  const m = mat({ op: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, u: { k: br }, v: 'out vec2 q;void main(){q=position.xy;vec3 p=position;p.z+=.16*dot(p.xy,p.xy)+.03*sin(T*1.4+p.y*3.);fin((modelMatrix*vec4(p,1.)).xyz);}', f: 'in vec2 q;uniform float k;void main(){float v=smoothstep(.035,.0,abs(q.x))+.5*smoothstep(.03,0.,abs(fract((q.y-abs(q.x)*.7)*6.)-.5)*.16),b=smoothstep(.30,.0,abs(length(q-vec2(0.,.62))-.50));vec3 c=vec3(.10,.95,.45)*(.34+.42*v+.55*b)+vec3(.7,1.,.8)*exp(-dot(q,q)*9.)*.8;sal=vec4(c*k,1.);}' });
  nuc = new THREE.Group(); const g = hoja(); for (let i = 0; i < 3; i++) { const h = malla(g, m, nuc); h.rotation.z = i / 3 * TAU; h.renderOrder = 7; } nuc.position.set(c.x, y + 2.7, c.z); nuc.scale.setScalar(1.5); gota.m.parent.add(nuc);
}
function iniciar(a) { A = a; document.head.append(el(`<style>${CSS}</style>`)); sembrar(); }
export function tick(dt, a) {
  if (!A) iniciar(a); const { J, G, TEN } = A, c = C0(), d = hypot(J.p.x - c.x, J.p.z - c.z), ve = d < 620; nuc.visible = ve; gota.ver(ve); const n = Object.keys(TR()).length;
  if (ve) { gota.upd(G.t, 0); nuc.position.y = gota.m.position.y; nuc.rotation.y = G.t * .35; br.value = damp(br.value, .45 + n * .07 + (d < 7 ? .5 : 0), 2, dt); nuc.updateMatrixWorld(true); }
  let q = -1; if (!abierta() && !J.sen && !G.crear) { if (d < 6 && J.p.y - nuc.position.y < 5) q = 10; else if (d < 80) for (const p of TEN) if (p.p.distanceTo(J.p) < 4.6) { q = p.i; break; } } if (q !== junto) { junto = q; ofrecer(); }
}
function ofrecer() { const v = $('tre'); if (v) v.remove(); if (junto < 0) return; const b = el(`<button id="tre">${svg(junto > 9 ? TREBOL : DIEZ[junto].g)}<span>${tx(junto > 9 ? TB.tit : TB.estudiar)}</span></button>`), i = junto; b.onclick = () => abrir(i > 9 ? undefined : i); $('hud').append(b); }
export function boton(top) { const b = el(`<button id="bPre" class="ib" title="${tx(TB.boton)}" aria-label="${tx(TB.boton)}">${svg(TREBOL)}</button>`); b.onclick = () => abrir(); top.insertBefore(b, top.children[2] || null); if (junto >= 0) ofrecer(); }

/* ═══ la práctica ═══ */
export function abrir(i) {
  if (!A) return; if (!caja) { caja = el('<div id="bib" role="dialog" aria-modal="true" hidden></div>'); document.body.append(caja); } if (caja.hidden) { volverFoco = document.activeElement; A.alAbrir(); } caja.hidden = false; S.encender(); if ($('tre')) $('tre').remove(); junto = -1; S.campana(.14, 261); i === undefined ? rueda() : precepto(i);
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
function rueda() {
  const n = Object.keys(TR()).length, C = vista(null, `<h2>${tx(TB.tit)}</h2><p class="su">${tx(TB.sub)}</p><div class="ru"><div class="nu" style="--k:${.4 + n * .06}">${svg(TREBOL)}</div></div><div class="bo"><button class="ir">${tx(TB.ir)}</button><button class="ma">${tx(TB.maestro)}</button></div>${cita('inicio')}<p class="no">${tx(TB.nota)}</p>`), R = C.querySelector('.ru');
  DIEZ.forEach((p, i) => { const a = i / 10 * TAU - PI / 2, b = el(`<button class="${TR()[i] ? 'ya' : ''}" style="--x:${cos(a).toFixed(3)};--y:${sin(a).toFixed(3)}">${svg(p.g)}<span>${tx(p.n)}</span></button>`); b.onclick = () => { S.cuerda(i, 0, .1); precepto(i); }; R.append(b); });
  C.querySelector('.ir').onclick = () => { cerrar(); const c = C0(); A.viajar(c.x, c.z + 9, c.x, c.z); }; C.querySelector('.ma').onclick = () => maestros(rueda);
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
