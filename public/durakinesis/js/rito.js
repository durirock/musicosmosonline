/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// rito.js: cómo se llega al cojín, y los grupos que ya están sentados en el valle.
// Antes de zazen: reverencia hacia el cojín, media vuelta por la derecha, reverencia hacia la sangha, y recién entonces sentarse.
import { sin, cos, PI, TAU, abs, min, max, hypot, sqrt, atan2, cl, mix, ss, damp, angd, V, CAL } from './base.js';
import { cojinMalla } from './cuerpo.js'; import * as M from './mundo.js';

const GRU = [], YO_ = { c: null, s: null, k: 0 }; let D, R = null, unido = null, tG = 0, cerca = null;
const v0 = V();

function cojin(brilla) { const m = cojinMalla(); m.material.uniforms.br.value = brilla; return m; }
function poner(c, x, z, yaw, e = 1) { c.position.set(x, max(M.suelo(x, z), M.hG(x, z) < 0 ? 0 : -99), z); c.rotation.y = yaw; c.scale.setScalar(max(e, .001)); c.updateMatrixWorld(); }

/* un claro parejo cerca de (ax, az): sin árboles, casas ni piedras */
function claro(ax, az, R_) {
  let b = null; for (let i = 0; i < 90; i++) { const r = sqrt(i / 90) * R_, a = i * 2.39996, x = ax + cos(a) * r, z = az + sin(a) * r, h = M.hG(x, z); if (h < 1.2) continue; let c = r * .012, no = 0; for (let j = 0; j < 8 && !no; j++) { const q = j / 8 * TAU, X = x + cos(q) * 3, Z = z + sin(q) * 3; c += abs(M.hG(X, Z) - h) / 8 * 3; M.troncos(X, Z, () => { no = 1; }); } if (no) continue; M.troncos(x, z, () => { no = 1; });
    M.rocasCerca(x, z, (q) => { if (hypot(q[0] - x, q[2] - z) < q[3] + 3.6) no = 1; }); for (const q of M.CASAS) if (hypot(q.x - x, q.z - z) < hypot(q.w, q.d) / 2 + 4) no = 1; for (const q of GRU) if (hypot(q.cx - x, q.cz - z) < 30) no = 1; for (const g of D.GENTE) if (g.m !== 'surca' && !g.nomada && hypot(g.x0 + cos(g.y0) * g.r - x, g.z0 + sin(g.y0) * g.r - z) < 5) no = 1; for (const q of D.obst || []) if (hypot(q.x - x, q.z - z) < 4.5) no = 1; if (hypot(x, z) < 16 || no) continue; if (!b || c < b.c) b = { c, x, z }; }
  return b;
}
export function crearRito(d) {
  D = d; const L = M.LUG, n = [2, 3, 4][CAL.q], gente = [3, 4, 4][CAL.q];
  for (const [x, z, r] of [[L.llegada.x - 20, L.llegada.z - 14, 26], [L.aldea.x + 20, L.aldea.z + 24, 34], [L.playa.x, L.playa.z, 24], [L.bosque.x, L.bosque.z, 20]].slice(0, n)) {
    const c = claro(x, z, r); if (!c) continue; const g = { cx: c.x, cz: c.z, r: 2.55, gente: [], libres: [] }, tot = gente + 2, a0 = atan2(L.arbol.z - c.z, L.arbol.x - c.x) + PI;
    for (let i = 0; i < tot; i++) { const a = a0 + i / tot * TAU, X = c.x + cos(a) * g.r, Z = c.z + sin(a) * g.r, y = atan2(-cos(a), -sin(a)); if (i === 0 || i === tot >> 1) { const m = cojin(.6); poner(m, X, Z, y); g.libres.push({ x: X, z: Z, a, yaw: y, m, gru: g }); } else { const p = new D.Alguien('zazen', X, Z, y); p.brilla = 1; p.ar = { cx: c.x, cz: c.z, a, r: g.r }; g.gente.push(p); } }
    GRU.push(g);
  }
  YO_.c = cojin(.25); YO_.c.visible = false;
}
export const grupos = () => GRU; /* desde que se pide sentarse hasta que se sienta */ export const llega = () => !!R; export const enRito = () => R && R.f !== 'cae';

