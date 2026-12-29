/* ============================================================================
   EL HONDO · bocas, túneles y el núcleo que late en el centro
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   El mismo planeta, por dentro. En la superficie hay bocas repartidas, cada una con el color de
   un ritmo. Todas bajan al mismo centro, donde late el núcleo funk. Del centro salen nueve
   galerías, una por ritmo, y cada una sube a otra boca del planeta.

     1. LAS BOCAS     una por celda del mundo, en suelo firme y parejo; siempre las mismas
     2. LAS GALERÍAS  nueve túneles en espiral. Las paredes llevan los trazos de los dibujos, y cada
                      nota del bajo sale del centro y las recorre
     3. EL NÚCLEO     late con el bombo y el bajo; el piso es el compás en que va la banda
     4. EL VIAJE      sin cortes: el subsuelo entero acompaña a quien baja. Al tomar otra galería se
                      acomoda bajo la boca de destino y el Caudal teje ese lugar mientras se sube
     5. EL CUERPO     se vuela o se corre como felino; el pozo te suelta al bajar y te lanza al subir
   ========================================================================== */
const Hondo = window.Hondo = (function () {
'use strict';
const lim = THREE.MathUtils.clamp, V = (x, y, z) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id), T2 = Math.PI * 2, giro = a => ((a + Math.PI) % T2 + T2) % T2 - Math.PI;
const N9 = 9, PASO = T2 / N9, RC = 104, PISO = -40, R0 = 14.5, ALTO = 262, CEL = 1300, RB = 19.4;
const IDS = ['raiz', 'uno', 'pulgar', 'nave', 'caza', 'tambor', 'espejo', 'felino', 'paquidermo'];
const CO0 = [[0xffb347, 0x7b4dff], [0xff3d6e, 0xffc23d], [0xff7a1a, 0x18e0d0], [0xb14dff, 0x4dffb8], [0x3dc8ff, 0xff9a3d], [0x3dff8a, 0xffd23d], [0xff6bd6, 0x8ad8ff], [0xff4fd8, 0x9dff3d], [0xff8a2b, 0x5b7cff]], CO1 = [[0x2fd6c8, 0x7b4dff], [0x2f8dff, 0xd05bff], [0x18e0d0, 0x4a6bff], [0xb14dff, 0x4dffd8], [0x3dc8ff, 0x6a5cff], [0x3dffb0, 0x3d9dff], [0xe07bff, 0x8ad8ff], [0xff4fd8, 0x3dffe0], [0x5b7cff, 0x9fe8ff]], COL = (Energia.modo() ? CO1 : CO0).map(c => c.map(x => new THREE.Color(x)));
const U = Caudal.U; U.uBoca = U.uBoca || { value: V(0, 0, 0) };
const st = { dentro: false, modo: 'vuela', era: 'free', lugar: '', k: 0, s: 0, dir: -1, v: 0, ox: 0, oy: 0, i: 0, calma: 0, veda: 0, espera: 0, guia: false, rol: 0 };
let listo = false, crudo = false, grupo = null, B = null, off = V(0, 0, 0), base = null;

/* ══ 2 · LAS GALERÍAS ══════════════════════════════════════════════════════ */
/* una sola curva, girada nueve veces. s = metros desde el centro */
const G = (function () {
  const p = [V(92, -32, 0), V(106, -32, 0)]; for (let i = 1; i <= 7; i++) { const u = i / 7, r = 100 + 200 * u, a = 1.9 * Math.pow(u, 1.25); p.push(V(Math.cos(a) * r, -32 + 182 * Math.pow(u, 1.15), Math.sin(a) * r)); }
  const e = p[8].clone().sub(p[7]).setY(0).normalize(), E = p[8]; [[26, 17], [42, 45], [46, 78]].forEach(([h, y]) => p.push(V(E.x + e.x * h, E.y + y, E.z + e.z * h))); p.push(V(E.x + e.x * 46, ALTO, E.z + e.z * 46));
  const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = 1200; const L = c.getLength(), n = Math.round(L / 3), q = []; let h = null;
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), t = c.getTangentAt(i / n).normalize(), hh = V(t.x, 0, t.z); if (!h || hh.length() > .25) h = hh.normalize(); const r = V(-h.z, 0, h.x), u = r.clone().cross(t).normalize(), s = i / n * L; const R = (11 + Math.sin(s * .021) * 1.6 + Math.sin(s * .053) * .9) + (R0 - 11) * Math.exp(-s / 26) + 4 * THREE.MathUtils.smoothstep(s, L - 90, L - 30); q.push({ o, t, r, u, R, s, pl: 1 - THREE.MathUtils.smoothstep(t.y, .55, .85) }); }
  let ib = q.findIndex(x => x.t.y > .8); return { q, n, L, ds: L / n, ib, sb: q[ib].s };
})();
const gira = (v, k, out) => { const a = k * PASO, c = Math.cos(a), s = Math.sin(a); return out.set(v.x * c - v.z * s, v.y, v.x * s + v.z * c); };
const TOP = k => gira(G.q[G.n].o, k, V(0, 0, 0));
const suelo0 = q => q.o.y - .55 * q.R;

/* ══ 1 · LAS BOCAS ═════════════════════════════════════════════════════════ */
const celdas = new Map(); let verD = -1;
const hz = (x, z) => base ? base.call(noise, x, z) : noise.get(x, z);
function boca(i, j) {
  const v = TINTA.drawings.length; if (v !== verD) { verD = v; celdas.clear(); } const k = i + ',' + j; if (celdas.has(k)) return celdas.get(k); let m = null, mp = 13;
  for (let n = 0; n < 9; n++) { const x = (i + .14 + .72 * tintaHash(i, j, 70 + n)) * CEL, z = (j + .14 + .72 * tintaHash(i, j, 90 + n)) * CEL, h = hz(x, z), e = h - SEA_LEVEL; if (e < 14 || e > 230) continue; let a = h, b = h; for (let q = 0; q < 6; q++) { const y = hz(x + Math.cos(q * 1.05) * 23, z + Math.sin(q * 1.05) * 23); a = Math.min(a, y); b = Math.max(b, y); } if (a < SEA_LEVEL + 10) continue; const d = b - a; if (d < mp || (!m && d < 34)) { mp = Math.min(mp, d); m = { x, z, y: h, alto: b, bajo: a, k: ((i % 3 + 3) % 3) * 3 + (j % 3 + 3) % 3, id: k }; if (d < 5) break; } }
  celdas.set(k, m); return m;
}
function alrededor(x, z, r) { const l = [], ci = Math.floor(x / CEL), cj = Math.floor(z / CEL); for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { const b = boca(i, j); if (b) l.push(b); } return l.sort((p, q) => (p.x - x) ** 2 + (p.z - z) ** 2 - (q.x - x) ** 2 - (q.z - z) ** 2); }
let barr = { i: 0, x: 1e9, z: 1e9, r: 2, v: -1 }, cerca = [];
function busca(P) {              // una celda por cuadro: nunca un tirón
  if (Math.hypot(P.x - barr.x, P.z - barr.z) > 160 || barr.v !== TINTA.drawings.length) { barr = { i: 0, x: P.x, z: P.z, v: TINTA.drawings.length }; }
  if (barr.i < 25) { boca(Math.floor(barr.x / CEL) + barr.i % 5 - 2, Math.floor(barr.z / CEL) + Math.floor(barr.i / 5) - 2); if (++barr.i === 25) { cerca = alrededor(barr.x, barr.z, 2); ponFaros(); } }
  if (barr.i >= 25 && cerca.length) { let m = null, md = 1e18; for (const b of cerca) { const d = (b.x - P.x) ** 2 + (b.z - P.z) ** 2; if (d < md) { md = d; m = b; } } if (m && (!B || m.id !== B.id && md < ((B.x - P.x) ** 2 + (B.z - P.z) ** 2) * .8 || m.id === B.id && m !== B)) abre(m, m.k); }
}
function abre(b, k) {            // el subsuelo entero se acomoda para que esa galería termine justo en esa boca
  B = Object.assign({}, b, { k }); const t = TOP(k); off.set(b.x - t.x, b.bajo - 5 - t.y, b.z - t.z); grupo.position.copy(off); labio(b, k); U.uBoca.value.set(b.x, b.z, RB); return off;
}

