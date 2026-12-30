/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// luces.js: mientras alguien se sienta, otro entrena. Una luz magenta llega de lejos, se mueve cerca del cojín como quien practica
// una forma, y se detiene a respirar. Al levantarse, dos luces suben trenzadas y se van. No se explica en el mundo.
import { V, sin, cos, PI, TAU, mix, ss, max } from './base.js';
import * as M from './mundo.js'; import * as S from './sonido.js'; import { chispa, Esfera, CAL_, AIK } from './efectos.js';
let a = null, b = null, t = 0, fin = -1, tC = 0, antes = 0; const c = V(), p = V(), v = V(), q = V();
/* la forma: avanza en ocho, entra, corta y se aquieta. s: segundos desde que llegó */
function forma(s, o) {
  const w = s % 21, f = floor8(w), an = f * TAU + (s / 21 | 0) * 1.1, r = 1.55 + .35 * sin(an * 2);
  o.set(cos(an) * r, 1.05 + .5 * sin(an * 3) * (1 - ss(15, 17, w)), sin(an * 2) * 1.0 + sin(an) * .9);
}
const floor8 = (w) => (w < 16 ? (w - sin(w * PI / 2) * .5) / 16 : 1); // cada dos segundos un impulso y una pausa; al final, cinco segundos quieta
function estela(o, col, dt, k) { tC += dt; while (tC > .035) { tC -= .035; chispa(o, v.set((Math.random() - .5) * .15, .04, (Math.random() - .5) * .15), col, 1.3, .035 * k); } }
export const hayLuz = () => !!a && a.m.visible;
export function lucesUpdate(dt, { J }) {
  const s = J.sen && !J.kin ? J.senT || 0 : 0;
  if (J.sen) { fin = -1; if (s < 25 || J.nada) { t = 0; if (a) a.poner(0); if (b) b.poner(0); antes = 1; return; }
    if (!a) { a = new Esfera(AIK, .7); b = new Esfera(CAL_, .7); } if (!t) { c.copy(J.p); S.cuerda(4, 1, .035); } t += dt; b.poner(0);
    const l = ss(0, 9, t); forma(max(0, t - 5), p); q.set(cos(t * .35) * 34, 9 + 3 * sin(t * .5), sin(t * .35) * 34 - 12); p.lerp(q, 1 - l); a.p.copy(c).add(p); a.p.y = max(a.p.y, max(M.hG(a.p.x, a.p.z), 0) + .5); a.poner(.085 + .012 * sin(t * 1.4), .8 * ss(0, 2, t)); estela(a.p, AIK, dt, l); return;
  }
  if (antes && t > 0) { fin = 0; q.copy(a.p).sub(c); } antes = 0; t = 0; if (fin < 0 || !a) return;
  fin += dt; const k = ss(0, 2.2, fin), an = fin * 2.3, r = mix(1.15, .4, ss(1, 8, fin)), y = 1.1 + fin * fin * .1, br = ss(9, 6, fin); if (fin > 9) { fin = -1; a.poner(0); b.poner(0); return; }
  p.set(cos(an) * r, y, sin(an) * r); a.p.copy(c).add(v.copy(q).lerp(p, k)); b.p.copy(c).add(p.set(-cos(an) * r, y, -sin(an) * r)); a.poner(.085, br); b.poner(.085 * k, br); if (br > .2) { estela(a.p, AIK, dt * .5, 1); estela(b.p, CAL_, dt * .5, 1); }
}
