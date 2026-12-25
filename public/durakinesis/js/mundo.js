/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// mundo.js: el planeta. Alturas, sol, agua, cielo, árboles, pasto, piedra y casas; todo nace de números.
import { THREE, sin, cos, PI, TAU, abs, min, max, floor, hypot, exp, sqrt, pow, atan2, cl, mix, ss, V, lin, h2, pn, semilla, CAL, W, HW, wr, U, mat, malla, unir, esc } from './base.js';

/* ═══ 1 · ALTURAS ═══ */
export const N = 768;
const PF = 1 << 22;
const fb = (x, z, c, o, s) => { let r = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { r += a * pn((x / W + .5) * c, (z / W + .5) * c, PF, s + k * 97); n += a; a *= .5; c *= 2; } return r / n; };
const crestas = (x, z, c, o, s) => { let r = 0, a = .5, n = 0, p = 1; for (let k = 0; k < o; k++) { let q = 1 - abs(pn((x / W + .5) * c, (z / W + .5) * c, PF, s + k * 97)); q *= q; r += a * q * p; p = q; n += a; a *= .5; c *= 2; } return r / n; };
const RIO = [[-52, -452], [-40, -395], [-78, -330], [-40, -262], [0, -190], [0, -110], [90, -96], [170, -130], [255, -84], [330, -112], [420, -60], [520, -70]];
const segd = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = cl(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const rioD = (x, z) => { let d = 1e9; if (x > -240 && x < 640 && z > -560 && z < 60) for (let i = 0; i < RIO.length - 1; i++) d = min(d, segd(x, z, RIO[i], RIO[i + 1])); return d; };
/* lugares: r es el radio que queda parejo */
export const LUG = {
  arbol: { x: 0, z: 0, r: 34, h: 3.4 }, llegada: { x: 14, z: 78, r: 30, h: 7.5 }, aldea: { x: -168, z: 128, r: 62, h: 9 }, voces: { x: 208, z: 96, r: 24, h: 13 }, terrazas: { x: 40, z: 330, r: 0, h: 0 },
  bosque: { x: -420, z: -60, r: 22, h: 20 }, cumbre: { x: 168, z: -560, r: 14, h: 168 }, playa: { x: 452, z: 150, r: 26, h: 2.4 }, crater: { x: -330, z: 420, r: 0, h: 0 }, cascada: { x: -52, z: -418, r: 0, h: 0 },
};
/* más allá del valle: cada región de 760 m guarda un lugar parejo donde detenerse */
const REG = 760, regs = new Map();
export function region(i, j) {
  const k = i + ',' + j; let g = regs.get(k); if (g !== undefined) return g; g = null;
  if (hypot(i * REG, j * REG) > 1050) { const x = (i + (h2(i + 911, j) - .5) * .55) * REG, z = (j + (h2(i, j + 577) - .5) * .55) * REG, h = base(x, z); if (h > 3 && h < 95) g = { x, z, h, r: 24, t: floor(h2(i + 31, j + 17) * 5), n: floor(h2(i + 5, j + 71) * 1e6) }; }
  regs.set(k, g); return g;
}
export const regionesCerca = (x, z, f) => { const a = floor(x / REG + .5), b = floor(z / REG + .5); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const g = region(a + i, b + j); if (g) f(g); } };
const clima = (x, z) => { const c = fb(x, z, .62, 3, 7001), m = fb(x + 40 * c, z, .74, 3, 8101); return [c, m]; };
function base(x, z) {                             // tierra abierta: mares, cordilleras, valles, dunas verdes
  const [c, m] = clima(x, z), n1 = fb(x, z, 5, 3, 11), n2 = fb(x, z, 13, 4, 340), k = ss(.10, .42, m + c * .3);
  let h = 14 + 34 * c + 15 * n1 + 8 * n2; if (k > .01) { const cr = crestas(x + 90 * n2, z + 70 * n1, 5.3, 7, 900), c2 = crestas(x - 50 * n2, z, 14, 5, 431); h += k * (330 * (pow(cr, 1.15) * .8 + c2 * cr * .5) + 40); }
  const lag = fb(x, z, 3.1, 2, 4242); h = mix(h, -5, ss(.40, .52, lag) * (1 - k)); return mix(h, -26 - 14 * n1, ss(-.10, -.24, c + .10 * n1));
}
const pilar = (i, j) => {                         // pilares de piedra donde el mar es hondo
  const a = h2(i + 77, j + 13); if (a > .62) return null; const x = (i + .15 + .7 * h2(i, j + 3)) * 92, z = (j + .15 + .7 * h2(i + 9, j)) * 92; if (hypot(x, z) < 480 || fb(x, z, 2.2, 2, 616) < -.06) return null; const h = altura(x, z); if (h > -11) return null; const q = h2(i + 4, j + 8), r = 12 + q * q * 32; return { x, z, r, y: 30 + h2(i + 2, j + 6) * 105 * (r / 34 + .3), s: a * 20, v: floor(h2(i + 1, j + 1) * 3) };
};
const pilC = new Map(); export const pilaresCerca = (x, z, R, f) => { for (let j = floor((z - R) / 92); j <= floor((z + R) / 92); j++) for (let i = floor((x - R) / 92); i <= floor((x + R) / 92); i++) { const k = i + ',' + j; let p = pilC.get(k); if (p === undefined) { p = pilar(i, j); pilC.set(k, p); } if (p) f(p); } };
function altura(x, z) {
  const R = hypot(x, z); if (R > 1240) return lugares(x, z, base(x, z)); const c = valle(x, z); return R < 820 ? c : lugares(x, z, mix(c, base(x, z), ss(820, 1240, R)));
}
function lugares(x, z, h) { const a = floor(x / REG + .5), b = floor(z / REG + .5); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const g = region(a + i, b + j); if (!g) continue; const d = hypot(x - g.x, z - g.z); if (d < g.r * 2.2) h = mix(h, g.h, ss(g.r * 2.2, g.r, d)); } return h; }
function valle(x, z) {
  const n1 = fb(x, z, 5, 3, 11), n2 = fb(x, z, 13, 4, 340);
  let h = 12 + 15 * n1 + 8 * n2 + 1.6 * fb(x, z, 60, 2, 77);
  // cordillera al norte y una menor al suroeste
  const zn = z + 660 + 90 * n1, m1 = exp(-((zn / 215) ** 2)), m2 = exp(-(((x + 690 + 80 * n2) / 150) ** 2)) * ss(700, 300, abs(z - 330));
  if (m1 + m2 > .01) { const cr = crestas(x + 90 * n2, z + 70 * n1, 6, 7, 900), c2 = crestas(x - 50 * n2, z, 14, 5, 431); h += (m1 * 300 + m2 * 185) * (pow(cr, 1.15) * .8 + c2 * cr * .5) + m1 * 46; }
  // terrazas de agua al sur
  const dt = hypot(x - 40, (z - 340) * 1.05), tm = ss(215, 150, dt + 40 * n2);
  if (tm > 0) { const b = 8 + 46 * ss(150, 480, z + 20 * n2) + 5 * n1, p = 3.4, f = b / p, e = floor(f), t = f - e; h = mix(h, (e + ss(.80, 1, t)) * p, tm); }
  // mar al oriente; el mundo da la vuelta y su orilla vuelve por el poniente
  const cx = x + 70 * n1 + 26 * n2, mar = ss(420, 540, cx);
  h = mix(h, -26 - 14 * n1, mar);
  // lago espejo y río
  const dl = hypot(x * .82, z + 138) + 16 * n1 + 9 * n2, dr = rioD(x, z);
  h = mix(h, min(h, 3 + dl * .035), ss(260, 120, dl)); h = mix(h, -7, ss(122, 96, dl));
  if (dr < 60) { const an = 13 + 4 * n2; h = mix(h, min(h, 2.2 + (dr - an) * .22), ss(58, 24, dr) * ss(-470, -440, z)); h = mix(h, -3.2, ss(an + 5, an - 4, dr) * ss(-446, -436, z)); }
  // farellón de la cascada
  { const d = abs(x + 52), q = ss(120, 30, d) * ss(-520, -452, z) * 0; h += q; const c = ss(-428, -446, z) * ss(110, 40, d) * ss(-640, -520, z); h = mix(h, max(h, 74 + 8 * n2), c); }
  // el cráter dormido de la asamblea: un cuenco de pasto con gradas
  { const d = hypot(x + 330, z - 420) + 5 * n2; if (d < 150) { const p = d < 62 ? 20 + 24 * pow(d / 62, 1.8) : mix(44, 18, ss(62, 140, d)); const g = floor(p / 2.2) * 2.2 + ss(.72, 1, p / 2.2 - floor(p / 2.2)) * 2.2; h = mix(h, d < 60 && d > 16 ? g : p, ss(150, 105, d)); } }
  for (const k in LUG) { const s = LUG[k]; if (!s.r) continue; const d = hypot(x - s.x, z - s.z); if (d < s.r * 2.1) h = mix(h, s.h + .35 * n2, ss(s.r * 2.05, s.r, d)); }
  return h;
}
export const AL = new Float32Array(N * N);
export const hG = (x, z) => { const u = (x / W + .5) * N - .5, v = (z / W + .5) * N - .5, i = floor(u), j = floor(v), fx = u - i, fz = v - j, m = (a) => ((a % N) + N) % N, a = m(i), b = m(i + 1), c = m(j) * N, d = m(j + 1) * N; return mix(mix(AL[c + a], AL[c + b], fx), mix(AL[d + a], AL[d + b], fx), fz); };
/* el radio verdadero de un pilar en esa dirección y a esa altura: el mismo dibujo que ve la cámara */
const PCO = [.12, -.1, .05]; export function pilR(p, x, z, y) { const al = p.y + 30, yy = cl((y + 30) / al), cs = cos(p.s), sn = sin(p.s), of = (yy - .5) * PCO[p.v] * p.r, cx = p.x + of * cs, cz = p.z - of * sn, dx = x - cx, dz = z - cz, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, d = hypot(lx, lz) || .001, a = lx / d, b = lz / d, n3 = (X, Y, Z, q) => pn(X + 40 + q, Y + Z * .63 + 40, 4096, 3 + p.v) * .6 + pn(Z + 40, X * .7 - Y + 90 + q, 4096, 5 + p.v) * .5, ca = abs(n3(a * 2.2, yy * .5, b * 2.2, 9)), e = 1 + .42 * n3(a * .9, yy * .9, b * .9, 0) - .26 * exp(-ca * 14) + .13 * n3(a * 3.4, yy * 3.2, b * 3.4, 4), pf = mix(1.22, .80, pow(yy, .55)) * (yy > .84 ? sqrt(max(.02, 1 - ((yy - .84) / .165) ** 2 * .86)) : 1); return { r: p.r * e * pf, d, nx: dx / d, nz: dz / d, cx, cz }; }
export const normal = (x, z, o) => { const a = (hG(x + 1.6, z) - hG(x - 1.6, z)) / 3.2, b = (hG(x, z + 1.6) - hG(x, z - 1.6)) / 3.2; return o.set(-a, 1, -b).normalize(); };
export const pend = (x, z) => hypot(hG(x + 2, z) - hG(x - 2, z), hG(x, z + 2) - hG(x, z - 2)) / 4;
export const suelo = (x, z, y = 1e9) => { let h = hG(x, z); pilaresCerca(x, z, 46, (p) => { const d = hypot(x - p.x, z - p.z); if (d < p.r * .8 && y > p.y - 3) h = max(h, p.y); }); return h; };

