/* LA MÚSICA DE LAS ESFERAS · las auroras
   Ocho estelas rodean el cielo, una por familia de instrumentos, de los graves (cerca del horizonte) a los cristales (arriba).
   Cada nota nace como luz en un punto de su estela y viaja por ella: lo que se ve pasar es lo que acaba de sonar.
   La altura de la estela sigue la altura de la nota; el brillo, la fuerza; el destello, el ataque.
   Sirve en cualquier escena de Three.js, de r128 en adelante: una sola llamada de dibujo, siempre detrás de todo.

     const a = Auroras.crear(THREE); escena.add(a.obj);
     a.nota('v1', 69, .7, 1.2, 0);     // instrumento, altura MIDI, fuerza 0..1, segundos que dura, segundos hasta que suena
*/
(function (G) {
'use strict';
const FILA = { cb: 0, tu: 0, og: 0, ti: 1, pc: 1, vc: 2, bn: 2, hn: 3, tb: 3, tp: 3, va: 4, cl: 4, ob: 4, rec: 4, ch: 5, v1: 6, v2: 6, vs: 6, fl: 7, pic: 7, gk: 7, cm: 7, hp: 7, pn: 7, gl: 7, xe: 7 };
const RANGO = [[28, 55], [36, 60], [36, 69], [41, 77], [50, 84], [48, 81], [55, 96], [55, 100]];
const COLOR = [[.95, .28, .20], [1, .48, .16], [.98, .62, .30], [1, .80, .32], [.36, .95, .62], [.70, .52, 1], [.20, .92, .80], [.45, .80, 1]], W = 256, N = 8, PASO = 1 / 24;
/* el color puro de cada nota: su frecuencia subida cuarenta octavas, hasta caer en la luz visible (la cuenta está en harmonia.js) */
const LUZ = [[0.06,1,0.373],[0.06,1,0.969],[0.06,0.072,1],[0.243,0.06,1],[0.327,0.06,1],[0.294,0.06,1],[0.691,0.041,0.075],[0.838,0.05,0.091],[0.977,0.059,0.106],[1,0.06,0.084],[1,0.342,0.06],[0.122,1,0.06]];
const VS = `uniform sampler2D uH;uniform float uC,uT,uY,uAlza,uAlto;varying vec3 vP;varying vec4 vN;varying float vF;
void main(){float u=position.x,v=position.y,f=position.z,s=abs(u-.5)*2.;vec4 h=texture2D(uH,vec2(uC-s*.93,(f+.5)/8.));float t=uT*.06,az=f*2.39996+uT*.004+(u-.5)*6.2832*(.86+.1*sin(f*5.));vP=vec3(az,v,s);
 az+=sin(az*3.+t*5.+f*1.7)*.10+sin(az*7.-t*7.+f)*.036+sin(az*19.+t*13.+f*3.)*.009*(1.+3.*h.r);
 float el=uAlza+.05+.088*f+.10*sin(az*2.+t*3.+f*2.1)+.045*sin(az*5.-t*4.+f)+(h.g-.5)*.34*h.r;el+=v*uAlto*(.17+.07*sin(az*4.+f+t*2.)+.40*h.r+.10*h.b);el=min(el,1.52);
 vec3 d=vec3(cos(el)*sin(az),sin(el)*uY,cos(el)*cos(az));vN=h;vF=f;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d*100.,1.);gl_Position.z=gl_Position.w*.99999;}`;
const FS = `precision highp float;uniform float uT,uF,uB;uniform vec3 uK[8];varying vec3 vP;varying vec4 vN;varying float vF;
float hh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){float az=vP.x,v=clamp(vP.y,0.,1.),s=clamp(vP.z,0.,1.),e=vN.r,k=vN.b,t=uT;vec3 c=uK[0];for(int i=1;i<8;i++)c=mix(c,uK[i],step(float(i)-.5,vF));
 float r=.20+.40*nn(vec2(az*21.+vF*9.,t*.35))+.36*nn(vec2(az*62.,t*.8+v*.6)),fi=nn(vec2(az*190.+vF*5.,t*1.1)),ff=nn(vec2(az*430.,t*1.7+vF)),g0=1.;r+=(.55*fi*fi+.42*ff*ff*ff)*(.45+.55*e);float g=g0*smoothstep(.32,.78,nn(vec2(az*1.7+vF*7.3,t*.05+vF)));
 float p=smoothstep(0.,.011,v)*(pow(1.-v,2.1)+1.15*exp(-v*19.)),I=p*r*(uB*(.25+.75*g)+e*.95+k*.75*exp(-v*5.))*pow(max(0.,1.-s),.65)*(1.-smoothstep(.93,1.,s));
 vec3 q=mix(mix(vec3(.16,1.,.60),c,.30+.62*smoothstep(.03,.35,e)),vec3(.42,.24,.95),smoothstep(.25,1.,v)*.62);q+=vec3(1.,.95,.85)*k*exp(-v*13.)*.55;
 gl_FragColor=vec4(clamp(q*I*uF,0.,4.),1.);}`;
const X = { FILA };
X.crear = (THREE, o = {}) => {
  const seg = o.segmentos || (/Android|iPhone|iPad/i.test(navigator.userAgent) ? 220 : 420), P = [], ix = []; for (let f = 0; f < N; f++) for (let i = 0; i <= seg; i++) { P.push(i / seg, 0, f, i / seg, 1, f); if (i < seg) { const a = (f * (seg + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setIndex(ix);
  const d = new Uint8Array(W * N * 4), tx = new THREE.DataTexture(d, W, N, THREE.RGBAFormat, THREE.UnsignedByteType); tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.ClampToEdgeWrapping; tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.generateMipmaps = false; tx.needsUpdate = true;
  const U = { uH: { value: tx }, uC: { value: 0 }, uT: { value: Math.random() * 400 }, uF: { value: o.fuerza ?? 1 }, uB: { value: o.reposo ?? .085 }, uAlza: { value: o.alza || 0 }, uAlto: { value: o.alto || 1 }, uK: { value: COLOR.map(c => new THREE.Vector3(...c)) } }, obj = new THREE.Group(), mat = y => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...U, uY: { value: y } }, transparent: true, depthWrite: false, depthTest: o.profundidad !== false, side: THREE.DoubleSide, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const E = Array.from({ length: N }, () => ({ e: 0, p: .5, k: 0, v: [] })); let cola = [], cab = 0, ac = 0, ult = 0; const A = { obj, uni: U, nivel: { bajo: 0, medio: 0, agudo: 0, golpe: 0 } };
  A.nota = (id, p, v, dura, en) => { const f = typeof id === 'number' ? id : FILA[id] ?? 7; if (cola.length < 900) cola.push([performance.now() / 1000 + (en || 0), f, p, v, dura || .3]); };
  A.calla = () => { cola = []; E.forEach(x => { x.v = []; }); };
  A.avanza = dt => { dt = Math.min(.25, dt); const h = performance.now() / 1000, L = A.nivel; U.uT.value += dt; if (cola.length) cola = cola.filter(n => { if (n[0] > h) return true; if (h - n[0] < 1) { const x = E[n[1]], r = RANGO[n[1]]; x.v.push([n[0] + n[4], n[3]]); if (x.v.length > 24) x.v.shift(); x.q = Math.max(0, Math.min(1, (n[2] - r[0]) / (r[1] - r[0]))); if (o.espectro !== false) { const l = LUZ[((n[2] % 12) + 12) % 12]; x.c = COLOR[n[1]].map((q, i) => q * .22 + l[i] * .78); } x.k = Math.max(x.k, n[3] * (n[1] === 1 ? 1 : .8)); if (n[1] === 1 && n[3] > .5) L.golpe = 1; } return false; });
    { const g = 1 - Math.exp(-dt * 2.2); E.forEach((x, i) => { if (!x.c) return; const u = U.uK.value[i]; u.x += (x.c[0] - u.x) * g; u.y += (x.c[1] - u.y) * g; u.z += (x.c[2] - u.z) * g; }); }
    ac += dt; let hizo = 0; while (ac >= PASO) { ac -= PASO; cab = (cab + 1) % W; hizo = 1; for (let f = 0; f < N; f++) { const x = E[f]; let m = 0; if (x.v.length) x.v = x.v.filter(n => { if (n[0] < h) return false; m += n[1] * n[1]; return true; }); m = Math.min(1, Math.sqrt(m) * .95); x.e += (m - x.e) * (m > x.e ? .42 : .085); x.p += ((x.q ?? .5) - x.p) * .12; const i = (f * W + cab) * 4; d[i] = x.e * 255; d[i + 1] = x.p * 255; d[i + 2] = Math.min(1, x.k) * 255; d[i + 3] = 255; x.k *= .74; } }
    if (hizo) tx.needsUpdate = true; U.uC.value = (cab - .5 + ac / PASO) / W; const s = (k, a) => { L[k] += (Math.min(1, a) - L[k]) * Math.min(1, dt * 8); }; s('bajo', Math.max(E[0].e, E[1].e, E[2].e * .7)); s('medio', Math.max(E[3].e, E[4].e, E[5].e)); s('agudo', Math.max(E[6].e, E[7].e)); L.golpe *= Math.exp(-dt * 5); };
  const pon = y => { const m = new THREE.Mesh(geo, mat(y)); m.frustumCulled = false; m.renderOrder = o.orden ?? -50; m.raycast = () => { }; m.name = 'estelas-esferas'; obj.add(m); return m; }; pon(1); if (o.espejo) pon(-1);
  /* se mueve sola: la primera vez que se dibuja en cada cuadro */
  obj.children[0].onBeforeRender = () => { const h = performance.now(); if (h - ult < 6) return; A.avanza(ult ? (h - ult) / 1000 : .016); ult = h; };
  A.suelta = () => { obj.parent && obj.parent.remove(obj); geo.dispose(); tx.dispose(); obj.children.forEach(m => m.material.dispose()); }; return A;
};

/* ═══ El cielo propio: noche austral, cordillera y un lago que devuelve la luz ═══ */
X.cielo = (THREE, lienzo, o = {}) => {
  const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }), movil = /Android|iPhone|iPad/i.test(navigator.userAgent), esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .1, 400), A = X.crear(THREE, { fuerza: 1.15, ...o }); let pr = Math.min(devicePixelRatio || 1, movil ? 1.6 : 2); if (pr < 1.3 && !movil) pr = 1.3; R.setClearColor(0x03060c, 1); R.autoClear = true;
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { iP: { value: new THREE.Matrix4() }, iV: { value: new THREE.Matrix3() }, uT: A.uni.uT, uN: { value: 0 }, uPx: { value: .001 } }, vertexShader: 'uniform mat4 iP;uniform mat3 iV;varying vec3 d;void main(){vec4 q=iP*vec4(position.xy,1.,1.);d=iV*(q.xyz/q.w);gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `precision highp float;uniform float uT,uN,uPx;varying vec3 d;float hh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec3 r=normalize(d);float a=atan(r.x,r.z),e=abs(r.y);vec3 c=mix(vec3(.014,.045,.062),vec3(.006,.010,.026),smoothstep(0.,.55,e));/* cada estrella es un punto redondo de verdad: se mide el ángulo entre la mirada y su dirección, en pixeles */ for(int k=0;k<2;k++){float m=k==0?30.:62.,el=asin(clamp(r.y,-1.,1.)),j=floor(el*m/1.5708),ec=(j+.5)*1.5708/m,nc=max(4.,floor(4.*m*cos(ec))),u=(a/6.28318+.5)*nc,i=floor(u);vec2 id=vec2(i+float(k)*71.,j+17.);float n=hh(id);if(n>.80){float b=pow((n-.80)/.20,2.),z=ec+(hh(id+3.1)-.5)*1.1/m,x=((i+.25+.5*hh(id+7.7))/nc-.5)*6.28318;vec3 s=vec3(cos(z)*sin(x),sin(z),cos(z)*cos(x));float q=length(r-s)/uPx,ra=.75+1.05*b;c+=mix(vec3(.72,.84,1.),vec3(1.,.90,.76),hh(id+1.3))*(1.-smoothstep(ra-.5,ra+.6,q))*(.16+.95*b)*(.75+.25*sin(uT*(1.+2.*b)+n*90.));}}
if(r.y<0.)c=c*.55+vec3(.0,.008,.012);c+=vec3(.05,.12,.11)*exp(-e*22.)*(.5+uN);gl_FragColor=vec4(c,1.);}` })); fondo.frustumCulled = false; fondo.renderOrder = -100; esc.add(fondo); esc.add(A.obj);
  /* las estelas se reflejan: el mismo cielo al revés, quebrado por el agua */
  { const m = new THREE.Mesh(A.obj.children[0].geometry, A.obj.children[0].material.clone()); m.material.uniforms = { ...A.uni, uY: { value: -1 }, uF: { value: .34 } }; m.material.fragmentShader = m.material.fragmentShader.replace('gl_FragColor=vec4(clamp(q*I*uF,0.,4.),1.);', 'gl_FragColor=vec4(q*I*uF*(.55+.45*sin(gl_FragCoord.y*.55+sin(az*40.+t*1.3)*2.2+t*1.6)),1.);'); m.frustumCulled = false; m.renderOrder = -49; esc.add(m); }
  const cerro = (r, h, c, sm, y) => { const p = [], n = 300, k = a => { let s = 0, w = 1; for (let i = 0; i < 6; i++) { s += w * Math.abs(Math.sin(a * (1.5 + sm % 3) * Math.pow(1.93, i) + sm * (i + 1))); w *= .5; } return s / 1.9; }; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, b = Math.min(1, Math.min(i, n - i) / 14), x = Math.sin(a) * r, z = Math.cos(a) * r, al = h * (.18 + .82 * k(a) * b); p.push(x, -.02, z, x, al, z, x, -al * .8 * y, z); } const ix = []; for (let i = 0; i < n; i++) { const a = i * 3; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a, a + 3, a + 2, a + 2, a + 3, a + 5); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; esc.add(m); }; cerro(120, 15, 0x040b10, 2, 1); cerro(90, 7.5, 0x02060a, 5, 1);
  let gi = o.giro ?? 0, al = .33, vg = 0, dn = null, w0 = 0, h0 = 0, lento = 0, ult = 0; const m4 = new THREE.Matrix4();
  lienzo.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; try { lienzo.setPointerCapture(e.pointerId); } catch (x) { } }); lienzo.addEventListener('pointermove', e => { if (!dn) return; gi += (e.clientX - dn[0]) * .0035; al = Math.max(-.12, Math.min(1.15, al + (e.clientY - dn[1]) * .003)); vg = 0; dn = [e.clientX, e.clientY]; }); ['pointerup', 'pointercancel'].forEach(k => lienzo.addEventListener(k, () => { dn = null; }));
  A.pinta = dt => { const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return; if (w !== w0 || h !== h0) { w0 = w; h0 = h; R.setPixelRatio(pr); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 78 : 58; cam.updateProjectionMatrix(); fondo.material.uniforms.uPx.value = cam.fov * Math.PI / 180 / (h * pr); }
    const t = performance.now(), q = t - ult; ult = t; if (q > 45 && q < 400) lento++; else lento = Math.max(0, lento - .4); if (lento > 26 && pr > .85) { pr = Math.max(.85, pr * .82); lento = 0; w0 = 0; }
    if (!dn) { vg += (.012 - vg) * Math.min(1, dt); gi += vg * dt; } cam.position.set(0, 1.4, 0); cam.rotation.set(0, 0, 0, 'YXZ'); cam.rotation.order = 'YXZ'; cam.rotation.y = gi; cam.rotation.x = al; cam.updateMatrixWorld(); fondo.material.uniforms.iP.value.copy(cam.projectionMatrixInverse); fondo.material.uniforms.iV.value.setFromMatrix4(cam.matrixWorld); fondo.material.uniforms.uN.value = A.nivel.medio * .6 + A.nivel.bajo * .5; R.render(esc, cam); };
  A.fin = () => { A.suelta(); R.dispose(); }; A.R = R; return A;
};
G.Auroras = X;
})(typeof window !== 'undefined' ? window : globalThis);
