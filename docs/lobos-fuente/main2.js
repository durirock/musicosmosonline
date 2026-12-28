/* ══════════════════════════════════════════════════════════════════════════
   2 · el bosque: terreno, agua, ríos y cascadas, árboles, pasto, cielo,
       piedras de la conjetura, la cabaña del cerro, fogatas y huellas
   ══════════════════════════════════════════════════════════════════════════ */
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, .1, 1500); camera.rotation.order = 'YXZ';
scene.fog = new THREE.FogExp2(0x9fb8a8, QP.fog);
const hemi = new THREE.HemisphereLight(0xbfd8e8, 0x2a3a20, .9); scene.add(hemi);
const sol = new THREE.DirectionalLight(0xffffff, 2); scene.add(sol); scene.add(sol.target);
let W = null;                 // el mundo en grilla (terreno.js)
const F = { trees: [], chunks: [], coll: new Map(), stones: [], fogatas: [], cascadas: [] };
const UF = { uFogCol: { value: new THREE.Color() }, uFogD: { value: QP.fog }, uLDir: { value: new THREE.Vector3(0, 1, 0) }, uLCol: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(.3, .35, .3) },
  uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector3() }, uFase: { value: .5 }, uSunCol: { value: new THREE.Color() }, uDusk: { value: 0 }, uWind: { value: 1 } };
const FOGV = `varying float vDepth;`, FOGF = `uniform vec3 uFogCol;uniform float uFogD;varying float vDepth;vec3 niebla(vec3 c){float f=1.-exp(-uFogD*uFogD*vDepth*vDepth);return mix(c,uFogCol,clamp(f,0.,1.));}`;
const TONE = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const SRGB = `vec3 lin(vec3 c){return pow(c,vec3(2.2));}`;
const NOISE2 = `float hh2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh2(i),hh2(i+vec2(1,0)),f.x),mix(hh2(i+vec2(0,1)),hh2(i+vec2(1,1)),f.x),f.y);}`;
let DATA = null;              // textura con altura, pasto, estepa y bosque
const DATAF = `uniform sampler2D uData;uniform float uDW;
vec4 dataAt(vec2 wp){vec2 g=clamp((wp+500.)/1000.*(uDW-1.),vec2(0.),vec2(uDW-1.001));vec2 i=floor(g),f=g-i;float s=1./uDW;
 vec4 a=texture2D(uData,(i+.5)*s),b=texture2D(uData,(i+vec2(1.,0.)+.5)*s),c=texture2D(uData,(i+vec2(0.,1.)+.5)*s),d=texture2D(uData,(i+vec2(1.)+.5)*s);
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}`;

/* ---------- utilidades de geometría ---------- */
const ni = (g) => g.index ? g.toNonIndexed() : g;
function pinta(g, hex, ao = 0) { g = g.index ? ni(g) : g; const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), col = C(hex); let y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
  for (let i = 0; i < n; i++) { const k = ao ? 1 - ao + ao * (p.getY(i) - y0) / Math.max(1e-3, y1 - y0) : 1; c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); g.computeVertexNormals(); return g; }
function sacude(g, a, seed = 1) { const R = rngT(seed), p = g.attributes.position; const map = new Map();
  for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3); let o = map.get(key); if (!o) { o = [(R() - .5) * a, (R() - .5) * a, (R() - .5) * a]; map.set(key, o); } p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]); }
  return g; }
const une = (parts) => { let g = mergeGeometries(parts.map((q) => { q = q.index ? q.toNonIndexed() : q; if (q.attributes.uv) q.deleteAttribute('uv'); return q; }), false); g = mergeVertices(g, .02); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };
function geoCoihue() { const P = [pinta(new THREE.CylinderGeometry(.15, .3, 6.2, 6, 1, true).translate(0, 3.1, 0), '#3b2a1e')];
  [[4.2, 2.7, .95, -.3, .2], [5.5, 2.3, .9, .35, -.25], [6.7, 1.8, .85, -.2, -.2], [7.8, 1.15, .8, .15, .25]].forEach(([y, r, s, ox, oz], i) => { const g = new THREE.IcosahedronGeometry(1, 0); g.scale(r, r * .46 * s + .35, r); P.push(pinta(sacude(ni(g), .22, 7 + i).translate(ox, y, oz), '#ffffff', .45)); });
  return une(P); }
function geoCipres() { const P = [pinta(new THREE.CylinderGeometry(.12, .22, 3, 5, 1, true).translate(0, 1.5, 0), '#3a2a20')];
  [[2.4, 1.5, 3.6], [4.3, 1.15, 3.2], [6.1, .75, 2.6]].forEach(([y, r, h], i) => { const g = new THREE.ConeGeometry(r, h, 7, 1, false); P.push(pinta(sacude(ni(g), .12, 20 + i).translate(0, y + h * .5, 0), '#ffffff', .5)); });
  return une(P); }
function geoAraucaria() { const P = [pinta(new THREE.CylinderGeometry(.16, .34, 9.6, 7, 1, true).translate(0, 4.8, 0), '#4a3a2c')];
  const top = new THREE.ConeGeometry(3.3, 1.5, 10, 1, true).translate(0, 10, 0), und = new THREE.ConeGeometry(3.3, .7, 10, 1, true).rotateX(Math.PI).translate(0, 8.9, 0);
  P.push(pinta(sacude(top.toNonIndexed(), .18, 31), '#ffffff', .25), pinta(und.toNonIndexed(), '#b8c2b0'));
  [[8, 2.5, .55], [6.8, 1.7, .5], [5.7, 1.15, .42], [4.8, .7, .36]].forEach(([y, r, h], i) => { const g = new THREE.ConeGeometry(r, h, 9, 1, true).translate(0, y, 0); P.push(pinta(sacude(ni(g), .15, 40 + i), '#e6ece0', .2)); });
  return une(P); }
function geoLenga() { const P = [pinta(new THREE.CylinderGeometry(.13, .26, 4.6, 6, 1, true).translate(0, 2.3, 0), '#3d2b22')];
  [[0, 4.6, 0, 1.9], [1.1, 4.1, .4, 1.45], [-1, 4.3, -.5, 1.5], [.2, 5.6, -.2, 1.35], [-.4, 3.6, .8, 1.15]].forEach(([x, y, z, r], i) => { const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, .8, 1); P.push(pinta(sacude(ni(g), .2, 50 + i).translate(x, y, z), '#ffffff', .4)); });
  return une(P); }