/* La ventana de alturas viaja con quien camina: solo se calcula la franja que entra (direcciones toroidales). */
const PASO = W / N, D = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat, mn = (a) => ((a % N) + N) % N; let cI = 0, cJ = 0, tH;
const celda = (i, j) => { AL[mn(j) * N + mn(i)] = altura((i + .5) * PASO - HW, (j + .5) * PASO - HW); };
function normales(i0, i1, j0, j1) {
  const g = (i, j) => AL[mn(j) * N + mn(i)]; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const h = g(i, j), nx = (g(i - 1, j) - g(i + 1, j)) / (2 * PASO), nz = (g(i, j - 1) - g(i, j + 1)) / (2 * PASO), co = (g(i - 4, j) + g(i + 4, j) + g(i, j - 4) + g(i, j + 4)) / 4 - h, k = (mn(j) * N + mn(i)) * 4; D[k] = hf(h); D[k + 1] = hf(nx); D[k + 2] = hf(nz); D[k + 3] = hf(cl(1 - co * .045, .35, 1.15)); }
}
export async function crearAlturas(av, x = 0, z = 0) {
  cI = floor(x / PASO); cJ = floor(z / PASO);
  for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) celda(cI + i, cJ + j); if (j % 24 === 23) { av(j / N * .8); await new Promise((r) => setTimeout(r)); } }
  normales(cI, cI + N, cJ, cJ + N);
  if (!tH) { tH = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.HalfFloatType); tH.wrapS = tH.wrapT = THREE.RepeatWrapping; tH.minFilter = tH.magFilter = THREE.LinearFilter; U.H.value = tH; } tH.needsUpdate = true;
}
/* cola de franjas: unas pocas columnas por cuadro, sin tirones */
const cola = [];
export function correrVentana(x, z) {
  const ni = floor(x / PASO), nj = floor(z / PASO), L = 10; let q = 0;
  while (!cola.length && (abs(ni - cI) >= L || abs(nj - cJ) >= L)) {
    if (abs(ni - cI) >= L) { const s = ni > cI ? 1 : -1; cola.push([0, s > 0 ? cI + N : cI - L, cJ]); cI += s * L; } else { const s = nj > cJ ? 1 : -1; cola.push([1, cI, s > 0 ? cJ + N : cJ - L]); cJ += s * L; }
  }
  const c = cola[0]; if (!c) return false; c[3] = c[3] || 0; const t0 = performance.now(); const [m, i0, j0] = c;
  while (c[3] < N && performance.now() - t0 < 3.2) { for (let k = 0; k < L; k++) m ? celda(i0 + c[3], j0 + k) : celda(i0 + k, j0 + c[3]); c[3]++; }
  if (c[3] >= N) { cola.shift(); m ? normales(i0, i0 + N, j0 - 4, j0 + L + 4) : normales(i0 - 4, i0 + L + 4, j0, j0 + N); tH.needsUpdate = true; repintar(x, z); q = 1; } return !!q;
}

export const alDia = (x, z) => !cola.length && abs(floor(x / PASO) - cI) < 10 && abs(floor(z / PASO) - cJ) < 10;
/* altura segura para lo que se guarda en memoria: si la franja aún no llegó, se calcula directo */
const hS = (x, z) => { const i = floor((x + HW) / PASO), j = floor((z + HW) / PASO), m = 12; return !cola.length && i >= cI + m && i < cI + N - m && j >= cJ + m && j < cJ + N - m ? hG(x, z) : altura(x, z); };

/* ═══ florecer: la huella de cada sentada, pintada sobre el mundo ═══ */
const NV = 256, VID = new Uint8Array(NV * NV * 4);
const vt = new THREE.DataTexture(VID, NV, NV, THREE.RGBAFormat); vt.wrapS = vt.wrapT = THREE.RepeatWrapping; vt.minFilter = vt.magFilter = THREE.LinearFilter; vt.needsUpdate = true; U.VD.value = vt;
export const HUELLAS = [];                        // {x,z,r}: todo lo que ha florecido
function pintarV(x, z, r) {
  const c = W / NV, i0 = floor((x - r + HW) / c), i1 = floor((x + r + HW) / c) + 1, j0 = floor((z - r + HW) / c), j1 = floor((z + r + HW) / c) + 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = hypot((i + .5) * c - HW - x, (j + .5) * c - HW - z), a = ss(r, r * .35, d) * 255, q = (((j % NV) + NV) % NV * NV + ((i % NV) + NV) % NV) * 4; if (a > VID[q]) VID[q] = a; }
  vt.needsUpdate = true;
}
export function florecer(x, z, r) { const h = HUELLAS.find((q) => hypot(q.x - x, q.z - z) < 6); if (h) { if (r <= h.r) return; h.r = r; } else { HUELLAS.push({ x, z, r }); if (HUELLAS.length > 400) HUELLAS.shift(); } pintarV(x, z, r); }
export function repintar(x, z) { VID.fill(0); for (const h of HUELLAS) if (abs(h.x - x) < HW && abs(h.z - z) < HW) pintarV(h.x, h.z, h.r); vt.needsUpdate = true; }
export const flor = (x, z) => { const c = W / NV, i = floor((x + HW) / c), j = floor((z + HW) / c); return VID[(((j % NV) + NV) % NV * NV + ((i % NV) + NV) % NV) * 4] / 255; };

/* ═══ 2 · SUELO ═══ */
const COLT = `
vec3 colT(vec2 p,vec4 h,vec3 n,float det,out float ag){float a=fbm(p*.018),b=vn(p*.13),f=mix(.5,vn(p*1.9)*.6+vn(p*5.3)*.4,det);float y=h.x+(a-.5)*16.;
 float vi=texture(VD,p/${W}.+.5).r;
 vec3 c=mix(vec3(.036,.064,.028),vec3(.108,.136,.056),a*.75+b*.35);c=mix(c,vec3(.036,.060,.028),smoothstep(24.,70.,y)*.8);
 c=mix(c,mix(vec3(.10,.19,.045),vec3(.24,.23,.07),b),vi*.65);
 vec3 ti=mix(vec3(.13,.095,.06),vec3(.22,.17,.11),f);c=mix(c,ti,smoothstep(.62,.80,b*.55+f*.25+(1.-h.w)*.6)*.55);
 float es=vn(vec2(h.x*.55+a*7.,dot(p,vec2(.031,.017))))*.6+vn(p*.4+h.x*.3)*.4;vec3 ro=mix(vec3(.075,.078,.088),vec3(.25,.235,.22),es*(.55+.45*f));ro=mix(ro,vec3(.07,.095,.045),smoothstep(.45,.75,b)*smoothstep(140.,60.,h.x)*.7);
 c=mix(c,ro,smoothstep(.84,.70,n.y+(b-.5)*.12));
 float ni=smoothstep(118.,150.,y+b*20.)*smoothstep(.50,.72,n.y+f*.06);c=mix(c,mix(vec3(.50,.57,.69),vec3(.66,.69,.75),smoothstep(.3,.7,vn(p*.09)*.6+vn(p*.7)*.4)),ni);
 vec3 ar=mix(vec3(.30,.26,.20),vec3(.46,.41,.33),f);c=mix(c,ar,smoothstep(2.6,1.1,h.x+(b-.5)*1.8)*smoothstep(.75,.9,n.y));c=mix(c,ar*.42,smoothstep(.55,-.1,h.x));
 float dt=length(p-vec2(40.,340.));ag=smoothstep(215.,140.,dt)*smoothstep(.9945,.9985,n.y)*step(4.,h.x)*(1.-smoothstep(60.,66.,h.x));
 return c*(.82+.36*f);}
`;
let anillos = [];
const matSuelo = mat({ u: { O: { value: new THREE.Vector2() }, E: { value: 2 } },
  v: `uniform vec2 O;uniform float E;void main(){vec3 p=vec3(position.x*E+O.x,0.,position.z*E+O.y);p.y=hT(p.xz).x-(E>2.5?E*.10:0.);fin(p);}`,
  f: COLT + `void main(){vec3 w=vw;vec4 h=hT(w.xz);float d=distance(w,cameraPosition),det=smoothstep(90.,10.,d);vec3 n=normalize(vec3(h.y,1.,h.z));float ag;vec3 c=colT(w.xz,h,n,det,ag);
   vec2 q=w.xz*3.1;float e=.3,b0=vn(q);vec3 m=normalize(n+vec3(b0-vn(q+vec2(e,0)),0.,b0-vn(q+vec2(0,e)))*.55*det);
   vec3 r=luz(c,m,w,h.w,.0);
   if(ag>.01){vec3 v=normalize(w-cameraPosition);vec3 nn=normalize(vec3((vn(w.xz*1.5+T*.3)-.5)*.03,1.,(vn(w.xz*1.5-T*.3)-.5)*.03));float f=.10+.80*pow(clamp(1.-dot(-v,nn),0.,1.),3.);vec3 rr=reflect(v,nn);rr.y=abs(rr.y);r=mix(r,mix(r*.45,cielo(rr),f),ag);}
   if(w.y<0.)r*=mix(vec3(1.),vec3(.25,.62,.66),clamp(-w.y*.3,0.,1.))*(AG>.5?1.+.5*pow(vn(w.xz*.8+T*.6),3.)*2.:1.);
   pon(r,w);}` });
