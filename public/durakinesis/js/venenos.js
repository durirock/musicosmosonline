/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// venenos.js: los tres venenos. No son enemigos que mueren: son nudos que se sueltan, y cada uno se suelta a su manera.
//   odio        viene hacia ti        → inclinarse, girar con él. Los golpes lo alimentan
//   codicia     te va tomando el ki   → dárselo: una esfera, un brote
//   ignorancia  nubla lo que ves      → sentarse a su lado, o encender una luz
//   a todos     una exhalación entera («VIDA») y los poderes de ki los transforman; golpear no
// Se atraen y se acompañan: cuando empiezan a soltarse caminan a tu lado. Con más gente cerca se sana más rápido.
// No desaparecen: se transforman en vida que queda en el mundo (vida.js).
import { THREE, sin, cos, abs, min, max, floor, hypot, exp, random, damp, cl, atan2, angd, V, U, mat, malla, TAU } from './base.js';
import * as M from './mundo.js'; import * as S from './sonido.js'; import { chispa, estallido, VER, CAL_ } from './efectos.js'; import { tx } from './textos.js'; import { transformar } from './vida.js'; import { sueltaRefugio } from './cubre.js';
const ICO = {
  inclina: '<path d="M6 20v-8c0-3 2-5 5-5h3M18.500 9.500a2.200 2.200 0 1 0-4.400 0 2.200 2.200 0 0 0 4.400 0zM11 12l5 3.500"/>',
  da: '<path d="M4 14c2-1 4-1 6 1h4c1.500 0 1.500 2 0 2h-3M14 16l5-2.500c1.500-.5 2.200 1 1 2L14 20H4M12 4.500a2.800 2.800 0 1 0 .01 0"/>',
  sienta: '<path d="M12 5.200a1.900 1.900 0 1 0 0-.010M12 8.600c-2 0-3 1.600-3.200 4.200M12 8.600c2 0 3 1.600 3.200 4.200M3.500 18.600c2.600-3.600 5-4.600 8.500-4.600s5.900 1 8.500 4.600c-5 1.600-12 1.600-17 0"/>',
};
export const icoV = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
export const VEN = {
  odio: { i: 0, c: V(1, .07, .30), css: '#ff4a7a', r: 'inclina', n: { es: 'Odio', en: 'Hatred' }, como: { es: 'Inclínate ante él, o gira con lo que trae. Los golpes lo alimentan.', en: 'Bow to it, or turn with what it brings. Blows feed it.' }, mal: { es: 'El odio no se apaga con golpes.', en: 'Hatred is not put out with blows.' }, fin: { es: 'Debajo de la rabia había alguien pidiendo que lo miraran.', en: 'Beneath the anger, someone was asking to be seen.' } },
  codicia: { i: 1, c: V(.95, .66, .10), css: '#f3c74a', r: 'da', n: { es: 'Codicia', en: 'Greed' }, como: { es: 'Te va tomando el ki. Dáselo tú: una esfera o un brote.', en: 'It keeps taking your ki. Give it yourself: a sphere or a sprout.' }, mal: { es: 'Mientras más se le quita, más hambre tiene.', en: 'The more you take from it, the hungrier it grows.' }, fin: { es: 'Le faltaba algo. No era más: era alguien que diera.', en: 'Something was missing. Not more: someone who would give.' } },
  ignorancia: { i: 2, c: V(.28, .24, 1), css: '#8f8cff', r: 'sienta', n: { es: 'Ignorancia', en: 'Ignorance' }, como: { es: 'No ve, y nubla lo que ves. Siéntate a su lado hasta que aclare.', en: 'It cannot see, and it clouds your sight. Sit beside it until it clears.' }, mal: { es: 'La niebla no se empuja.', en: 'You cannot push fog.' }, fin: { es: 'La niebla se fue sola. El valle siempre estuvo ahí.', en: 'The fog left by itself. The valley was always there.' } },
};
/* cuánto suelta cada gesto a cada veneno; lo negativo lo alimenta */
const SUELTA = {
  odio: { inclina: 1.6, gira: 1.3, calma: 1.2, brota: 1, luz: .5, sienta: .5, da: .6, vida: 1.2, golpe: -.6 },
  codicia: { da: 1.5, brota: 1.5, calma: .8, luz: .4, inclina: .3, gira: .4, sienta: .35, vida: 1.2, golpe: -.3 },
  ignorancia: { sienta: 1.5, luz: 1.5, calma: .8, vida: 1.2, brota: .5, da: .4, inclina: .3, gira: .3, golpe: -.3 },
};
export const SOM = []; export const NUBLA = { v: 0 };
let X = null, gSo, tMal = -99, cap = null; const v3 = V(), v4 = V();
/* X: { J, G, PR, cam, GENTE, nivel, texto, merito, sangha } */
export function iniciarVenenos(ctx) { X = ctx; cap = document.createElement('div'); cap.className = 'ven'; cap.hidden = true; cap.innerHTML = '<i></i><b></b>'; document.body.append(cap); }
const material = (T) => mat({ som: '', u: { da: { value: 0 }, vi: { value: 1 }, sa: { value: 0 }, C: { value: T.c }, tp: { value: T.i } },
  v: `out vec3 n_,p_;uniform float da,vi,tp;void main(){vec3 p=position;float a=vn(p.xy*2.3+T*.7)+vn(p.zy*2.9-T*.8);p*=.62+.42*a*(1.+da);
  if(tp<.5){float e=vn(position.xz*2.6+vec2(0.,T*1.5))*vn(position.xy*3.1-T*1.1);p.y*=1.3;p+=normalize(position)*e*.8*(.4+max(0.,position.y+.3));p.y+=.30*pow(max(0.,p.y),2.);p.x+=.10*sin(p.y*7.+T*6.)*max(0.,p.y);}
  else if(tp<1.5){float r=length(position.xz),b=smoothstep(.35,.95,position.y);p.xz*=1.22+.10*sin(T*1.4);p.y-=b*(1.05-r*.9)*(1.15+.25*sin(T*2.3));p.y*=.95;}
  else{p.xz*=1.75+.12*sin(T*.5);p.y*=.72;p.y-=.12;p.x+=.18*sin(T*.4+p.z*2.);}
  p*=vi;p_=normalize(position);n_=normalize(mat3(modelMatrix)*normalize(position+.5*(a-1.)));fin((modelMatrix*vec4(p,1.)).xyz);}`,
  f: `in vec3 n_,p_;uniform float da,vi,tp,sa;uniform vec3 C;
  float ojo(vec2 c,vec2 r){vec2 q=(p_.xy-c)/r;return smoothstep(1.,.35,length(q));}
  void main(){vec3 v=normalize(cameraPosition-vw),n=normalize(n_);float f=pow(clamp(1.-abs(dot(n,v)),0.,1.),2.2);float t=vn(vw.xy*7.+T*.5)*vn(vw.zy*9.-T*.4);
  if(tp>1.5&&vn(vw.xz*5.+T*.3)*vn(vw.xy*7.-T*.2)<.10+.30*f)discard;
  vec3 c=vec3(.006,.007,.012)+vec3(.02,.03,.05)*t;c+=mix(C,C.zxy*.6+.1,t*.8)*f*(.55+1.5*da);
  if(p_.z>0.){float pa=smoothstep(.0,.06,abs(fract(T*.17+tp*.3)-.5)),x=abs(p_.x);float o=0.;vec2 q=vec2(x,p_.y);vec2 k=vec2(.30,.22);
   if(tp<.5){vec2 d=q-k;d.y-=(x-.30)*.75;o=smoothstep(1.,.3,length(d/vec2(.15,.055)));}
   else if(tp<1.5){float l=length((q-vec2(.34,.02))/vec2(.15,.17*pa+.01));o=smoothstep(1.,.75,l)*smoothstep(.25,.5,l);}
   else{vec2 d=q-vec2(.26,.16);d.y+=d.x*d.x*4.;o=smoothstep(1.,.2,length(d/vec2(.13,.028)))*.7;}
   c+=mix(C,vec3(1.),.45)*o*1.6;}
  c+=vec3(.45,1.,.62)*sa*sa*(.10+f*1.3+.25*t);sal=vec4(niebla(c+vec3(.6,1.,1.)*da*.22,vw),1.);}` });
