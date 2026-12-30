/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// estela.js: lo que deja quien vuela. Tres cintas de luz, y el estampido al romper la barrera del sonido.
import { THREE, sin, cos, PI, TAU, abs, min, max, floor, exp, random, cl, mix, ss, damp, V, mat, malla, esc, CAL } from './base.js';
import { chispa, CAL_, AIK, VER } from './efectos.js';

const N = [34, 48, 64][CAL.q], CIN = 3, AD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const PASO = [.9, .8, .7][CAL.q]; const v0 = V(), v1 = V(), dir = V(), LUZ = V(.8, .95, 1), quieta = matchMedia('(prefers-reduced-motion: reduce)');
let cinta, cono, aros = [], cam0 = 0;
const E = { son: 0, sup: 0, k: 0, fu: 0, tem: 0 };

class Cinta {
  constructor() {
    const n = N * CIN * 2, g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3); this.D = new Float32Array(n * 3); this.Q = new Float32Array(n * 3); const I = [];
    for (let c = 0; c < CIN; c++) for (let i = 0; i < N; i++) { const a = (c * N + i) * 2; this.Q[a * 3] = -1; this.Q[a * 3 + 3] = 1; if (i < N - 1) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (const [k, a] of [['position', this.P], ['di', this.D], ['q', this.Q]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3)); g.setIndex(I); this.g = g;
    /* q = (lado, ancho, fuerza): la cinta gira para mirar siempre a la cámara */
    this.m = malla(g, mat({ op: AD, v: 'in vec3 di;in vec3 q;out vec2 k_;void main(){vec3 d=cross(normalize(di+vec3(0.,1e-5,0.)),normalize(cameraPosition-position));float l=length(d);d=l>1e-3?d/l:vec3(0.);k_=vec2(q.x,q.z);fin(position+d*q.x*q.y);}', f: 'in vec2 k_;void main(){float s=1.-abs(k_.x),b=s*s,c=smoothstep(.55,1.,s);sal=vec4((mix(vec3(.02,.42,.95),vec3(.12,.85,1.),s)*b*.75+vec3(1.)*c*.55*k_.y)*k_.y,1.);}' })); this.m.renderOrder = 7; this.m.visible = false;
    this.H = Array.from({ length: CIN }, () => []);
  }
  upd(dt, ps, an, fu, viva) {
    let algo = 0; for (let c = 0; c < CIN; c++) { const H = this.H[c]; for (const h of H) h.t += dt * h.r; while (H.length && H[H.length - 1].t >= 1) H.pop();
      if (viva) { const h = H[0], g = H[1]; if (!h || h.f || !g || g.p.distanceToSquared(ps[c]) > PASO * PASO) { const b = H.length >= N ? H.pop() : { p: V() }; b.p.copy(ps[c]); b.t = 0; H.unshift(b); } H[0].p.copy(ps[c]); H[0].t = 0; H[0].f = 0; H[0].r = 1 / this.vida; H[0].w = an * (c === 2 ? 1.7 : 1); H[0].k = fu * (c === 2 ? .55 : 1); } else if (H[0]) H[0].f = 1;
      for (let i = 0; i < N; i++) { const h = H[min(i, H.length - 1)], a = (c * N + i) * 6, q = a; if (!h) { for (const o of [2, 5]) this.Q[q + o] = this.Q[q + o - 1] = 0; continue; } algo = 1; const p = H[max(0, min(i, H.length - 1) - 1)].p, s = H[min(i + 1, H.length - 1)].p, e = i < H.length ? 1 - h.t : 0, w = h.w * (.35 + 1.1 * h.t) * min(1, .25 + i * .3);
        for (const o of [0, 3]) { this.P[a + o] = h.p.x; this.P[a + o + 1] = h.p.y; this.P[a + o + 2] = h.p.z; this.D[a + o] = p.x - s.x; this.D[a + o + 1] = p.y - s.y; this.D[a + o + 2] = p.z - s.z; this.Q[q + o + 1] = w; this.Q[q + o + 2] = e * e * h.k; } } }
    this.m.visible = !!algo; if (algo) for (const k of ['position', 'di', 'q']) this.g.attributes[k].needsUpdate = true;
  }
}
/* el cono de vapor: el aire se aprieta delante, se abre y se rompe */
function crearCono() { const n = 40, P = [], g = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return new THREE.Vector2(.10 + 1.0 * t ** .78, -t); }), n); g.rotateX(PI / 2); g.deleteAttribute('normal'); const m = malla(g, mat({ op: AD, u: { k: { value: 0 }, r: { value: 0 } }, v: 'out vec3 p_;void main(){p_=position;fin((modelMatrix*vec4(position,1.)).xyz);}', f: 'in vec3 p_;uniform float k,r;void main(){float z=-p_.z,a=atan(p_.y,p_.x);float n=vn(vec2(a*5.,z*5.-T*9.))*.6+.4*vn(vec2(a*17.,z*13.-T*21.));float b=smoothstep(0.,.25,z)*smoothstep(1.,.62,z);float f=smoothstep(r-.1,r+.35,n+.35);vec3 c=mix(vec3(.10,.60,1.),vec3(.95,1.,1.),smoothstep(.45,.9,n));sal=vec4(c*b*n*f*k*.55,1.);}' })); m.visible = false; m.renderOrder = 7; m.matrixAutoUpdate = true; return m; }
function aro(p, R, q, t0 = 0) { let a = aros.find((o) => o.t >= 1); if (!a) { if (aros.length > 3) return; const g = new THREE.RingGeometry(.55, 1, 72, 1); a = { m: malla(g, mat({ op: AD, u: { k: { value: 0 } }, v: 'out vec2 q_;void main(){q_=position.xy;fin((modelMatrix*vec4(position,1.)).xyz);}', f: 'in vec2 q_;uniform float k;void main(){float r=length(q_),a=atan(q_.y,q_.x);float e=smoothstep(.55,.95,r)*smoothstep(1.,.965,r);sal=vec4(mix(vec3(.05,.55,1.),vec3(1.),smoothstep(.86,.96,r))*e*e*(.55+.7*vn(vec2(a*9.,r*7.)))*k,1.);}' })) }; a.m.renderOrder = 7; aros.push(a); } a.t = -t0; a.R = R; a.m.position.copy(p); a.m.quaternion.copy(q); a.m.visible = false; }

