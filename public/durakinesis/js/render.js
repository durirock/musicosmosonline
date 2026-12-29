/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// render.js: sombras, reflejo del agua, resplandor y revelado final.
import { THREE, U, V, CAL, TACTIL, esc, min, max, floor, mix } from './base.js';
import { ESP, RES, agua } from './mundo.js';
export const lienzo = document.getElementById('gl');
export const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false });
R.outputColorSpace = THREE.LinearSRGBColorSpace; R.autoClear = false; R.info.autoReset = false;
export const cam = new THREE.PerspectiveCamera(56, 1, .15, 5000);
export let PR = min(devicePixelRatio || 1, [1, 1.35, 1.6][CAL.q]);
const RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
const TS = [1024, 1536, 2048][CAL.q], EXT = [34, 44, 52][CAL.q];
const rS = new THREE.WebGLRenderTarget(TS, TS); rS.depthTexture = new THREE.DepthTexture(TS, TS, THREE.UnsignedIntType); rS.depthTexture.minFilter = rS.depthTexture.magFilter = THREE.NearestFilter; U.SH.value = rS.depthTexture; U.SHT.value = 1 / TS;
let rE, rP, rB = [];
export function medir(f = 1) {
  const w = innerWidth, h = innerHeight; PR = min(devicePixelRatio || 1, [1, 1.35, 1.6][CAL.q]) * f; R.setPixelRatio(1); const a = max(2, floor(w * PR)), b = max(2, floor(h * PR)); R.setSize(a, b, false); cam.aspect = w / h; cam.fov = w < h ? 68 : 54; cam.updateProjectionMatrix();
  [rE, rP, ...rB].forEach((x) => x && x.dispose()); rP = RT(a, b, { samples: CAL.q ? 4 : 0 }); const e = [.34, .5, .6][CAL.q]; rE = RT(floor(a * e), floor(b * e)); ESP.value = rE.texture; RES.value.set(a, b); rB = [2, 4, 8, 16].map((d) => RT(max(1, floor(a / d)), max(1, floor(b / d)), { depthBuffer: false }));
}
const oC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qE = new THREE.Scene(), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qm.frustumCulled = false; qE.add(qm);
const VS = 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', pm = (f, un) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: 'precision highp float;in vec2 u;out vec4 o;' + f, uniforms: un, depthTest: false, depthWrite: false });
const mBaja = pm('uniform sampler2D t;uniform vec2 p;uniform float um;void main(){vec3 c=(texture(t,u+p*vec2(-1,-1)).rgb+texture(t,u+p*vec2(1,-1)).rgb+texture(t,u+p*vec2(-1,1)).rgb+texture(t,u+p*vec2(1,1)).rgb)*.125+texture(t,u).rgb*.5;c=min(c,vec3(12.));if(um>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(um,um*2.2,l);}o=vec4(c,1.);}', { t: { value: null }, p: { value: new THREE.Vector2() }, um: { value: 0 } });
const mSube = pm('uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture(t,u+p*vec2(i,j)).rgb*(i==0?2.:1.)*(j==0?2.:1.);o=vec4(c/16.*k,1.);}', { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 1 } }); mSube.blending = THREE.AdditiveBlending; mSube.transparent = true;
export const REV = { ex: { value: 1.25 }, vi: { value: 1 }, sat: { value: 1 }, blanco: { value: 0 }, ti: U.T, br: { value: .55 } }; export const UMB = { v: 1.05 };   // UMB: desde qué luz empieza el resplandor
const mFin = pm(`uniform sampler2D t,b;uniform float ex,vi,sat,blanco,ti,br;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec3 c=texture(t,u).rgb+texture(b,u).rgb*br;vec2 q=u-.5;c*=1.-dot(q,q)*.75*vi;c=aces(c*ex*.72);float l=dot(c,vec3(.25,.65,.10));c=mix(vec3(l),c,1.06*sat);c=mix(c,c*vec3(.94,1.,1.05),(1.-l)*.45);c=pow(max(c,0.),vec3(1./2.2));c=mix(c,vec3(.93,.95,.96),blanco);
 float g=fract(sin(dot(gl_FragCoord.xy+fract(ti)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;o=vec4(c+g*.014,1.);}`, { t: { value: null }, b: { value: null }, ...REV });
const paso = (m, d) => { qm.material = m; R.setRenderTarget(d); R.render(qE, oC); };
const lc = new THREE.OrthographicCamera(-EXT, EXT, EXT, -EXT, 1, 420), _v = V();
export const CNT = { espejo: true, sinEsp: [] };
let nf = 0;
function sombra() {
  const f = _v.copy(U.P.value), S = U.S.value, g = EXT * 2 / TS * 4; f.set(floor(f.x / g) * g, floor(f.y / g) * g, floor(f.z / g) * g); lc.position.copy(f).addScaledVector(S, 200); lc.up.set(0, 1, 0); lc.lookAt(f); lc.updateMatrixWorld(); lc.updateProjectionMatrix(); U.SHM.value.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse);
  const off = [], ms = []; U.SH.value = null; esc.traverse((o) => { if (!o.isMesh || !o.visible) return; const s = o.material.userData.som; if (s && !o.userData.lejos) { ms.push([o, o.material]); o.material = s; } else { off.push(o); o.layers.set(1); } });
  R.setRenderTarget(rS); R.clear(); R.render(esc, lc); for (const [o, m] of ms) o.material = m; for (const o of off) o.layers.set(0); U.SH.value = rS.depthTexture;
}
export function pintar() {
  nf++; R.info.reset(); if (CAL.q > 0 || nf % 2) sombra();
  if (CNT.espejo && agua && agua.visible) { const h = CNT.sinEsp.map((o) => [o, o.visible]); h.forEach(([o]) => { o.visible = false; }); agua.visible = false; U.MIR.value = -1; R.setRenderTarget(rE); R.clear(); R.render(esc, cam); U.MIR.value = 1; agua.visible = true; h.forEach(([o, v]) => { o.visible = v; }); }
  R.setRenderTarget(rP); R.clear(); R.render(esc, cam); revelar();
}
export function pintarEscena(e, c) { R.info.reset(); R.setRenderTarget(rP); R.clear(); R.render(e, c); revelar(); }
function revelar() {
  let s = rP; rB.forEach((d, i) => { mBaja.uniforms.t.value = s.texture; mBaja.uniforms.p.value.set(1 / s.width, 1 / s.height); mBaja.uniforms.um.value = i ? 0 : UMB.v; paso(mBaja, d); s = d; });
  for (let i = rB.length - 1; i > 0; i--) { mSube.uniforms.t.value = rB[i].texture; mSube.uniforms.p.value.set(1 / rB[i].width, 1 / rB[i].height); mSube.uniforms.k.value = .85; paso(mSube, rB[i - 1]); }
  mFin.uniforms.t.value = rP.texture; mFin.uniforms.b.value = rB[0].texture; paso(mFin, null);
}