const dirDe = (yaw) => [sin(yaw), cos(yaw)];
function asiento() {
  const { J } = D, p = J.p; if (hypot(p.x, p.z - 9.2) < 6.5) return { x: 0, z: 9.2, yaw: PI, cx: 0, cz: 0, r: 9.2, arbol: 1 };
  let b = null, q = 10; for (const g of GRU) for (const l of g.libres) { const d = hypot(l.x - p.x, l.z - p.z); if (d < q && abs(M.hG(l.x, l.z) - p.y) < 4) { q = d; b = l; } } if (b) return { x: b.x, z: b.z, yaw: b.yaw, cx: b.gru.cx, cz: b.gru.cz, r: b.gru.r, gru: b.gru, l: b };
  const [s, c] = dirDe(J.yaw); return { x: p.x + s * .38, z: p.z + c * .38, yaw: J.yaw + PI, solo: 1 };
}
/* el camino hasta quedar de pie frente al cojín, rodeando la rueda sin atravesar a nadie */
function camino(s) {
  const { J } = D, [dx, dz] = dirDe(s.yaw), P = { x: s.x + dx * .38, z: s.z + dz * .38 }; s.px = P.x; s.pz = P.z; if (s.solo) return []; const via = [], a1 = atan2(s.z - s.cz, s.x - s.cx), r0 = hypot(J.p.x - s.cx, J.p.z - s.cz); if (r0 > s.r - .4) { let a = atan2(J.p.z - s.cz, J.p.x - s.cx), d = angd(a, a1), lado = d > 0 ? -1 : 1; const R_ = s.r + 1.1, fin = a1 + lado * .75 / s.r; while (abs(angd(a, a1)) > .5 && via.length < 12) { a += Math.sign(d) * .4; via.push({ x: s.cx + cos(a) * R_, z: s.cz + sin(a) * R_ }); } via.push({ x: s.cx + cos(fin) * R_, z: s.cz + sin(fin) * R_ }, { x: s.cx + cos(fin) * (s.r - .55), z: s.cz + sin(fin) * (s.r - .55) }); } via.push(P); return via;
}
/* C, el botón o el mando. Durante el rito, un segundo toque lo abrevia y se sienta */
export function sentarse() {
  const { J, sentar, levantar, cambiar } = D; if (J.sen) return levantar(); if (R) { if (R.f === 'cae') R = null; else if (R.f !== 'baja') pasa('baja'); return; } if (J.nada || J.hondo) return;
  if (J.forma) cambiar(''); J.vuela = false; J.bo = false; D.cerrar(); R = { f: 'cae', t: 0 }; D.botones();
}
/* si el grupo andaba en kinhin, cada quien vuelve a su cojín para recibirte */
function vuelven(g) { D.J.senT = 0; R.espera = g; for (const p of g.gente) { p.con_ = p.ar || p.con_; p.ar = null; p.conmigo = 1; if (p.kin) { p.kin = 0; const o = p.con_, x = o.cx + cos(o.a) * o.r, z = o.cz + sin(o.a) * o.r; p.des = { x, z, v: 1.5, f: (q) => { q.p.yaw += angd(q.p.yaw, atan2(o.cx - x, o.cz - z)) * .5; } }; } } }
const sigue = (g) => { for (const p of g.gente) if (p.con_) { p.ar = p.con_; p.con_ = null; p.conmigo = 0; p.kin = 0; } };
function empieza() { const s = asiento(); R.s = s; R.via = camino(s); R.y0 = D.J.yaw; if (s.gru) vuelven(s.gru); if (s.l) YO_.c.visible = false; else { YO_.s = s; YO_.k = 0; } pasa(R.via.length ? 'ir' : 'cojin'); }
function pasa(f) { const { J, S } = D; R.f = f; R.t = 0; R.y0 = J.yaw; R.x0 = J.p.x; R.z0 = J.p.z; R.son = 0; if (f === 'vuelta') R.y0 = R.s.yaw + PI; if (f === 'ir') R.v = 0; if (f === 'baja') S.soplo(.05, 420, 1.6); }
export function cancelar() { if (!R) return; if (R.s && !R.s.l) YO_.va = 1; if (R.espera) sigue(R.espera); R = null; D.J.v.set(0, 0, 0); D.botones(); }
const incl = (t) => ss(.55, 1.25, t) * (1 - ss(1.75, 2.45, t));