function geoArbusto() { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(1, .62, 1); return une([pinta(sacude(ni(g), .28, 61).translate(0, .45, 0), '#ffffff', .55)]); }
function geoCoiron() { const P = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, l = .9 + (i % 3) * .25, g = new THREE.BufferGeometry();
    const bx = Math.cos(a) * .08, bz = Math.sin(a) * .08, tx = Math.cos(a) * .55 * l, tz = Math.sin(a) * .55 * l, px = -Math.sin(a) * .07, pz = Math.cos(a) * .07;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, 1.1 * l, tz, bx + px, 0, bz + pz, bx - px, 0, bz - pz, tx, 1.1 * l, tz]), 3)); P.push(pinta(g, '#ffffff', .6)); }
  return une(P); }
function geoRoca() { const g = new THREE.DodecahedronGeometry(1, 0); g.scale(1.2, .7, 1); return une([pinta(sacude(ni(g), .35, 71), '#ffffff', .35)]); }
function geoMenhir() { const g = new THREE.DodecahedronGeometry(1, 1); g.scale(.75, 2.1, .55); return une([pinta(sacude(ni(g), .16, 81).translate(0, 1.5, 0), '#ffffff', .35)]); }

/* ---------- materiales con viento ---------- */
function conViento(mat, k) { mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = U.uTime; sh.uniforms.uWind = UF.uWind;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
   vec3 ip=instanceMatrix[3].xyz;float hy=max(position.y-1.,0.);float w=sin(uTime*1.15+ip.x*.07+ip.z*.05)*.6+sin(uTime*2.3+ip.x*.21)*.25;
   transformed.x+=w*hy*hy*${k.toFixed(4)}*uWind;transformed.z+=cos(uTime*1.05+ip.z*.08)*hy*hy*${(k * .6).toFixed(4)}*uWind;
  #endif`); }; mat.customProgramCacheKey = () => 'viento' + k; return mat; }

/* ---------- terreno ---------- */
function construirTerreno() {
  const N = W.N, Wn = W.W, g = new THREE.PlaneGeometry(1000, 1000, N, N); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const K = { bosque: C('#30502a'), bosque2: C('#3d6031'), prado: C('#5f7c34'), prado2: C('#74903f'), estepa: C('#a38e52'), estepa2: C('#8c874c'), roca: C('#6f6a62'), roca2: C('#4f4c48'), nieve: C('#eaf0f2'), arena: C('#7e7566'), barro: C('#3b4a3c'), fondo: C('#2a3a34') };
  for (let i = 0; i < p.count; i++) { const h = W.H[i]; p.setY(i, h); const x = p.getX(i), z = p.getZ(i), dn = W.dens[i], dr = W.dry[i], rk = W.roca[i], nv = W.nieve[i];
    const v = .5 + .5 * fbmT(x * .05, z * .05, 2), v2 = .5 + .5 * vnT(x * .21 + 3, z * .21);
    c.copy(K.prado).lerp(K.prado2, v); tv.set(0, 0, 0);
    const cb = K.bosque.clone().lerp(K.bosque2, v2); c.lerp(cb, sst(.15, .8, dn));
    const ce = K.estepa.clone().lerp(K.estepa2, v); c.lerp(ce, sst(.2, .7, dr));
    const cr = K.roca.clone().lerp(K.roca2, v2); c.lerp(cr, rk);
    c.lerp(K.nieve, nv);
    if (h < 1.8) c.lerp(K.arena, sst(1.8, .4, h) * (1 - nv));
    if (h < -.2) c.lerp(K.barro, sst(-.2, -1.5, h)); if (h < -3) c.lerp(K.fondo, sst(-3, -12, h));
    c.multiplyScalar(1 - .1 * dn * (1 - rk));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;' + NOISE2).replace('#include <color_fragment>', `#include <color_fragment>
      float tn=vn2(vWP.xz*.42)*.6+vn2(vWP.xz*1.7)*.4;diffuseColor.rgb*=.84+.3*tn;
      float moho=vn2(vWP.xz*.08+7.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,1.08,.8),smoothstep(.55,.8,moho)*.6);`); };
  const mesh = new THREE.Mesh(g, m); mesh.matrixAutoUpdate = false; scene.add(mesh); F.terreno = mesh;
  // la textura de datos para el pasto y el agua
  const d = new Float32Array(Wn * Wn * 4); for (let i = 0; i < Wn * Wn; i++) { d[i * 4] = W.H[i]; d[i * 4 + 1] = W.pasto[i]; d[i * 4 + 2] = W.dry[i]; d[i * 4 + 3] = W.dens[i]; }
  DATA = new THREE.DataTexture(d, Wn, Wn, THREE.RGBAFormat, THREE.FloatType); DATA.minFilter = DATA.magFilter = THREE.NearestFilter; DATA.needsUpdate = true;
}

/* ---------- el agua: mar del oeste y lagos, con su profundidad real ---------- */
function construirAgua() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uData: { value: DATA }, uDW: { value: W.W }, ...UF },
    vertexShader: `varying vec3 vWP;${FOGV}void main(){vec4 wp=modelMatrix*vec4(position,1.);vWP=wp.xyz;vec4 mv=viewMatrix*wp;vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uTime,uNight;uniform vec3 uLDir,uLCol,uAmb,uZen,uHor;varying vec3 vWP;${FOGF}${DATAF}${NOISE2}${SRGB}
     void main(){vec2 p=vWP.xz;float h=(abs(p.x)<499.&&abs(p.y)<499.)?dataAt(p).r:-30.;float dep=max(0.,-h);
      float t=uTime;vec2 g=vec2(sin(p.x*.7+t*1.3)+sin(p.y*1.1-t*1.1)*.7+sin((p.x+p.y)*2.3+t*2.)*.25,cos(p.y*.8+t*1.2)+cos(p.x*1.3+t*.9)*.6+cos((p.x-p.y)*2.1-t*1.7)*.25);
      g+=(vec2(vn2(p*.6+t*.3),vn2(p*.6-t*.25+9.))-.5)*1.6;
      vec3 n=normalize(vec3(g.x*.05,1.,g.y*.05));vec3 v=normalize(cameraPosition-vWP);
      float fr=.04+.9*pow(1.-max(dot(n,v),0.),5.);
      vec3 deep=lin(vec3(.03,.12,.15)),shal=lin(vec3(.16,.38,.33));vec3 base=mix(shal,deep,smoothstep(.2,7.,dep))*(uAmb*1.3+uLCol*.18);
      vec3 r=reflect(-v,n);vec3 sky=mix(uHor,uZen,clamp(r.y*1.6,0.,1.));
      vec3 col=mix(base,sky,fr);
      col+=uLCol*pow(max(dot(reflect(-uLDir,n),v),0.),180.)*1.6;
      float foam=smoothstep(.5,0.,dep)*(.55+.45*sin(dep*16.-t*2.2+vn2(p*1.3)*5.))*(1.-step(29.,dep));
      col+=foam*.35*(uAmb+uLCol*.2);
      float a=mix(.5,.94,smoothstep(0.,2.6,dep))+fr*.06;
      gl_FragColor=vec4(niebla(col),a);${TONE}}` });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 1, 1).rotateX(-Math.PI / 2), m); w.position.y = 0; w.renderOrder = 2; scene.add(w); F.agua = w;
}

/* ---------- ríos y cascadas ---------- */
function construirRios() {
  const pos = [], uv = [], ex = [], idx = []; let base = 0;
  for (const rio of W.rios) { const P = rio.pts; let acc = 0;
    for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)]; let tx = b.x - a.x, tz = b.z - a.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const nx = -tz, nz = tx, p = P[k], w = p.w * .5 * Math.min(1, (k + 1) / 5), y = p.y - .32, fin = Math.min(1, (P.length - 1 - k) / 6);
      if (k > 0) acc += Math.hypot(p.x - P[k - 1].x, p.z - P[k - 1].z);
      pos.push(p.x + nx * w, y, p.z + nz * w, p.x - nx * w, y, p.z - nz * w); uv.push(0, acc, 1, acc); ex.push(p.casc || 0, fin, p.casc || 0, fin);
      if (k > 0) { const i = base + k * 2; idx.push(i - 2, i - 1, i, i - 1, i + 1, i); } }
    base += P.length * 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aEx', new THREE.Float32BufferAttribute(ex, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uTime: U.uTime, ...UF },
    vertexShader: `attribute vec2 aEx;varying vec2 vUv;varying vec2 vEx;varying vec3 vWP;${FOGV}void main(){vUv=uv;vEx=aEx;vec4 wp=modelMatrix*vec4(position,1.);vWP=wp.xyz;vec4 mv=viewMatrix*wp;vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uTime;uniform vec3 uLCol,uAmb,uHor,uZen,uLDir;varying vec2 vUv;varying vec2 vEx;varying vec3 vWP;${FOGF}${NOISE2}${SRGB}
     void main(){float c=vEx.x,sp=1.2+c*6.;vec2 q=vec2(vUv.x*3.,vUv.y*.55-uTime*sp);
      float s=vn2(q*vec2(2.,1.))*.6+vn2(q*vec2(5.,3.)+3.)*.4;float lines=smoothstep(.55,.8,s);
      float edge=smoothstep(.35,.5,abs(vUv.x-.5));
      vec3 w=lin(vec3(.14,.34,.32))*(uAmb*1.3+uLCol*.2);vec3 sky=mix(uHor,uZen,.4);
      vec3 col=mix(w,sky,.35);col=mix(col,vec3(1.)*(uAmb+uLCol*.35),clamp(lines*(.25+c*.9)+edge*.35+c*.45,0.,1.));
      float a=(.78+.2*c)*vEx.y*(1.-smoothstep(.46,.5,abs(vUv.x-.5)));
      gl_FragColor=vec4(niebla(col),a);${TONE}}` });
  const r = new THREE.Mesh(g, m); r.renderOrder = 3; r.frustumCulled = false; scene.add(r); F.rios = r;
  // niebla de las cascadas
  const CS = W.cascadas, n = CS.length * (Q.tier ? 26 : 14), P = new Float32Array(n * 3), A = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const c = CS[i % CS.length]; P.set([c.x, c.y - 1.5, c.z], i * 3); A.set([Math.random(), Math.random(), Math.random(), c.f], i * 4); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(P, 3)); mg.setAttribute('aR', new THREE.BufferAttribute(A, 4));
  const mm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uMap: { value: HALO }, ...UF },
    vertexShader: `attribute vec4 aR;uniform float uTime;varying float vA;${FOGV}void main(){float t=fract(aR.x+uTime*(.12+.1*aR.y));vec3 p=position;float r=(1.5+aR.w*3.)*t;
      p+=vec3(cos(aR.y*40.)*r,t*(3.+aR.w*4.)-1.,sin(aR.y*40.)*r);vA=sin(t*3.1416)*(.22+.25*aR.w);vec4 mv=modelViewMatrix*vec4(p,1.);vDepth=-mv.z;gl_PointSize=(3.+aR.z*5.)*(1.+t*1.5)*(300./-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform sampler2D uMap;uniform vec3 uAmb,uLCol;varying float vA;${FOGF}void main(){float a=texture2D(uMap,gl_PointCoord).a*vA;gl_FragColor=vec4(niebla((uAmb*1.6+uLCol*.5)),a);${TONE}}` });
  const pts = new THREE.Points(mg, mm); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts); F.niebla = pts;
}

/* ---------- colisiones: una grilla de troncos, rocas, piedras y la cabaña ---------- */
const CELL = 8, ckey = (i, j) => i * 4096 + j;
function colAdd(x, z, r) { const i = Math.floor((x + 500) / CELL), j = Math.floor((z + 500) / CELL), k = ckey(i, j); let a = F.coll.get(k); if (!a) F.coll.set(k, a = []); a.push(x, z, r); }
function colPush(p, rad) { const i0 = Math.floor((p.x + 500) / CELL), j0 = Math.floor((p.z + 500) / CELL);
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const a = F.coll.get(ckey(i, j)); if (!a) continue;
    for (let k = 0; k < a.length; k += 3) { const dx = p.x - a[k], dz = p.z - a[k + 1], rr = a[k + 2] + rad, d2 = dx * dx + dz * dz; if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), s = (rr - d) / d; p.x += dx * s; p.z += dz * s; } } } }

/* ---------- lugares: piedras, cabaña, fogatas ---------- */
const lugar = { cabana: null, rioCerca: null };
function cercaDeRio(x, z, r) { for (const rio of W.rios) for (let k = 0; k < rio.pts.length; k += 2) { const p = rio.pts[k]; if (Math.abs(p.x - x) < r + p.w && Math.abs(p.z - z) < r + p.w && Math.hypot(p.x - x, p.z - z) < r + p.w * .6) return true; } return false; }
function pendiente(x, z) { const g = gradiente(W, x, z); return Math.hypot(g[0], g[1]); }
function hayAgua(x, z, r) { for (let a = 0; a < 8; a++) { const xx = x + Math.cos(a * .785) * r, zz = z + Math.sin(a * .785) * r; if (hGrid(W, xx, zz) < -.2) return true; } return false; }
function ubicarLugares() {
  const R = rngT(1618), pool = [];
  for (let k = 0; k < 5200; k++) { const x = -470 + R() * 940, z = -470 + R() * 940, h = hGrid(W, x, z); if (h < 1.6 || h > 98) continue; const s = pendiente(x, z); if (s > .5) continue; if (cercaDeRio(x, z, 5)) continue;
    pool.push({ x, z, h, s, dr: campo(W, W.dry, x, z), dn: campo(W, W.dens, x, z) }); }
  const usados = [], lejos = (p, d) => usados.every((u) => Math.hypot(u.x - p.x, u.z - p.z) > d) && Math.hypot(p.x - CERRO.x, p.z - CERRO.z) > 30;
  const score = { inicio: (p) => -Math.hypot(p.x - INICIO.x, p.z - INICIO.z) + (Math.hypot(p.x - INICIO.x, p.z - INICIO.z) < 26 ? -999 : 0),
    norte: (p) => p.z < -300 ? -p.z * .6 - p.h * .2 : -1e9, agua: (p) => (p.h < 5 && hayAgua(p.x, p.z, 12)) ? 50 - p.h * 3 : -1e9,
    cascada: (p) => { let b = 1e9; for (const c of W.cascadas) b = Math.min(b, Math.hypot(c.x - p.x, c.z - p.z) - 10); return b < 30 && b > -2 ? 80 - Math.abs(b) : -1e9; },
    estepa: (p) => p.dr > .5 ? p.dr * 60 : -1e9, alto: (p) => (p.h > 34 && p.h < 92) ? p.h - p.s * 40 : -1e9,
    sur: (p) => { const d = Math.hypot(p.x - CERRO.x, p.z - CERRO.z); return d > 34 && d < 170 && p.z > 150 ? 100 - Math.abs(d - 80) * .5 : -1e9; }, bosque: (p) => p.dn > .72 ? p.dn * 80 - p.s * 20 : -1e9 };
  F.stones = [];
  FRAG.forEach((f, i) => { let pick = null;
    if (f.id === 'nosotros') pick = { x: INICIO.x + 3, z: INICIO.z + 13 };
    else for (const dmin of [70, 46, 30, 16]) { let best = null, bs = -1e9; for (const p of pool) { const sc = score[f.z](p); if (sc > bs && lejos(p, dmin)) { bs = sc; best = p; } } if (best && bs > -1e8) { pick = best; break; } }
    if (!pick) { for (const p of pool) if (lejos(p, 20)) { pick = p; break; } }
    usados.push(pick); F.stones.push({ f, x: pick.x, z: pick.z, y: hGrid(W, pick.x, pick.z), rot: R() * 6.28 }); });
  // la cabaña, en la cima del cerro
  const cy = hGrid(W, CERRO.x, CERRO.z); lugar.cabana = { x: CERRO.x, z: CERRO.z, y: cy };
  // fogatas de otros Lobos: cimas lejanas, separadas
  const cimas = pool.filter((p) => p.h > 26 && p.h < 90).sort((a, b) => b.h - a.h); F.fogatas = [];
  for (const c of cimas) { if (F.fogatas.length >= 9) break; if (F.fogatas.every((f) => Math.hypot(f.x - c.x, f.z - c.z) > 120) && Math.hypot(c.x - CERRO.x, c.z - CERRO.z) > 90) F.fogatas.push({ x: c.x, z: c.z, y: c.h, on: 0, k: 0 }); }
}

/* ---------- árboles, arbustos, coirón y rocas (instanciados por cuadrante) ---------- */
const TIPOS = [
  { id: 'coihue', geo: geoCoihue, viento: .0035, cols: ['#2c5a2a', '#356a30', '#2a4f2e', '#3f6f35', '#2f5e33'], r: .42 },
  { id: 'cipres', geo: geoCipres, viento: .004, cols: ['#21452f', '#1f3f2b', '#284d33'], r: .32 },
  { id: 'araucaria', geo: geoAraucaria, viento: .0018, cols: ['#2a4a25', '#33572b', '#2e5229'], r: .45 },
  { id: 'lenga', geo: geoLenga, viento: .005, cols: ['#c4572a', '#d8862f', '#e2b04a', '#a3421f', '#b9772f', '#7f8f3a', '#cf6a2b', '#6a8a36'], r: .36 },
  { id: 'arbusto', geo: geoArbusto, viento: .03, cols: ['#3f6a2c', '#4f7a32', '#6b7f45', '#7d8a55'], r: 0 },
  { id: 'coiron', geo: geoCoiron, viento: .09, cols: ['#c9b06a', '#b89c55', '#d6c07a'], r: 0 },
  { id: 'roca', geo: geoRoca, viento: 0, cols: ['#6f6a62', '#5d5a55', '#7a756b', '#57534c'], r: 1 },
];
function poblar() {
  const R = rngT(31415), CH = 4, CS = 1000 / CH, listas = TIPOS.map(() => Array.from({ length: CH * CH }, () => []));
  const libre = (x, z, r) => { for (const s of F.stones) if (Math.hypot(s.x - x, s.z - z) < r + 3) return false; if (Math.hypot(x - lugar.cabana.x, z - lugar.cabana.z) < r + 16) return false; if (Math.hypot(x - INICIO.x, z - INICIO.z) < r + 6) return false; return true; };
  const pon = (t, x, z, s, extra = 0) => { const ci = clamp(Math.floor((x + 500) / CS), 0, CH - 1) + CH * clamp(Math.floor((z + 500) / CS), 0, CH - 1); listas[t][ci].push(x, z, s, R() * 6.2832, (R() - .5) * .12, (R() - .5) * .12, Math.floor(R() * 97), extra); };
  // árboles: grilla con jitter, aceptados por densidad de bosque
  const cell = 1000 / Math.sqrt(QP.trees * 1.9);
  for (let gz = -500; gz < 500; gz += cell) for (let gx = -500; gx < 500; gx += cell) {
    const x = gx + R() * cell, z = gz + R() * cell; if (Math.abs(x) > 496 || Math.abs(z) > 496) continue; const h = hGrid(W, x, z); if (h < .9) continue;
    const dn = campo(W, W.dens, x, z), dr = campo(W, W.dry, x, z), rk = campo(W, W.roca, x, z), nv = campo(W, W.nieve, x, z);
    const pr = Math.pow(dn, 1.15) * .95 + .035 * (1 - dr) * (1 - rk) * (1 - nv); if (R() > pr) continue;
    if (cercaDeRio(x, z, 1.4) || !libre(x, z, 2)) continue;
    let t; const u = R();
    if (h > 60 && u < .62) t = 3; else if (h > 36 && u < .2) t = 2; else if (u < .22) t = 1; else if (h < 40 && u > .9) t = 3; else t = 0;
    const s = [.8 + R() * .75, .8 + R() * .65, .85 + R() * .55, .7 + R() * .6][t] * (h > 80 ? .75 : 1) * 1.5;   // árboles de bosque viejo: el lobo, a su escala
    pon(t, x, z, s); colAdd(x, z, TIPOS[t].r * s); }
  // arbustos y coirón
  const cb = 1000 / Math.sqrt(QP.bush * 2.4);
  for (let gz = -500; gz < 500; gz += cb) for (let gx = -500; gx < 500; gx += cb) {
    const x = gx + R() * cb, z = gz + R() * cb; if (Math.abs(x) > 497 || Math.abs(z) > 497) continue; const h = hGrid(W, x, z); if (h < .6 || h > 100) continue;
    const dn = campo(W, W.dens, x, z), dr = campo(W, W.dry, x, z), rk = campo(W, W.roca, x, z); if (rk > .6) continue;
    if (dr > .45 && R() < .8) { if (libre(x, z, .5)) pon(5, x, z, .7 + R() * .7); }
    else if (R() < .35 + dn * .4) { if (libre(x, z, .8) && !cercaDeRio(x, z, .6)) pon(4, x, z, .5 + R() * 1.1); } }
  // rocas
  for (let k = 0; k < (Q.tier ? 1500 : 800); k++) { const x = -490 + R() * 980, z = -490 + R() * 980, h = hGrid(W, x, z); if (h < -1) continue; const rk = campo(W, W.roca, x, z), dr = campo(W, W.dry, x, z);
    if (R() > .08 + rk * .7 + dr * .2 + (h < 2.5 ? .25 : 0)) continue; if (!libre(x, z, 1.5)) continue; const s = .4 + Math.pow(R(), 2) * (rk > .5 ? 3.2 : 1.6); pon(6, x, z, s); if (s > .8) colAdd(x, z, s * .95); }
  // instanciar
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
  TIPOS.forEach((T, t) => { const geo = T.geo(), mat = T.viento ? conViento(new THREE.MeshLambertMaterial({ vertexColors: true }), T.viento) : new THREE.MeshLambertMaterial({ vertexColors: true }), cols = T.cols.map(C);
    listas[t].forEach((L8, ci) => { const n = L8.length / 8; if (!n) return; const im = new THREE.InstancedMesh(geo, mat, n);
      for (let k = 0; k < n; k++) { const o = k * 8, x = L8[o], z = L8[o + 1], s = L8[o + 2], y = hGrid(W, x, z) - (t === 6 ? s * .25 : .15);
        e.set(L8[o + 4] * (t === 6 ? 6 : 1), L8[o + 3], L8[o + 5] * (t === 6 ? 6 : 1)); q.setFromEuler(e); sc.set(s, s * (t === 6 ? .8 + (L8[o + 6] % 5) * .1 : 1), s); ps.set(x, y, z); m4.compose(ps, q, sc); im.setMatrixAt(k, m4);
        col.copy(cols[L8[o + 6] % cols.length]); const vj = .9 + (L8[o + 6] % 7) * .03; col.multiplyScalar(vj); im.setColorAt(k, col); }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere();
      const cx = -500 + (ci % CH + .5) * CS, cz = -500 + (Math.floor(ci / CH) + .5) * CS; im.userData = { cx, cz, n, t }; scene.add(im); F.chunks.push(im); }); });
}

/* ---------- el pasto: un anillo que acompaña al lobo, en la GPU ---------- */
function construirPasto() {
  const n = QP.grass, base = new THREE.BufferGeometry(), V = [], Y = [];
  [[0, -1], [0, 1], [.33, -.8], [.33, .8], [.66, -.5], [.66, .5], [1, 0]].forEach(([y, x]) => { V.push(x * .055, y, 0); Y.push(y); });
  base.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); base.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.instanceCount = n;
  const off = new Float32Array(n * 2), rnd = new Float32Array(n * 4), R = rngT(99), Rg = QP.gR;
  for (let i = 0; i < n; i++) { const r = Math.sqrt(R()) * Rg, a = R() * 6.2832; off[i * 2] = Math.cos(a) * r; off[i * 2 + 1] = Math.sin(a) * r; rnd.set([R(), R(), R(), R()], i * 4); }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 4));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uData: { value: DATA }, uDW: { value: W.W }, uCenter: { value: new THREE.Vector3() }, uR: { value: Rg }, uWolf: { value: new THREE.Vector3() }, ...UF },
    vertexShader: `attribute vec2 aOff;attribute vec4 aRnd;uniform float uTime,uR,uWind;uniform vec3 uCenter,uWolf,uLDir,uLCol,uAmb;varying vec3 vCol;${FOGV}${DATAF}${SRGB}
     void main(){vec2 rel=mod(aOff-uCenter.xz+uR,2.*uR)-uR;vec2 wp=uCenter.xz+rel;vec4 d=dataAt(wp);
      float dens=d.g*(1.-d.a*.55),dry=d.b;float k=1.-smoothstep(.72,1.,length(rel)/uR);
      float hgt=(.32+.6*aRnd.z)*mix(.55,1.15,dens)*mix(1.,1.35,dry)*k;
      if(aRnd.y>dens||d.r<.25||hgt<.03){gl_Position=vec4(2.,2.,2.,1.);return;}
      float y=position.y;float a=aRnd.x*6.2832;vec2 dir=vec2(cos(a),sin(a));
      vec3 p=vec3(dir.y*position.x,y*hgt,-dir.x*position.x);
      float w=(sin(uTime*1.7+wp.x*.15+wp.y*.11)*.5+.5)*.55+.25*sin(uTime*3.1+wp.x*.9+aRnd.w*6.);
      vec2 lean=dir*(aRnd.w-.5)*.5+vec2(.8,.35)*w*uWind;
      vec2 dw=wp-uWolf.xz;float dl=length(dw);lean+=normalize(dw+1e-4)*smoothstep(1.7,.3,dl)*1.6;
      p.xz+=lean*y*y*hgt*.9;p.y-=length(lean)*y*y*hgt*.25;
      vec3 w3=vec3(wp.x,d.r-.05,wp.y)+p;
      vec3 b0=mix(lin(vec3(.17,.27,.09)),lin(vec3(.46,.39,.2)),dry),b1=mix(lin(vec3(.5,.64,.22)),lin(vec3(.85,.75,.46)),dry);
      float sh=.45+.55*y;float lt=max(dot(normalize(vec3(lean.x*.5,1.,lean.y*.5)),uLDir),0.);
      vCol=mix(b0,b1,y)*(uAmb*1.25+uLCol*lt*.55)*sh*(.85+.3*aRnd.w);
      vec4 mv=viewMatrix*vec4(w3,1.);vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vCol;${FOGF}void main(){gl_FragColor=vec4(niebla(vCol),1.);${TONE}}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh); F.pasto = mesh;
}

/* ---------- el cielo: día y noche, sol al norte (hemisferio sur), luna llena, estrellas verdes y azules, y aurora austral. Sin ciudades: sólo lo salvaje ---------- */
function construirCielo() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.uTime, ...UF },
    vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `uniform float uTime,uNight,uDusk,uFase;uniform vec3 uSun,uMoon,uZen,uHor,uSunCol;varying vec3 vD;${PN}${SRGB}
     float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
     void main(){vec3 d=normalize(vD);float el=d.y;
      vec3 col=mix(uHor,uZen,pow(smoothstep(-.02,.62,el),.75));col=mix(col,uHor*.6,smoothstep(.0,-.15,el));
      float sd=dot(d,uSun);col+=uSunCol*(smoothstep(.9994,.99965,sd)*6.+pow(max(sd,0.),14.)*.28*(1.-uNight));
      col+=lin(vec3(1.,.55,.3))*uDusk*pow(max(sd,0.),5.)*exp(-max(el,0.)*5.)*.7;
      float md=dot(d,uMoon);float disc=smoothstep(.99935,.99952,md);vec3 mm=d-uMoon*md;float mar=fb(mm*260.+3.);
      vec3 mR=normalize(cross(uMoon,vec3(0.,1.,0.))+vec3(1e-4,0.,0.)),mU=cross(mR,uMoon);vec2 ml=vec2(dot(mm,mR),dot(mm,mU))/.0336;float mz=sqrt(max(0.,1.-dot(ml,ml)));
      vec3 mn=mR*ml.x+mU*ml.y-uMoon*mz;float th=uFase*6.2832;float lit=smoothstep(-.04,.06,ml.x*sin(th)+mz*(-cos(th)));float ilu=.5-.5*cos(uFase*6.2832);
      col+=lin(vec3(.93,.95,1.))*disc*(1.1-mar*.45)*(.6+uNight*1.4)*(lit*.96+.04)+lin(vec3(.55,.7,.95))*(pow(max(md,0.),900.)*.35+pow(max(md,0.),40.)*.09)*uNight*ilu;
      if(uNight>.01&&el>-.05){
       vec3 sp=d*210.;vec3 id=floor(sp);float h=hs(id);vec3 f=fract(sp)-.5;float st=step(.986,h)*exp(-dot(f,f)*46.)*(.55+.45*sin(uTime*(.8+h*3.)+h*60.));
       vec3 tint=mix(vec3(.75,1.,.85),vec3(.7,.85,1.),fract(h*13.));
       float band=exp(-pow(dot(d,normalize(vec3(.55,.3,-.78))),2.)*8.);float mw=fb(d*5.+2.)*band;
       vec3 cielo=tint*st*1.8+lin(vec3(.18,.42,.4))*smoothstep(.35,.75,mw)*band*.45+lin(vec3(.1,.25,.35))*band*.08;
       float sur=smoothstep(.15,.85,d.z);
       float a=fb(vec3(atan(d.x,d.z)*2.6,uTime*.035,el*1.2));float cur=smoothstep(.48,.78,a)*smoothstep(.04,.16,el)*(1.-smoothstep(.22,.55,el));
       float hil=.55+.45*sin(atan(d.x,d.z)*70.+a*14.);vec3 aur=mix(lin(vec3(.25,1.,.55)),lin(vec3(.2,.7,1.)),smoothstep(.08,.35,el));aur=mix(aur,lin(vec3(.55,.3,.9)),smoothstep(.3,.5,el)*.6);
       cielo+=aur*cur*hil*sur*.55;
       col+=cielo*uNight*smoothstep(-.03,.06,el);}
      gl_FragColor=vec4(col,1.);${TONE}}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), m); s.renderOrder = -10; s.frustumCulled = false; scene.add(s); F.cielo = s;
}

/* ---------- las piedras de la conjetura ---------- */
function texRuna(ch) { return canvasTex((x, s) => { x.clearRect(0, 0, s, s); x.font = `${s * .66}px "Cormorant Garamond", Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = s * .1; x.fillStyle = '#fff'; x.fillText(ch, s / 2, s * .54); x.shadowBlur = s * .25; x.fillText(ch, s / 2, s * .54); }, 128); }
function construirPiedras() {
  const geo = geoMenhir(), im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), F.stones.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  F.stones.forEach((s, i) => { const sc = .85 + (i % 5) * .08; q.setFromEuler(new THREE.Euler((i % 3 - 1) * .04, s.rot, (i % 2 - .5) * .06)); m4.compose(tv.set(s.x, s.y - .3, s.z), q, tv2.set(sc, sc, sc)); im.setMatrixAt(i, m4);
    col.set(['#7d8274', '#6f7569', '#868a7a', '#767b6c'][i % 4]); im.setColorAt(i, col); colAdd(s.x, s.z, .9 * sc);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texRuna(glifo(s.f)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x7fe0c0, fog: false }));
    const fx = Math.sin(s.rot), fz = Math.cos(s.rot); g.position.set(s.x + fx * .5 * sc, s.y + 1.8 * sc, s.z + fz * .5 * sc); g.rotation.y = s.rot; g.scale.setScalar(1.05 * sc); scene.add(g);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: 0x7fe0c0, transparent: true, opacity: .0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.position.set(s.x, s.y + 2, s.z); halo.scale.setScalar(5); scene.add(halo);
    s.glifo = g; s.halo = halo; s.sc = sc; });
  im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); scene.add(im); F.menhires = im;
}