export class Veneno {
  constructor(x, z, tipo, g = 1, errante = 0) { gSo = gSo || new THREE.IcosahedronGeometry(1, 14); this.x0 = x; this.z0 = z; this.g = g; this.tipo = tipo; this.T = VEN[tipo]; this.errante = errante; this.m = malla(gSo, material(this.T)); this.u = this.m.material.uniforms; this.p = this.m.position; this.nacer(); SOM.push(this); }
  vestir(tipo) { this.tipo = tipo; this.T = VEN[tipo]; this.u.C.value = this.T.c; this.u.tp.value = this.T.i; }
  nacer() { this.vm = this.v = 3 + this.g * 2 + floor(X.nivel() * .7); this.p.set(this.x0, M.suelo(this.x0, this.z0, 60), this.z0); this.vi = 0; this.d = 0; this.sa = 0; this.vel = V(); this.mu = 0; }
  /* k: cuánto · modo: con qué gesto */
  toca(k, modo = 'golpe') {
    if (this.mu > 0 || this.vi < .5) return; const J = X.J, a = SUELTA[this.tipo][modo] ?? .3; this.d = 1; S.soplo(.16, a > 0 ? 420 : 170, .35);
    if (a < 0) { this.v = min(this.vm * 1.5, this.v - k * a); estallido(this.p, this.T.c, 16, 2.8, .05); if (this.tipo === 'odio') { this.rab = 3; v3.copy(J.p).sub(this.p).setY(0).normalize(); this.vel.addScaledVector(v3, 3); } if (X.G.t - tMal > 11) { tMal = X.G.t; X.texto(tx(this.T.mal), 'ver', 4); } return; }
    this.v -= k * a * (1 + .22 * min(6, X.sangha(this.p))) * (J.asc > 0 ? 1.6 : 1); if (this.v <= 0) this.sana(); else estallido(this.p, modo === 'sienta' ? CAL_ : VER, modo === 'sienta' ? 5 : 14, 2, .05);
  }
  sana() {
    const J = X.J, PR = X.PR, ser = this.en; this.mu = 70; const q = this.p.clone(); estallido(q, VER, 90, 4.5, .08); estallido(q, this.T.c, 34, 2.4, .06); for (let i = 0; i < 26; i++) chispa(v3.set(q.x + (random() - .5) * .8, q.y + random(), q.z + (random() - .5) * .8), v4.set(0, 1.6 + random() * 2.4, 0), VER, 2.4, .06); M.florecer(q.x, q.z, (this.tipo === 'codicia' ? 13 : 8) + this.g * 3); if (ser) { sueltaRefugio(); X.libera(this.tipo); } else transformar(this.tipo, q, this.g); if (J.atr === this) J.atr = null; S.campana(.2, 392); S.cuerda(floor(random() * 7), 1, .1);
    PR.ve = PR.ve || {}; const n = PR.ve[this.tipo] = (PR.ve[this.tipo] || 0) + 1; J.ki += 22; for (const g of X.GENTE) if (g.d < 26 && g.m !== 'zazen' && g.m !== 'surca' && g.p.pos.distanceTo(q) < 16) g.hacer('gassho', 2); const n0 = X.nivel(), di = () => X.texto(tx(this.T.fin), 'ver', 6); if (n === 1 && !ser) di(); X.merito(.7 + this.g * .6 + n0 * .08, 'sana', this.tipo); if (n === 1 && !ser && X.nivel() > n0) setTimeout(di, 3900);
  }
  upd(dt) {
    const J = X.J, t = X.G.t, D = this.D = hypot(this.p.x - J.p.x, this.p.z - J.p.z), u = this.u; if (this.mu > 0) { this.mu -= dt; this.sa = damp(this.sa, 1, 9, dt); this.vi = damp(this.vi, 0, 5, dt); u.vi.value = this.vi; u.sa.value = this.sa; this.m.visible = this.vi > .02; if (this.m.visible) this.m.updateMatrixWorld(); if (this.mu <= 0) { if (this.posado) { this.mu = 1e9; this.m.visible = false; } else if (D > 40) this.nacer(); else this.mu = 4; } return; }
    this.vi = damp(this.vi, 1, 2, dt); this.d = damp(this.d, 0, 5, dt); this.sa = damp(this.sa, cl(1 - this.v / this.vm), 4, dt); this.rab = max(0, (this.rab || 0) - dt); const manso = J.sen || J.man > 0 || J.forma || J.nino || J.vuela || (J.gT > 0 && J.gesto === 'reverencia'), lej = hypot(this.p.x - this.x0, this.p.z - this.z0), alto = abs(J.p.y - this.p.y); v3.set(0, 0, 0);
    const va = (v) => v3.set(J.p.x - this.p.x, 0, J.p.z - this.p.z).normalize().multiplyScalar(v), casa = () => v3.set(this.x0 + sin(t * .3 + this.x0) * 3 - this.p.x, 0, this.z0 + cos(t * .25 + this.z0) * 3 - this.p.z).multiplyScalar(lej > 8 ? .3 : .5).clampLength(0, 2.4);
    const aco = this.sa > .3 && !this.rab && D < 15, atr = J.atr === this; if (atr || aco && !J.vuela) { va(D > 2.3 ? min(atr ? 5 : 2.6, D) : D < 1.7 ? -.8 : 0); if (atr) { J.ki = max(0, J.ki - dt * 5); if (random() < dt * 30) chispa(v4.copy(this.p).add({ x: 0, y: .4, z: 0 }), V(), CAL_, 1, .05, 0, J.p); if (J.ki <= 0) J.atr = null; else if ((this.ta = (this.ta || .5) - dt) < 0) { this.ta = 1; this.toca(1.1, 'calma'); if (this.mu > 0) return; } } } else if (this.tipo === 'odio' && D < 13 && lej < 22 && !manso) va(this.rab ? 3.4 : 2.1); else if (this.tipo === 'codicia' && D < 12 && lej < 26 && !J.vuela) va(D > 2.6 ? 1.7 : D < 1.8 ? -1 : 0); else casa();
    this.vel.lerp(v3, 1 - exp(-dt * 2.4)); this.p.addScaledVector(this.vel, dt); const e = .52 * (.8 + this.g * .25) * (1 + .25 * max(0, this.v / this.vm - 1)); this.p.y = M.suelo(this.p.x, this.p.z, 60) + (this.tipo === 'ignorancia' ? .85 : 1.05) * e + .10 * sin(t * 1.6 + this.x0); this.m.scale.setScalar(e); this.m.rotation.y += angd(this.m.rotation.y, D < 24 && this.tipo !== 'ignorancia' ? atan2(J.p.x - this.p.x, J.p.z - this.p.z) : atan2(this.vel.x, this.vel.z)) * min(1, dt * 4); u.da.value = this.d + (this.rab ? .3 : 0); u.vi.value = this.vi; u.sa.value = this.sa; this.m.visible = D < 200; this.m.updateMatrixWorld();
    if (this.en) { const r = this.en; this.p.set(r.x, r.y + .12 * sin(t * 1.4), r.z); this.m.updateMatrixWorld(); }
    if (this.tipo === 'ignorancia') { if (alto < 9) NUBLA.a = max(NUBLA.a || 0, cl((13 - D) / 9) * (1 - this.sa)); }
    else if (this.tipo === 'codicia') { if (D < 7 && alto < 3 && !aco && !atr && !(J.man > 0) && J.ki > 0) { J.ki = max(0, J.ki - dt * 5 * (1 - D / 9)); if (random() < dt * 22) chispa(v3.set(J.p.x + (random() - .5) * .5, J.p.y + .7 + random() * .7, J.p.z + (random() - .5) * .5), v4.set(0, .4, 0), random() < .6 ? CAL_ : this.T.c, 1.3, .045, 0, this.p); } }
    else if (D < 1.25 && alto < 1.8 && !aco && !atr && !manso && !(J.gira > 0) && !(this.fr2 > t)) { this.fr2 = t + 1.4; J.ki = max(0, J.ki - 14); J.v.addScaledVector(v3.set(J.p.x - this.p.x, 0, J.p.z - this.p.z).normalize(), 9); J.v.y = 3; J.suelo = false; S.soplo(.35, 140, .6); X.falta(); }
    if (J.sen && D < 11 && (this.ts = (this.ts || 0) - dt) < 0) { this.ts = 1; this.toca(.36, 'sienta'); } else if (J.man > 0 && D < (J.manR || 3) + 1.5 && (this.ts = (this.ts || 0) - dt) < 0) { this.ts = 1; this.toca(1.2, 'calma'); }
  }
}
export function toca(modo, k, r, desde = X.J.p) { let n = 0; for (const q of SOM) if (q.mu <= 0 && q.vi > .5 && q.p.distanceTo(desde) < r) { q.toca(k, modo); n++; } return n; }
export const cerca = (r) => { let b = null, d = r; for (const q of SOM) if (q.mu <= 0 && q.D < d) { d = q.D; b = q; } return b; };
let idC = null;
export function venenosUpdate(dt) {
  NUBLA.a = 0; for (const q of SOM) q.upd(dt); /* la tierra se apaga alrededor del que está más cerca */ { let b = null, d = 90; for (const q of SOM) if (!q.en && q.mu <= 0 && q.D < d) { d = q.D; b = q; } const o = U.OSC.value[1], k = b ? .8 * b.vi * (1 - b.sa) : 0; if (b && (o.w < .02 || hypot(o.x - b.p.x, o.y - b.p.z) < 6)) { o.x = b.p.x; o.y = b.p.z; o.z = 3.4 + b.g * 1.3; o.w = damp(o.w, k, 2, dt); } else o.w = damp(o.w, 0, 4, dt); } NUBLA.v = damp(NUBLA.v, NUBLA.a, 1.6, dt);
  /* el que está cerca dice su nombre y muestra el gesto que lo suelta */
  const q = X.G.crear || X.J.sen && !cerca(11) ? null : cerca(15); if (q !== idC) { idC = q; if (q) { cap.style.setProperty('--b', q.T.css); cap.firstChild.innerHTML = icoV(q.T.r); cap.lastChild.textContent = tx(q.T.n); } } let ve = !!q; if (q) { v3.copy(q.p); v3.y += q.tipo === 'odio' ? 1.35 + q.g * .3 : .62 + q.g * .2; v3.project(X.cam); ve = v3.z < 1 && abs(v3.x) < 1.05 && abs(v3.y) < 1.05; if (ve) { cap.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; cap.style.setProperty('--s', q.sa.toFixed(3)); } } cap.hidden = !ve;
}
export const callaVenenos = () => { if (cap) cap.hidden = true; };
/* en cada región nueva espera uno */
export function mudar(x, z, s) { const L = SOM.filter((q) => q.errante); L.forEach((q, i) => { const a = s() * TAU, r = 16 + s() * 26, X_ = x + cos(a) * r, Z_ = z + sin(a) * r; if (M.hG(X_, Z_) < .5) { q.x0 = 0; q.z0 = -9999; } else { q.x0 = X_; q.z0 = Z_; } q.nacer(); }); }
export function sembrarVenenos() {
  const A = M.LUG.aldea, C = M.LUG.crater; [[A.x + 30, A.z - 24, 'odio', 1], [A.x + 40, A.z - 34, 'codicia', 1], [A.x + 22, A.z - 42, 'ignorancia', 1.2], [118, 62, 'codicia', 1], [132, 80, 'odio', 1.6], [-96, -30, 'ignorancia', 1.4], [70, 150, 'odio', 1], [-62, 96, 'codicia', 1], [58, 28, 'ignorancia', 1], [C.x + 34, C.z - 14, 'ignorancia', 2.4], [C.x - 36, C.z + 12, 'odio', 2], [C.x + 4, C.z + 38, 'codicia', 2]].forEach(([x, z, t, g]) => new Veneno(x, z, t, g));
  for (const t of ['odio', 'codicia', 'ignorancia']) new Veneno(0, -9999, t, 1.5, 1);
}