/* un cuadro del rito. Devuelve true mientras gobierna el cuerpo */
export function paso(dt, l) {
  if (!R) return false; const { J, yo, G, S } = D; R.t += dt;
  if (R.f === 'cae') { if (l > .5 || J.vuela || J.nada || J.forma || R.t > 7) { cancelar(); return false; } if (!J.suelo || J.gT > 0) return false; /* primero termina el saludo en curso */ empieza(); }
  const s = R.s; if (l > .5 || J.vuela || J.nada || J.forma || J.cargando || J.lanza > 0 || J.mueve || J.gT > 0 || J.bo || J.rayo > 0 || J.emp > 0 || J.rem > 0 || !J.suelo || J.sen || hypot(J.p.x - s.x, J.p.z - s.z) > 24) { cancelar(); return false; }
  let m = 'quieto', v = 0, x = {}; const t = R.t, gira = (a, k) => { J.yaw += angd(J.yaw, a) * min(1, dt * k); };
  if (R.f === 'ir') { const p = R.via[0], dx = p.x - J.p.x, dz = p.z - J.p.z, d = hypot(dx, dz), ult = R.via.length === 1; R.v = damp(R.v, ult ? min(1.5, d * 2.2 + .25) : 1.75, 5, dt); if (d < (ult ? .07 : .45)) { R.via.shift(); if (!R.via.length) pasa('cojin'); } else { const q = min(d, R.v * dt); J.p.x += dx / d * q; J.p.z += dz / d * q; gira(atan2(dx, dz), 7); } v = R.v; m = 'anda'; if (t > 14) pasa('cojin'); }
  else if (R.f === 'cojin') { /* hacia el cojín */ const y = s.yaw + PI, lejos = abs(angd(J.yaw, y)); gira(y, 5); if (lejos > .22 && t < 1.2) { R.t = min(t, .3); R.e = (R.e || 0) + dt; if (R.e > 2) R.t = .5; m = 'kinhin'; v = .4; } else { m = 'gassho'; x.inc = incl(R.t); if (!R.son && R.t > .9) { R.son = 1; S.campana(.09, 523); } } J.p.x = damp(J.p.x, s.px, 6, dt); J.p.z = damp(J.p.z, s.pz, 6, dt); if (R.t > 2.7) pasa('vuelta'); }
  else if (R.f === 'vuelta') { J.yaw = R.y0 - PI * ss(0, 1.6, t); m = 'gassho'; x.gir = 1; if (t > 1.65) { J.yaw = s.yaw; pasa('sangha'); } }
  else if (R.f === 'sangha') { /* y hacia quienes acompañan, que responden */ gira(s.yaw, 6); m = 'gassho'; x.inc = incl(t); if (!R.son && t > .8) { R.son = 1; S.campana(.09, 587); for (const g of D.GENTE) if (g.m === 'zazen' && g.d < 14 && !g.kin) g.sal = 2.8 + Math.random() * .25; } if (t > 2.7) pasa('baja'); }
  if (R.f === 'baja') { const w = R.t; gira(s.yaw, 7); const k = ss(.1, 1.7, w); J.p.x = mix(R.x0, s.x, k); J.p.z = mix(R.z0, s.z, k); m = 'zazen'; x = { lento: 2.6, resp: .5 }; }
  J.v.set(0, 0, 0); J.giro = 0; J.p.y = D.piso(J.p.x, J.p.z, J.p.y + .5); J.m = m === 'zazen' ? 'quieto' : m; J.vv = v; J.aT = 0;
  yo.pos.copy(J.p); yo.yaw = J.yaw; yo.ki = damp(yo.ki, .12, 1, dt); yo.gesto(dt, m, v, x); yo.ver(G.dist > .9); D.ocultar();
  if (R.f === 'baja' && R.t > 2.65) { const gr = s.gru; J.yaw = s.yaw; J.p.x = s.x; J.p.z = s.z; J.gru = gr || null; R = null; D.sentar(); if (J.sen && gr) { unido = gr; J.rue = { cx: s.cx, cz: s.cz, a: s.l.a, r: s.r, y: s.yaw }; J.lug = s.l;  } }
  return true;
}
/* cada cuadro: los cojines, el lugar libre que respira, y soltar al grupo al levantarse */
export function ritoTick(dt) {
  if (!D) return; const { J, G } = D; if (unido && !J.sen) { sigue(unido); unido = J.gru = J.lug = null; }
  const c = YO_.c, s = YO_.s; if (s) { const va = YO_.va || !R && !J.sen; YO_.k = damp(YO_.k, va ? 0 : 1, va ? 1.1 : 3.5, dt); c.visible = YO_.k > .02 && !J.sen; poner(c, s.x, s.z, s.yaw, (J.nino ? .66 : 1) * ss(0, .9, YO_.k)); if (va && YO_.k < .02) { YO_.s = null; YO_.va = 0; } } else c.visible = false;
  tG -= dt; if (tG < 0) { tG = .25; cerca = null; let q = 10; for (const g of GRU) { const d = hypot(g.cx - J.p.x, g.cz - J.p.z), v = d < 170; for (const l of g.libres) { l.m.visible = v && J.lug !== l; if (v && !l.ok && d < 90) { poner(l.m, l.x, l.z, l.yaw); l.ok = 1; } const e = hypot(l.x - J.p.x, l.z - J.p.z); if (e < q && !J.sen && !J.vuela && !J.forma && !J.nada) { q = e; cerca = l; } } } D.aviso(!!cerca && !R); }
  const b = .55 + .35 * sin(G.t * 1.2); for (const g of GRU) for (const l of g.libres) if (l.m.visible) l.m.material.uniforms.br.value = l === cerca ? b + .4 : b * .7;
}