export function crearSuelo() {
  const n = 96, mk = (hueco) => { const P = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(i - n / 2, 0, j - n / 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (hueco && i > n / 4 + 1 && i < n * 3 / 4 - 2 && j > n / 4 + 1 && j < n * 3 / 4 - 2) continue; const a = j * (n + 1) + i, b = a + n + 1; (i + j) & 1 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, b, b + 1, a, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
  const g0 = mk(0), g1 = mk(1);
  for (let l = 0; l < 5; l++) { const m = matSuelo.clone(); Object.assign(m.uniforms, U, { O: { value: new THREE.Vector2() }, E: { value: 2 * 2 ** l } }); anillos.push(malla(l ? g1 : g0, m)); }
}

/* ═══ 3 · AGUA ═══ */
export let agua;
/* gotas: cada paso, brazada o caída deja un anillo en el agua. x, z, cuándo, fuerza (negativa: con luz de ki) */
const NG = CAL.q ? 18 : 10; export const GOTAS = Array.from({ length: NG }, () => new THREE.Vector4()); let iG = 0; export const gota = (x, z, f) => { GOTAS[iG = (iG + 1) % NG].set(x, z, U.T.value, f); };
export const olaY = (x, z) => { const T = U.T.value; return (.16 * sin(x * .11 + T * .8) * sin(z * .09 + T * .6) + .10 * sin(x * .23 - z * .19 + T * 1.1)) * ss(1, 14, -hG(x, z)); };
export const ESP = { value: null }, RES = { value: new THREE.Vector2(1, 1) };
export function crearAgua() {
  const g = new THREE.RingGeometry(.5, 1500, 64, 40); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = hypot(p.getX(i), p.getZ(i)), k = (r / 1500) ** 1.7; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  agua = malla(g, mat({ u: { ESP, RES, ON: { value: GOTAS } }, op: { transparent: true },
    v: `void main(){vec3 w=position+vec3(P.x,0.,P.z);float d=length(position.xz);float pr=smoothstep(1.,14.,-hT(w.xz).x);w.y=(.16*sin(w.x*.11+T*.8)*sin(w.z*.09+T*.6)+.10*sin(w.x*.23-w.z*.19+T*1.1))*pr*smoothstep(420.,40.,d);fin(w);}`,
    f: `uniform sampler2D ESP;uniform vec2 RES;uniform vec4 ON[${NG}];void main(){vec3 w=vw;float d=w.y-hT(w.xz).x;if(d<-.25)discard;vec3 v=w-cameraPosition;float L=length(v);v/=L;
     float mar=smoothstep(2.,16.,d),k=mix(.35,1.,mar)*smoothstep(900.,60.,L);vec2 q=w.xz;
     vec2 a=vec2(vn(q*.33+vec2(T*.32,0.)),vn(q*.33+vec2(7.,T*.29)))-.5,b=vec2(vn(q*1.15-T*.5),vn(q*1.15+vec2(T*.45,3.)))-.5,c=vec2(vn(q*3.6+T),vn(q*3.6-T*.9))-.5;
     vec3 n=vec3((a*.20+b*.12+c*.05*smoothstep(50.,5.,L))*k,1.).xzy;float br=0.;
     for(int i=0;i<${NG};i++){vec4 o=ON[i];float e=T-o.z;if(o.w==0.||e<0.||e>4.2)continue;vec2 r2=q-o.xy;float dd=length(r2),s=dd-(.12+e*1.45);if(s>.9||s<-2.6)continue;float am=abs(o.w)*exp(-e*.95)*smoothstep(4.2,3.,e)*smoothstep(0.,.12,e),en=exp(-s*s*(s>0.?9.:1.1));n.xz+=r2/max(dd,.05)*sin(s*(13.-e*1.6))*en*am*.75;if(o.w<0.){float cr=pow(.5+.5*cos(s*(13.-e*1.6)),6.);br+=cr*en*am;}}
     if(LLU>0.){vec2 g=q*1.7,ce=floor(g);float t0=h1(ce),t=fract(T*.9+t0*7.);vec2 r2=fract(g)-.5-.3*(vec2(h1(ce+floor(T*.9+t0*7.)),h1(ce+9.+floor(T*.9+t0*7.)))-.5);float dd=length(r2),s=dd-t*.42;n.xz+=r2/max(dd,.02)*sin(s*60.)*exp(-s*s*420.)*(1.-t)*.55*LLU*step(h1(ce+3.),.35+.6*LLU)*smoothstep(45.,8.,L);}
     n=normalize(n);
     if(AG>.5){vec3 r=refract(v,-n,1.33);float f=length(r)>.1?1.:0.;vec3 cc=mix(vec3(.01,.10,.13),cielo(vec3(v.x,abs(v.y),v.z)),f*.8);sal=vec4(niebla(cc,w),1.);return;}
     vec2 uv=gl_FragCoord.xy/RES+n.xz*vec2(.28,.42)*min(1.,24./L+.25);vec3 re=texture(ESP,clamp(uv,.002,.998)).rgb;
     float fr=.03+.97*pow(clamp(1.-dot(-v,n),0.,1.),5.);fr=mix(fr,1.,.12);
     float v2=solT(w);vec3 fo=mix(vec3(.10,.23,.19),vec3(.006,.055,.075),smoothstep(0.,9.,d))*(A1*1.5+SC*.55*v2);
     vec3 col=mix(fo,re,clamp(fr*1.15,0.,1.));vec3 r=reflect(v,n);col+=SC*v2*pow(max(dot(r,S),0.),220.)*2.2;
     float es=smoothstep(.55,.05,d+(vn(q*.8+T*.4)-.5)*.6+sin(T*.7+q.x*.05)*.12)*(.35+.65*vn(q*4.+T*.2));col=mix(col,(A1*1.4+SC*v2)*.75,es*.7);
     vec3 kk=KP-w;col+=KC*.10/(1.+dot(kk,kk)*.12)*(.4+n.x*3.+n.z*3.);col+=mix(vec3(.05,.62,1.),vec3(.25,1.,.72),clamp(br*.7,0.,1.))*br*(.55+.5*NO);
     sal=vec4(niebla(col,w),clamp(smoothstep(-.02,.5,d)*.55+smoothstep(.3,3.5,d)*.45+fr*.3,0.,1.));}` }));
  agua.renderOrder = 2; return agua;
}

/* ═══ 4 · CIELO ═══ */
export const matCielo = mat({ op: { depthWrite: false, depthTest: true },
  v: `void main(){vw=position;vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position.x,position.y*MIR,position.z,1.);gl_Position=q.xyww;}`,
  f: `float cor(vec3 d,float s,float v){vec2 p=d.xz/(d.y+.3);float x=p.x*1.2+s+sin(p.y*1.1+s*3.+T*.04*v)*.7,r=vn(vec2(x*1.2+T*.02*v,s*9.)),k=vn(vec2(x*7.+T*.05,p.y*.5+s));float b=abs(p.y*.42+r*1.6-1.-s*.22);return exp(-b*b*8.)*(.35+.65*k)*smoothstep(.03,.28,d.y);}
  void main(){vec3 d=normalize(vw);if(d.y<0.)d.y*=-.2;d=normalize(d);vec3 c=cielo(d);float s=dot(d,S);
   float es=step(.9965,h1(floor(d.xz/(d.y+.4)*190.)))*smoothstep(.05,.4,d.y);vec2 ep=fract(d.xz/(d.y+.4)*190.)-.5;c+=es*smoothstep(.35,.0,length(ep))*(.4+.6*sin(T*1.5+h1(floor(d.xz/(d.y+.4)*190.)+3.)*40.))*NO*1.4*(1.-NUB);
   vec3 L=normalize(vec3(-S.x,max(S.y,.25),-S.z));
   c+=SC*smoothstep(.99965,.99985,s)*(NO>.5?5.:26.)*(1.-NUB*.95);
   vec2 p=d.xz/(d.y+.16);float n=fbm(p*.75+vec2(T*.006,0.)),n2=fbm(p*.75+S.xz*.22+vec2(T*.006,0.));float cu=smoothstep(.50-.50*NUB,.80-.42*NUB,n)*smoothstep(.02,.22-.12*NUB,d.y);
   float ci=pow(fbm(vec2(p.x*.5+T*.003,p.y*2.6)),2.2)*smoothstep(.06,.5,d.y);
   vec3 cn=Z1*.75+A1*.8+SC*(.32+1.1*clamp(n-n2+.12,0.,1.)*2.)+SC*pow(max(s,0.),10.)*.9;c=mix(c,cn,cu*.82);c+=(A1*.4+SC*.35)*ci*.5;
   if(NO>.02){vec3 a=vec3(.95,.12,.62)*cor(d,.2,1.)+vec3(.10,.95,.42)*cor(d,1.7,-1.)+vec3(.12,.72,1.)*cor(d,3.1,.8);c+=a*NO*.32*(1.-cu*.7);}
   sal=vec4(c,1.);}` });
export function crearCielo() { const m = malla(new THREE.SphereGeometry(10, 48, 32), matCielo); m.renderOrder = 1; return m; }

/* ═══ 5 · HOJAS Y TRONCOS ═══ */
function texHojas() {                              // cuatro racimos en un atlas: hoja ancha, coihue, araucaria, pétalo
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = semilla(7);
  for (let q = 0; q < 4; q++) {
    const ox = (q % 2) * 256 + 128, oy = floor(q / 2) * 256 + 128, n = [64, 150, 90, 70][q];
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = sqrt(r()) * 104, px = ox + cos(a) * d, py = oy + sin(a) * d * (q === 1 ? .72 : 1), g = 105 + r() * 130 * (1 - i / n * .2) + i / n * 25, l = [26, 11, 40, 15][q] * (.7 + r() * .6), w = [10, 5.5, 3.6, 10][q] * (.8 + r() * .4);
      x.save(); x.translate(px, py); x.rotate(q === 2 ? a + (r() - .5) * .5 : r() * TAU); x.fillStyle = `rgb(${g | 0},${g | 0},${g | 0})`; x.beginPath(); x.moveTo(-l * .5, 0); x.quadraticCurveTo(0, -w, l * .5, 0); x.quadraticCurveTo(0, w, -l * .5, 0); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-l * .5, 0); x.lineTo(l * .5, 0); x.stroke(); x.restore();
    }
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
/* dato por vértice: position, normal, uv (atlas; u<0 = madera), dat = (sombra propia, vaivén, tono, brillo) */
class Planta {
  constructor(s) { this.p = []; this.n = []; this.u = []; this.d = []; this.i = []; this.r = semilla(s); }
  tubo(pts, rad, k = 6, tono = .5) {
    const b = this.p.length / 3, m = pts.length; let up = V(1, 0, 0);
    for (let j = 0; j < m; j++) { const t = pts[min(j + 1, m - 1)].clone().sub(pts[max(j - 1, 0)]).normalize(), e = V().crossVectors(t, up).normalize(); if (e.lengthSq() < .1) e.set(0, 0, 1); const f = V().crossVectors(e, t); up = f.clone();
      for (let i = 0; i <= k; i++) { const a = i / k * TAU, ra = typeof rad === 'function' ? rad(j / (m - 1), a) : rad[j], nx = e.x * cos(a) + f.x * sin(a), ny = e.y * cos(a) + f.y * sin(a), nz = e.z * cos(a) + f.z * sin(a), q = pts[j]; this.p.push(q.x + nx * ra, q.y + ny * ra, q.z + nz * ra); this.n.push(nx, ny, nz); this.u.push(-1 - i / k * 4, q.y); this.d.push(.55 + .45 * min(1, j / 2), 0, tono, 0); } }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < k; i++) { const a = b + j * (k + 1) + i, c = a + k + 1; this.i.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  racimo(c, tam, q, cen, tono, plano = 0, br = 0) { // una tarjeta de hojas orientada al azar, con normal de copa
    const r = this.r, b = this.p.length / 3, a = V(r() - .5, (r() - .5) * (1 - plano), r() - .5).normalize(), e = V().crossVectors(a, V(r() - .5, r() - .5 + plano * 3, r() - .5)).normalize(); let f = V().crossVectors(a, e); if (plano) { a.set(cos(r() * TAU), (r() - .5) * .35, 0); a.z = sin(r() * TAU); a.normalize(); e.set(-a.z, (r() - .5) * .3, a.x).normalize(); f = e; } else f = e;
    const n = c.clone().sub(cen).normalize(); n.y += .35; n.normalize(); const ox = (q % 2) * .5, oy = q < 2 ? .5 : 0;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = c.clone().addScaledVector(a, i * tam).addScaledVector(f, j * tam); this.p.push(v.x, v.y, v.z); this.n.push(n.x + a.x * i * .3, n.y + a.y * i * .3, n.z + a.z * i * .3); this.u.push(ox + (i + 1) * .25, oy + (j + 1) * .25); const s = cl(.42 + .58 * c.distanceTo(cen) / (this.R || 3) + n.y * .12, .3, 1.1); this.d.push(s, .4 + r() * .6, tono + (r() - .5) * .35, br); }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('dat', new THREE.Float32BufferAttribute(this.d, 4)); g.setIndex(this.i); return g; }
}
const curvaP = (a, b, c, n) => { const r = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; r.push(V(a.x * u * u + 2 * b.x * u * t + c.x * t * t, a.y * u * u + 2 * b.y * u * t + c.y * t * t, a.z * u * u + 2 * b.z * u * t + c.z * t * t)); } return r; };
function coihue(s, lod) {                         // pisos de follaje, como los del sur
  const P = new Planta(s), r = P.r, H = 13 + r() * 3, in_ = V((r() - .5) * 2.4, H, (r() - .5) * 2.4); P.tubo(curvaP(V(0, -.6, 0), V(in_.x * .2, H * .5, in_.z * .9), in_, lod ? 3 : 7), (t) => mix(.42, .06, pow(t, .8)), lod ? 4 : 7, .45); P.R = 2.4;
  const pisos = 7; for (let k = 0; k < pisos; k++) { const y = mix(.36, 1.02, k / (pisos - 1)), a = k * 2.4 + r(), L = mix(4.4, 1.3, k / (pisos - 1)) * (.8 + r() * .4), o = V(in_.x * y * y, H * y * .97, in_.z * y), e = o.clone().add(V(cos(a) * L, .5 + r(), sin(a) * L)); if (!lod) P.tubo(curvaP(o.clone().add(V(0, -.9, 0)), o.clone().lerp(e, .5).add(V(0, -.3, 0)), e, 3), (t) => mix(.13, .03, t), 4, .45);
    const cen = o.clone().lerp(e, .55); cen.y -= 1.1; for (let i = 0; i < (lod ? 8 : 34); i++) { const b = r() * TAU, d = sqrt(r()) * L * .62; P.racimo(V(cen.x + cos(b) * d, cen.y + 1.1 + (r() - .4) * .8 - d * d * .03, cen.z + sin(b) * d), lod ? 2.3 : 1.12 + r() * .5, 1, cen, .42, .6); } }
  return P.geo();
}
function araucaria(s, lod) {
  const P = new Planta(s), r = P.r, H = 17 + r() * 4; P.tubo([V(0, -.6, 0), V(.1, H * .3, 0), V(0, H * .65, .1), V(0, H, 0)], (t) => mix(.5, .16, t), lod ? 4 : 8, .3); P.R = 4;
  const cen = V(0, H - 2.2, 0); for (let k = 0; k < 5; k++) { const y = H - k * .95, L = [1.6, 3, 4.1, 4.8, 4.4][k], m = lod ? 5 : 11; for (let i = 0; i < m; i++) { const a = i / m * TAU + k * .7 + r() * .3, e = V(cos(a) * L, y - .5 + (k < 3 ? .7 : -.4), sin(a) * L); if (!lod) P.tubo(curvaP(V(0, y - .8, 0), V(cos(a) * L * .5, y - .9 - k * .1, sin(a) * L * .5), e, 3), (t) => .1 - .05 * t, 4, .3); for (let j = 0; j < (lod ? 2 : 5); j++) { const t = lod ? .5 + j * .45 : .3 + j * .19; P.racimo(V(e.x * t, mix(y - .8, e.y, t) + (t - .5) * .3, e.z * t), lod ? 1.7 : 1.0, 2, cen, .2); } } }
  return P.geo();
}
function lenga(s, lod, q = 0, tono = .8) {        // copa redonda y abierta; en otoño, roja
  const P = new Planta(s), r = P.r, H = 6.5 + r() * 2, w = V((r() - .5) * 2, H * .42, (r() - .5) * 2); P.tubo(curvaP(V(0, -.5, 0), V(w.x * .1, H * .25, w.z * .6), w, lod ? 2 : 4), (t) => mix(.30, .19, t), lod ? 4 : 7, .55); P.R = 2.2;
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + r(), e = V(w.x + cos(a) * (1.5 + r() * 1.4), H * (.68 + r() * .34), w.z + sin(a) * (1.5 + r() * 1.4)); if (!lod) P.tubo(curvaP(w, w.clone().lerp(e, .5).add(V(0, .4, 0)), e, 4), (t) => mix(.16, .03, t), 5, .55); for (let i = 0; i < (lod ? 8 : 38); i++) { const d = V(r() - .5, r() - .42, r() - .5).normalize().multiplyScalar(1.7 * pow(r(), .4)); d.y *= .72; P.racimo(e.clone().add(d), lod ? 1.5 : .72 + r() * .3, q, e, tono); } }
  return P.geo();
}
function granArbol() {                            // el árbol del centro: aquí se junta la gente
  const P = new Planta(77), r = P.r, H = 15; const tr = curvaP(V(0, -1, 0), V(1.6, 6, -.6), V(-.4, H, .5), 12);
  P.tubo(tr, (t, a) => mix(2.5, 1.35, pow(t, .5)) * (1 + (1 - t) ** 5 * (.75 + .5 * sin(a * 5 + 1)) + .09 * sin(a * 7 + t * 5)), 22, .5); P.R = 5.4;
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r() * .3, L = 6 + r() * 4; P.tubo(curvaP(V(cos(a) * 1.6, 1.4, sin(a) * 1.6), V(cos(a) * L * .55, .75, sin(a) * L * .55), V(cos(a + .3) * L, -.6, sin(a + .3) * L), 6), (t) => mix(.75, .12, t), 7, .5); }
  const rama = (o, dir, L, R, n) => { const e = o.clone().addScaledVector(dir, L), m = o.clone().lerp(e, .5).add(V((r() - .5) * L * .3, L * .14, (r() - .5) * L * .3)); P.tubo(curvaP(o, m, e, n > 1 ? 7 : 4), (t) => mix(R, R * .42, t), n > 1 ? 9 : 5, .5);
    if (n) { const h = n === 2 ? 4 : 3; for (let i = 0; i < h; i++) { const d = dir.clone().add(V((r() - .5) * 1.7, (r() - .25) * .8, (r() - .5) * 1.7)).normalize(); rama(e.clone().lerp(o, r() * .35), d, L * (.55 + r() * .2), R * .45, n - 1); } }
    if (n < 2) for (let i = 0; i < (CAL.q ? 40 : 22); i++) { const d = V(r() - .5, r() - .45, r() - .5).normalize().multiplyScalar(2.9 * pow(r(), .42)); d.y *= .55; P.racimo(e.clone().add(d), .9 + r() * .5, r() < .75 ? 0 : 3, e, .62, 0, .25 + r() * .75); } };
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + r() * .4; rama(tr[9 + (k % 4)].clone(), V(cos(a), .32 + r() * .5, sin(a)).normalize(), 7.5 + r() * 2.5, .85, 2); }
  return P.geo();
}
let TH;
const VEG_V = (ins) => `in vec4 dat;${ins ? 'in vec4 tin;' : 'uniform vec4 tin;'}out vec3 vn_;out vec2 vu;out vec4 vd;out vec4 vt;void main(){vu=uv;vd=dat;vt=tin;
 ${ins ? `mat4 M=instanceMatrix;vec3 b=M[3].xyz;vec2 q=floor((P.xz-b.xz)/${W}.+.5)*${W}.;` : 'mat4 M=modelMatrix;vec3 b=M[3].xyz;vec2 q=vec2(0.);'}
 vec3 w=(M*vec4(position,1.)).xyz;w.xz+=q;vn_=normalize(mat3(M)*normal);float al=max(w.y-b.y,0.);
 w.x+=(sin(T*.8+b.x*.3+w.y*.25)*.010*al+sin(T*2.1+w.x*1.7+w.y)*.035*dat.y);w.z+=(cos(T*.7+b.z*.3)*.007*al+cos(T*1.9+w.z*1.9)*.03*dat.y);fin(w);}`;
