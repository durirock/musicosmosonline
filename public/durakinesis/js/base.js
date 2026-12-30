/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// base.js: matemática, ruido, uniformes compartidos y la fábrica de materiales (luz, niebla, sombras).
import * as THREE from 'three';
export { THREE };
THREE.ColorManagement.enabled = false;
export const { sin, cos, PI, abs, min, max, floor, hypot, exp, sqrt, atan2, round, pow, random } = Math;
export const TAU = PI * 2;
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, d) => mix(a, b, 1 - exp(-k * d));
export const angd = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lin = (h) => { const c = new THREE.Color(h); return V(pow(c.r, 2.2), pow(c.g, 2.2), pow(c.b, 2.2)); };

/* ruido con semilla y período: el mundo se repite sobre sí mismo sin costura */
export const h2 = (i, j) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function pn(x, z, p, s) {
  const i = floor(x), j = floor(z), fx = x - i, fz = z - j, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const i0 = ((i % p) + p) % p + s, i1 = ((i + 1) % p + p) % p + s, j0 = ((j % p) + p) % p, j1 = ((j + 1) % p + p) % p;
  const a = h2(i0, j0), b = h2(i1, j0), c = h2(i0, j1), d = h2(i1, j1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export const semilla = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* calidad: 0 liviano · 1 medio · 2 pleno. Se ajusta sola mientras corre. */
export const TACTIL = matchMedia('(pointer:coarse)').matches;
export const CAL = { q: (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 0 : TACTIL ? 1 : 2 };
{ const p = new URLSearchParams(location.search).get('q'); if (p !== null) CAL.q = +p; }
export const QUIETO = matchMedia('(prefers-reduced-motion:reduce)').matches;

export const W = 2048, HW = W / 2, KC = 1 / 9000;
export const wr = (a) => a - W * floor(a / W + .5);

const u = (v) => ({ value: v });
export const U = {
  T: u(0), P: u(V()), S: u(V(0, 1, 0)), SC: u(V()), A1: u(V()), A2: u(V()), Z0: u(V()), Z1: u(V()),
  FG: u(new THREE.Vector4(.0009, .03, .02, 0)), NO: u(0), H: u(null), VD: u(null), SM: u(null), SH: u(null), SHM: u(new THREE.Matrix4()), SHT: u(1 / 1024),
  MIR: u(1), KP: u(V(0, -999, 0)), KC: u(V()), AG: u(0), FLO: u(0), NUB: u(0), LLU: u(0), NIE: u(0), VIE: u(1),
  /* la oscuridad posada en un lugar: x, z, radio y cuánto. Cubre lo que haya ahí, sea árbol, agua o animal */ OSC: u([new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)]),
};

export const COMUN = `
precision highp float; precision highp sampler2D;
uniform float T,NO,SHT,MIR,AG,FLO,NUB,LLU,NIE,VIE; uniform vec3 P,S,SC,A1,A2,Z0,Z1,KP,KC; uniform vec4 FG,OSC[2]; uniform sampler2D H,VD,SM,SH; uniform mat4 SHM;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return r;}
vec4 hT(vec2 p){return texture(H,p/${W}.+.5);}
vec3 cielo(vec3 d){float y=max(d.y,0.),s=max(dot(d,S),0.);vec3 c=mix(Z1,Z0,1.-exp(-y*3.6));c=mix(c,Z1*1.12,exp(-y*11.)*.55);return c+SC*(pow(s,6.)*.10+pow(s,48.)*.20+pow(s,600.)*.6);}
vec3 niebla(vec3 c,vec3 w){for(int i=0;i<2;i++)if(OSC[i].w>.002){float o=OSC[i].w*smoothstep(1.,.45,length(w.xz-OSC[i].xy)/OSC[i].z);if(o>0.){o*=.78+.22*sin(T*1.1+w.x*.8+w.z*.7+w.y);c=mix(c,vec3(.030,.018,.060)+dot(c,vec3(.3,.5,.2))*vec3(.16,.13,.24),o*.93);}}vec3 v=w-cameraPosition;float d=length(v);vec3 q=v/max(d,.001);
 float b=FG.y,ry=abs(q.y)<.002?.002:q.y,hf=FG.z*exp(-max(cameraPosition.y,0.)*b)*(1.-exp(-min(d*ry*b,40.)))/(ry*b);
 float f=1.-exp(-(d*FG.x+max(hf,0.)*smoothstep(8.,160.,d)));vec3 q2=q;q2.y=max(q.y,.02);vec3 n=cielo(q2);
 if(AG>.5){n=mix(vec3(.004,.05,.075),vec3(.02,.20,.24),clamp(q.y*.5+.5,0.,1.))*(A1*2.+.25);f=1.-exp(-d*.022);}
 return mix(c,n,clamp(f,0.,1.));}
`;
const VERT = `
out vec3 vw;
vec3 curva(vec3 w){vec2 d=w.xz-P.xz;w.y-=dot(d,d)*${KC.toFixed(8)};return w;}
void fin(vec3 w){vw=w;
#ifdef SOMBRA
gl_Position=SHM*vec4(w,1.);
#else
w.y*=MIR;gl_Position=projectionMatrix*viewMatrix*vec4(curva(w),1.);
#endif
}
`;
const FRAG = `
in vec3 vw; out vec4 sal;
float solT(vec3 w){float s=texture(SM,w.xz/${W}.+.5).r;return smoothstep(-2.,5.,w.y-s);}
float somb(vec3 w,vec3 n){vec4 q=SHM*vec4(w+n*.075+S*.05,1.);vec3 p=q.xyz*.5+.5;vec2 e=abs(q.xy);float b=max(e.x,e.y);if(b>.98||p.z>1.)return 1.;
 float r=0.;vec2 g=p.xy/SHT-.5,f=fract(g),i=(floor(g)+.5)*SHT;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 o=vec2(x,y);float wx=x==-1?1.-f.x:x==2?f.x:1.,wy=y==-1?1.-f.y:y==2?f.y:1.;r+=wx*wy*step(p.z-.0009,texture(SH,i+o*SHT).r);}
 r/=9.; return mix(r,1.,smoothstep(.8,.98,b));}
vec3 luz(vec3 al,vec3 n,vec3 w,float ao,float tr){float v=solT(w)*somb(w,n),l=dot(n,S);vec3 q=normalize(w-cameraPosition);
 vec3 am=mix(A2,A1,n.y*.5+.5)*ao;vec3 c=al*(am+SC*v*(max(l,0.)*.95+tr*(.35*max(-l,0.)+.55*pow(max(dot(q,S),0.),4.))));
 vec3 k=KP-w;float d2=dot(k,k);c+=al*KC*(.35+.65*max(dot(n,normalize(k)),0.))/(1.+d2*.22);return c;}
void pon(vec3 c,vec3 w){
#ifndef SOMBRA
if(MIR<0.&&w.y<-.15)discard;
#endif
sal=vec4(niebla(c,w),1.);}
`;
/* mat({v, f, u, som, ...}): un material y, si arroja sombra, su gemelo de profundidad */
export function mat({ v, f, u = {}, d = {}, som = null, op = {} }) {
  const par = { uniforms: { ...U, ...u }, glslVersion: THREE.GLSL3, side: THREE.DoubleSide, ...op };
  const m = new THREE.ShaderMaterial({ ...par, defines: d, vertexShader: COMUN + VERT + v, fragmentShader: COMUN + FRAG + f });
  if (som !== null) m.userData.som = new THREE.ShaderMaterial({ ...par, transparent: false, depthWrite: true, blending: THREE.NoBlending, defines: { ...d, SOMBRA: 1 }, vertexShader: COMUN + VERT + v, fragmentShader: COMUN + FRAG + (som || 'void main(){sal=vec4(1.);}') });
  return m;
}
export const esc = new THREE.Scene();
export function malla(g, m, padre = esc) { const x = new THREE.Mesh(g, m); x.frustumCulled = false; padre.add(x); return x; }
export function unir(gs) {                       // une geometrías no indexadas o indexadas con los mismos atributos
  const A = {}, I = []; let n = 0; const ks = Object.keys(gs[0].attributes);
  for (const k of ks) A[k] = [];
  for (const g of gs) { const c = g.attributes.position.count; for (const k of ks) A[k].push(g.attributes[k].array); if (g.index) for (const i of g.index.array) I.push(i + n); else for (let i = 0; i < c; i++) I.push(i + n); n += c; }
  const r = new THREE.BufferGeometry();
  for (const k of ks) { const L = A[k].reduce((a, b) => a + b.length, 0), F = new Float32Array(L); let o = 0; for (const a of A[k]) { F.set(a, o); o += a.length; } r.setAttribute(k, new THREE.BufferAttribute(F, gs[0].attributes[k].itemSize)); }
  r.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : I); return r;
}