/* ---------- la cabaña del cerro, su fogón y su humo ---------- */
function texMadera() { return canvasTex((x, s) => { for (let i = 0; i < 16; i++) { const y = i * s / 16; const g = x.createLinearGradient(0, y, 0, y + s / 16); g.addColorStop(0, '#5a3d28'); g.addColorStop(.45, '#8a6240'); g.addColorStop(.9, '#4a3020'); g.addColorStop(1, '#2a1a10'); x.fillStyle = g; x.fillRect(0, y, s, s / 16);
  for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(40,25,15,.25)'; x.fillRect(Math.random() * s, y + Math.random() * s / 16, 18 + Math.random() * 40, 1); } } }, 256); }
function construirCabana() {
  const c = lugar.cabana, G = new THREE.Group(); G.position.set(c.x, c.y, c.z); G.rotation.y = Math.atan2(INICIO.x - c.x, INICIO.z - c.z) * .0 + Math.PI;   // la puerta mira al norte, al camino
  const madera = texMadera(); madera.wrapS = madera.wrapT = THREE.RepeatWrapping;
  const mW = new THREE.MeshLambertMaterial({ map: madera }), mT = new THREE.MeshLambertMaterial({ color: 0x3c3a36 }), mD = new THREE.MeshLambertMaterial({ color: 0x2a1c12 }), mP = new THREE.MeshLambertMaterial({ color: 0x5b5752 });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); G.add(b); return b; };
  box(8, .5, 7, mP, 0, .1, 0);
  const pared = box(6.4, 3.2, 5.2, mW, 0, 1.95, 0); pared.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2; });
  const techo = new THREE.Shape(); techo.moveTo(-3.9, 0); techo.lineTo(0, 2.3); techo.lineTo(3.9, 0); techo.lineTo(3.5, 0); techo.lineTo(0, 1.95); techo.lineTo(-3.5, 0);
  const tg = new THREE.ExtrudeGeometry(techo, { depth: 6.2, bevelEnabled: false }); tg.translate(0, 3.5, -3.1); G.add(new THREE.Mesh(tg, mT));
  const tri = new THREE.Shape(); tri.moveTo(-3.2, 0); tri.lineTo(0, 1.95); tri.lineTo(3.2, 0); const fg = new THREE.ShapeGeometry(tri); [2.62, -2.62].forEach((z) => { const f = new THREE.Mesh(fg, mW); f.position.set(0, 3.55, z); if (z < 0) f.rotation.y = Math.PI; G.add(f); });
  box(.7, 2.2, .7, mP, 1.8, 5, -1.2);
  box(1.1, 2.1, .1, mD, 0, 1.4, 2.62);
  const luz = new THREE.MeshBasicMaterial({ color: 0xffc46a }); F.ventanas = luz;
  [[-1.9, 2.62, 0], [1.9, 2.62, 0], [3.21, 0, Math.PI / 2], [-3.21, 0, -Math.PI / 2]].forEach(([x, z, r], i) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(.95, .8), luz); w.position.set(i < 2 ? x : x, 2.1, i < 2 ? z + .01 : (i === 2 ? .8 : -.8)); if (i >= 2) { w.position.x = x + (i === 2 ? .01 : -.01); w.rotation.y = r; } G.add(w); });
  [[-3.6, 3.4], [3.6, 3.4]].forEach(([x, z]) => box(.2, 2.6, .2, mD, x, 1.5, z)); box(7.6, .18, 1.2, mT, 0, 2.85, 3.3);
  box(2, .14, .5, mD, -1.9, .7, 3.4);
  scene.add(G); F.cabana = G; colAdd(c.x, c.z, 4.6); colAdd(c.x + 2.5, c.z + 2, 2.2); colAdd(c.x - 2.5, c.z + 2, 2.2); colAdd(c.x + 2.5, c.z - 2, 2.2); colAdd(c.x - 2.5, c.z - 2, 2.2);
  // el fogón, frente a la puerta (que mira al norte, hacia el sol del hemisferio sur)
  const fx = c.x + 2, fz = c.z - 10, fy = hGrid(W, fx, fz); lugar.fogon = { x: fx, z: fz, y: fy };
  const FG = new THREE.Group(); FG.position.set(fx, fy, fz); scene.add(FG);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, r = new THREE.Mesh(new THREE.DodecahedronGeometry(.32, 0), mP); r.position.set(Math.cos(a) * 1.15, .15, Math.sin(a) * 1.15); r.scale.set(1, .7, 1); FG.add(r); }
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, 1.5, 6), mD); l.rotation.z = 1.25; l.rotation.y = i * 2.1; l.position.y = .3; FG.add(l); }
  const llama = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;${NOISE2}void main(){vec2 p=vUv;float n=vn2(vec2(p.x*4.,p.y*3.-uTime*3.5))*.6+vn2(vec2(p.x*9.,p.y*6.-uTime*6.))*.4;
     float w=(1.-p.y)*.42+.04;float f=smoothstep(w,w*.25,abs(p.x-.5)+ (n-.5)*.18*p.y)*smoothstep(1.,.2,p.y+n*.25);vec3 c=mix(vec3(1.,.25,.02),vec3(1.,.85,.4),f*f);gl_FragColor=vec4(c*f*1.6,1.);}` });
  F.llamas = []; for (let i = 0; i < 3; i++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2), llama); pl.position.y = 1.05; pl.rotation.y = i * 1.047; FG.add(pl); F.llamas.push(pl); }
  FG.visible = false; F.fogon = FG;
  if (Q.tier >= 1) { const pl = new THREE.PointLight(0xff9a4a, 0, 26, 1.6); pl.position.set(fx, fy + 1.4, fz); scene.add(pl); F.luzFogon = pl; }
  // humo de la chimenea
  const n = 46, P = new Float32Array(n * 3), A = new Float32Array(n); for (let i = 0; i < n; i++) A[i] = i / n;
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(P, 3)); sg.setAttribute('aT', new THREE.BufferAttribute(A, 1));
  const tmp = new THREE.Vector3(1.8, 6, -1.2).applyEuler(G.rotation).add(G.position);
  const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uMap: { value: HALO }, uO: { value: tmp }, ...UF },
    vertexShader: `attribute float aT;uniform float uTime;uniform vec3 uO;varying float vA;${FOGV}void main(){float t=fract(aT+uTime*.05);vec3 p=uO+vec3(sin(t*6.+aT*30.)*.6*t+t*4.,t*13.,cos(t*5.+aT*20.)*.5*t);vA=sin(t*3.1416)*.32*(1.-t);vec4 mv=viewMatrix*vec4(p,1.);vDepth=-mv.z;gl_PointSize=(60.+t*180.)*(1./-mv.z)*20.;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform sampler2D uMap;uniform vec3 uAmb,uLCol;varying float vA;${FOGF}void main(){float a=texture2D(uMap,gl_PointCoord).a*vA;gl_FragColor=vec4(niebla(vec3(.62,.64,.62)*(uAmb*1.8+uLCol*.35)),a);${TONE}}` });
  const smoke = new THREE.Points(sg, sm); smoke.frustumCulled = false; smoke.renderOrder = 5; scene.add(smoke); F.humo = smoke;
  // una araucaria vieja junto a la cabaña
  const ar = new THREE.Mesh(geoAraucaria(), new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x2e5229 })); ar.position.set(c.x - 10.5, hGrid(W, c.x - 10.5, c.z + 5) - .2, c.z + 5); ar.scale.setScalar(1.12); scene.add(ar); colAdd(ar.position.x, ar.position.z, .7);
}

/* ---------- fogatas de otros Lobos (se encienden cuando responden) ---------- */
function construirFogatas() { F.fogatas.forEach((f) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: 0xff9a40, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(f.x, f.y + 2.2, f.z); s.scale.setScalar(9); scene.add(s); f.spr = s;
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: 0xffe0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); core.position.copy(s.position); core.scale.setScalar(2.4); scene.add(core); f.core = core; }); }

/* ---------- huellas: los surcos nuevos que deja el lobo ---------- */
function construirHuellas() {
  const n = 420, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(.34, .42).rotateX(-Math.PI / 2); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; g.instanceCount = n;
  const aP = new Float32Array(n * 4), aT = new Float32Array(n).fill(-999);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, ...UF },
    vertexShader: `attribute vec4 aP;attribute float aT;uniform float uTime;varying vec2 vUv;varying float vA;${FOGV}void main(){vUv=uv;float age=uTime-aT;vA=age<0.?0.:exp(-age*.03)*smoothstep(0.,.4,age);
     float c=cos(aP.w),s=sin(aP.w);vec3 p=vec3(position.x*c+position.z*s,0.,-position.x*s+position.z*c)+vec3(aP.x,aP.y+.04,aP.z);
     vec4 mv=viewMatrix*vec4(p,1.);vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uNight;varying vec2 vUv;varying float vA;${FOGF}void main(){vec2 p=vUv-vec2(.5,.42);float pad=smoothstep(.2,.14,length(p*vec2(1.,1.15)));
     float toes=0.;for(int i=0;i<4;i++){float fi=float(i);vec2 c=vec2(-.21+fi*.14,.27+((i==1||i==2)?.07:0.));toes+=smoothstep(.075,.045,length(p-c));}
     float a=(pad+toes)*vA;vec3 col=mix(vec3(.55,.75,.35),vec3(.55,.85,.75),uNight)*(.25+.75*uNight);gl_FragColor=vec4(col*a*.9,1.);}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; scene.add(mesh); F.huellas = { mesh, aP, aT, i: 0, n };
}
function huella(x, z, yaw, lado) { const H = F.huellas; if (!H) return; const ox = Math.cos(yaw) * .16 * lado, oz = -Math.sin(yaw) * .16 * lado, hx = x + ox, hz = z + oz, hy = hGrid(W, hx, hz);
  if (hy < -.3) return; H.aP.set([hx, hy, hz, yaw + Math.PI], H.i * 4); H.aT[H.i] = S.T; H.i = (H.i + 1) % H.n;
  const ga = H.mesh.geometry.attributes; ga.aP.needsUpdate = true; ga.aT.needsUpdate = true; }

/* ---------- partículas del aire: vilanos de día, polvo de luna de noche ---------- */
function construirAire() { const n = Q.tier ? 360 : 160, P = new Float32Array(n * 3), A = new Float32Array(n); for (let i = 0; i < n; i++) { P.set([rand(-30, 30), rand(-4, 14), rand(-30, 30)], i * 3); A[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.BufferAttribute(A, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uC: { value: new THREE.Vector3() }, uMap: { value: HALO }, ...UF },
    vertexShader: `attribute float aT;uniform float uTime;uniform vec3 uC;varying float vA;void main(){vec3 p=position+vec3(sin(uTime*.2+aT*30.)*2.+uTime*.6,sin(uTime*.31+aT*17.)*1.2,cos(uTime*.17+aT*21.)*2.+uTime*.25);
     p=mod(p-uC+vec3(30.,4.,30.),vec3(60.,18.,60.))-vec3(30.,4.,30.)+uC;vA=(.35+.65*fract(aT*7.3))*(.6+.4*sin(uTime*2.+aT*40.));vec4 mv=viewMatrix*vec4(p,1.);vA*=smoothstep(2.,6.,-mv.z);gl_PointSize=min((1.5+aT*2.2)*(90./-mv.z),16.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform sampler2D uMap;uniform vec3 uLCol,uAmb;uniform float uNight;varying float vA;void main(){float a=texture2D(uMap,gl_PointCoord).a*vA;vec3 c=mix(vec3(1.,.92,.75),vec3(.65,.85,1.),uNight);gl_FragColor=vec4(c*(.35+.25*uNight),a*.6);}` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts); F.aire = pts; }

/* ---------- el mapa del radar (una sola vez) ---------- */
function mapaRadar() { const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), im = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const wx = -500 + (i + .5) / s * 1000, wz = -500 + (j + .5) / s * 1000, h = hGrid(W, wx, wz), dn = campo(W, W.dens, wx, wz), dr = campo(W, W.dry, wx, wz), rk = campo(W, W.roca, wx, wz), nv = campo(W, W.nieve, wx, wz);
    const gr = gradiente(W, wx, wz), sh = clamp(.75 - (gr[0] * .8 + gr[1] * .5), .35, 1.2); let r, g, b;
    if (h < 0) { const k = clamp(-h / 14, 0, 1); r = 20 - 10 * k; g = 70 - 30 * k; b = 92 - 25 * k; }
    else { r = 70 + dr * 80 - dn * 35; g = 96 + dr * 50 - dn * 25; b = 50 + dr * 20 - dn * 10; r = lerp(r, 110, rk); g = lerp(g, 106, rk); b = lerp(b, 98, rk); r = lerp(r, 230, nv); g = lerp(g, 236, nv); b = lerp(b, 238, nv); r *= sh; g *= sh; b *= sh; }
    const o = (j * s + i) * 4; im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); for (const rio of W.rios) { x.strokeStyle = 'rgba(110,190,200,.85)'; x.lineWidth = 1.2; x.beginPath(); rio.pts.forEach((p, k) => { const px = (p.x + 500) / 1000 * s, pz = (p.z + 500) / 1000 * s; k ? x.lineTo(px, pz) : x.moveTo(px, pz); }); x.stroke(); }
  F.mapa = c; }

function construirBosque() {
  W = construirMundo(QP.N);
  construirTerreno(); ubicarLugares(); construirAgua(); construirRios(); poblar(); construirPasto(); construirCielo(); construirPiedras(); construirCabana(); construirFogatas(); construirHuellas(); construirAire(); mapaRadar();
  F.cascadas = W.cascadas;
}