const VEG_F = `uniform sampler2D TH;uniform vec3 C1,C2,C3;in vec3 vn_;in vec2 vu;in vec4 vd;in vec4 vt;`;
const vegMat = (ins, c, o = {}) => mat({ u: { TH: { value: TH }, C1: { value: lin(c[0]) }, C2: { value: lin(c[1]) }, C3: { value: lin(c[2]) }, ...(ins ? {} : { tin: { value: new THREE.Vector4(1, 0, 0, 1) } }), ...o },
  op: { alphaToCoverage: false }, v: VEG_V(ins), som: VEG_F + `void main(){if(vu.x>=0.&&texture(TH,vu).a<.5)discard;sal=vec4(1.);}`,
  f: VEG_F + `void main(){vec3 n=normalize(vn_),w=vw;if(vu.x<0.){float g=vn(vec2(vu.x*9.,vu.y*1.3))*.6+vn(vec2(vu.x*26.,vu.y*4.))*.4;vec3 c=C3*(.45+.9*g);c=mix(c,vec3(.05,.075,.03),smoothstep(.45,.8,vn(w.xz*.9+w.y*.4))*.65);vec3 r=luz(c,n,w,vd.x,0.);float vv=abs(vn(vec2(vu.x*11.,vu.y*1.5))-.5)+.25*abs(vn(vec2(vu.x*34.,vu.y*4.))-.5);r+=vec3(.02,.50,.62)*vt.y*smoothstep(.045,.0,vv)*(.25+.75*smoothstep(.35,.8,vn(vec2(vu.x*2.,vu.y*.55-T*.45))));pon(r,w);return;}
   vec4 t=texture(TH,vu);vec2 dx=dFdx(vu*512.),dy=dFdy(vu*512.);float lv=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));if(t.a*(1.+lv*.30)<.42)discard;t.r/=max(t.a,.3);float vi=max(texture(VD,w.xz/${W}.+.5).r,vt.y);
   vec3 c=mix(C1,C2,clamp(vd.z+(t.r-.6)*.5+(vt.x-.5)*.5,0.,1.))*(.55+.75*t.r);c=mix(c,mix(vec3(.62,.20,.30),vec3(.82,.52,.50),t.r),vi*step(.62,vd.y)*.8);
   vec3 r=luz(c,n,w,vd.x*.95,.7);r+=mix(vec3(.02,.55,.75),vec3(.10,.9,.6),vd.z)*vd.w*vt.y*t.r*(.55+.45*sin(T*.7+vd.y*20.));pon(r,w);}` });