/* ══ materia ═══════════════════════════════════════════════════════════════ */
const X = { uT: null, uTx: { value: null }, uOn: { value: Array.from({ length: 6 }, () => new THREE.Vector2(-99, 0)) }, uLat: { value: 0 }, uGol: { value: 0 }, uG1: { value: new THREE.Color() }, uG2: { value: new THREE.Color() }, uDia: { value: 1 }, uSeq: { value: null }, uPas: { value: 0 }, uOjo: { value: V(0, 0, 0) }, uTecho: { value: ALTO }, uSol: null, uCurvature: null };
const RU = `
uniform float uT,uLat,uGol,uDia,uTecho,uFlu,uViva; uniform sampler2D uTx; uniform vec2 uOn[6]; uniform vec3 uG1,uG2,uE1,uE2,uE4;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx+vec3(37.37,91.73,37.37))*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.13+7.1)*.28+vn(p*4.31+3.7)*.17; }
float onda(float d){ float l=0.; for(int i=0;i<6;i++){ float e=uT-uOn[i].x; if(e>=0.&&e<7.){ float x=d-e*130.; l+=uOn[i].y*exp(-x*x*.0035)*exp(-e*.34); } } return l; }
/* los trazos: tres dibujos. Donde uno deja el papel en blanco entra el siguiente, así techo, suelo y muros van siempre escritos */
float hilo(float v){ float w=clamp(fwidth(v)*.75,.03,.25); return smoothstep(.48-w,.48+w,v); }
float trazo(vec2 q){ vec2 a=q*.0125, b=a*1.27+vec2(.37,.61), c=a.yx*1.09+vec2(.13,.29); vec3 lleno=vec3(texture2D(uTx,a,5.).r,texture2D(uTx,b,5.).g,texture2D(uTx,c,5.).b);
  float hb=1.-smoothstep(.05,.15,lleno.r), hc=hb*(1.-smoothstep(.05,.15,lleno.g)); return max(hilo(texture2D(uTx,a).r),max(hilo(texture2D(uTx,b).g)*hb,hilo(texture2D(uTx,c).b)*hc)); }
/* roca: capas según la hondura, trazos encendidos y la luz que cada quien lleva consigo */
vec3 roca(vec2 q, float hon, float dc, vec3 n, vec3 v, float dist, vec3 c1, vec3 c2){
  float g=fb(q*.11), g2=fb(q*.55+g*4.), veta=.5+.5*sin(hon*.55+g*9.); float k=smoothstep(0.,1.,hon/300.);
  vec3 a=mix(vec3(.42,.33,.23),mix(vec3(.27,.20,.34),vec3(.19,.18,.36),uViva),smoothstep(.05,.45,k)); a=mix(a,mix(vec3(.25,.12,.14),vec3(.13,.11,.27),uViva),smoothstep(.70,1.,k)); a*=.55+.75*g2; a=mix(a,a*1.6+c2*.03,veta*.35);
  float l=max(0.,dot(n,v)); vec3 c=a*(.20+.95*l*exp(-dist*.026)); c+=a*mix(vec3(1.,.62,.38),vec3(.62,.66,1.),uViva)*exp(-dc*.013)*(.60+.95*uLat);
  c+=a*uDia*1.5*exp(-max(0.,hon-6.)*.045);
  float ink=trazo(q); c*=1.-ink*.45;
  vec3 fl=mix(uE2,uE1,smoothstep(.3,.7,vn(q*.045+vec2(uFlu*.5,-uFlu*.35)))); fl=mix(fl,uE4,smoothstep(.55,.85,vn(q*.021-uFlu*.14))*.7);
  float on=onda(dc); c+=ink*mix(mix(c1,c2,.5+.5*sin(dc*.03+uT*.4)),fl,.55*uViva)*(mix(.30,.40,uViva)+mix(.16,.22,uViva)*uLat+on*1.15)+(c1*.5+a)*on*.14; return c/(1.+.42*max(c.r,max(c.g,c.b))); }
vec3 bruma(vec3 c,float d,vec3 t){ return mix(t,c,exp(-d*d*.0000135-d*.0011)); }
`;
const CUV = `uniform float uCurvature; vec3 cur(vec3 w){ float d=distance(w.xz,cameraPosition.xz); w.y-=d*d*uCurvature; return w; }`;
let mPared, mSala, mPiso, mNuc, mCasc = [], mHalo, mLabio, mFaro, mPolvo, nucleo, halo, polvo, faros, labioM = null, cascos = [];
function texturas() {
  const n = Caudal.EQ.nivel < 2 ? 512 : 1024, d = new Uint8Array(n * n * 4), P0 = TINTA.drawings.find(x => x.file === TINTA.SPAWN_FILE) || TINTA.drawings[0], T3 = [P0, ...TINTA.drawings.filter(x => x !== P0)].slice(0, 3);
  for (let q = 0; q < 3; q++) { const D = T3[q % Math.max(1, T3.length)]; if (!D || !D.sharp) continue; const e = Math.min(D.SW, D.SH) * .86, x0 = (D.SW - e) / 2, y0 = (D.SH - e) / 2; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const fx = x0 + c / n * e, fy = y0 + r / n * e, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * D.SW + i, s = D.sharp; d[(r * n + c) * 4 + q] = (s[k] * (1 - u) + s[k + 1] * u) * (1 - v) + (s[k + D.SW] * (1 - u) + s[k + D.SW + 1] * u) * v; } }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; if (X.uTx.value) X.uTx.value.dispose(); X.uTx.value = t; X.dib = T3.length; if (X.uSeq.value) return;
  const s = new THREE.DataTexture(new Uint8Array(16 * 8), 16, 8, THREE.LuminanceFormat); s.magFilter = s.minFilter = THREE.NearestFilter; s.needsUpdate = true; X.uSeq.value = s;
}
function arma() {
  X.uT = PF.W.uT; X.uSol = PF.W.uSol; X.uCurvature = CURV_U; ['uFlu', 'uViva', 'uE1', 'uE2', 'uE4'].forEach(k => X[k] = Energia.U[k]); texturas(); grupo = new THREE.Group(); scene.add(grupo);
  const mat = (vs, fs, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: X, vertexShader: CUV + vs, fragmentShader: RU + fs, side: THREE.DoubleSide, extensions: { derivatives: true } }, o));
  /* paredes: un solo tejido por galería, partido en tres para no dibujar lo que no se ve */
  const NA = Caudal.EQ.nivel < 2 ? 22 : 34; mPared = mat(`attribute vec3 aP; varying vec3 vP,vN,vC1,vC2; varying vec3 vL; attribute vec3 aC1; attribute vec3 aC2; void main(){ vL=aP; vP=cur((modelMatrix*vec4(position,1.)).xyz); vN=normal; vC1=aC1; vC2=aC2; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `varying vec3 vP,vN,vC1,vC2,vL; void main(){ vec3 v=normalize(cameraPosition-vP), n=normalize(vN); if(dot(n,v)<0.) n=-n; float d=distance(cameraPosition,vP); vec2 q=vec2(vL.y,vL.x); vec3 b=fb(q*.9)*vec3(1.); n=normalize(n+.55*vec3(vn(q*.8)-.5,vn(q*.8+9.)-.5,vn(q*.8+21.)-.5)); vec3 c=roca(q,vL.z,vL.x,n,v,d,vC1,vC2); float anillo=smoothstep(.93,1.,sin(vL.x*.196))*(.10+.5*onda(vL.x)); c+=vC1*anillo*.5; gl_FragColor=vec4(bruma(c,d,mix(vec3(.02,.012,.035),vC1*.10,.5)),1.); }`);
  const mallas = []; for (let k = 0; k < N9; k++) { const M = { k, t: [] }; mallas.push(M); [[0, Math.round(G.n * .34)], [Math.round(G.n * .34), Math.round(G.n * .68)], [Math.round(G.n * .68), G.n]].forEach(([a, b], ti) => {
    const f = b - a + 1, W = NA + 1, p = new Float32Array(f * W * 3), l = new Float32Array(f * W * 3), c1 = new Float32Array(f * W * 3), c2 = new Float32Array(f * W * 3), x = [], q = V(0, 0, 0), o = V(0, 0, 0);
    for (let i = 0; i < f; i++) { const g = G.q[a + i]; for (let j = 0; j < W; j++) { const an = j / NA * T2, ca = Math.cos(an), sa = Math.sin(an), n = (vnj(Math.cos(an) * 1.7 + 7 + k * 5, g.s * .06 + Math.sin(an) * 1.7) - .3) * 3.1 * (sa > -.45 ? 1 : .12) * (1 - .75 * THREE.MathUtils.smoothstep(g.s, G.L - 16, G.L)) * THREE.MathUtils.smoothstep(g.s, 0, 12); const R = g.R + Math.max(0, n); let y = sa * R; const pi = -.55 * g.R; if (y < pi) y = y + (pi - y) * g.pl;
      q.copy(g.o).addScaledVector(g.r, ca * R).addScaledVector(g.u, y); gira(q, k, o); const z = (i * W + j) * 3; p[z] = o.x; p[z + 1] = o.y; p[z + 2] = o.z; l[z] = g.s; l[z + 1] = j / NA * 160; l[z + 2] = Math.max(0, ALTO - o.y); COL[k][0].toArray(c1, z); COL[k][1].toArray(c2, z); if (i && j) { const u = i * W + j; x.push(u, u - 1, u - W, u - 1, u - W - 1, u - W); } } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(p, 3)); ge.setAttribute('aP', new THREE.BufferAttribute(l, 3)); ge.setAttribute('aC1', new THREE.BufferAttribute(c1, 3)); ge.setAttribute('aC2', new THREE.BufferAttribute(c2, 3)); ge.setIndex(x); ge.computeVertexNormals(); const m = new THREE.Mesh(ge, mPared); m.visible = false; grupo.add(m); M.t[ti] = m; }); } st.mallas = mallas;
  /* la sala: cúpula con nueve puertas y el piso que marca el compás */
  mSala = mat(`varying vec3 vP,vN,vL; void main(){ vL=position; vP=cur((modelMatrix*vec4(position,1.)).xyz); vN=-normalize(position); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `uniform vec3 uCs[9]; varying vec3 vP,vN,vL; void main(){ if(vL.y<${PISO}.0-.4) discard; float a=atan(vL.z,vL.x), i=floor(a/${PASO.toFixed(6)}+.5), da=a-i*${PASO.toFixed(6)}; vec2 pu=vec2(sin(da)*99.,vL.y+32.); float rp=length(pu); if(rp<${(R0 - .3).toFixed(2)}&&cos(da)>.5) discard;
     vec3 cp=vec3(0.); for(int k=0;k<9;k++){ float d=abs(i-float(k)); d=min(d,abs(d-9.)); if(d<.5) cp=uCs[k]; }
     vec3 v=normalize(cameraPosition-vP),n=normalize(vN+.6*vec3(vn(vL.xy*.3)-.5,vn(vL.yz*.3)-.5,vn(vL.zx*.3)-.5)); float d=distance(cameraPosition,vP); vec2 q=vec2(a*104.,vL.y*1.25); vec3 c=roca(q,300.,length(vL)*.25,n,v,d*.6,uG1,uG2); c+=cp*(exp(-abs(rp-${R0.toFixed(1)})*.55)*(.55+1.1*uLat)+exp(-max(0.,rp-${R0.toFixed(1)})*.10)*.10); gl_FragColor=vec4(bruma(c,d,uG1*.05),1.); }`);
  mSala.uniforms = Object.assign({ uCs: { value: COL.map(c => c[0]) } }, X); const sala = new THREE.Mesh(new THREE.SphereGeometry(RC, 72, 40), mSala);
  mPiso = mat(`varying vec3 vP,vL; void main(){ vL=position; vP=cur((modelMatrix*vec4(position,1.)).xyz); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `uniform sampler2D uSeq; uniform float uPas; varying vec3 vP,vL; void main(){ float r=length(vL.xz), a=fract(atan(vL.z,vL.x)/6.283185+.25); vec3 v=normalize(cameraPosition-vP); float d=distance(cameraPosition,vP); vec3 c=roca(vL.xz*.9,300.,r*.3,vec3(0.,1.,0.),v,d*.6,uG1,uG2)*.8; c+=uG1*exp(-r*.055)*(.35+1.5*uLat);
     float f=(r-26.)/8., an=floor(f), fr=fract(f), s=a*16., i=floor(s+.5), ds=abs(s-i)*r*.3927; i=mod(i,16.); if(an>=0.&&an<7.){ float w=texture2D(uSeq,vec2((i+.5)/16.,(an+.5)/8.)).r; float dd=length(vec2(ds,(fr-.5)*8.)); float to=mod(uPas-i+16.,16.); float viva=exp(-to*.55); vec3 co=mix(uG1,uG2,an/6.); c+=co*w*smoothstep(3.1,2.2,dd)*(.55+2.4*viva); c+=co*.07*smoothstep(.25,.0,abs(fr)); }
     float ap=abs(fract(a-uPas/16.+.5)-.5)*6.283*r; c+=uG2*smoothstep(.9,.0,ap)*step(24.,r)*step(r,84.)*.7; gl_FragColor=vec4(bruma(c,d,uG1*.05),1.); }`);
  const pg = new THREE.CircleGeometry(110, 72); pg.rotateX(-Math.PI / 2); pg.translate(0, PISO - .06, 0); const piso = new THREE.Mesh(pg, mPiso); grupo.add(sala, piso);
  /* el corazón: una masa que se hincha con cada golpe, y dos cáscaras hechas de trazo */
  const NOI = `float ho(vec3 p){ return sin(p.x*3.1+uT*.9)*sin(p.y*2.7-uT*.7)*sin(p.z*3.3+uT*.6); } `;
  mNuc = mat(`uniform float uT,uLat,uGol; ${NOI} varying vec3 vP,vN,vL; varying float vH; void main(){ vec3 n=normalize(position); float h=ho(n*1.3)*.6+ho(n*2.6+3.)*.4; vH=h; vL=n; vec3 q=n*(23.+h*(2.2+6.5*uLat)+uGol*4.2); vP=cur((modelMatrix*vec4(q,1.)).xyz); vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `varying vec3 vP,vN,vL; varying float vH; void main(){ vec3 v=normalize(cameraPosition-vP); vec3 n=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(n,v)<0.) n=-n; n=normalize(mix(n,normalize(vN),.6)); float f=pow(1.-max(0.,dot(n,v)),2.2); vec2 q=vec2(atan(vL.z,vL.x)*.63662+uT*.012,asin(clamp(vL.y,-1.,1.))*.9); float ink=max(hilo(texture2D(uTx,q).r),hilo(texture2D(uTx,q*vec2(1.,1.)+vec2(.5,.37)).g)*(1.-smoothstep(.05,.15,texture2D(uTx,q,5.).r))); float ca=smoothstep(-.15,.95,vH*.8+.22+uLat*.55); vec3 c=mix(uG1*uG1*.42,uG1*1.15+mix(vec3(.30,.13,.02),vec3(.04,.14,.24),uViva),ca); c+=mix(vec3(1.,.72,.35),vec3(.55,.90,1.),uViva)*pow(ca,4.)*.55; c=mix(c,uG2*1.25,f*.62); c*=.85+.35*uGol+.2*uLat; c/=1.+.55*max(0.,max(c.r,max(c.g,c.b))-.55); vec3 luzT=mix(vec3(1.,.95,.84),vec3(.82,.98,1.),uViva); c=mix(c*(1.-.35*ink),luzT,ink*(.62+.38*uLat)); gl_FragColor=vec4(c,1.); }`);
  nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(1, Caudal.EQ.nivel < 2 ? 24 : 40), mNuc); grupo.add(nucleo);
  [[33, 1], [39, -1]].forEach(([r, w], i) => { const m = mat(`varying vec3 vP; varying vec3 vL; void main(){ vL=normalize(position); vP=cur((modelMatrix*vec4(position,1.)).xyz); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`, `varying vec3 vP,vL; void main(){ vec2 q=vec2(atan(vL.z,vL.x)*.63662,asin(clamp(vL.y,-1.,1.))*.9); float ink=hilo(texture2D(uTx,q).${i ? 'b' : 'g'}); vec3 v=normalize(cameraPosition-vP); float f=.35+.65*(1.-abs(dot(v,vL))); gl_FragColor=vec4(${i ? 'uG2' : 'uG1'}*ink*f*(.35+1.4*uLat),1.); }`, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const s = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m); s.userData.w = w; cascos.push(s); grupo.add(s); });
  mHalo = mat(`uniform float uGol; varying vec2 vU; void main(){ vU=uv*2.-1.; vec4 m=viewMatrix*vec4(cur(modelMatrix[3].xyz),1.); m.xy+=position.xy*(1.+uGol*.12); gl_Position=projectionMatrix*m; }`, `varying vec2 vU; void main(){ float d=length(vU); float a=pow(max(0.,1.-d),2.6); gl_FragColor=vec4(mix(uG1,uG2,d)*a*(.30+.75*uLat),1.); }`, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true }); halo = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), mHalo); halo.frustumCulled = false; halo.renderOrder = 3; grupo.add(halo);
  /* brasas que suben del centro */
  { const n = Caudal.EQ.nivel < 2 ? 260 : 620, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 60; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); mPolvo = mat(`uniform float uT,uLat; uniform vec3 uOjo; varying float vA; void main(){ vec3 q=position; q.y+=uT*(.6+fract(position.x*7.)*1.6); q.x+=sin(uT*.4+position.z)*1.5; q=mod(q-uOjo+30.,60.)-30.+uOjo; vec4 m=viewMatrix*vec4(q,1.); float d=length(q-uOjo); vA=(1.-smoothstep(18.,30.,d))*(.25+.75*fract(position.z*3.3)); gl_PointSize=(26.+34.*uLat)/max(1.,-m.z)*(.5+fract(position.y*5.)); gl_Position=projectionMatrix*m; }`, `varying float vA; void main(){ float a=pow(max(0.,1.-length(gl_PointCoord-.5)*2.),2.); gl_FragColor=vec4(mix(uG1,vec3(.7,.92,1.),.4)*a*vA,1.); }`, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); polvo = new THREE.Points(g, mPolvo); polvo.frustumCulled = false; polvo.visible = false; scene.add(polvo); }
  /* faros: la columna de luz que marca cada boca desde lejos */
  { const g = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true); g.translate(0, .5, 0); mFaro = mat(`varying float vY,vD; varying vec3 vC; varying vec3 vN2; void main(){ vY=position.y; vC=instanceColor; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vD=distance(w.xz,cameraPosition.xz); vN2=normalize((viewMatrix*vec4(normal,0.)).xyz); vec3 q=cur(w.xyz); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`, `varying float vY,vD; varying vec3 vC,vN2; void main(){ float a=pow(1.-vY,1.6)*pow(abs(vN2.z),2.)*smoothstep(26.,120.,vD)*(1.-smoothstep(2300.,3300.,vD)); float p=.5+.5*sin(vY*34.-uT*5.); a*=.17+.26*uLat+.07*p; gl_FragColor=vec4(mix(vC,vec3(1.),.25*a+.12*uDia),a); }`, { transparent: true, depthWrite: false }); faros = new THREE.InstancedMesh(g, mFaro, 25); faros.setColorAt(0, new THREE.Color()); faros.count = 0; faros.frustumCulled = false; faros.renderOrder = 4; scene.add(faros); }
  mLabio = mat(`attribute vec3 aP; varying vec3 vP,vN,vL; void main(){ vL=aP; vP=cur((modelMatrix*vec4(position,1.)).xyz); vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `uniform vec3 uSol,uCb,uCb2; varying vec3 vP,vN,vL; void main(){ vec3 v=normalize(cameraPosition-vP),n=normalize(vN); if(n.y<0.) n=-n; float d=distance(cameraPosition,vP); vec2 q=vec2(vL.x,vL.y); float g=fb(q*.4),g2=fb(q*1.7); vec3 c=mix(vec3(.42,.38,.31),vec3(.78,.72,.60),g2)*(.62+.6*g); c=mix(c,vec3(.45,.58,.32),smoothstep(16.,26.,vL.y+g*8.)*.7); c*=.10+uDia*(.42+.85*max(0.,dot(n,uSol))); c=mix(roca(q,max(0.,-vL.z),${G.L.toFixed(1)}-vL.z,n,v,d,uCb,uCb2),c,smoothstep(-5.,0.,vL.z)); float ink=smoothstep(.22,.62,texture2D(uTx,q*.02).r); c+=ink*uCb*(.06+.35*uLat+onda(${G.L.toFixed(1)})*1.3)*(1.-uDia*.5); c+=uCb*exp(-abs(vL.z+1.)*.6)*(.18+.5*uLat); gl_FragColor=vec4(c,1.); }`); mLabio.uniforms = Object.assign({ uCb: { value: COL[0][0] }, uCb2: { value: COL[0][1] } }, X);
}
function vnj(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const h = (a, b) => tintaHash(a, b, 41); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; }
function labio(b, k) {           // el borde de piedra: sigue el relieve por fuera y calza con el pozo por dentro
  const NA = 56, F = [[G.q[G.n].R - .1, 0, -1], [16.2, .55, -.4], [17.4, 1, .9], [19, 1, 1.9], [21.5, 1, 1.7], [24, 1, .7], [27, 1, -.5], [30, 1, -3]], W = NA + 1, p = new Float32Array(F.length * W * 3), l = new Float32Array(F.length * W * 3), x = [], yt = b.bajo - 5;
  F.forEach(([R, m, h], i) => { for (let j = 0; j < W; j++) { const a = j / NA * T2, ru = i && i < 7 ? (vnj(Math.cos(a) * 3 + 20 + k * 3, Math.sin(a) * 3 + 20) - .4) * (i > 2 ? 3 : 1.6) : 0, r = R + ru * .5, cx = b.x + Math.cos(a) * r, cz = b.z + Math.sin(a) * r, g = hz(cx, cz), y = i ? yt + (g + h + (i > 1 && i < 7 ? Math.max(0, ru) : 0) - yt) * m : yt, z = (i * W + j) * 3; p[z] = cx - b.x; p[z + 1] = y; p[z + 2] = cz - b.z; l[z] = j / NA * 160; l[z + 1] = i * 4; l[z + 2] = i < 2 ? -5 + i * 3 : i === 2 ? 1 : 9; if (i && j) { const u = i * W + j; x.push(u, u - 1, u - W, u - 1, u - W - 1, u - W); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aP', new THREE.BufferAttribute(l, 3)); g.setIndex(x); g.computeVertexNormals(); if (labioM) { labioM.geometry.dispose(); labioM.geometry = g; } else { labioM = new THREE.Mesh(g, mLabio); labioM.frustumCulled = false; scene.add(labioM); } labioM.position.set(b.x, 0, b.z); mLabio.uniforms.uCb.value = COL[k][0]; mLabio.uniforms.uCb2.value = COL[k][1];
}
Energia.alCambiar.push(v => {     // cambia la manera de pintar: también las galerías
  (v ? CO1 : CO0).forEach((c, k) => c.forEach((x, i) => COL[k][i].setHex(x))); if (!listo) return;
  st.mallas.forEach(M => M.t.forEach(m => ['aC1', 'aC2'].forEach((n, i) => { const a = m.geometry.attributes[n]; for (let q = 0; q < a.count; q++) COL[M.k][i].toArray(a.array, q * 3); a.needsUpdate = true; }))); ponFaros();
});
function ponFaros() { const m = new THREE.Matrix4(); faros.count = Math.min(25, cerca.length); cerca.slice(0, 25).forEach((b, i) => { m.makeScale(12, 420, 12); m.setPosition(b.x, b.bajo - 6, b.z); faros.setMatrixAt(i, m); faros.setColorAt(i, COL[b.k][0]); }); faros.instanceMatrix.needsUpdate = true; faros.instanceColor.needsUpdate = true; }

/* ══ dónde estoy ═══════════════════════════════════════════════════════════ */
const _p = V(0, 0, 0), _q = V(0, 0, 0), _a = V(0, 0, 0), _t = V(0, 0, 0), _r = V(0, 0, 0), _u = V(0, 0, 0), _d = V(0, 0, 0);
const marco = (i, k) => { const g = G.q[lim(i, 0, G.n)]; gira(g.o, k, _p); gira(g.t, k, _t); gira(g.r, k, _r); gira(g.u, k, _u); return g; };
function indice(l, k, i0, plano) {      // la muestra más cercana; en el suelo se busca solo en planta
  let m = i0, md = 1e18; const a = Math.max(0, i0 - 14), b = Math.min(plano ? G.ib : G.n, i0 + 14); for (let i = a; i <= b; i++) { gira(G.q[i].o, k, _q); const d = (_q.x - l.x) ** 2 + (_q.z - l.z) ** 2 + (plano ? 0 : (_q.y - l.y) ** 2); if (d < md) { md = d; m = i; } } return m;
}
const local = (P, o) => o.copy(P).sub(off);
function puerta(l) { const a = Math.atan2(l.z, l.x), k = Math.round(a / PASO), da = a - k * PASO; return { k: (k % N9 + N9) % N9, lat: Math.sin(da) * Math.hypot(l.x, l.z), r: Math.hypot(l.x, l.z) }; }
function suelo(x, z) {
  const lx = x - off.x, lz = z - off.z; if (st.lugar === 'nucleo' || (st.lugar === 'galeria' && Math.hypot(lx, lz) < 95)) return PISO + off.y; _a.set(lx, 0, lz); const i = indice(_a, st.k, st.i, true), g = G.q[i]; gira(g.o, st.k, _p); gira(g.t, st.k, _t); const h2 = _t.x * _t.x + _t.z * _t.z, d = h2 > .02 ? lim(((lx - _p.x) * _t.x + (lz - _p.z) * _t.z) / h2, -6, 6) : 0; return off.y + suelo0(g) + _t.y * d;
}
/* nadie atraviesa la roca: devuelve la posición (local) puesta dentro del túnel */
function encierra(l, k, i, mar, pie) {
  const g = marco(i, k); _d.copy(l).sub(_p); const s = _d.dot(_t); let a = _d.dot(_r), b = _d.dot(_u); const R = g.R - mar, h = Math.hypot(a, b); if (h > R) { a *= R / h; b *= R / h; } if (!pie) b = Math.max(b, -(.55 * g.pl + 1 - g.pl) * g.R + mar); l.copy(_p).addScaledVector(_t, s).addScaledVector(_r, a).addScaledVector(_u, b); return s;
}

/* ══ 4 y 5 · EL VIAJE ══════════════════════════════════════════════════════ */
function ritmo(k) { const n = PF.nucleo; if (n && n.andando && !(n.comp.mundo.quedar)) n.ir(IDS[k]); }
function ui() { document.body.dataset.hondo = st.dentro ? st.modo : ''; const c = $('launch-chip'); if (st.dentro && c) c.style.display = 'none'; }
function entra() {
  st.dentro = true; st.era = isWalking ? 'pie' : isParagliding ? 'fly' : 'free'; st.modo = st.era === 'pie' && PF.gato ? 'pie' : 'vuela'; st.lugar = 'pozo'; st.dir = -1; st.k = B.k; st.guia = false; const P = camera.position; st.s = Math.min(G.L + 20, G.L + (P.y - (off.y + ALTO))); st.ox = P.x - B.x; st.oy = P.z - B.z; st.v = st.modo === 'pie' ? 3 : 12;
  if (isParagliding) { isParagliding = false; camera.rotation.z = 0; $('instruments').style.display = 'none'; windParticles.forEach(p => p.material.opacity = 0); if (VARIO.gain && audioCtx) VARIO.gain.gain.setTargetAtTime(0, audioCtx.currentTime, .03); } VIEW.eagle = false; VIEW.target = Math.max(1, VIEW.target); ritmo(st.k); ui();
}
function sale() {
  const P = camera.position, era = st.modo === 'pie' ? 'pie' : st.era === 'free' ? 'free' : 'fly'; st.dentro = false; st.lugar = ''; st.veda = 1.2; P.set(B.x, st.modo === 'pie' ? B.alto + 4 : Math.max(P.y, B.alto + 45), B.z); cameraRotX = lim(cameraRotX, -.4, .1); ui(); barr.x = 1e9;
  if (era === 'pie') { const g = PF.GA; isWalking = true; isParagliding = false; g.x = P.x; g.z = P.z; g.y = g.yp = P.y - 1; g.camY = g.y; g.aire = true; g.vy = 16; g.v = 14; g.yaw = cameraRotY; setModeUI('walk'); PF.voz(); }
  else { isWalking = false; if (PF.gato) PF.gato.grupo.visible = false; if (era === 'fly') { isParagliding = false; toggleParagliderMode(); } else setModeUI('free'); }
}
function elige(k) {              // tomar una galería: si no es la mía, el subsuelo se muda bajo otra boca del planeta
  st.k = k; st.lugar = 'galeria'; if (k !== B.k) {
    let m = null, md = 1e18; for (let r = 2; r < 6 && !m; r++) for (const b of alrededor(B.x, B.z, r)) { if (b.k !== k) continue; const d = Math.hypot(b.x - B.x, b.z - B.z); if (d > 1200 && d < md) { md = d; m = b; } }
    if (m) muda(m, k); else { const c = Object.assign({}, B); muda(c, k); } } ritmo(k);
}
function muda(b, k) { const a = off.clone(); abre(b, k); const d = off.clone().sub(a), P = camera.position, g = PF.GA; P.add(d); if (g.x !== undefined) { g.x += d.x; g.z += d.z; } g.y += d.y; g.yp += d.y; g.camY += d.y; if (PF.gato && PF.gato.S.y !== null) PF.gato.S.y += d.y; if (st.ojo) st.ojo.add(d); }
const manda = () => ({ w: !!(keys.KeyW || keys.ArrowUp) || JOY.la && JOY.ly < -.25, s: !!(keys.KeyS || keys.ArrowDown) || JOY.la && JOY.ly > .25, g: (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) - (JOY.la ? JOY.lx : 0), algo: JOY.la || JOY.ra || isMouseDown || performance.now() - VIEW.tMira < 1800 });
function dirige(tx, ty, tz, k) { const y = Math.atan2(-tx, -tz); if (Math.hypot(tx, tz) > .15) { const d = giro(y - cameraRotY) * k; cameraRotY += d; st.rol += (lim(d * 9, -.45, .45) - st.rol) * .08; } cameraRotX += (Math.asin(lim(ty, -.98, .98)) - cameraRotX) * k; }
function mueve(dt) {
  if (!listo) return false; const P = camera.position; st.veda -= dt; mundo(dt); if (!st.dentro) { busca(P); if (!B) return false; const d = Math.hypot(P.x - B.x, P.z - B.z); if (d < RB - 1.5 && P.y < B.alto + 5 && st.veda <= 0 && VIEW.birdness < .5 && !VIEW.eagle) entra(); else return st.guia ? guia(dt, P, d) : false; }
  const M = manda(), pie = st.modo === 'pie' && PF.gato; isWalking = !!pie; isParagliding = false; if (VIEW.target < 1) VIEW.target = 1; st.rol *= Math.exp(-dt * 2);
  if (st.lugar === 'pozo') {
    if (st.dir < 0) { st.v += ((pie ? 34 : 26) - st.v) * Math.min(1, dt * (pie ? .55 : .8)); } else { const falta = Caudal.activo && (Caudal.radio < 420 || TINTA.drawings.length === 0) && (st.espera += dt) < 9; st.v += ((falta ? 3 : 46) - st.v) * Math.min(1, dt * (falta ? 3 : 1.1)); }
    st.s += st.dir * st.v * dt; st.ox *= Math.exp(-dt * 1.6); st.oy *= Math.exp(-dt * 1.6); const i = lim(st.s / G.ds, 0, G.n), j = Math.min(G.n - 1, Math.floor(i)), f = i - j; gira(G.q[j].o, st.k, _p); gira(G.q[j + 1].o, st.k, _q); _p.lerp(_q, lim(f, 0, 1)); if (st.s > G.L) _p.y += st.s - G.L; st.i = j; gira(G.q[j].t, st.k, _t); P.copy(_p).add(off); P.x += st.ox; P.z += st.oy;
    if (M.g) cameraRotY += M.g * 1.4 * dt; if (!M.algo) dirige(_t.x * st.dir, _t.y * st.dir * (pie ? .55 : .92), _t.z * st.dir, Math.min(1, dt * 1.7));
    if (pie) { const g = PF.GA; g.x = P.x; g.z = P.z; g.y = g.yp = P.y - 1; g.camY = g.y; g.aire = true; g.vy = st.dir * st.v * .5; g.v = 7; if (Math.hypot(_t.x, _t.z) > .2) g.yaw += giro(Math.atan2(-_t.x * st.dir, -_t.z * st.dir) - g.yaw) * Math.min(1, dt * 3); PF.gatoEnAire(dt); }
    if (st.dir < 0 && st.s < G.sb - 5) { st.lugar = 'galeria'; if (pie) { const g = PF.GA; g.vy = -9; g.v = 11; g.aire = true; } } else if (st.dir > 0 && st.s > G.L + (pie ? 3 : 34)) { sale(); return true; }
    camera.rotation.order = 'YXZ'; camera.rotation.set(cameraRotX, cameraRotY, 0); return foco();
  }
  if (pie) {                      // el túnel guía la carrera: basta con avanzar
    st.calma = M.algo && !JOY.la || JOY.ra || M.g ? 0 : st.calma + dt; if (st.lugar === 'galeria' && st.calma > .35 && PF.GA.v > 1) { marco(st.i, st.k); const sg = -Math.sin(cameraRotY) * _t.x - Math.cos(cameraRotY) * _t.z >= 0 ? 1 : -1; cameraRotY += giro(Math.atan2(-_t.x * sg, -_t.z * sg) - cameraRotY) * Math.min(1, dt * 2.6); cameraRotX += (Math.asin(lim(_t.y * sg, -.9, .9)) * .75 - .04 - cameraRotX) * Math.min(1, dt * 2); }
    PF.andar(dt); local(P, _a); }
  else {
    const en = st.lugar === 'galeria'; if (M.g) { cameraRotY += M.g * 1.7 * dt; st.rol += (M.g * .35 - st.rol) * Math.min(1, dt * 4); } st.calma = M.algo ? 0 : st.calma + dt; const cp = Math.cos(cameraRotX); _d.set(-Math.sin(cameraRotY) * cp, Math.sin(cameraRotX), -Math.cos(cameraRotY) * cp); const meta = M.w ? (keys.ShiftLeft ? 62 : 46) : M.s ? 3 : en ? 25 : 12; st.v += (meta - st.v) * Math.min(1, dt * 1.6);
    if (en) { marco(st.i, st.k); const sg = _d.dot(_t) >= 0 ? 1 : -1; _q.copy(_t).multiplyScalar(sg); if (st.calma > .5) dirige(_q.x, _q.y, _q.z, Math.min(1, dt * 1.9)); _d.lerp(_q, .5).normalize(); }
    else if (!M.w && !M.s) st.v += (0 - st.v) * Math.min(1, dt * 2.2);      // en la sala nadie te da vuelta la cabeza: flotas y miras adonde quieras
    if (keys.KeyZ || keys.Space) _d.y += .6; if (keys.KeyX) _d.y -= .6; P.addScaledVector(_d, st.v * dt); local(P, _a);
  }
  if (st.lugar === 'galeria') {
    if (pie && PF.GA.y - off.y < PISO + 1 && Math.hypot(_a.x, _a.z) < 93) st.lugar = 'nucleo';
    else { const i = indice(_a, st.k, st.i, pie && !PF.GA.aire); st.i = i; const e = encierra(_a, st.k, i, pie ? 1.6 : 2.6, pie); st.s = i * G.ds + e; if (pie) { P.x = _a.x + off.x; P.z = _a.z + off.z; const g = PF.GA; g.x = P.x; g.z = P.z; } else P.copy(_a).add(off); if (st.s > G.sb) { st.lugar = 'pozo'; st.dir = 1; st.espera = 0; st.v = pie ? 9 : st.v; marco(st.i, st.k); _d.copy(P).sub(off).sub(_p); st.ox = _d.x; st.oy = _d.z; if (pie) PF.voz(); } else if (st.s <= .5 || Math.hypot(_a.x, _a.z) < 94) st.lugar = 'nucleo'; }
  } else {
    const q = puerta(_a), abierto = Math.abs(q.lat) < R0 * .72 && (pie || Math.abs(_a.y + 32) < R0 * .8); if (q.r > 97 && abierto) { st.i = 0; elige(q.k); return foco(); }
    if (!pie) { const l = _a.length(); if (l > 99 && !abierto) _a.multiplyScalar(99 / l); if (_a.y < PISO + 2.4) _a.y = PISO + 2.4; if (l < 36) _a.multiplyScalar(36 / Math.max(1, l)); P.copy(_a).add(off); } else if (q.r > (abierto ? 200 : 91)) { _a.x *= 91 / q.r; _a.z *= 91 / q.r; P.x = _a.x + off.x; P.z = _a.z + off.z; PF.GA.x = P.x; PF.GA.z = P.z; } st.s = 0;
  }
  camera.rotation.order = 'YXZ'; camera.rotation.set(cameraRotX, cameraRotY, 0); return foco();
}
function foco() { VIEW.focusX = B.x; VIEW.focusZ = B.z; return true; }
/* llévame: un toque y el planeta te acerca a la boca más próxima. Cualquier mando te lo devuelve */
function guia(dt, P, d) {
  const M = manda(); if (st.tG > .4 && (M.w || M.s || M.g || JOY.la)) { st.guia = false; return false; } st.tG += dt; const dx = B.x - P.x, dz = B.z - P.z; cameraRotY += giro(Math.atan2(-dx, -dz) - cameraRotY) * Math.min(1, dt * 2); if (VIEW.target < 1) VIEW.target = 1; VIEW.eagle = false;
  if (isWalking) { if (PF.gato) { const w = keys.KeyW, h = keys.ShiftLeft; keys.KeyW = true; keys.ShiftLeft = true; PF.andar(dt); keys.KeyW = w; keys.ShiftLeft = h; return true; } return false; }
  const v = Math.min(120, 9 + d * .55), k = d > .01 ? Math.min(1, v * dt / d) : 1; P.x += dx * k; P.z += dz * k; const h = Math.max(hz(P.x, P.z), hz(P.x + dx * .1, P.z + dz * .1), SEA_LEVEL), y = d > 14 ? Math.max(h, B.alto) + 14 + Math.min(110, d * .3) : B.bajo - 20; P.y += lim(y - P.y, -34 * dt, 60 * dt); cameraRotX += ((d < 60 ? -.95 : -.22) - cameraRotX) * Math.min(1, dt * 1.6); camera.rotation.order = 'YXZ'; camera.rotation.set(cameraRotX, cameraRotY, 0); return true;
}
function ve() { const t = performance.now(); if (!listo || st.dentro || !B || t - (st.toque || 0) < 350) return; st.toque = t; st.guia = !st.guia; st.tG = 0; }
function tecla() {               // T bajo tierra: del vuelo a las garras y de vuelta
  if (st.lugar === 'pozo') return; const P = camera.position; if (st.modo === 'pie') { st.modo = 'vuela'; isWalking = false; P.y += 3; if (PF.gato) PF.gato.grupo.visible = false; setModeUI('free'); st.v = 14; st.era = 'fly'; } else if (PF.gato) { st.modo = 'pie'; isWalking = true; setModeUI('walk'); PF.despierta(); const g = PF.GA; g.x = P.x; g.z = P.z; g.y = P.y - 1; g.yp = suelo(P.x, P.z); g.camY = g.y; g.aire = true; g.vy = -2; } ui();
}

/* ══ 3 · EL LATIDO ═════════════════════════════════════════════════════════ */
let io = 0, uB = 0, compas = -1;
function mundo(dt) {
  const n = PF.nivel, N = PF.nucleo, f = N && N.andando ? N.fase() : null, t = PF.W.uT.value; let b = n.bajo, g = n.golpe;
  if (!f && !(typeof radioConnected !== 'undefined' && radioConnected)) { const q = t * 1.05 % 1, l = Math.exp(-q * 9), m = q > .27 ? Math.exp(-(q - .27) * 9) * .7 : 0; g = Math.max(l, m) * .8; b = g * .7; if (q < uB) pulso(.7); uB = q; }      // en silencio, igual late
  X.uLat.value += (b - X.uLat.value) * Math.min(1, dt * 16); X.uGol.value += (g - X.uGol.value) * Math.min(1, dt * 22); X.uDia.value = 1 - PF.W.uNoche.value;
  const c = st.dentro ? COL[st.lugar === 'nucleo' ? (f ? Math.max(0, IDS.indexOf(f.ritmo)) : B.k) : st.k] : B ? COL[B.k] : COL[0]; X.uG1.value.lerp(c[0], Math.min(1, dt * 1.4)); X.uG2.value.lerp(c[1], Math.min(1, dt * 1.4));
  if (!st.dentro) { if (X.dib < 3 && TINTA.drawings.length > X.dib) texturas(); return; } X.uPas.value = f ? f.paso % 16 : 0; if (f && f.compas !== compas) { compas = f.compas; const d = X.uSeq.value.image.data; d.fill(0); f.c.ev.forEach(e => { const y = { bajo: 0, bat: e.k === 'bombo' ? 1 : e.k === 'caja' || e.k === 'aro' || e.k === 'tomb' ? 2 : 3, perc: 3, g1: 4, g2: 4, g3: 4, clav: 5, rhodes: 5, organo: 5, bronces: 6, barrito: 6, solo: 6 }[e.i]; if (y === undefined || e.a === 'x' || e.s > 15) return; const i = y * 16 + e.s; d[i] = Math.max(d[i], 255 * Math.min(1, e.v)); }); X.uSeq.value.needsUpdate = true; }
}
let tP = -9; function pulso(v) { const t = PF.W.uT.value; if (t - tP < .14) return; tP = t; X.uOn.value[io = (io + 1) % 6].set(t, v); }

/* ══ lo que se ve ══════════════════════════════════════════════════════════ */
const CIELO = new THREE.Color(0x05030a); let guardado = [];
function camaraPie(dt) {
  const P = camera.position, e = _vs.eye3; PF.camara(P, cameraRotY); if (st.lugar !== 'nucleo') { local(e, _a); const i = indice(_a, st.k, st.i, false); encierra(_a, st.k, i, 1.1, false); e.copy(_a).add(off); } else { local(e, _a); const r = Math.hypot(_a.x, _a.z); if (r > 96 && Math.abs(puerta(_a).lat) > R0 * .7) { e.x = off.x + _a.x * 96 / r; e.z = off.z + _a.z * 96 / r; } }
  _vs.m.lookAt(e, _vs.tgt, _vs.yUp); _vs.q3.setFromRotationMatrix(_vs.m); const t = smoothstep(0, 1, VIEW.b - 1); _vs.eye.lerpVectors(e, P, t); _vs.q.copy(_vs.q3).slerp(_vs.quat, t);
}
function dibuja(dt) {
  VIEW.b += (VIEW.target - VIEW.b) * Math.min(1, dt * 3); VIEW.b = Math.max(1, VIEW.b); VIEW.birdness = 0; const P = camera.position, pie = st.modo === 'pie' && PF.gato, pos = P.clone(), qu = camera.quaternion.clone(); _vs.pos.copy(P); _vs.quat.copy(qu);
  if (pie) camaraPie(dt); else { _vs.eye.copy(P); _vs.q.setFromEuler(_vs.eLook.set(cameraRotX, cameraRotY, st.rol, 'YXZ')); }
  const hondo = st.lugar !== 'pozo' && st.s < G.sb - 26, dy = lim((off.y + ALTO - P.y) / 70, 0, 1); CURV_U.value = CURVATURE * (1 - dy) * (hondo ? 0 : 1); if (camera.near !== .12) { camera.near = .12; camera.updateProjectionMatrix(); }
  if (pie) try { kpEcoFrame(dt, _vs.pos, cameraRotY, 0, 3, 1, 0); } catch (_) {} AV.root.visible = !!pie && VIEW.b < 1.85;
  P.copy(_vs.eye); camera.quaternion.copy(_vs.q); X.uOjo.value.copy(_vs.eye); ver(_vs.eye); polvo.visible = dy > .3;
  sunLight.intensity *= 1 - dy * .86; moonLight.intensity *= 1 - dy * .8; ambientLight.intensity = ambientLight.intensity * (1 - dy) + dy * (.75 + X.uLat.value * .35); const bg = scene.background; PF.antesDeDibujar(_vs.eye, 0);
  if (hondo) { guardado.length = 0; const si = new Set([grupo, polvo, AV.root, PF.gato && PF.gato.grupo, ...PF.alSuelo()]); for (const o of scene.children) if (o.visible && !o.isLight && !si.has(o)) { o.visible = false; guardado.push(o); } scene.background = CIELO; }
  renderer.render(scene, camera); if (hondo) { guardado.forEach(o => { o.visible = true; }); scene.background = bg; } P.copy(pos); camera.quaternion.copy(qu); st.hondo = hondo;
}
function ver(ojo) {              // qué trozos de túnel se dibujan: solo los que se pueden ver
  if (!listo) return; const sup = !st.dentro, d = B && sup ? Math.hypot(ojo.x - B.x, ojo.z - B.z) : 0; grupo.visible = !sup || (!!B && d < 900 && VIEW.birdness < .98); if (!sup) st.ojo = st.ojo || null;
  st.mallas.forEach((M, k) => M.t.forEach((m, t) => { m.visible = sup ? k === (B && B.k) && t === 2 : st.lugar === 'nucleo' ? t === 0 : k === st.k ? (t === 0 ? st.s < G.L * .72 : t === 1 ? true : st.s > G.L * .36) : t === 0 && st.s < 60; })); const cen = !sup && (st.lugar === 'nucleo' || st.s < G.L * .3); [nucleo, halo, ...cascos].forEach(o => { o.visible = cen; }); grupo.children.forEach(o => { if (o.material === mSala || o.material === mPiso) o.visible = cen; });
  cascos.forEach(o => { o.rotation.y += o.userData.w * .0035; o.rotation.x = Math.sin(X.uT.value * .11 * o.userData.w) * .5; }); if (labioM) labioM.visible = sup ? d < 2200 : !st.hondo; faros.visible = sup || !st.hondo;
}
function superficie(ojo) { if (listo) { polvo.visible = false; ver(ojo); } }

/* ══ puesta en marcha ══════════════════════════════════════════════════════ */
function abreTodo() {            // después del Caudal: el telar ya tiene su propia copia del relieve, sin hoyos
  arma(); base = noise.get; noise.get = function (x, z) { const h = base.call(noise, x, z); if (crudo || !B || st.dentro) return h; const a = x - B.x, b = z - B.z; return a * a + b * b < (RB - 2.4) * (RB - 2.4) ? off.y + ALTO - 60 : h; };
  const b = $('btn-hondo'); if (b) b.addEventListener('click', e => { e.stopPropagation(); ve(); }); const m = $('mb-hondo'); if (m) holdBtn('mb-hondo', ve, null);
  window.addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) ve(); }); listo = true; X.uG1.value.copy(COL[1][0]); X.uG2.value.copy(COL[1][1]); try { renderer.compile(scene, camera); } catch (_) {}
}
return { abre: abreTodo, mueve, dibuja, superficie, tecla, ve, pulso, suelo, st, G, COL, IDS, get dentro() { return st.dentro; }, get boca() { return B; }, get cerca() { return cerca; }, get off() { return off; }, get lejania() { return st.lugar === 'nucleo' ? 0 : lim(st.s / G.L, 0, 1); }, set crudo(v) { crudo = v; }, X };
})();