export function crearEstela() { cinta = new Cinta(); cinta.vida = .5; cono = crearCono(); }
export const supersonico = () => E.sup;
/* J.imp: quiere ir a toda velocidad. Al sostenerlo, la presión sube hasta que el aire cede */
export function estela(dt, { J, yo, HUE, cam, S, onda, M, salpica }) {
  if (!cinta) return; const v = J.v.length(), vu = J.vuela && !J.forma, imp = vu && J.imp && v > 22; E.son = cl(E.son + dt * (imp ? (v > 25 ? .85 : .2) : -1.6)); if (!vu || v < 21 || !J.imp) E.sup = 0; if (!imp) E.fu = max(0, E.fu - dt);
  if (v > 1) dir.copy(J.v).divideScalar(v);
  if (E.son >= 1 && !E.sup) { E.sup = 1; J.v.multiplyScalar(1.3); romper(J, S, onda, M, salpica); }
  J.sup = E.sup; const k = E.k = damp(E.k, vu && v > 7 ? .30 + .30 * cl(v / 30) + .40 * E.son + .35 * E.sup : 0, 5, dt); cinta.vida = mix(.35, .75, cl(k)) + .55 * E.sup;
  yo.punto(HUE.mI, P3[0]); yo.punto(HUE.mD, P3[1]); P3[2].copy(yo.local(0, .12, -.05)); cinta.upd(dt, P3, .03 + .06 * k + .09 * E.son * k + .10 * E.sup, min(1.25, k * 1.2), k > .06 && vu && yo.root.visible !== false);
  /* el cono crece con la presión, se abre de golpe al romper y queda apenas insinuado */
  E.ab = E.sup ? (E.ab || 0) + dt : 0; const pr = E.sup ? max(0, 1 - E.ab / .55) : ss(.30, 1, E.son), c = E.sup ? pr * 1.5 + .16 * ss(.4, 1, E.ab) : pr * (.75 + .25 * sin(E.tem * 37)); E.tem += dt; cono.visible = c > .01; if (cono.visible) { const e = E.sup ? 1 + min(E.ab, .55) * 5 : .7 + .3 * pr; v0.set(0, 0, 1); cono.quaternion.setFromUnitVectors(v0, dir); cono.position.copy(J.p).setY(J.p.y + .85).addScaledVector(dir, E.sup ? 1.1 - min(E.ab, .55) * 2 : .75); cono.scale.set(e * 1.05, e * 1.05, e * (E.sup ? 1.9 : 1.25)); cono.material.uniforms.k.value = c; cono.material.uniforms.r.value = E.sup ? min(.5, E.ab) : .28 * (1 - pr); cono.updateMatrixWorld(); }
  for (const a of aros) { if (a.t >= 1) continue; a.t += dt * 1.15; const t = cl(a.t), q = 1 - (1 - t) ** 2.6; a.m.visible = a.t > 0 && a.t < 1; a.m.scale.setScalar(.6 + a.R * q); a.m.material.uniforms.k.value = 1.5 * (1 - t) ** 1.6; a.m.updateMatrixWorld(); }
  if (vu && v > 26) { const n = dt * (30 + 90 * E.son + 60 * E.sup) * [.4, .7, 1][CAL.q]; for (let i = floor(n) + (random() < n % 1 ? 1 : 0); i > 0; i--) chispa(v0.copy(J.p).setY(J.p.y + .7).addScaledVector(J.v, -.03 * random()), v1.set(random() - .5, random() - .5, random() - .5).multiplyScalar(1.6).addScaledVector(J.v, .15), E.sup ? LUZ : CAL_, .7 + .5 * E.sup, .05); }
  /* el lente se abre con la velocidad y un golpe breve al romper */
  E.fv = damp(E.fv || 0, quieta.matches ? 0 : 7 * E.son + 7 * E.sup, 3.5, dt); if (abs(E.fv - cam0) > .02) { cam0 = E.fv; cam.fov = (innerWidth < innerHeight ? 68 : 54) + cam0; cam.updateProjectionMatrix(); }
  if (E.gol > 0) { E.gol -= dt; if (!quieta.matches) { const g = E.gol * .16; cam.position.x += sin(E.tem * 61) * g; cam.position.y += sin(E.tem * 73 + 1) * g; cam.updateMatrixWorld(); } }
}
const P3 = [V(), V(), V()], qR = new THREE.Quaternion();
function romper(J, S, onda, M, salpica) {
  E.gol = .55; qR.setFromUnitVectors(v0.set(0, 0, 1), dir); v1.copy(J.p).setY(J.p.y + .9); aro(v1, 9, qR); aro(v1, 17, qR, .10); if (CAL.q) aro(v1, 5, qR, .22); S.estampido(); try { navigator.vibrate && navigator.vibrate(35); } catch (e) { }
  for (let i = 0; i < [30, 60, 90][CAL.q]; i++) { const a = random() * TAU, f = 7 + random() * 9; v0.set(cos(a) * f, sin(a) * f, -3 * random()).applyQuaternion(qR); chispa(v1, v0, i % 5 ? LUZ : [CAL_, AIK, VER][i % 3], .5 + random() * .6, .07); }
  /* si va bajo, el agua se abre y la tierra florece */
  const h = M.hG(J.p.x, J.p.z), s = max(h, 0), al = J.p.y - s; if (al < 26) { onda(v1.set(J.p.x, s, J.p.z), 26 - al * .4, CAL_); if (h < 0) salpica(J.p.x, J.p.z, 1.6 - al * .05); else M.florecer(J.p.x, J.p.z, 14); }
}