const ESPE = [];                                  // especies: {cerca, lejos}
export let arbolM;
export function crearArboles() {
  TH = texHojas(); const q = CAL.q, nC = [70, 130, 190][q], nL = [650, 1300, 2600][q];
  const mk = (g, m, n) => { const x = new THREE.InstancedMesh(g, m, n); g.setAttribute('tin', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); x.frustumCulled = false; x.count = 0; esc.add(x); return x; };
  const add = (f, c) => { const m = vegMat(true, c); ESPE.push({ c: mk(f(0), m, nC), l: mk(f(1), m, nL) }); };
  add((l) => coihue(11, l), ['#182c17', '#46602c', '#6b5a48']); add((l) => coihue(23, l), ['#15291d', '#3b5733', '#5f5346']);
  add((l) => araucaria(5, l), ['#13271b', '#365434', '#5b5148']); add((l) => lenga(9, l, 0, .5), ['#5e1f17', '#b0552b', '#6a5a50']); add((l) => lenga(31, l, 0, .5), ['#25401c', '#6d8038', '#6a5a50']);
  arbolM = malla(granArbol(), vegMat(false, ['#1c331c', '#5a7836', '#5a4a3c'])); arbolM.position.set(LUG.arbol.x, LUG.arbol.h, LUG.arbol.z);
  for (const [x, z, e, s] of [[-27, 44, 3, 1.25], [37, 26, 3, 1.1], [-44, 12, 0, 1.1], [52, 58, 1, 1.0], [-198, 96, 3, 1], [-128, 168, 4, 1.1], [-150, 84, 3, .9], [-34, 104, 4, 1.2]]) FIJOS.push([x, hG(x, z) - .15, z, e, s, x, .5]);
}
const FIJOS = [], TC = 64, celdas = new Map();
const lejosDe = (x, z) => { if (hypot(x, z) < 900) { for (const k in LUG) { const L = LUG[k]; if (hypot(x - L.x, z - L.z) < (k === 'cascada' ? 34 : k === 'crater' ? 84 : k === 'bosque' ? 14 : L.r * 1.12 + 4)) return false; } if (hypot(x - 40, z - 340) < 205 || (abs(x - 6) < 30 && z > -34 && z < 112)) return false; } let o = true; regionesCerca(x, z, (g) => { if (hypot(x - g.x, z - g.z) < g.r + 3) o = false; }); return o; };
function arbolesDe(ci, cj) {
  const k = ci + ',' + cj; let L = celdas.get(k); if (L) return L; L = []; const r = semilla(floor(h2(ci + 1000, cj + 2000) * 1e9));
  for (let i = 0; i < 17; i++) { const x = (ci + r()) * TC, z = (cj + r()) * TC, a = r(), b = r(), c = r(), e0 = r(), g = r(), d = fb(x, z, 14, 3, 5150); const o = ss(-250, -520, x) * ss(1300, 700, hypot(x, z)) * .5 + .28 * fb(x, z, 1.3, 2, 77); if (d + o + (a - .5) * .30 < .07) continue;
    const h = hS(x, z); if (h < 2.6 || h > 128) continue; const s = hypot(hS(x + 3, z) - hS(x - 3, z), hS(x, z + 3) - hS(x, z - 3)) / 6; if (s > .85 || !lejosDe(x, z)) continue; const ot = fb(x, z, 2.2, 2, 88), e = h > 70 ? (b < .75 ? 2 : 3) : b < .06 + .8 * ss(.02, .35, ot) ? (c < .7 ? 3 : 4) : c < .08 ? 2 : c < .5 ? 0 : 1; L.push([x, h - .15, z, e, (e < 2 ? .75 : .85) + e0 * .65, g * TAU, g]); }
  celdas.set(k, L); if (celdas.size > 2600) for (const q of celdas.keys()) { celdas.delete(q); if (celdas.size < 2000) break; } return L;
}
const pilA = new WeakMap();
const arbPil = (p) => { let L = pilA.get(p); if (L) return L; L = []; const r = semilla(floor(p.s * 1e5)), n = 3 + floor(p.r / 5); for (let i = 0; i < n; i++) { const a = r() * TAU, d = sqrt(r()) * p.r * .5; L.push([p.x + cos(a) * d, p.y - .4 - d * .08, p.z + sin(a) * d, r() < .3 ? 3 : 0, .42 + r() * .45, a, r()]); } pilA.set(p, L); return L; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V(), _v = V();
const RL = [400, 600, 860][CAL.q];
export function podar(px, pz, fx, fz) {           // elige qué se dibuja: cerca con detalle, lejos con lo justo
  const nc = ESPE.map(() => 0), nl = ESPE.map(() => 0), RC = [42, 60, 85][CAL.q];
  const uno = (a) => { const dx = a[0] - px, dz = a[2] - pz, d = hypot(dx, dz); if (d > RL || (d > 90 && dx * fx + dz * fz < -d * .1)) return; if (d > 330 && a[6] > .7) return; const E = ESPE[a[3]], c = d < RC, M = c ? E.c : E.l, n = c ? nc : nl; if (n[a[3]] >= M.instanceMatrix.count) return;
    _m.compose(_v.set(a[0], a[1], a[2]), _q.setFromEuler(_e.set(0, a[5], 0)), _s.setScalar(a[4])); M.setMatrixAt(n[a[3]], _m); M.geometry.attributes.tin.setXYZW(n[a[3]]++, a[6], 0, 0, 1); };
  FIJOS.forEach(uno); const a = floor(px / TC), b = floor(pz / TC), R = Math.ceil(RL / TC); for (let q = 0; q <= R; q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { if (max(abs(i), abs(j)) !== q) continue; if (q > 2 && i * fx + j * fz < -q * .2) continue; arbolesDe(a + i, b + j).forEach(uno); }
  pilaresCerca(px, pz, RL, (p) => arbPil(p).forEach(uno));
  ESPE.forEach((E, i) => { E.c.count = nc[i]; E.l.count = nl[i]; for (const M of [E.c, E.l]) { M.instanceMatrix.needsUpdate = true; M.geometry.attributes.tin.needsUpdate = true; } });
  podarPiedras(px, pz, fx, fz); podarPilares(px, pz);
}
export const troncos = (x, z, f) => { const t = (a) => { const dx = a[0] - x, dz = a[2] - z; if (dx * dx + dz * dz < 9) f(dx, dz, a[3] === 2 ? .7 : .5); }; FIJOS.forEach(t); const a = floor(x / TC), b = floor(z / TC); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) arbolesDe(a + i, b + j).forEach(t); };

/* ═══ 6 · PASTO: un parche que acompaña al caminante ═══ */
let pasto;
export function crearPasto() {
  const n = [14000, 38000, 90000][CAL.q], L = [34, 44, 60][CAL.q], g = new THREE.InstancedBufferGeometry(), r = semilla(3);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.8, .4, 0, .8, .4, 0, -.5, .75, 0, .5, .75, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = r() * L; o[i * 4 + 1] = r() * L; o[i * 4 + 2] = r(); o[i * 4 + 3] = r(); } g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  pasto = malla(g, mat({ u: { PI_: { value: V() } },
    v: `in vec4 o;out vec3 vc;out vec4 vq;void main(){float L=${L}.;vec2 b=o.xy+floor((P.xz-o.xy)/L+.5)*L;vec4 h=hT(b);float d=distance(b,P.xz),s=smoothstep(L*.5,L*.5-10.,d);float ny=1./sqrt(1.+h.y*h.y+h.z*h.z);
     float a0=fbm(b*.018),b0=vn(b*.13),vi=texture(VD,b/${W}.+.5).r;s*=smoothstep(2.4,3.4,h.x+(b0-.5))*smoothstep(.80,.88,ny)*smoothstep(115.,90.,h.x);s*=smoothstep(.02,.30,vn(b*.35)+b0*.5+vi*.5);
     float dt=length(b-vec2(40.,340.));s*=1.-smoothstep(215.,170.,dt)*.75;s*=smoothstep(3.2,7.,length(b-vec2(0.,0.)));
     float a=o.z*6.283,al=(.20+.42*o.w*o.w+.30*a0)*(1.+vi*.35)*s,an=mix(.0055,.0105,o.z)*(1.+d*.11);vec3 p=position;float t=p.y;
     vec2 dir=vec2(cos(a),sin(a));vec3 q=vec3(dir.x*p.x*an,t*al,dir.y*p.x*an);
     float vv=vn(b*.07-T*.45),ra=(.18+.75*vv)*VIE;vec2 vi2=vec2(.8,.45)*ra*(.35+.2*sin(T*2.4+b.x*.7+b.y*.4));vec2 e=b-P.xz;vi2+=normalize(e+.001)*smoothstep(1.1,.1,length(e))*1.3*step(P.y-h.x,1.4);
     q.xz+=(vi2+vec2(-dir.y,dir.x)*(.2+.4*o.z))*t*t*al;q.y-=dot(vi2,vi2)*t*t*al*.25;
     vec3 c=mix(vec3(.036,.062,.030),vec3(.112,.142,.066),a0*.75+b0*.35);float pj=smoothstep(.46,.74,vn(b*.021+9.)*.65+vn(b*.09+3.)*.35);c=mix(c,vec3(.205,.178,.108),pj*.62*smoothstep(.1,.9,t));c=mix(c,vec3(.24,.27,.24),step(.90,o.z)*.5*t);c=mix(c,mix(vec3(.095,.175,.060),vec3(.225,.225,.095),b0),vi*.65);c*=mix(.36,1.62,t)*(.8+.4*o.z);
     vc=c;vq=vec4(h.y,h.z,t,1.);if(s<.02)q*=0.;q*=smoothstep(.7,2.4,distance(cameraPosition,vec3(b.x,h.x+al*.6,b.y)));fin(vec3(b.x,h.x-.02,b.y)+q);}`,
    f: `in vec3 vc;in vec4 vq;void main(){vec3 n=normalize(vec3(vq.x,1.,vq.y));pon(luz(vc,n,vw,mix(.55,1.,vq.z),.75*vq.z),vw);}` }));
  pasto.renderOrder = 0; return pasto;
}
/* flores: pocas en la pradera, muchas donde alguien se sentó */
let flores;
export function crearFlores() {
  const n = [1400, 3600, 8000][CAL.q], L = [40, 52, 72][CAL.q], g = new THREE.InstancedBufferGeometry(), r = semilla(8); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = r() * L; o[i * 4 + 1] = r() * L; o[i * 4 + 2] = r(); o[i * 4 + 3] = r(); } g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  flores = malla(g, mat({ v: `in vec4 o;out vec2 q;out vec4 k;void main(){float L=${L}.;vec2 b=o.xy+floor((P.xz-o.xy)/L+.5)*L;vec4 h=hT(b);float vi=texture(VD,b/${W}.+.5).r,d=distance(b,P.xz),s=smoothstep(L*.5,L*.5-9.,d);float cl_=vn(b*.045+9.);s*=step(o.z,.03+.55*smoothstep(.62,.82,cl_)+vi);s*=smoothstep(2.6,3.6,h.x)*smoothstep(.86,.92,1./sqrt(1.+h.y*h.y+h.z*h.z))*smoothstep(110.,80.,h.x)*smoothstep(4.,8.,length(b));
     q=position.xy;k=vec4(fract(o.w*13.),cl_,o.z,o.w);float al=.24+.34*o.w;vec3 w=vec3(b.x,h.x+al,b.y);float vv=vn(b*.07-T*.45);w.xz+=vec2(.8,.45)*vv*.12;vec3 X=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])),Y=normalize(vec3(0.,1.,0.)+.6*vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));w+=(X*q.x+Y*q.y)*(.026+.020*o.w)*s*(1.+d*.03);if(s<.02)w=vec3(0.,-999.,0.);fin(w);}`,
    f: `in vec2 q;in vec4 k;void main(){float r=length(q),a=atan(q.y,q.x),n=k.x<.5?5.:8.,p=.55+.45*abs(cos(a*n*.5+k.w*9.));if(r>p)discard;vec3 c=k.y<.70?vec3(.80,.78,.72):k.x<.4?vec3(.70,.30,.42):k.x<.75?vec3(.30,.36,.72):vec3(.82,.62,.20);c*=.65+.5*r;c=mix(vec3(.75,.48,.08),c,smoothstep(.16,.26,r));pon(luz(c,vec3(0.,1.,0.),vw,1.,.6),vw);}` }));
  return flores;
}
export const verPasto = (v) => { pasto.visible = v; flores.visible = v; };

