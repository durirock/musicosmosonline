/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// poderes.js: el árbol de poderes y las ocho casillas. Cada anillo da una semilla; con una semilla se abre un poder o se profundiza (hasta 3).
// Se arrastra a una casilla (o se toca el poder y luego la casilla) y se usa con 1–8 o con el dedo.
import { tx, UI } from './textos.js';
const p = (id, r, x, y, niv, req, ki, cd, ic, es, en, des, den, o = {}) => ({ id, r, x, y, niv, req, ki, cd, ic, n: { es, en }, d: { es: des, en: den }, ...o });
export const POD = [
  // ENERGÍA (calipso): lo que se junta y se suelta
  p('esfera', 'z', 0, 0, 1, [], 8, .3, 'M12 7.500a4.500 4.500 0 1 0 .01 0M4 5c-1.500 5 0 10.500 4 14M20 5c1.500 5 0 10.500-4 14', 'Esfera', 'Sphere', 'Mantén para juntar ki entre las manos; suelta para lanzarlo.', 'Hold to gather ki between your hands; release to throw it.', { man: 1, gratis: 1 }),
  p('atraer', 'z', 1, 0, 2, [], 3, 0, 'M5 19c1-6 4-9 9-10M5 19c4-1 7-1 9-3M15.500 4.500l4.500 1.500-.500 4.500-4 1.500-2.500-3.500z', 'Atraer', 'Draw', 'Mantén: una piedra, o alguien, flota hacia donde miras.', 'Hold: a stone, or a person, floats where you look.', { man: 1 }),
  p('enjambre', 'z', 0, 1, 3, ['esfera'], 22, 5, 'M7 7a2.500 2.500 0 1 0 .01 0M16.500 5.500a2 2 0 1 0 .01 0M13 14a3 3 0 1 0 .01 0M5 17a1.500 1.500 0 1 0 .01 0', 'Enjambre', 'Swarm', 'Muchas esferas pequeñas que buscan su lugar.', 'Many small spheres that find their own way.'),
  p('volar', 'z', 1, 1, 2, [], 0, .3, 'M12 21V8M12 8c-1-3-4-4.500-9-4 1 5 4 7.500 9 7.500M12 8c1-3 4-4.500 9-4-1 5-4 7.500-9 7.500', 'Volar', 'Fly', 'Suelta el suelo. Más hondo, más rápido.', 'Let go of the ground. The deeper, the faster.'),
  p('ola', 'z', 0, 2, 5, ['enjambre'], 45, 9, 'M3 10l5-3v10l-5-3zM8 9h13M8 12h13M8 15h13', 'La gran ola', 'The great wave', 'Todo el ki en un solo rayo. Es la técnica que tantos quisimos hacer.', 'All your ki in a single beam. The technique so many of us longed to do.'),
  p('sol', 'z', 1, 2, 8, ['ola', 'volar'], 70, 24, 'M12 8a4 4 0 1 0 .01 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', 'Pequeño sol', 'Little sun', 'Un sol nace sobre ti y despierta todo lo que toca.', 'A sun is born above you and wakes all it touches.'),
  // CUERPO Y BASTÓN (magenta): lo que se entrena
  p('baston', 'a', 0, 0, 1, [], 0, 0, 'M4.500 20.500L19.500 3.500M9 8.500c2 0 4 1 5.500 3M7.500 13c1.500 0 3 .700 4 2', 'Bastón', 'Staff', 'Una forma de ocho posturas. Encadénalas con calma: el ritmo la enciende.', 'A form of eight postures. Link them calmly: rhythm lights it up.', { gratis: 1 }),
  p('girar', 'a', 1, 0, 2, [], 10, 2.500, 'M19 12a7 7 0 1 1-3-5.700M16 2.500v4h-4M12 10a2 2 0 1 0 .01 0', 'Girar', 'Turn', 'No choques: gira. Lo que venía contra ti sigue contigo, hecho luz.', 'Do not clash: turn. What came at you goes on with you, turned to light.'),
  p('entrar', 'a', 0, 1, 3, ['baston'], 12, 2.500, 'M4 12h14M12 6l6 6-6 6M3 7h4M3 17h4', 'Entrar', 'Enter', 'Un paso que atraviesa. El centro de la tormenta está quieto.', 'A step that goes through. The center of the storm is still.'),
  p('raiz', 'a', 1, 1, 4, ['girar'], 24, 7, 'M12 3v9M12 12c-1 4-4 5-8 8M12 12c1 4 4 5 8 8M12 12v9', 'Raíz', 'Root', 'Pisas, y la tierra responde en un círculo.', 'You step, and the earth answers in a circle.'),
  p('remolino', 'a', 0, 2, 6, ['entrar'], 34, 10, 'M12 12c0-2 3-2 3 .500 0 3.500-6 3.500-6-.500 0-5 9.500-5 9.500 1 0 7-14 7-14-1C4.500 5 11 2.500 15 4', 'Remolino', 'Whirl', 'El bastón gira hasta ser un disco de viento.', 'The staff spins until it is a disc of wind.'),
  // CUIDADO (verde): lo que se da
  p('brote', 'v', 0, 0, 1, [], 14, 4, 'M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6M12 15c0-3-2.500-5-6.500-5 0 3.500 2.500 5 6.500 5', 'Brote', 'Sprout', 'Sana el suelo y a quienes están cerca: florece y devuelve ki.', 'Heals the ground and those nearby: it flowers and gives ki back.', { gratis: 1 }),
  p('nino', 'v', 1, 0, 1, [], 0, .8, 'M12 4.500a3.500 3.500 0 1 0 .01 0M8 20l1.500-7h5L16 20M5 10l4.500 3M19 10l-4.500 3', 'Ser niño', 'Be a child', 'Vuelve a ser niño, o a crecer, cuando quieras. Hay semillas que solo un niño ve.', 'Be a child again, or grow, whenever you want. Some seeds only a child can see.', { gratis: 1 }),
  p('baculo', 'v', 2, 0, 1, [], 0, .5, 'M9 21L13.500 3M13.500 3c2-1 4 .500 3 2.500-.700 1.300-2.500 1-2.500 0M5 21h8', 'Báculo', 'Walking staff', 'Para caminar, no para pelear. Donde se apoya, algo brota.', 'For walking, not for fighting. Where it rests, something sprouts.', { gratis: 1 }),
  p('ascenso', 'v', 0, 1, 3, ['brote'], 0, 45, 'M12 21c-5 0-7-3.500-7-7 0-4 3-5 3-9 3 1 4 3 4 5 1-1 1.500-2 1.500-3.500 3 2 5.500 4.500 5.500 8 0 3.500-2 6.500-7 6.500z', 'Ascenso', 'Ascent', 'Por un rato tu ki se desborda. No nace de la rabia guardada, sino de la quietud.', 'For a while your ki overflows. It is born not of stored anger but of stillness.'),
  p('manto', 'v', 1, 1, 4, ['brote'], 26, 14, 'M12 3a9 9 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0', 'Manto', 'Mantle', 'Una esfera de calma para ti y quien esté adentro.', 'A sphere of calm for you and whoever is inside.'),
  p('canto', 'v', 0, 2, 7, ['ascenso', 'manto'], 40, 25, 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 8.500c2 2 2 5 0 7M18.500 6c3.300 3.300 3.300 8.700 0 12', 'Canto', 'Chant', 'Las cinco vocales. Quien escucha se llena.', 'The five vowels. Whoever hears is filled.'),
  // OTROS CUERPOS (blanco)
  p('lobo', 'n', 0, 0, 3, [], 0, .8, 'M4 5l4 3h8l4-3-1 9-7 6-7-6zM9.500 12v.500M14.500 12v.500M10.500 16h3', 'Lobo', 'Wolf', 'Correr con cuatro patas.', 'Run on four legs.'),
  p('mar', 'n', 1, 0, 3, [], 0, .8, 'M3 14c3-6 9-8 15-5l3-2-.500 5c-3 5-9 6-13 3l-2 3zM12 8l-1-4', 'Delfín', 'Dolphin', 'El mar por dentro.', 'The sea from within.'),
  p('ave', 'n', 0, 1, 4, ['lobo'], 0, .8, 'M2 8c4-2 7-1 10 4 3-5 6-6 10-4-4 0-6 3-7.500 8L12 19l-2.500-3C8 11 6 8 2 8z', 'Cóndor', 'Condor', 'El aire también sostiene.', 'Air holds you, too.'),
];
export const PID = Object.fromEntries(POD.map((q) => [q.id, q])); export const RAMAS = [['z', { es: 'Energía', en: 'Energy' }], ['a', { es: 'Cuerpo y bastón', en: 'Body and staff' }], ['v', { es: 'Cuidado', en: 'Care' }], ['n', { es: 'Otros cuerpos', en: 'Other bodies' }]];
export const ico = (q) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${q.ic.replace(/(\d*\.\d*?)0+(?=\D|$)/g, (m, a) => a)}"/></svg>`;
/* estado: rango por poder y casillas. ctx: {nivel(), usar(id, on), rango cambia → guardar()} */
export const EP = { r: { esfera: 1, baston: 1, brote: 1, nino: 1, baculo: 1 }, c: ['esfera', 'baston', 'brote', 'nino', 'baculo', null, null, null], cd: {} };
let X = null, sel = null; const $ = (i) => document.getElementById(i);
export const rango = (id) => EP.r[id] || 0;
export const semillas = () => { let g = 0; for (const k in EP.r) g += EP.r[k] - (PID[k] && PID[k].gratis ? 1 : 0); return Math.max(0, X.nivel() - 1 + X.extra() - g); };
const tope = (q) => (q.r === 'n' || q.id === 'nino' || q.id === 'baculo' ? 1 : 3);
export const abrible = (q) => X.nivel() >= q.niv && q.req.every((k) => rango(k)) && semillas() > 0 && rango(q.id) < tope(q);
export function iniciar(ctx, g) { X = ctx; if (g && g.r) { for (const k in g.r) if (PID[k]) EP.r[k] = g.r[k]; if (Array.isArray(g.c)) EP.c = g.c.map((k) => (PID[k] ? k : null)).concat(Array(8).fill(null)).slice(0, 8); } barra(); }
export function barra() {
  const B = $('barra'); B.innerHTML = EP.c.map((k, i) => { const q = PID[k]; return `<button class="cas ${q ? q.r : 'va'}" data-i="${i}" ${q ? `title="${tx(q.n)}" aria-label="${tx(q.n)}"` : `aria-label="${i + 1}"`}>${q ? ico(q) : ''}<i></i><u>${i + 1}</u></button>`; }).join('');
  B.querySelectorAll('.cas').forEach((b) => { const i = +b.dataset.i; let on = false; const a = (e) => { e.preventDefault(); if (sel) { poner(sel, i); return; } on = true; try { b.setPointerCapture(e.pointerId); } catch (x) { } X.usar(EP.c[i], 1); }, f = () => { if (on) { on = false; X.usar(EP.c[i], 0); } }; b.addEventListener('pointerdown', a); b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); b.addEventListener('contextmenu', (e) => e.preventDefault()); });
}
export function refrescar(ki, activo) { const b = $('barra').children; for (let i = 0; i < b.length; i++) { const q = PID[EP.c[i]]; if (!q) continue; const c = EP.cd[q.id] || 0; b[i].style.setProperty('--cd', c > 0 ? Math.min(1, c / q.cd).toFixed(3) : 0); b[i].classList.toggle('sin', q.ki > ki + .5); b[i].classList.toggle('ac', activo(q.id)); } }
export const enfriar = (dt) => { for (const k in EP.cd) if (EP.cd[k] > 0) EP.cd[k] -= dt; };
function poner(id, i) { const j = EP.c.indexOf(id); if (j >= 0) EP.c[j] = EP.c[i]; EP.c[i] = id; soltar(); X.guardar(); barra(); if ($('arb')) pintar(); }
function soltar() { sel = null; document.body.classList.remove('eli'); }
export function abrir(id) { const q = PID[id]; if (!abrible(q)) return false; const n = rango(id); EP.r[id] = n + 1; if (!n) { const v = EP.c.indexOf(null); if (v >= 0 && !EP.c.includes(id)) EP.c[v] = id; } X.guardar(); X.alAbrir(q, n + 1); barra(); return true; }
let foco = null;
export function panelArbol(C) { C.innerHTML = `<h2>${tx({ es: 'Árbol de poderes', en: 'Tree of powers' })}</h2><div id="arb"></div>`; soltar(); foco = foco || 'esfera'; pintar(); document.body.classList.add('arbol'); }
export const cerrarArbol = () => { soltar(); document.body.classList.remove('arbol'); };
function pintar() {
  const n = X.nivel(), s = semillas(), A = $('arb'); if (!A) return; const q = PID[foco], rq = rango(foco);
  A.innerHTML = `<p class="se"><b>${n}</b> ${tx(UI.anillos).toLowerCase()} · <b>${s}</b> ${tx({ es: s === 1 ? 'semilla por plantar' : 'semillas por plantar', en: s === 1 ? 'seed to plant' : 'seeds to plant' })}</p><div class="ra">${RAMAS.map(([r, t]) => { const L = POD.filter((k) => k.r === r), H = Math.max(...L.map((k) => k.y)) + 1, A_ = (Math.max(...L.map((k) => k.x)) + 1) * 92; const ln = L.flatMap((k) => k.req.map((o) => { const a = PID[o]; return `<path d="M${a.x * 92 + 46} ${a.y * 98 + 36}C${a.x * 92 + 46} ${a.y * 98 + 86},${k.x * 92 + 46} ${k.y * 98 - 14},${k.x * 92 + 46} ${k.y * 98 + 36}" class="${rango(k.id) ? 'si' : ''}"/>`; })).join(''); return `<section class="${r}"><h3>${tx(t)}</h3><div class="li" style="height:${H * 98}px;width:${A_}px"><svg width="${A_}" height="${H * 98}">${ln}</svg>${L.map((k) => { const g = rango(k.id); return `<button class="po ${g ? 'ti' : abrible(k) ? 'pu' : 'no'} ${k.id === foco ? 'fo' : ''}" data-id="${k.id}" style="left:${k.x * 92 + 14}px;top:${k.y * 98 + 4}px" aria-label="${tx(k.n)}">${ico(k)}<span>${tx(k.n)}</span><em>${g ? '●'.repeat(g) + '○'.repeat(Math.max(0, tope(k) - g)) : k.niv}</em></button>`; }).join('')}</div></section>`; }).join('')}</div>
  <div class="de ${q.r}"><div><b>${tx(q.n)}</b><p>${tx(q.d)}</p><small>${q.ki ? `ki ${q.ki}` : ''}${q.ki && q.cd > 1 ? ' · ' : ''}${q.cd > 1 ? `${q.cd} s` : ''}${n < q.niv ? ` · ${tx({ es: `se abre con ${q.niv} anillos`, en: `opens at ${q.niv} rings` })}` : ''}${q.req.some((k) => !rango(k)) ? ` · ${tx({ es: 'pide', en: 'needs' })} ${q.req.filter((k) => !rango(k)).map((k) => tx(PID[k].n)).join(', ')}` : ''}</small></div>${abrible(q) ? `<button id="plan">${rq ? tx({ es: 'Profundizar', en: 'Deepen' }) : tx({ es: 'Abrir', en: 'Open' })}</button>` : rq ? `<button id="colo">${tx({ es: 'Poner en casilla', en: 'Place in slot' })}</button>` : ''}</div><p class="nt">${tx({ es: 'Arrastra un poder a una casilla de abajo, o tócalo y luego toca la casilla.', en: 'Drag a power to a slot below, or tap it and then tap the slot.' })}</p>`;
  const b = $('plan'), c = $('colo'); if (b) b.onclick = () => { abrir(foco); pintar(); }; if (c) c.onclick = () => { sel = foco; document.body.classList.add('eli'); };
  A.querySelectorAll('.po').forEach((e) => arrastrar(e, e.dataset.id));
}
function arrastrar(e, id) {
  let f = null, x0 = 0, y0 = 0; e.addEventListener('pointerdown', (v) => { x0 = v.clientX; y0 = v.clientY; try { e.setPointerCapture(v.pointerId); } catch (x) { } f = 0; });
  e.addEventListener('pointermove', (v) => { if (f === null) return; if (!f) { if (Math.hypot(v.clientX - x0, v.clientY - y0) < 9 || !rango(id)) return; f = document.createElement('div'); f.className = 'fant ' + PID[id].r; f.innerHTML = ico(PID[id]); document.body.append(f); document.body.classList.add('eli'); } f.style.transform = `translate(${v.clientX - 28}px,${v.clientY - 28}px)`; });
  const fin = (v) => { if (f) { f.remove(); const t = document.elementFromPoint(v.clientX, v.clientY), c = t && t.closest && t.closest('.cas'); soltar(); f = null; if (c) return poner(id, +c.dataset.i); } else if (f === 0 && v.type === 'pointerup') { foco = id; f = null; pintar(); } f = null; }; e.addEventListener('pointerup', fin); e.addEventListener('pointercancel', fin); e.addEventListener('keydown', (v) => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); v.stopPropagation(); foco = id; pintar(); } });
}
