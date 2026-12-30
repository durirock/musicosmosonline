/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// verbo.js: el texto modula el universo. Cada enseñanza de la trenza (linajes.js) es también un estado del mundo:
// al aparecer o al tocarla en la biblioteca, cambian un rato el viento, la niebla, la luz, el color, el sonido y las flores.
// En su hebra zen (z) el mundo se aquieta; en su hebra aikido (a) se mueve; con las dos (u), late.
// Lo que ya se vivió no se borra: donde apareció una línea quedan flores, y con cada una la luz del mundo gana un poco.
// 'nada' es el guiño a La Belle Verte (Coline Serreau, 1996): el mundo se desconecta y queda la vida simple.
import { V, sin, cos, exp, max, min, TAU, mix, ss, damp, random, U, QUIETO } from './base.js';
import * as M from './mundo.js'; import * as S from './sonido.js'; import { REV } from './render.js'; import { soplar } from './natura.js'; import { chispa, CAL_, AIK, VER } from './efectos.js';
const ORO = V(1, .72, .34);
/* vie: viento · nie: densidad de la niebla · luz · cie: luz del cielo en la sombra · col: color · br: resplandor · mus y nat: música y naturaleza (1 = como estaba) */
const BASE = { vie: 1, nie: 1, luz: 1, cie: 1, col: 1, br: 1, mus: 1, nat: 1 };
const ESTADOS = {
  eje: { vie: .1, nie: 1.25, luz: 1.12, br: 1.25, mus: .45 },
  manos: { vie: .5, cie: .72, luz: .86, br: 1.5, mus: .5 },
  aliento: { mus: .3, nat: 1.25 },
  mirada: { nie: .22, luz: 1.12, cie: 1.12, col: 1.22, mus: .5 },
  otro: { nie: 1.7, br: 1.9, cie: 1.35, col: 1.08, mus: .6 },
  pregunta: { vie: .3, col: .28, luz: .9, mus: 0, nat: 1.5 },
  mundo: { luz: 1.2, cie: 1.08, col: 1.26, br: 1.12, vie: 1.3 },
  voto: { luz: 1.16, cie: 1.2, col: 1.2, br: 1.35, mus: .5, nat: 1.3 },
  nada: { vie: 1.2, col: 1.18, luz: 1.1, cie: 1.1, mus: 0, nat: 1.5 },
};
const m = { ...BASE }; let X = null, act = null, t = 0, dur = 0, hebra = 'u', tC = 0, tF = 0, fase = 0;
const o = V(), v = V(), TINTE = { z: CAL_, a: AIK, u: VER };
export const viviendo = () => act;
/* k: qué enseñanza · h: z, a o u · s: cuánto dura */
export function encarnar(k, h = 'u', s = 26) {
  if (!ESTADOS[k]) return; act = k; hebra = h; t = 0; dur = s; tC = tF = fase = 0;
  if (k === 'nada') soplar(); else if (k === 'pregunta') S.campana(.3, 98); else if (k === 'eje') S.voz('o', 0, 5, .3); else if (k === 'aliento') S.voz('a', 0, 4, .25); else if (k === 'otro') { S.voz('u', 0, 5, .25); S.voz('a', 4, 5, .16); } else if (k === 'mundo') S.campana(.24, 261); else S.campana(.14, 196);
}
export function soltar() { if (act) dur = min(dur, t + 2.5); }
/* después de la luz del día y del cielo real: los modula, no los reemplaza. n: cuántas líneas se han vivido, de 0 a 1 */
export function verboUpdate(dt, x, n = 0) {
  X = x; const q = act ? ESTADOS[act] : BASE; if (act) { t += dt; if (t > dur) act = null; }
  for (const k in BASE) m[k] = damp(m[k], (q[k] ?? 1), act ? .9 : .5, dt);
  let luz = m.luz * (1 + .10 * n), nie = m.nie, vie = m.vie, cie = m.cie;
  if (act === 'aliento') { fase += dt; const r = ss(0, .42, (fase / 9) % 1) * ss(1, .5, (fase / 9) % 1), k = ss(0, 3, t) * ss(0, 3, dur - t); if (hebra !== 'a') { luz *= 1 + (r - .4) * .34 * k; nie *= 1 + (.5 - r) * .9 * k; } if (hebra !== 'z') vie *= mix(1, .15 + r * 2.4, k); X.G.aliento = r * k; } else X.G.aliento = 0;
  U.SC.value.multiplyScalar(luz); U.A1.value.multiplyScalar(cie); U.A2.value.multiplyScalar(cie); U.FG.value.x *= nie; U.VIE.value *= vie; REV.sat.value *= m.col * (1 + .08 * n); REV.br.value *= m.br; S.ceder(m.mus, m.nat); if (act) mover(dt);
}
/* las partículas y las flores que cada enseñanza trae consigo */
function mover(dt) {
  const { J, GENTE } = X, c = TINTE[hebra], p = J.p, vivo = ss(0, 2, t) * ss(0, 3, dur - t); if (QUIETO || vivo < .05) return; tC += dt * vivo; tF -= dt; const cada = (s, f) => { let i = 0; while (tC > s && i++ < 6) { tC -= s; f(); } if (tC > s) tC = 0; };
  if (act === 'eje') cada(.05, () => { const a = random() * TAU, r = .5 + random() * .5, sube = hebra === 'a' ? 1 : hebra === 'z' ? -1 : random() < .5 ? 1 : -1; chispa(o.set(p.x + cos(a) * r, p.y + (sube > 0 ? 0 : 4.5), p.z + sin(a) * r), v.set(0, sube * 2.6, 0), sube > 0 ? AIK : CAL_, 2, .035); });
  else if (act === 'manos') cada(.045, () => { const a = t * (hebra === 'z' ? .6 : 2.4) + random() * .5, r = .42, y = J.sen ? .45 : 1.02; for (const s of [0, Math.PI]) chispa(o.set(p.x + cos(a + s) * r, p.y + y + (hebra === 'z' ? 0 : .06 * sin(t * 38)), p.z + sin(a + s) * r), v.set(0, .05, 0), s ? AIK : CAL_, 1.1, .045); });
  else if (act === 'aliento') cada(.06, () => { const a = random() * TAU, r = 3 + random() * 9, k = (X.G.aliento || 0) > .5 ? -1 : 1; chispa(o.set(p.x + cos(a) * r, p.y + .3 + random() * 2.5, p.z + sin(a) * r), v.set(cos(a) * k * 1.3, .15, sin(a) * k * 1.3), c, 2.4, .04); });
  else if (act === 'otro') cada(.05, () => { let g = null; const L = GENTE.filter((q) => q.d < 45 && q.p.root.visible); if (L.length) g = L[random() * L.length | 0]; const a = random() * TAU; o.set(p.x + cos(a) * .35, p.y + .5 + random(), p.z + sin(a) * .35); if (g) { v.copy(g.p.pos).sub(p); const d = max(1, v.length()); v.multiplyScalar(min(9, d * 1.1) / d); v.y += .5; } else v.set(cos(a) * 2.4, .3, sin(a) * 2.4); chispa(o, v, random() < .5 ? CAL_ : AIK, 2.4, .05); });
  else if (act === 'mundo' || act === 'voto' || act === 'nada') { cada(.09, () => { const a = random() * TAU, r = 2 + random() * 14; chispa(o.set(p.x + cos(a) * r, max(M.hG(p.x + cos(a) * r, p.z + sin(a) * r), 0) + .2, p.z + sin(a) * r), v.set(0, .5 + random() * .5, 0), random() < .6 ? ORO : VER, 3, .045); }); if (tF < 0) { tF = 1.1; const r = 2 + t * .8, a = t * 2.4; if (M.hG(p.x + cos(a) * r, p.z + sin(a) * r) > .3) M.florecer(p.x + cos(a) * r, p.z + sin(a) * r, 3 + t * .14); } }
}