/* ═══ 7 · PIEDRA, PILARES, CASAS ═══ */
const ruido3 = (x, y, z, s) => pn(x + s, y + z * .71, 4096, 7) * .5 + pn(z - s, x * .83 + y * .6, 4096, 19) * .5;
export function piedraGeo(s, det = 3, ap = .7) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), k = 1 + .34 * ruido3(v.x * 1.3 + 50, v.y * 1.3 + 50, v.z * 1.3 + 50, s) + .12 * ruido3(v.x * 4 + 50, v.y * 4 + 50, v.z * 4 + 50, s); v.multiplyScalar(k); v.y *= ap; if (v.y < -.42) v.y = -.42; p.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = new Map(), I = [], Q = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((a) => a.toFixed(4)).join(); if (!m.has(k)) { m.set(k, Q.length / 3); Q.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(m.get(k)); } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); r.setIndex(I); r.computeVertexNormals(); return r;
}
const PIE_F = `in vec3 vn_;in float br;void main(){vec3 n=normalize(vn_),w=vw;float a=vn(w.xz*1.7+w.y*1.1),b=vn(w.zy*4.3+w.x*3.),c=vn(vec2(w.y*3.+a*2.,w.x+w.z));vec3 k=mix(vec3(.085,.088,.096),vec3(.26,.25,.235),a*.45+b*.3+c*.25);k=mix(k,vec3(.075,.11,.042),smoothstep(.45,.85,n.y+a*.35-.15)*.85*smoothstep(130.,80.,w.y));k=mix(k,vec3(.58,.63,.72),smoothstep(.35,.75,n.y+b*.3-.12)*smoothstep(118.,146.,w.y));vec3 r=luz(k,n,w,.62+.38*clamp(n.y+.6,0.,1.),0.);float g=smoothstep(.56,.62,vn(w.xy*3.+w.z*2.)+.06*sin(T))*br;r+=vec3(.02,.5,.7)*br*.35+vec3(.05,.8,1.)*g;pon(r,w);}`;
export const matPiedraI = mat({ som: '', v: `in float bri;out vec3 vn_;out float br;void main(){br=bri;vec3 w=(instanceMatrix*vec4(position,1.)).xyz;w.xz+=floor((P.xz-instanceMatrix[3].xz)/${W}.+.5)*${W}.;vn_=normalize(mat3(instanceMatrix)*normal);fin(w);}`, f: PIE_F });
export const matPiedra = (br) => mat({ som: '', u: { bri: br || { value: 0 } }, v: `uniform float bri;out vec3 vn_;out float br;void main(){br=bri;vn_=normalize(mat3(modelMatrix)*normal);fin((modelMatrix*vec4(position,1.)).xyz);}`, f: PIE_F });
let PIE = [], PILM = []; const rocC = new Map();
function rocasDe(ci, cj) {
  const k = ci + ',' + cj; let L = rocC.get(k); if (L) return L; L = []; const r = semilla(floor(h2(ci + 77, cj + 99) * 1e9));
  for (let i = 0; i < 16; i++) { const x = (ci + r()) * TC, z = (cj + r()) * TC, q = r(), t = floor(r() * 3), e = .35 + r() ** 4 * 3.6, g = r() * TAU, h = hS(x, z), c = abs(h - .6) < 2.4 || rioD(x, z) < 30; if (h < -1.4 || q > (c ? .8 : .10 + (h > 50 ? .3 : 0)) || (hypot(x, z) < 900 && !c && !lejosDe(x, z)) || hypot(x, z) < 30) continue; L.push([x, h, z, e, g, t]); }
  rocC.set(k, L); if (rocC.size > 1500) for (const w of rocC.keys()) { rocC.delete(w); if (rocC.size < 1100) break; } return L;
}
export function crearPiedras() { const n = [160, 300, 460][CAL.q]; const dt_ = CAL.q > 1 ? 3 : 2; PIE = [piedraGeo(1, dt_), piedraGeo(5, dt_, 1.1), piedraGeo(9, dt_, .55)].map((g) => { const m = new THREE.InstancedMesh(g, matPiedraI, n); g.setAttribute('bri', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); m.frustumCulled = false; m.count = 0; esc.add(m); return m; }); }
function podarPiedras(px, pz, fx, fz) { const n = [0, 0, 0], R = [3, 4, 6][CAL.q], a = floor(px / TC), b = floor(pz / TC); for (let q = 0; q <= R; q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { if (max(abs(i), abs(j)) !== q || (q > 1 && i * fx + j * fz < -q * .2)) continue; for (const c of rocasDe(a + i, b + j)) { if (q > 2 && c[3] < .7) continue; const M = PIE[c[5]]; if (n[c[5]] >= M.instanceMatrix.count) continue; _m.compose(_v.set(c[0], c[1] + c[3] * .12, c[2]), _q.setFromEuler(_e.set(0, c[4], 0)), _s.setScalar(c[3])); M.setMatrixAt(n[c[5]]++, _m); } } PIE.forEach((M, i) => { M.count = n[i]; M.instanceMatrix.needsUpdate = true; }); }
export const rocasCerca = (x, z, f) => { const a = floor(x / TC), b = floor(z / TC); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const c of rocasDe(a + i, b + j)) if (c[3] > .8) f(c); };
export function crearPilares() {
  const gs = [0, 1, 2].map((v) => { const g = new THREE.CylinderGeometry(1, 1, 1, [26, 34, 56][CAL.q], [24, 34, 60][CAL.q], false), p = g.attributes.position; const n3 = (x, y, z, q) => pn(x + 40 + q, y + z * .63 + 40, 4096, 3 + v) * .6 + pn(z + 40, x * .7 - y + 90 + q, 4096, 5 + v) * .5;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i) + .5, z = p.getZ(i); const R = hypot(x, z), a = atan2(z, x), cx = cos(a), cz = sin(a); const ca = abs(n3(cx * 2.2, y * .5, cz * 2.2, 9)), e = 1 + .42 * n3(cx * .9, y * .9, cz * .9, 0) - .26 * exp(-ca * 14) + .13 * n3(cx * 3.4, y * 3.2, cz * 3.4, 4) + .05 * n3(cx * 9, y * 12, cz * 9, 2); const pf = mix(1.22, .80, pow(y, .55)) * (y > .84 ? sqrt(max(.02, 1 - ((y - .84) / .165) ** 2 * .86)) : 1); if (R > .01) { x *= e * pf; z *= e * pf; } if (y > .999) { y += (1 - R) * .035 - .02; } p.setXYZ(i, x + (y - .5) * [.12, -.1, .05][v], y, z); }
    g.deleteAttribute('uv'); g.computeVertexNormals(); return g; });
  PILM = gs.map((g) => { const m = new THREE.InstancedMesh(g, matPil, 60); m.frustumCulled = false; m.count = 0; esc.add(m); return m; });
}
function podarPilares(px, pz) { const n = [0, 0, 0]; pilaresCerca(px, pz, [700, 900, 1000][CAL.q], (p) => { if (n[p.v] >= 60) return; _m.compose(_v.set(p.x, -30, p.z), _q.setFromEuler(_e.set(0, p.s, 0)), _s.set(p.r, p.y + 30, p.r)); PILM[p.v].setMatrixAt(n[p.v]++, _m); }); PILM.forEach((M, i) => { M.count = n[i]; M.instanceMatrix.needsUpdate = true; }); }
const matPil = mat({ som: '', v: `out vec3 vn_;void main(){vec3 w=(instanceMatrix*vec4(position,1.)).xyz;w.xz+=floor((P.xz-instanceMatrix[3].xz)/${W}.+.5)*${W}.;vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vn_=normalize(mat3(instanceMatrix)*(normal/(s*s)));fin(w);}`,
  f: `in vec3 vn_;void main(){vec3 n=normalize(vn_),w=vw;float a=atan(n.z,n.x);float v1=vn(vec2(a*9.+w.y*.03,w.y*.05)),v2=vn(vec2((w.x+w.z)*.9,w.y*.13)),v3=vn(w.xz*.5+w.y*.7);n=normalize(n+vec3(v2-.5,(v3-.5)*.4,.5-v2)*.55);
   vec3 k=mix(vec3(.11,.105,.10),vec3(.36,.335,.30),v1*.45+v2*.4+v3*.15);k*=mix(.6,1.,smoothstep(.25,.5,v2));k=mix(k,mix(vec3(.05,.085,.03),vec3(.12,.15,.045),v3),smoothstep(.42,.75,n.y+v3*.45+(v1-.5)*.7));k=mix(k,vec3(.05,.05,.045),smoothstep(2.4,.4,w.y));pon(luz(k,n,w,.8,.1),w);}` });

