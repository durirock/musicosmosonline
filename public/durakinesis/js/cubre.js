/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// cubre.js: de pronto la oscuridad se posa en alguien que ya vivía aquí. El veneno no es el ser: solo lo cubre.
//   odio → un animal · codicia → un árbol · ignorancia → un río, un lago o un ojo de agua
// Se libera como a cualquier veneno, sin golpes. El ser vuelve a ser lo que era y se canta por todos los seres.
// Hay uno a la vez, a la vista de quien camina. Si nadie lo atiende y se aleja, se suelta solo: nada queda castigado.
import { sin, cos, TAU, random, hypot, damp, floor, V, U } from './base.js';
import * as M from './mundo.js'; import * as S from './sonido.js'; import { SOM, Veneno } from './venenos.js'; import { VIDAS } from './vida.js'; import { tx } from './textos.js';
let X = null, Q = null, espera = 55, viejo = 0; export let REFUGIO = null;
const DICE = { odio: { es: 'La oscuridad se posó en un animal.', en: 'Darkness has settled on an animal.' }, codicia: { es: 'La oscuridad se posó en un árbol.', en: 'Darkness has settled on a tree.' }, ignorancia: { es: 'La oscuridad se posó en el agua.', en: 'Darkness has settled on the water.' } };
export const CANTO = { es: 'Que todos los seres de todos los mundos seamos siempre felices', en: 'May all beings in all worlds, all of us, always be happy' };
export function iniciarCubre(ctx) { X = ctx; }
export function sueltaRefugio() { if (REFUGIO && REFUGIO.o) REFUGIO.o.os = 0; REFUGIO = null; if (Q) Q.en = null; espera = 110 + random() * 80; }
export const loboOs = () => !!(REFUGIO && REFUGIO.quieto);
/* quién hay cerca: a la vista, ni encima ni lejos */
const enVista = (x, z) => { const d = hypot(x - X.J.p.x, z - X.J.p.z); return d > 11 && d < 60; };
function busca(tipo) {
  const p = X.J.p; if (tipo === 'odio') { const o = VIDAS.find((k) => k.q && k.t !== 'ave' && k.p && enVista(k.p.x, k.p.z)); if (o) return { o, r: 3, get x() { return o.p.x; }, get z() { return o.p.z; }, get y() { return o.p.y + (o.t === 'cria' ? .75 : 1.15); } }; const a = X.lobo(); if (a && enVista(a.x, a.z)) return { r: 3, quieto: 1, x: a.x, z: a.z, y: a.y + 1.15 }; return null; }
  if (tipo === 'ignorancia') { const o = VIDAS.find((k) => k.t === 'agua' && k.y !== null && enVista(k.x, k.z)); if (o) return { r: 5, x: o.x, z: o.z, y: o.y + .7 }; }
  for (let i = 0; i < 160; i++) { const a = random() * TAU, d = 13 + random() * 40, x = p.x + cos(a) * d, z = p.z + sin(a) * d, h = M.hG(x, z); if (tipo === 'ignorancia') { if (h < -.35 && h > -3) return { r: 11, x, z, y: .75 }; continue; } if (h < .5) continue; let t = null; M.troncos(x, z, (dx, dz) => { if (!t) t = { x: x + dx, z: z + dz }; }); if (t) return { r: 8.5, x: t.x + (p.x - t.x) / d * 1.1, z: t.z + (p.z - t.z) / d * 1.1, y: M.hG(t.x, t.z) + 1.7 }; }
  const o = VIDAS.find((k) => k.t === 'arbol' && k.k >= 1 && enVista(k.x, k.z)); return o ? { r: 4, x: o.x, z: o.z, y: M.hG(o.x, o.z) + 1.7 } : null;
}
export function cubrir(tipo) {
  if (REFUGIO) return false; const r = busca(tipo); if (!r) return false; REFUGIO = r; if (!Q) { Q = new Veneno(0, -9999, tipo, .8); Q.posado = 1; } Q.vestir(tipo); Q.x0 = r.x; Q.z0 = r.z; Q.nacer(); Q.en = r; if (r.o) r.o.os = 1; viejo = 0;
  S.soplo(.22, 130, 2.2); X.texto(tx(DICE[tipo]), 'ver', 4.5); return true;
}
export function cubreUpdate(dt) {
  const o = U.OSC.value[0], J = X.J; if (!REFUGIO) { o.w = damp(o.w, 0, 1.6, dt); if (!J.sen && !X.G.crear) espera -= dt; if (espera < 0 && o.w < .02) { const T = ['odio', 'codicia', 'ignorancia'], i = floor(random() * 3); espera = 20; for (let k = 0; k < 3; k++) if (cubrir(T[(i + k) % 3])) break; } return; }
  const r = REFUGIO; viejo += dt; if (o.w < .02) { o.x = r.x; o.y = r.z; } o.x = r.x; o.y = r.z; o.z = r.r; o.w = damp(o.w, 1 - Q.sa * .85, 1.4, dt); const d = hypot(r.x - J.p.x, r.z - J.p.z); if (d > 170 || viejo > 420 && d > 45) { Q.mu = 1e9; Q.m.visible = false; sueltaRefugio(); }
}