/* piezas: cajas y techos con material por vértice (0 madera, 1 tejuela, 2 papel de luz, 3 piedra, 4 estera, 5 cuerda/tela) */
export function caja(x, y, z, w, h, d, m, ry = 0, rx = 0, rz = 0) { const g = new THREE.BoxGeometry(w, h, d); g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1))); return dato(g, m); }
const dato = (g, m) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), u = g.attributes.uv; for (let i = 0; i < n; i++) { a[i * 3] = m; a[i * 3 + 1] = u.getX(i); a[i * 3 + 2] = u.getY(i); } g.deleteAttribute('uv'); g.setAttribute('mt', new THREE.BufferAttribute(a, 3)); return g; };
export function techo(w, d, y, alto, vuelo) {      // cuatro aguas con alero que sube en las puntas
  const n = 14, P = [], I = [], M = []; const A = w / 2 + vuelo, B = d / 2 + vuelo, ch = max(0, (w - d) / 2);
  for (let c = 0; c < 4; c++) { const b0 = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const t = j / n, s = i / n * 2 - 1; let x, z; const k = 1 - t; if (c < 2) { x = s * mix(ch, A, k); z = (c ? -1 : 1) * B * k; } else { z = s * B * k; x = (c === 2 ? 1 : -1) * mix(ch, A, k); } const cu = pow(t, 1.45) * .72 + t * .28, pu = abs(s) ** 4 * k * k * .5; P.push(x, y + alto * cu + pu, z); M.push(1, s * (c < 2 ? A : B) * .9, t * 7); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, e = a + n + 1; I.push(a, a + 1, e, a + 1, e + 1, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('mt', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); return g;
}
export const matCasa = mat({ som: '', v: `in vec3 mt;out vec3 vn_;out vec3 vm;out vec3 vp;void main(){vm=mt;vp=position;vn_=normalize(mat3(modelMatrix)*normal);fin((modelMatrix*vec4(position,1.)).xyz);}`,
  f: `in vec3 vn_;in vec3 vm;in vec3 vp;void main(){vec3 n=normalize(vn_),w=vw,c;float m=floor(vm.x+.5),em=0.,ao=.9;if(m<.5){float g=vn(vec2(vm.y*14.,vm.z*3.)+vp.xz*3.)*.5+vn(vec2(vp.x+vp.z,vp.y)*9.)*.5;c=mix(vec3(.075,.045,.028),vec3(.20,.125,.075),g);}
   else if(m<1.5){float f=floor(vm.z*2.2),o=mod(f,2.)*.5,u=vm.y*3.2+o,i=floor(u);vec2 q=fract(vec2(u,vm.z*2.2));c=mix(vec3(.10,.092,.085),vec3(.27,.24,.21),h1(vec2(i,f)))*(.45+.55*smoothstep(.0,.35,q.y))*(.6+.4*smoothstep(.0,.08,min(q.x,1.-q.x)));c=mix(c,vec3(.07,.10,.04),smoothstep(.55,.8,vn(w.xz*1.4))*.6);}
   else if(m<2.5){vec2 q=abs(fract(vec2(vm.y*4.,vm.z*3.))-.5);float l=step(.46,max(q.x,q.y));c=mix(vec3(.62,.57,.46),vec3(.06,.035,.02),l);em=(1.-l)*(.12+NO*1.1);}
   else if(m<3.5){float a=vn(w.xz*2.3+w.y*2.);c=mix(vec3(.10,.10,.105),vec3(.24,.23,.22),a);}else if(m<4.5){c=mix(vec3(.22,.21,.10),vec3(.34,.31,.17),vn(vec2(vm.y*60.,vm.z*6.)));}else c=vec3(.52,.47,.38);
   vec3 r=luz(c,n,w,ao,0.);r+=vec3(1.,.55,.22)*em*c*1.5;pon(r,w);}` });
export const CASAS = [];
export function crearCasas() {
  const casa = (x, z, ry, w, d, h, ab) => {
    const g = [], b = .7; g.push(caja(0, b - .1, 0, w + 1.6, .2, d + 1.6, 0)); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) g.push(caja(i * w / 2, b / 2 - .6, j * d / 2, .3, b + 1.2, .3, 3));
    const nx = max(2, round_(w / 2)), nz = max(2, round_(d / 2)); for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) g.push(caja(-w / 2 + w * i / nx, b + h / 2, s * d / 2, .2, h, .2, 0)); for (let j = 1; j < nz; j++) for (const s of [-1, 1]) g.push(caja(s * w / 2, b + h / 2, -d / 2 + d * j / nz, .2, h, .2, 0));
    for (const s of [-1, 1]) { g.push(caja(0, b + h, s * d / 2, w + .5, .26, .24, 0)); g.push(caja(s * w / 2, b + h, 0, .24, .26, d + .5, 0)); g.push(caja(0, b + h * .74, s * d / 2, w, .1, .1, 0)); }
    for (let i = 0; i < nx; i++) { if (!(ab && i > 0 && i < nx - 1)) g.push(caja(-w / 2 + w * (i + .5) / nx, b + h * .37, d / 2, w / nx - .2, h * .72, .05, 2)); g.push(caja(-w / 2 + w * (i + .5) / nx, b + h * .37, -d / 2, w / nx - .2, h * .72, .06, i % 2 ? 0 : 2)); }
    for (let j = 0; j < nz; j++) for (const s of [-1, 1]) g.push(caja(s * w / 2, b + h * .37, -d / 2 + d * (j + .5) / nz, .06, h * .72, d / nz - .2, j % 2 ? 2 : 0));
    g.push(caja(0, b + .06, 0, w - .3, .06, d - .3, 4)); g.push(techo(w, d, b + h + .1, min(w, d) * .46, 1.5)); g.push(caja(0, b + h + .15 + min(w, d) * .46, 0, max(.6, w - d + .8), .3, .34, 0)); for (let i = 0; i < 3; i++) g.push(caja(0, b - .15 - i * .22, d / 2 + 1 + i * .34, 1.9, .16, .4, 3));
    const m = malla(unir(g), matCasa); m.position.set(x, hG(x, z) - .1, z); m.rotation.y = ry; CASAS.push({ x, z, ry, w: w + 1.6, d: d + 1.6, y: m.position.y + b, h: h + .1, t: min(w, d) * .46, m }); return m;
  }; const round_ = Math.round, A = LUG.aldea;
  casa(A.x - 4, A.z - 22, .15, 13, 9, 3.1, 1); casa(A.x - 34, A.z + 6, 1.2, 6.4, 5, 2.5, 0); casa(A.x - 22, A.z + 34, 2.4, 7, 5, 2.5, 0); casa(A.x + 16, A.z + 34, -2.8, 6, 5, 2.5, 0); casa(A.x + 38, A.z + 10, -1.5, 6.6, 5, 2.5, 0); casa(LUG.playa.x - 14, LUG.playa.z + 8, 1.5, 6, 4.6, 2.4, 0); casa(LUG.bosque.x - 4, LUG.bosque.z - 6, .4, 5.4, 4.4, 2.3, 0);
}
/* cascada */
export function crearCascada() {
  const n = 28, P = [], I = [], Q = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= 10; i++) { const t = j / n, s = i / 10 - .5, y = mix(75, -.6, t * t * .55 + t * .45); P.push(-52 + s * (15 + 5 * t), y, -441 + 11 * pow(t, .7) + cos(s * 7) * .7); Q.push(s + .5, t); } for (let j = 0; j < n; j++) for (let i = 0; i < 10; i++) { const a = j * 11 + i; I.push(a, a + 11, a + 1, a + 1, a + 11, a + 12); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I);
  const m = malla(g, mat({ op: { transparent: true, depthWrite: false }, v: `out vec2 vu;void main(){vu=uv;vec3 w=position;fin(w);}`, f: `in vec2 vu;void main(){float s=vu.x+.012*sin(vu.y*9.-T*1.1),y=pow(vu.y,.62);float a=vn(vec2(s*13.,y*5.-T*1.25)),b=vn(vec2(s*44.,y*13.-T*2.3)),q=vn(vec2(s*120.,y*20.-T*3.2)),e=smoothstep(0.,.30,vu.x+(a-.5)*.22)*smoothstep(1.,.70,vu.x+(b-.5)*.22);float hi=a*.45+b*.35+q*.20;float d=smoothstep(.24,.66,hi+vu.y*.10)*e;vec3 c=(A1*1.05+SC*.34*solT(vw))*mix(vec3(.42,.56,.66),vec3(1.05),smoothstep(.34,.72,hi))*(.85+.35*smoothstep(.7,1.,vu.y));if(MIR<0.&&vw.y<0.)discard;sal=vec4(niebla(c,vw),clamp(d*.92+e*.10,0.,.94)*smoothstep(0.,.03,vu.y));}` })); m.renderOrder = 3;
  /* la bruma que levanta el agua al caer: tres velos blandos que miran a quien mira */
  const b = [], q = new THREE.PlaneGeometry(1, 1); for (let i = 0; i < 9; i++) { const c = q.clone(), n_ = c.attributes.position.count, A = new Float32Array(n_ * 4); for (let k = 0; k < n_; k++) A.set([-52 + (i % 3 - 1) * 9, 1.5 + floor(i / 3) * 4.5, -428 + (i % 2) * 5, i], k * 4); c.setAttribute('ce', new THREE.BufferAttribute(A, 4)); c.deleteAttribute('normal'); b.push(c); }
  const M_ = malla(unir(b), mat({ op: { transparent: true, depthWrite: false }, v: `in vec4 ce;out vec2 vu;out float k_;void main(){vu=uv-.5;k_=ce.w;vec3 d=normalize(vec3(cameraPosition.z-ce.z,0.,ce.x-cameraPosition.x));fin(ce.xyz+d*position.x*26.+vec3(0.,position.y*15.,0.));}`, f: `in vec2 vu;in float k_;void main(){float r=1.-smoothstep(.12,.5,length(vu));float f=vn(vu*4.+vec2(k_*7.,-T*.22))*.6+vn(vu*9.+vec2(k_*3.+T*.1,-T*.4))*.4;float D=distance(cameraPosition,vw);sal=vec4(niebla(A1*1.05+SC*.22*solT(vw),vw),r*smoothstep(.25,.8,f)*.42*smoothstep(3.,16.,D));}` })); M_.renderOrder = 4; M_.frustumCulled = false;
}

export function mundoUpdate(cx, cz) { for (const a of anillos) { const E = a.material.uniforms.E.value, q = E * 2; a.material.uniforms.O.value.set(floor(cx / q + .5) * q, floor(cz / q + .5) * q); } }

/* ═══ 8 · LA LUZ DEL DÍA ═══ t: 0 medianoche · .25 alba · .5 mediodía · .75 ocaso */
const K = [
  [0, '#0a1430', '#1c2c52', '#8fb4e8', .62, '#3a5488', '#1c2a3c', [0.00061, 0.035, 0.0031]],
  [.20, '#101d44', '#3a4470', '#8fb4e8', .40, '#3c5288', '#1e283a', [0.00061, 0.030, 0.0044]],
  [.255, '#33588f', '#e0a88c', '#ffb877', 1.5, '#5a6f9c', '#3a3230', [0.00056, 0.026, 0.0037]],
  [.33, '#3a70b4', '#d9cfc4', '#ffe0b8', 2.3, '#6f8ab4', '#4a4434', [0.00045, 0.028, 0.0022]],
  [.5, '#2f6db8', '#b9d3e6', '#fff1da', 3.0, '#7f9cc4', '#4e4c3a', [0.00031, 0.030, 0.0011]],
  [.68, '#3a6cae', '#e8c9a0', '#ffd29a', 2.6, '#7088b4', '#4a4232', [0.00039, 0.028, 0.0018]],
  [.755, '#3a4684', '#f08a5a', '#ff8f52', 1.5, '#5c5c8c', '#3a2c30', [0.00056, 0.026, 0.0031]],
  [.81, '#141c48', '#4a3f70', '#8fb4e8', .40, '#40508a', '#222638', [0.00061, 0.030, 0.0040]],
  [1, '#0a1430', '#1c2c52', '#8fb4e8', .62, '#3a5488', '#1c2a3c', [0.00061, 0.035, 0.0031]],
].map((k) => [k[0], lin(k[1]), lin(k[2]), lin(k[3]).multiplyScalar(k[4]), lin(k[5]), lin(k[6]), k[7]]);
export function luzDia(t) {
  t = ((t % 1) + 1) % 1; let i = 0; while (K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], f = ss(0, 1, (t - a[0]) / (b[0] - a[0]));
  U.Z0.value.lerpVectors(a[1], b[1], f); U.Z1.value.lerpVectors(a[2], b[2], f); U.SC.value.lerpVectors(a[3], b[3], f); U.A1.value.lerpVectors(a[4], b[4], f).multiplyScalar(1.15); U.A2.value.lerpVectors(a[5], b[5], f);
  U.FG.value.set(mix(a[6][0], b[6][0], f), mix(a[6][1], b[6][1], f), mix(a[6][2], b[6][2], f), 0);
  const dia = t > .225 && t < .785, u = dia ? (t - .225) / .56 : (((t + .215) % 1) / .44), an = PI * u; U.S.value.set(cos(an) * .86, max(.07, sin(an) * (dia ? .78 : .7)), dia ? -.46 : -.5).normalize();
  const c = dia ? ss(0, .035, u) * ss(1, .965, u) : ss(0, .06, u) * ss(1, .94, u); U.SC.value.multiplyScalar(c); U.NO.value = dia ? 0 : c; if (dia) U.NO.value = max(0, ss(.265, .235, t), ss(.745, .785, t)) * .25;
}
/* sombra larga de los cerros: un mapa que dice desde qué altura llega el sol */
let rtS, qS, escS, camS;
export function solCerros(R) {
  if (!rtS) { rtS = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false }); escS = new THREE.Scene(); camS = new THREE.Camera(); qS = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { H: U.H, S: U.S }, depthTest: false, vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;in vec2 u;out vec4 o;uniform sampler2D H;uniform vec3 S;void main(){vec2 d=normalize(S.xz);float k=S.y/length(S.xz),m=-50.,t=10.;for(int i=0;i<46;i++){float h=texture(H,u+d*t/${W}.).r-k*t;m=max(m,h);t*=1.09;t+=3.;}o=vec4(m,0.,0.,1.);}` })); qS.frustumCulled = false; escS.add(qS); U.SM.value = rtS.texture; }
  const p = R.getRenderTarget(); R.setRenderTarget(rtS); R.render(escS, camS); R.setRenderTarget(p);
}
