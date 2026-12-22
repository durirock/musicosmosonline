/* ══════════════════════════════════════════════════════════════════════════
   6b · la cabaña de Jack por dentro (primera persona)
   el fuego y el sillón que lo mira, la pipa (su humo se enrosca, hace argollas y se deshace),
   el brasero con la parrilla, la carne y el mate, el escritorio con la bitácora y el IDIL,
   la guitarra vieja, la radio que enciende el blues, y una ventana que muestra el mundo
   (pintado: un cuadro vivo que no gasta lo que gastaría el bosque de verdad)
   ══════════════════════════════════════════════════════════════════════════ */
const CASA = { scene: null, cam: null, yaw: 0, pitch: 0, pos: new THREE.Vector3(0, 1.62, 2.4), sentado: false, sk: 0, luz: null, llamas: [], crepT: 0, fumarT: 0, brasa: 0,
  clic: [], puntos: [], carne: { coc: 0, lado: 0, giro: 0, m: null }, mateT: 0, radio: null, humo: null };
const CW = 8, CD = 7, CH = 3.2;   // ancho (x), fondo (z), alto
const CASA_POS = { fuego: [0, -CD / 2 + .62], sillon: [.95, -1.25], taburete: [1.72, -1.45], brasero: [-.12, -1.05], banco: [.28, -1.02], escritorio: [-CW / 2 + .36, .55], radio: [CW / 2 - .3, -.45], guitarra: [CW / 2 - .22, 2.35], carta: [CW / 2 - .06, 1.0] };
/* el humo: partículas con un campo de remolinos; las argollas son anillos que avanzan, se abren y se deshacen */
const HUMO = { n: 900, i: 0 };
function crearHumo(Sc) {
  const n = HUMO.n; HUMO.P = new Float32Array(n * 3); HUMO.V = new Float32Array(n * 3); HUMO.age = new Float32Array(n).fill(99); HUMO.life = new Float32Array(n); HUMO.tipo = new Uint8Array(n); HUMO.ring = new Float32Array(n * 12);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(HUMO.P, 3)); HUMO.aA = new THREE.BufferAttribute(new Float32Array(n), 1); HUMO.aS = new THREE.BufferAttribute(new Float32Array(n), 1); HUMO.aR = new THREE.BufferAttribute(new Float32Array(n), 1);
  g.setAttribute('aA', HUMO.aA); g.setAttribute('aS', HUMO.aS); g.setAttribute('aR', HUMO.aR);
  // una bocanada suave: ruido fractal con borde que se deshilacha
  const tex = canvasTex((x, s) => { const im = x.createImageData(s, s), R = rngT(77), G = []; for (let i = 0; i < 64 * 64; i++) G.push(R());
    const vn = (u, v) => { const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, a = (p, q) => G[((p & 63) + (q & 63) * 64)]; const su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv); return lerp(lerp(a(i, j), a(i + 1, j), su), lerp(a(i, j + 1), a(i + 1, j + 1), su), sv); };
    for (let y = 0; y < s; y++) for (let xx = 0; xx < s; xx++) { const u = xx / s * 2 - 1, v = y / s * 2 - 1, r = Math.hypot(u, v); let f = 0, A = .5, F = 3; for (let o = 0; o < 5; o++) { f += vn(xx / s * F * 4 + o * 9, y / s * F * 4 + o * 5) * A; A *= .5; F *= 2; }
      const a = clamp((1 - r) * 1.6 - .2, 0, 1) * clamp(f * 1.9 - .45, 0, 1); const k = (y * s + xx) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255; }
    x.putImageData(im, 0, 0); }, 128);
  HUMO.u = { uMap: { value: tex }, uPx: { value: 600 }, uFuego: { value: new THREE.Vector3() }, uFI: { value: 1 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: HUMO.u,
    vertexShader: `attribute float aA,aS,aR;uniform float uPx;uniform vec3 uFuego;varying float vA,vR,vL;void main(){vA=aA;vR=aR;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(aS*uPx/-mv.z,1.,220.);vA*=smoothstep(.08,.3,-mv.z);
      vL=1./(1.+dot(position-uFuego,position-uFuego)*.08);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform sampler2D uMap;uniform float uFI;varying float vA,vR,vL;void main(){vec2 c=gl_PointCoord-.5;float cs=cos(vR),sn=sin(vR);c=mat2(cs,-sn,sn,cs)*c+.5;float a=texture2D(uMap,c).a*vA;
      vec3 col=mix(vec3(.5,.52,.56),vec3(.92,.74,.58),clamp(vL*uFI*.75,0.,1.));gl_FragColor=vec4(col,a);}` });
  HUMO.pts = new THREE.Points(g, m); HUMO.pts.frustumCulled = false; HUMO.pts.renderOrder = 9; Sc.add(HUMO.pts);
}
const _hu = new THREE.Vector3(), _hv = new THREE.Vector3(), _hw = new THREE.Vector3();
function emitir(tipo, x, y, z, vx, vy, vz, vida) { const i = HUMO.i; HUMO.i = (i + 1) % HUMO.n; HUMO.P.set([x, y, z], i * 3); HUMO.V.set([vx, vy, vz], i * 3); HUMO.age[i] = 0; HUMO.life[i] = vida; HUMO.tipo[i] = tipo; HUMO.aR.setX(i, Math.random() * 6.28); return i; }
/* una argolla: centro, dirección, radio que crece; cada partícula guarda su ángulo en el anillo */
function argolla(o, dir, R0, vel) { _hu.set(0, 1, 0).cross(dir); if (_hu.lengthSq() < 1e-4) _hu.set(1, 0, 0); _hu.normalize(); _hv.copy(dir).cross(_hu).normalize(); const m = 84;
  for (let k = 0; k < m; k++) { const i = emitir(2, o.x, o.y, o.z, 0, 0, 0, 5.5 + Math.random()), r = HUMO.ring, b = i * 12;
    r[b] = o.x; r[b + 1] = o.y; r[b + 2] = o.z; r[b + 3] = dir.x * vel; r[b + 4] = dir.y * vel; r[b + 5] = dir.z * vel; r[b + 6] = k / m * 6.2832 + (Math.random() - .5) * .05; r[b + 7] = R0; r[b + 8] = Math.random() * 6.28; r[b + 9] = _hu.x; r[b + 10] = _hu.y; r[b + 11] = _hu.z; } }
/* el campo de remolinos (barato: senos cruzados que cambian con el tiempo) */
function remolino(x, y, z, t, out) { out.x = Math.sin(y * 7.1 + t * .9) + Math.sin(z * 11.3 - t * 1.3) * .6 + Math.sin((y + z) * 23. + t * 2.1) * .3;
  out.y = Math.sin(z * 6.7 + t * .7) * .5 + Math.sin(x * 9.7 + t * 1.1) * .4; out.z = Math.sin(x * 8.3 - t * .8) + Math.sin(y * 12.1 + t * 1.6) * .6 + Math.sin((x - y) * 21. - t * 1.9) * .3; return out; }
function moverHumo(dt) { const P = HUMO.P, V = HUMO.V, T = S.T, rr = HUMO.ring;
  for (let i = 0; i < HUMO.n; i++) { const a = HUMO.age[i]; if (a > HUMO.life[i]) { if (a < 90) { HUMO.aA.setX(i, 0); HUMO.age[i] = 99; } continue; }
    const age = a + dt; HUMO.age[i] = age; const b = i * 3, u = age / HUMO.life[i], tp = HUMO.tipo[i];
    if (tp === 2) {   // argolla: avanza frenando, se abre, sube un poco; el anillo rueda sobre sí mismo y al final se deshilacha
      const c = i * 12, k = 1.6, d = (1 - Math.exp(-age * k)) / k, cx = rr[c] + rr[c + 3] * d, cy = rr[c + 1] + rr[c + 4] * d + age * age * .012, cz = rr[c + 2] + rr[c + 5] * d;
      const R = rr[c + 7] + age * .032 + age * age * .002, ph = rr[c + 6]; _hu.set(rr[c + 9], rr[c + 10], rr[c + 11]); _hw.set(rr[c + 3], rr[c + 4], rr[c + 5]).normalize(); _hv.copy(_hw).cross(_hu);
      const cs = Math.cos(ph), sn = Math.sin(ph), rx = _hu.x * cs + _hv.x * sn, ry = _hu.y * cs + _hv.y * sn, rz = _hu.z * cs + _hv.z * sn, ps = rr[c + 8] + age * 5.5, tr = .011 + age * .006;
      remolino(cx * 1.3, cy * 1.3, cz * 1.3, T, _hw); const tur = Math.max(0, age - 1.4) * .05 * (1 + age * .25);
      P[b] = cx + rx * (R + Math.cos(ps) * tr) + _hw.x * tur; P[b + 1] = cy + ry * (R + Math.cos(ps) * tr) + Math.sin(ps) * tr + _hw.y * tur; P[b + 2] = cz + rz * (R + Math.cos(ps) * tr) + _hw.z * tur;
      HUMO.aS.setX(i, .038 + age * .026); HUMO.aA.setX(i, sst(0, .12, age) * (1 - sst(.45, 1, u)) * .3); continue; }
    // hilo de la pipa (0) y bocanada (1): suben laminares y al rato se rompen en remolinos, como en la vida real
    remolino(P[b] * 2.2, P[b + 1] * 2.2, P[b + 2] * 2.2, T, _hw); const lam = tp === 0 ? sst(.6, 2.2, age) : sst(.2, 1.2, age), amp = (tp === 0 ? .2 : .14) * lam;
    const drag = tp === 1 ? Math.exp(-dt * 1.3) : Math.exp(-dt * .6); V[b] = V[b] * drag + _hw.x * amp * dt; V[b + 1] = V[b + 1] * drag + (tp === 0 ? .085 : .06) * dt + _hw.y * amp * .5 * dt; V[b + 2] = V[b + 2] * drag + _hw.z * amp * dt;
    P[b] += V[b] * dt; P[b + 1] += V[b + 1] * dt; P[b + 2] += V[b + 2] * dt;
    const s0 = tp === 0 ? .01 : .035; HUMO.aS.setX(i, s0 + age * (tp === 0 ? .014 + lam * .03 : .055)); HUMO.aR.setX(i, HUMO.aR.getX(i) + dt * (_hw.x * .3));
    HUMO.aA.setX(i, (tp === 0 ? .075 : .085) * sst(0, .15, age) * (1 - sst(.3, 1, u)) * (tp === 0 ? 1 - lam * .35 : 1)); }
  HUMO.pts.geometry.attributes.position.needsUpdate = true; HUMO.aA.needsUpdate = HUMO.aS.needsUpdate = HUMO.aR.needsUpdate = true; }

/* la ventana: un cuadro vivo con profundidad (cielo, luna con su fase, cordillera, bosque y araucarias cercanas) */
function matVentana() { return new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uZen: UF.uZen, uHor: UF.uHor, uNight: UF.uNight, uFase: UF.uFase, uFI: HUMO.u.uFI },
  vertexShader: `varying vec3 vL;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vL=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform float uTime,uNight,uFase,uFI;uniform vec3 uZen,uHor;varying vec3 vL;varying vec2 vUv;${NOISE2}
    float sierra(float x,float s){return vn2(vec2(x*s,1.3))*.6+vn2(vec2(x*s*2.3,4.1))*.28+vn2(vec2(x*s*5.,7.))*.12;}
    void main(){vec2 p=(vUv-.5)*vec2(1.5,1.05);vec3 d=normalize(-vL);float dz=max(-d.z,.05);vec2 dir=d.xy/dz;
      vec2 sk=p+dir*3.;float h=sk.y*.35+.15;vec3 c=mix(uHor,uZen,clamp(h*1.6,0.,1.))*1.15;
      // estrellas y la luna con su fase
      vec2 st=floor(sk*90.);float e=step(.985,hh2(st))*uNight*(.5+.5*sin(uTime*2.+hh2(st+3.)*40.));c+=vec3(e)*.9;
      vec2 mp=sk-vec2(.35,.42);float md=length(mp);float th=uFase*6.2832;float lit=smoothstep(-.03,.03,mp.x*sin(th)/max(md,1e-3)*.9-cos(th)*.9+.0);
      float disco=smoothstep(.075,.068,md);c=mix(c,vec3(.95,.93,.85)*(.25+.75*lit)*(.4+uNight*.8),disco*(.35+uNight*.65));c+=vec3(.6,.65,.75)*exp(-md*9.)*.25*uNight;
      // cordillera lejana, nevada
      vec2 q1=p+dir*1.2;float y1=-.05+sierra(q1.x+7.,1.6)*.32;if(q1.y<y1){float nieve=smoothstep(y1-.05,y1-.01,q1.y)*step(.12,y1);c=mix(mix(uHor,uZen,.3)*.55+vec3(.05,.07,.11)*uNight,vec3(.85,.88,.95)*(.35+.65*(1.-uNight)),nieve*.8);}
      // el lago, que refleja el cielo
      vec2 q2=p+dir*.6;if(q2.y<-.2){float o=sin(q2.x*60.+uTime)*.004;c=mix(uHor,uZen,.35)*.7+vec3(.8,.8,.7)*exp(-length(vec2(q2.x-.35+o,(q2.y+.2)*3.))*12.)*.3*uNight;}
      // la orilla de bosque
      vec2 q3=p+dir*.35;float y3=-.18+vn2(vec2(q3.x*14.,2.))*.08+vn2(vec2(q3.x*40.,5.))*.03;if(q3.y<y3)c=mix(uHor,uZen,.5)*.12+vec3(.02,.04,.03)+vec3(.01,.02,.03)*uNight;
      // dos araucarias cerca
      vec2 q4=p+dir*.1;for(int k=0;k<2;k++){float ax=k==0?-.52:.58;float dx=q4.x-ax;float tr=step(abs(dx),.012)*step(q4.y,.38);float cp=0.;for(int j=0;j<5;j++){float yy=.38-float(j)*.07;cp=max(cp,step(abs(q4.y-yy),.012+abs(dx)*.05)*step(abs(dx),.16-float(j)*.012));}
        cp=max(cp,step(length(vec2(dx,(q4.y-.42)*1.5)),.07));if(tr+cp>0.)c=mix(uHor,uZen,.5)*.06;}
      // el vidrio: un reflejo tibio del fuego y algo de vaho
      float fr=pow(1.-dz,2.);c+=vec3(1.,.55,.25)*(.03+fr*.12)*uFI;c=mix(c,vec3(.25,.22,.2),.08*smoothstep(.2,.6,vn2(vUv*8.+uTime*.02)));
      gl_FragColor=vec4(c,1.);}` }); }

function construirCasa() {
  const Sc = new THREE.Scene(); Sc.background = new THREE.Color(0x0b0705); Sc.fog = new THREE.FogExp2(0x0b0705, .03); CASA.scene = Sc;
  CASA.cam = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, .03, 60); CASA.cam.rotation.order = 'YXZ'; Sc.add(CASA.cam);
  Sc.add(new THREE.HemisphereLight(0xb09c84, 0x3a2a1e, 1.35)); { const f = new THREE.PointLight(0xffc890, .55, 9, 1.2); f.position.set(.5, 2.6, .6); Sc.add(f); }
  crearHumo(Sc);
  const madera = texMadera(); madera.wrapS = madera.wrapT = THREE.RepeatWrapping; madera.repeat.set(4, 2.4);
  const tabl = canvasTex((x, s2) => { const R = rngT(31), n = 6, w = s2 / n; for (let i = 0; i < n; i++) { const tono = ['#8a6440', '#7d5a38', '#946c46', '#83603d', '#7a5534', '#8f6943'][i];
      x.fillStyle = tono; x.fillRect(i * w, 0, w, s2); for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(${50 + R() * 30},${30 + R() * 20},15,${.18 + R() * .2})`; x.lineWidth = .6 + R() * 1.4; x.beginPath(); const x0 = i * w + R() * w; x.moveTo(x0, 0); for (let y = 0; y <= s2; y += 16) x.lineTo(x0 + Math.sin(y * .02 + k) * 3 * R(), y); x.stroke(); }
      if (R() < .7) { x.fillStyle = 'rgba(60,35,18,.55)'; x.beginPath(); x.ellipse(i * w + w * (.3 + R() * .4), R() * s2, 3 + R() * 4, 6 + R() * 7, 0, 0, 6.3); x.fill(); }
      x.fillStyle = 'rgba(25,14,6,.8)'; x.fillRect(i * w, 0, 2, s2); const cut = R() * s2; x.fillRect(i * w, cut, w, 2); } }, 512); tabl.wrapS = tabl.wrapT = THREE.RepeatWrapping; tabl.repeat.set(3, 3); tabl.anisotropy = 4;
  const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const mW = L(0xe0d0b8, { map: madera }), mF = L(0xe8d8c4, { map: tabl }), mPi = L(0x6d655c), mOs = L(0x3a2618), mOs2 = L(0x4e3420), mCu = L(0x5a2e1a), mCu2 = L(0x4a2414), mFe = L(0x2a2826), mLa = L(0xa89a7e);
  const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0, par = Sc) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); par.add(o); return o; };
  const box = (w, h, d, m, x, y, z, ry = 0, par) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, 0, ry, 0, par);
  const cil = (r0, r1, h, m, x, y, z, s = 12, par) => add(new THREE.CylinderGeometry(r0, r1, h, s), m, x, y, z, 0, 0, 0, par);
  const grupo = (x, z, ry = 0, y = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; Sc.add(g); return g; };
  const mira = (x, z, tx, tz) => Math.atan2(x - tx, z - tz);   // para que el frente (−z) mire a un punto
  const clic = (o, id) => { o.traverse((q) => { if (q.isMesh) q.userData.punto = id; }); CASA.clic.push(o); return o; };
  // piso, techo, muros de troncos, vigas
  box(CW, .1, CD, mF, 0, -.05, 0); box(CW, .1, CD, mW, 0, CH, 0);
  box(CW, CH, .14, mW, 0, CH / 2, -CD / 2); box(CW, CH, .14, mW, 0, CH / 2, CD / 2); box(.14, CH, CD, mW, -CW / 2, CH / 2, 0); box(.14, CH, CD, mW, CW / 2, CH / 2, 0);
  for (let i = -3; i <= 3; i++) box(.2, .22, CD, mOs, i * 1.2, CH - .13, 0); box(CW, .26, .26, mOs, 0, CH - .3, -.4);
  // la chimenea de piedra con su fuego
  const fz = -CD / 2;
  box(2.1, 1.35, .34, mPi, 0, .68, fz + .17); box(1.15, .84, .04, L(0x120804), 0, .46, fz + .35); [-.82, .82].forEach((x) => box(.44, 1.35, .6, mPi, x, .68, fz + .32));
  box(1.2, .46, .6, mPi, 0, 1.12, fz + .32); box(1.3, CH - 1.35, .55, mPi, 0, 1.35 + (CH - 1.35) / 2, fz + .27); box(2.3, .12, .8, mOs, 0, 1.4, fz + .42); box(2.2, .08, .9, mPi, 0, .04, fz + 1.0);
  for (let i = 0; i < 26; i++) box(.22 + (i % 3) * .06, .14, .03, L([0x7a7068, 0x5e5650, 0x6a625a][i % 3]), -.95 + (i % 9) * .24, .12 + Math.floor(i / 9) * .45, fz + .345);
  const llama = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;${NOISE2}void main(){vec2 p=vUv;float n=vn2(vec2(p.x*4.,p.y*3.-uTime*3.))*.6+vn2(vec2(p.x*9.,p.y*6.-uTime*5.5))*.4;float w=(1.-p.y)*.44+.04;float f=smoothstep(w,w*.25,abs(p.x-.5)+(n-.5)*.2*p.y)*smoothstep(1.,.15,p.y+n*.28);gl_FragColor=vec4(mix(vec3(1.,.25,.03),vec3(1.,.85,.45),f*f)*f*1.6,1.);}` });
  for (let i = 0; i < 3; i++) { const pl = add(new THREE.PlaneGeometry(.85, .8), llama, 0, .48, fz + .66, 0, i * 1.05); CASA.llamas.push(pl); }
  for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(.06, .07, .72, 7), mOs, 0, .16, fz + .66, 0, i * 1.1, 1.4);
  CASA.luz = new THREE.PointLight(0xff9248, 3.2, 16, 1.3); CASA.luz.position.set(0, .75, fz + 1.1); Sc.add(CASA.luz); HUMO.u.uFuego.value.copy(CASA.luz.position);
  // la leña apilada
  for (let i = 0; i < 12; i++) add(new THREE.CylinderGeometry(.075, .08, .55, 7), L(i % 2 ? 0x5a3a22 : 0x6a4a2e), -1.55 + (i % 4) * .17 - Math.floor(i / 4) * .085 * 0, .08 + Math.floor(i / 4) * .145, fz + .55, Math.PI / 2, 0, 0);
  const alf = add(new THREE.CircleGeometry(1.45, 32).rotateX(-Math.PI / 2), L(0x7a3a22), .3, .012, -1.6); alf.scale.set(1.2, 1, .9);
  const alf2 = add(new THREE.RingGeometry(1.2, 1.3, 32).rotateX(-Math.PI / 2), L(0xc9a46a), .3, .015, -1.6); alf2.scale.set(1.2, 1, .9);

  // ── el sillón de cuero, mirando el fuego
  { const [x, z] = CASA_POS.sillon, g = grupo(x, z, mira(x, z, 0, fz + .7));
    box(.92, .34, .86, mCu2, 0, .27, 0, 0, g); box(.8, .14, .74, mCu, 0, .5, -.02, 0, g);
    const resp = box(.92, .82, .2, mCu, 0, .88, .36, 0, g); resp.rotation.x = -.13;
    [-1, 1].forEach((sx) => { add(new THREE.CylinderGeometry(.1, .1, .86, 12), mCu, sx * .44, .62, 0, Math.PI / 2, 0, 0, g); box(.16, .3, .82, mCu2, sx * .44, .44, 0, 0, g);
      [-1, 1].forEach((sz) => cil(.03, .025, .12, mOs, sx * .38, .06, sz * .34, 8, g)); });
    for (let k = 0; k < 9; k++) add(new THREE.SphereGeometry(.012, 6, 5), L(0xb89a5a), -.4 + k * .1, .97, .47 - .02, 0, 0, 0, g);   // tachas de bronce
    CASA.silla = { x, z }; }
  // ── el taburete con el libro de los lobos
  { const [x, z] = CASA_POS.taburete, g = grupo(x, z, .4); cil(.2, .19, .05, mOs2, 0, .5, 0, 16, g); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.28, l = add(new THREE.CylinderGeometry(.018, .022, .5, 6), mOs, Math.sin(a) * .13, .25, Math.cos(a) * .13, 0, 0, 0, g); l.rotation.set(Math.cos(a) * .12, 0, -Math.sin(a) * .12); }
    const tapa = canvasTex((c, s) => { c.fillStyle = '#5e1a16'; c.fillRect(0, 0, s, s); c.fillStyle = '#d8b46a'; c.font = `italic ${s * .085}px Georgia,serif`; c.textAlign = 'center'; c.fillText('La última batalla', s / 2, s * .42); c.fillText('de los Lobos', s / 2, s * .53); c.font = `${s * .055}px Georgia,serif`; c.fillText('Giorgio Tamburini', s / 2, s * .78); }, 256);
    const lib = new THREE.Group(); lib.position.set(0, .545, 0); lib.rotation.y = -.3; g.add(lib); box(.24, .045, .33, L(0xeee4cc), 0, 0, 0, 0, lib); add(new THREE.PlaneGeometry(.25, .34).rotateX(-Math.PI / 2), L(0xffffff, { map: tapa }), 0, .024, 0, 0, 0, 0, lib); box(.25, .006, .34, L(0x5e1a16), 0, -.023, 0, 0, lib);
    clic(lib, 'libro'); }
  // ── el brasero con su parrilla, la carne, y el banquito con el mate y la pava
  { const [x, z] = CASA_POS.brasero, g = grupo(x, z); const perfil = [[0, .0], [.12, .01], [.24, .06], [.3, .15], [.31, .17], [.29, .17], [.22, .08], [.1, .03], [0, .03]].map(([r, y]) => new THREE.Vector2(r, y));
    add(new THREE.LatheGeometry(perfil, 22), L(0x2a2420, { side: THREE.DoubleSide }), 0, .4, 0, 0, 0, 0, g); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.28 + .5; const l = add(new THREE.CylinderGeometry(.015, .015, .44, 6), mFe, Math.sin(a) * .2, .21, Math.cos(a) * .2, 0, 0, 0, g); l.rotation.set(Math.cos(a) * .2, 0, -Math.sin(a) * .2); }
    CASA.brasas = []; for (let k = 0; k < 26; k++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * .2; CASA.brasas.push(add(new THREE.DodecahedronGeometry(.03 + Math.random() * .02), new THREE.MeshBasicMaterial({ color: 0xff5a10 }), Math.sin(a) * r, .47 + Math.random() * .02, Math.cos(a) * r, Math.random() * 3, Math.random() * 3, 0, g)); }
    for (let k = -4; k <= 4; k++) add(new THREE.CylinderGeometry(.005, .005, .5, 4), mFe, k * .055, .575, 0, Math.PI / 2, 0, 0, g); [-1, 1].forEach((s) => add(new THREE.CylinderGeometry(.006, .006, .5, 4), mFe, 0, .575, s * .22, 0, 0, Math.PI / 2, g));
    const carne = new THREE.Group(); carne.position.set(.03, .6, -.02); g.add(carne); const cm = L(0x8a2a22); const corte = add(new THREE.SphereGeometry(1, 14, 8).scale(.11, .022, .075), cm, 0, 0, 0, 0, .3, 0, carne);
    const grasa = add(new THREE.TorusGeometry(.085, .012, 5, 16, 2.4).rotateX(Math.PI / 2).scale(1.25, 1, .9), L(0xe8d8c0), 0, 0, 0, 0, .3 + .4, 0, carne); CASA.carne.m = cm; CASA.carne.g = carne; CASA.carne.grasa = grasa.material;
    CASA.luzB = new THREE.PointLight(0xff5a1a, 1.1, 3.5, 1.6); CASA.luzB.position.set(x, .62, z); Sc.add(CASA.luzB); clic(carne, 'brasero'); clic(g, 'brasero'); }
  { const [x, z] = CASA_POS.banco, g = grupo(x, z, .2); box(.34, .05, .3, mOs2, 0, .3, 0, 0, g); [-1, 1].forEach((s) => box(.04, .3, .26, mOs, s * .14, .15, 0, 0, g));
    const mate = new THREE.Group(); mate.position.set(0, .325, 0); g.add(mate); CASA.mateBase = new THREE.Vector3(0, .325, 0);
    const pm = [[0, 0], [.035, .005], [.05, .03], [.052, .06], [.045, .085], [.035, .095], [.036, .1]].map(([r, y]) => new THREE.Vector2(r, y)); add(new THREE.LatheGeometry(pm, 16), L(0x6a4a2a), 0, 0, 0, 0, 0, 0, mate);
    add(new THREE.CircleGeometry(.034, 14).rotateX(-Math.PI / 2), L(0x4a6a2a), 0, .095, 0, 0, 0, 0, mate);
    const bom = add(new THREE.CylinderGeometry(.004, .004, .2, 6), L(0xc8c8c0), .01, .16, 0, 0, 0, -.25, mate); CASA.mate = mate;
    const pava = new THREE.Group(); const [bx0, bz0] = CASA_POS.brasero; pava.position.set(bx0 + .2, .585, bz0 + .1); Sc.add(pava); CASA.pava = pava; CASA.pavaP = pava.position.clone(); const pp = [[0, 0], [.07, .0], [.085, .04], [.08, .1], [.05, .13], [.02, .14]].map(([r, y]) => new THREE.Vector2(r, y));
    add(new THREE.LatheGeometry(pp, 16), L(0x8a8478), 0, 0, 0, 0, 0, 0, pava); add(new THREE.CylinderGeometry(.008, .016, .1, 6), L(0x8a8478), -.09, .07, 0, 0, 0, 1.0, pava); add(new THREE.TorusGeometry(.05, .006, 4, 12, Math.PI), L(0x3a3430), 0, .15, 0, 0, Math.PI / 2, 0, pava);
    CASA.chorro = add(new THREE.CylinderGeometry(.004, .003, 1, 6).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: 0xbfd8e0, transparent: true, opacity: .55 }), 0, 0, 0, 0, 0, 0, Sc); CASA.chorro.visible = false;
    clic(g, 'mate'); clic(pava, 'mate'); }
  // ── el escritorio bajo la ventana: la bitácora, el IDIL, el tintero y la lámpara de aceite
  { const [x, z] = CASA_POS.escritorio, g = grupo(x, z, Math.PI / 2);   // su frente mira hacia el centro de la cabaña
    box(1.6, .05, .7, mOs2, 0, .76, 0, 0, g); [-1, 1].forEach((s) => { box(.06, .74, .66, mOs, s * .76, .37, 0, 0, g); }); box(1.5, .14, .62, mOs, 0, .66, .02, 0, g); box(.3, .06, .01, L(0xb89a5a), 0, .66, -.32, 0, g);
    // la bitácora abierta
    const hojas = canvasTex((c, s) => { c.fillStyle = '#efe4c8'; c.fillRect(0, 0, s, s / 2); c.strokeStyle = 'rgba(80,60,30,.35)'; for (let i = 1; i < 14; i++) { c.beginPath(); c.moveTo(s * .04, i * s / 30); c.lineTo(s * .96, i * s / 30); c.stroke(); }
      c.fillStyle = 'rgba(40,30,20,.75)'; c.font = `italic ${s * .03}px Georgia,serif`; c.fillText('Bitácora', s * .06, s * .045); const R = rngT(5); for (let i = 2; i < 13; i++) { let xx = s * .06; while (xx < s * .44 && R() < .93) { const w = s * (.02 + R() * .05); c.fillRect(xx, i * s / 30 - 4, w, 2); xx += w + s * .012; } xx = s * .55; while (xx < s * .94 && R() < .9) { const w = s * (.02 + R() * .05); c.fillRect(xx, i * s / 30 - 4, w, 2); xx += w + s * .012; } }
      c.fillStyle = 'rgba(60,40,20,.25)'; c.fillRect(s * .495, 0, s * .01, s / 2); }, 512);
    hojas.repeat.set(1, 2); hojas.offset.set(0, .5);
    const bit = new THREE.Group(); bit.position.set(-.22, .79, .02); bit.rotation.y = .08; g.add(bit); box(.5, .025, .34, L(0x3a2418), 0, 0, 0, 0, bit); add(new THREE.PlaneGeometry(.48, .32).rotateX(-Math.PI / 2), L(0xffffff, { map: hojas }), 0, .014, 0, 0, 0, 0, bit);
    const pl = add(new THREE.PlaneGeometry(.025, .2), L(0xf0ece2, { side: THREE.DoubleSide }), .18, .1, -.12, -.3, .2, .5, bit); add(new THREE.CylinderGeometry(.002, .002, .16, 4), L(0x2a2a2a), .2, .06, -.1, -.3, .2, .5, bit);
    cil(.028, .032, .05, L(0x1a1a24), .25, .82, -.12, 12, g); clic(bit, 'bitacora');
    // el IDIL: tapa negra, letras góticas blancas
    const tapaI = canvasTex((c, s) => { c.fillStyle = '#121212'; c.fillRect(0, 0, s, s); c.fillStyle = '#f2efe8'; c.font = `bold ${s * .2}px "UnifrakturMaguntia","Old English Text MT",Georgia,serif`; c.textAlign = 'center'; c.fillText('IDIL', s / 2, s * .52); c.font = `${s * .05}px Georgia,serif`; c.fillText('GIORGIO M. TAMBURINI', s / 2, s * .7); }, 256);
    const idil = new THREE.Group(); idil.position.set(.42, .8, .05); idil.rotation.y = -.25; g.add(idil); box(.2, .035, .28, L(0xf0ead8), 0, 0, 0, 0, idil); add(new THREE.PlaneGeometry(.21, .29).rotateX(-Math.PI / 2), L(0xffffff, { map: tapaI }), 0, .019, 0, 0, 0, 0, idil); clic(idil, 'idil');
    // la lámpara de aceite
    const lam = new THREE.Group(); lam.position.set(.66, .785, -.18); g.add(lam); cil(.05, .06, .03, L(0x8a6a3a), 0, .015, 0, 12, lam); add(new THREE.SphereGeometry(.05, 12, 8).scale(1, .7, 1), L(0x8a6a3a), 0, .06, 0, 0, 0, 0, lam);
    add(new THREE.CylinderGeometry(.03, .04, .14, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false }), 0, .16, 0, 0, 0, 0, lam);
    CASA.llamita = add(new THREE.SphereGeometry(.012, 8, 6).scale(1, 2, 1), new THREE.MeshBasicMaterial({ color: 0xffc060 }), 0, .14, 0, 0, 0, 0, lam);
    CASA.luzL = new THREE.PointLight(0xffb060, .9, 4.5, 1.5); lam.add(CASA.luzL); CASA.luzL.position.set(0, .16, 0);
    // la silla del escritorio
    const sg = new THREE.Group(); sg.position.set(0, 0, .62); g.add(sg); box(.44, .04, .42, mOs2, 0, .46, 0, 0, sg); box(.44, .5, .04, mOs2, 0, .72, .2, 0, sg); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(.035, .46, .035, mOs, a * .19, .23, b * .18, 0, sg)); }
  // ── la ventana (sobre el escritorio): el mundo de afuera
  { const [x, z] = CASA_POS.escritorio; CASA.ventanaM = matVentana(); add(new THREE.PlaneGeometry(1.5, 1.05), CASA.ventanaM, -CW / 2 + .08, 1.78, z, 0, Math.PI / 2, 0);
    box(.1, .07, 1.62, mOs, -CW / 2 + .1, 2.33, z); box(.1, .07, 1.62, mOs, -CW / 2 + .1, 1.23, z); box(.1, 1.12, .07, mOs, -CW / 2 + .1, 1.78, z - .78); box(.1, 1.12, .07, mOs, -CW / 2 + .1, 1.78, z + .78);
    box(.07, .04, 1.5, mOs, -CW / 2 + .11, 1.78, z); box(.07, 1.05, .04, mOs, -CW / 2 + .11, 1.78, z); box(.22, .05, 1.7, mOs2, -CW / 2 + .15, 1.2, z); }
  // ── la radio vieja sobre su mueble: un clic y vuelve el blues
  { const [x, z] = CASA_POS.radio, g = grupo(x, z, Math.PI / 2); box(.9, .7, .45, mOs2, 0, .35, 0, 0, g); box(.86, .02, .02, L(0xb89a5a), 0, .55, -.23, 0, g); box(.04, .1, .02, L(0xb89a5a), -.2, .4, -.23, 0, g); box(.04, .1, .02, L(0xb89a5a), .2, .4, -.23, 0, g);
    const r = new THREE.Group(); r.position.set(0, .7, 0); g.add(r);
    const caja = new THREE.Shape(); caja.moveTo(-.26, 0); caja.lineTo(.26, 0); caja.lineTo(.26, .26); caja.absarc(0, .26, .26, 0, Math.PI, false); caja.lineTo(-.26, 0);
    add(new THREE.ExtrudeGeometry(caja, { depth: .24, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 16 }).translate(0, 0, -.12), L(0x7a4a26), 0, 0, 0, 0, 0, 0, r);
    const tela = canvasTex((c, s) => { c.fillStyle = '#c9b08a'; c.fillRect(0, 0, s, s); c.strokeStyle = 'rgba(90,60,30,.35)'; for (let i = 0; i < s; i += 3) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, s); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(s, i); c.stroke(); } c.strokeStyle = '#6a4220'; c.lineWidth = s * .03; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(s / 2, s * 1.05, s * (.35 + k * .15), Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } }, 128);
    const tl = new THREE.Shape(); tl.moveTo(-.19, .12); tl.lineTo(.19, .12); tl.lineTo(.19, .27); tl.absarc(0, .27, .19, 0, Math.PI, false); tl.lineTo(-.19, .12); const tg = new THREE.ShapeGeometry(tl, 16); { const p = tg.attributes.position, uv = tg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + .19) / .38, (p.getY(i) - .12) / .34); }
    add(tg, L(0xffffff, { map: tela }), 0, 0, -.135, 0, Math.PI, 0, r);
    CASA.dial = add(new THREE.PlaneGeometry(.3, .05), new THREE.MeshBasicMaterial({ color: 0x3a2a14 }), 0, .065, -.136, 0, Math.PI, 0, r); [-1, 1].forEach((s) => add(new THREE.CylinderGeometry(.025, .025, .025, 12), L(0x2a1a10), s * .2, .065, -.14, Math.PI / 2, 0, 0, r));
    CASA.radioG = r; clic(r, 'radio'); clic(g, 'radio'); }
  // ── el librero: los libros de Giorgio (para leer), otros libros, y los objetos de «La última batalla de los Lobos»
  { const ex = CW / 2 - .2, z0 = -2.45; box(.38, 2.3, 1.76, mOs, ex, 1.15, z0); for (let k = 0; k < 4; k++) box(.36, .03, 1.7, mOs2, ex - .02, .42 + k * .52, z0);
    const lomo = (c, t, w = .07) => canvasTex((x, s2) => { x.fillStyle = c; x.fillRect(0, 0, s2, s2 * 4); x.fillStyle = '#e8d6a0'; x.save(); x.translate(s2 * .58, s2 * 3.6); x.rotate(-Math.PI / 2); x.font = `${s2 * .32}px Georgia,serif`; x.fillText(t, 0, 0); x.restore(); }, 64);
    const libroG = (id, c, t, zz, h) => { const b = box(.2, h, .075, L(0xffffff, { map: lomo(c, t) }), ex - .1, .435 + h / 2, zz); b.rotation.y = 0; clic(b, id); return b; };
    // la fila de los libros de Giorgio, a mano
    libroG('libro', '#5e1a16', 'Los Lobos', z0 - .62, .3); libroG('idil', '#121212', 'IDIL', z0 - .53, .27); libroG('programas', '#24433a', 'Programas 2020', z0 - .44, .29);
    for (let i = 0; i < 16; i++) { const row = 1 + Math.floor(i / 8), h = .22 + (i * 37 % 9) * .012; box(.2, h, .06, L([0x7a2e2a, 0x2f4a3a, 0xc4a24a, 0x3d5a7a, 0x5a3a2a][i % 5]), ex - .1, .435 + row * .52 + h / 2, z0 - .7 + (i % 8) * .085 + (row === 1 ? .15 : 0)); }
    for (let i = 0; i < 6; i++) box(.2, .25, .06, L([0x6a4a2a, 0x3a3a4a, 0x7a5a2a][i % 3]), ex - .1, .56, z0 - .1 + i * .075);
    // los objetos
    const obj = (id, mk, zz, row) => { const g = new THREE.Group(); g.position.set(ex - .12, .45 + row * .52, zz); Sc.add(g); mk(g); clic(g, 'obj:' + id); return g; };
    obj('pandora', (g) => { box(.14, .09, .1, L(0x5a3418), 0, .045, 0, 0, g); box(.15, .02, .11, L(0x6a4020), 0, .1, 0, 0, g); box(.03, .03, .005, L(0xc9a040), 0, .06, .052, 0, g); }, z0 + .5, 2);
    obj('pulseras', (g) => { [0xc94a3a, 0x3a8a9a, 0xd8b04a].forEach((c, k) => add(new THREE.TorusGeometry(.04, .008, 6, 18), L(c), 0, .01 + k * .012, 0, Math.PI / 2, 0, 0, g)); }, z0 + .2, 2);
    obj('vitriol', (g) => { add(new THREE.LatheGeometry([[0, 0], [.035, 0], [.045, .03], [.04, .06], [.014, .08], [.014, .12], [.018, .125]].map(([r, y]) => new THREE.Vector2(r, y)), 14), new THREE.MeshLambertMaterial({ color: 0x5a9a6a, transparent: true, opacity: .75 }), 0, 0, 0, 0, 0, 0, g); add(new THREE.CylinderGeometry(.013, .013, .02, 8), L(0x6a4a2a), 0, .13, 0, 0, 0, 0, g); }, z0 - .1, 2);
    obj('vela', (g) => { cil(.022, .022, .16, L(0xf0e6cc), 0, .08, 0, 10, g); cil(.04, .045, .015, L(0x8a7a5a), 0, .007, 0, 12, g); CASA.velaL = add(new THREE.SphereGeometry(.009, 8, 6).scale(1, 2, 1), new THREE.MeshBasicMaterial({ color: 0xffc060 }), 0, .175, 0, 0, 0, 0, g); }, z0 - .4, 2);
    obj('reloj', (g) => { add(new THREE.CylinderGeometry(.04, .04, .012, 18), L(0xb8893a), 0, .045, 0, Math.PI / 2, 0, 0, g); add(new THREE.CircleGeometry(.033, 18), L(0xf2ead6), -.007, .045, 0, 0, -Math.PI / 2, 0, g); add(new THREE.TorusGeometry(.012, .003, 4, 10), L(0xb8893a), 0, .093, 0, 0, Math.PI / 2, 0, g); }, z0 + .72, 2);
    obj('espejo', (g) => { add(new THREE.CircleGeometry(.07, 20), new THREE.MeshBasicMaterial({ color: 0x9fb4c0 }), -.02, .1, 0, 0, -Math.PI / 2, 0, g); add(new THREE.TorusGeometry(.072, .01, 6, 20), L(0x6a4a2a), -.02, .1, 0, 0, Math.PI / 2, 0, g); }, z0 + .5, 3);
    obj('compas', (g) => { [-1, 1].forEach((sg) => { const l = box(.008, .16, .008, L(0xa0a0a0), 0, .08, sg * .02, 0, g); l.rotation.x = sg * .25; }); add(new THREE.SphereGeometry(.012, 8, 6), L(0xb8893a), 0, .16, 0, 0, 0, 0, g); }, z0 + .15, 3);
    obj('lobo', (g) => { box(.05, .05, .13, L(0x5a5650), 0, .07, 0, 0, g); box(.04, .05, .05, L(0x5a5650), 0, .1, .08, 0, g); add(new THREE.ConeGeometry(.012, .03, 4), L(0x5a5650), .012, .14, .08, 0, 0, 0, g); add(new THREE.ConeGeometry(.012, .03, 4), L(0x5a5650), -.012, .14, .08, 0, 0, 0, g);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(.012, .05, .012, L(0x4a4640), a * .018, .025, b * .045, 0, g)); box(.012, .012, .06, L(0x5a5650), 0, .07, -.09, 0, g); }, z0 - .2, 3);
    obj('luna', (g) => { add(new THREE.SphereGeometry(.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe8e2cc }), 0, .07, 0, 0, 0, 0, g); }, z0 - .55, 3);
    [[-.95, 0x8a5a2a], [.95, 0x5a3a2a]].forEach(([x, c]) => add(new THREE.SphereGeometry(.18, 12, 10, 0, Math.PI).scale(1, 1.35, .5), L(c), x, 2.0, fz + .09)); }
  // ── la guitarra vieja, apoyada en la pared
  { const [x, z] = CASA_POS.guitarra, g = grupo(x, z, -Math.PI / 2); g.rotation.z = 0; const gg = new THREE.Group(); gg.position.set(0, 0, -.12); gg.rotation.x = -.17; g.add(gg);
    const sh = new THREE.Shape(), b = [[0, 0], [.19, .03], [.21, .2], [.13, .33], [.15, .45], [.13, .56], [.06, .61], [0, .62]]; sh.moveTo(0, 0); for (let i = 1; i < b.length; i++) sh.quadraticCurveTo(b[i][0] + .02, (b[i - 1][1] + b[i][1]) / 2, b[i][0], b[i][1]); for (let i = b.length - 2; i >= 0; i--) sh.quadraticCurveTo(-b[i][0] - .02, (b[i + 1][1] + b[i][1]) / 2, -b[i][0], b[i][1]);
    const tapaG = canvasTex((c, s) => { const gr = c.createRadialGradient(s / 2, s * .62, s * .05, s / 2, s * .55, s * .55); gr.addColorStop(0, '#d8a050'); gr.addColorStop(.6, '#9a5a24'); gr.addColorStop(1, '#3a1e0e'); c.fillStyle = gr; c.fillRect(0, 0, s, s);
      c.fillStyle = 'rgba(255,240,210,.12)'; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * s, Math.random() * s, Math.random() * 20, 1); c.fillStyle = 'rgba(40,20,10,.3)'; c.beginPath(); c.arc(s * .58, s * .35, s * .06, 0, 6.3); c.fill(); }, 256);
    const cuerpoG = new THREE.ExtrudeGeometry(sh, { depth: .09, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 10 }); { const p = cuerpoG.attributes.position, uv = cuerpoG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + .23) / .46, p.getY(i) / .62); }
    add(cuerpoG, L(0xffffff, { map: tapaG }), 0, .05, 0, 0, 0, 0, gg); add(new THREE.CircleGeometry(.05, 18), L(0x0a0604), 0, .45, .1, 0, 0, 0, gg); add(new THREE.RingGeometry(.05, .062, 18), L(0xd8c090), 0, .45, .1005, 0, 0, 0, gg);
    box(.12, .02, .02, L(0x1a0e06), 0, .2, .105, 0, gg); box(.05, .5, .03, L(0x3a2010), 0, .92, .06, 0, gg); box(.07, .14, .025, L(0x2a160a), 0, 1.23, .055, 0, gg);
    for (let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(.0012, .0012, .98, 3), L(0xd8d0c0), -.017 + k * .007, .7, .108, 0, 0, 0, gg);
    clic(g, 'guitarra'); }
  // ── el bajo, también apoyado, y la armónica en su cajita sobre el escritorio
  { const g = grupo(CW / 2 - .22, 2.95, -Math.PI / 2); const gg = new THREE.Group(); gg.position.set(0, 0, -.12); gg.rotation.x = -.15; g.add(gg);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(.25, -.02, .27, .25, .16, .34); sh.bezierCurveTo(.12, .4, .2, .5, .14, .58); sh.lineTo(-.14, .58); sh.bezierCurveTo(-.2, .5, -.12, .4, -.16, .34); sh.bezierCurveTo(-.27, .25, -.25, -.02, 0, 0);
    add(new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2, curveSegments: 10 }), L(0x5a1e14), 0, .05, 0, 0, 0, 0, gg);
    box(.12, .05, .02, L(0x1a1a1a), 0, .3, .066, 0, gg); box(.055, .74, .03, L(0x3a2010), 0, 1.0, .03, 0, gg); box(.09, .16, .025, L(0x1a0e06), 0, 1.44, .03, 0, gg);
    for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(.002, .002, 1.3, 3), L(0xc8c0b0), -.012 + k * .008, .9, .068, 0, 0, 0, gg); clic(g, 'bajo'); }
  { const [ex, ez] = CASA_POS.escritorio, g = grupo(ex + .1, ez - .62, Math.PI / 2 + .3, .785); box(.13, .028, .045, L(0x2a1a10), 0, 0, 0, 0, g); box(.11, .02, .03, L(0xc8ccd0), 0, .022, 0, 0, g);
    for (let k = 0; k < 10; k++) box(.006, .012, .002, L(0x2a2a2a), -.045 + k * .01, .022, .016, 0, g); clic(g, 'armonica'); }
  // ── el sombrero y el poncho de Jack en el colgador, junto a la puerta
  { const g = grupo(-CW / 2 + .1, 2.65, Math.PI / 2); box(.5, .05, .05, mOs, 0, 1.75, .02, 0, g);
    add(new THREE.CylinderGeometry(.22, .22, .012, 18), L(0x4a3a26), .12, 1.86, .1, 1.35, 0, 0, g); add(new THREE.CylinderGeometry(.09, .1, .1, 14), L(0x4a3a26), .12, 1.86, .15, 1.35, 0, 0, g);
    const pon = add(new THREE.LatheGeometry([[.02, 0], [.12, -.08], [.2, -.4], [.24, -.9]].map(([r, y]) => new THREE.Vector2(r, y)), 14, 0, Math.PI), L(0x5a4430, { side: THREE.DoubleSide }), -.12, 1.76, .06, 0, Math.PI / 2, 0, g); pon.scale.z = .5; }
  // ── la dedicatoria en un marco; la puerta
  const carta = canvasTex((x, s2) => { const gr = x.createRadialGradient(s2 / 2, s2 / 2, s2 * .1, s2 / 2, s2 / 2, s2 * .75); gr.addColorStop(0, '#f6ecd4'); gr.addColorStop(1, '#d9c69e'); x.fillStyle = gr; x.fillRect(0, 0, s2, s2);
    x.strokeStyle = 'rgba(120,80,30,.55)'; x.lineWidth = s2 * .006; x.strokeRect(s2 * .06, s2 * .06, s2 * .88, s2 * .88); x.strokeRect(s2 * .075, s2 * .075, s2 * .85, s2 * .85);
    x.fillStyle = '#3a2810'; x.textAlign = 'center'; const L1 = ['Para Jack,', 'con enorme cariño,', 'de su hermano Damián.', '', 'Sigamos aullando y tocando blues', 'hasta el final de nuestras vidas', '(donde solo comenzaremos a vivir)'];
    L1.forEach((t, i) => { x.font = `italic ${s2 * (i < 3 ? .066 : .047)}px Georgia,serif`; x.fillText(t, s2 / 2, s2 * (.22 + i * .095)); });
    x.font = `${s2 * .05}px Georgia,serif`; x.fillText('☾', s2 / 2, s2 * .9); }, 512);
  { const [x, z] = CASA_POS.carta, g = grupo(x - .03, z, -Math.PI / 2, 1.65), oro = L(0xb8893a), osc = L(0x4a2c14);
    add(new THREE.PlaneGeometry(.5, .5), L(0xffffff, { map: carta }), 0, 0, .012, 0, 0, 0, g); add(new THREE.PlaneGeometry(.64, .64), L(0x2a3a2c), 0, 0, .006, 0, 0, 0, g);   // el paspartú verde bosque
    [[0, .37, .82, .1], [0, -.37, .82, .1], [-.37, 0, .1, .64], [.37, 0, .1, .64]].forEach(([px, py, w, h]) => { box(w, h, .05, osc, px, py, .02, 0, g); box(w * (w > .5 ? .96 : .5), h * (h > .5 ? .96 : .5), .015, oro, px, py, .05, 0, g); });
    add(new THREE.PlaneGeometry(.64, .64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .05, depthWrite: false }), 0, 0, .03, 0, 0, 0, g);   // el vidrio
    clic(g, 'carta'); }
  const puerta = box(1.1, 2.1, .06, L(0x2a1c12), 0, 1.05, CD / 2 - .06); add(new THREE.SphereGeometry(.03, 8, 6), L(0xb89a5a), .42, 1.0, CD / 2 - .1); clic(puerta, 'puerta');
  // los lugares donde se puede hacer algo (al acercarse, R o E; o un clic)
  const [bx, bz] = CASA_POS.escritorio;
  CASA.puntos = [{ id: 'silla', x: CASA_POS.sillon[0], z: CASA_POS.sillon[1] + .55, r: 1.0 }, { id: 'libro', x: CASA_POS.taburete[0], z: CASA_POS.taburete[1], r: .95 }, { id: 'brasero', x: CASA_POS.brasero[0], z: CASA_POS.brasero[1], r: 1.0 },
    { id: 'mate', x: CASA_POS.banco[0], z: CASA_POS.banco[1], r: .9 }, { id: 'bitacora', x: bx + .6, z: bz - .22, r: .9 }, { id: 'idil', x: bx + .6, z: bz + .5, r: .75 }, { id: 'radio', x: CASA_POS.radio[0] - .6, z: CASA_POS.radio[1], r: 1.0 },
    { id: 'guitarra', x: CASA_POS.guitarra[0] - .6, z: CASA_POS.guitarra[1], r: 1.0 }, { id: 'carta', x: CASA_POS.carta[0] - .7, z: CASA_POS.carta[1], r: .9 }, { id: 'bajo', x: CW / 2 - .8, z: 2.95, r: .7 }, { id: 'programas', x: CW / 2 - .8, z: -2.45, r: .8 }, { id: 'puerta', x: 0, z: CD / 2 - .7, r: 1.0 }];
  CASA.obst = [[...CASA_POS.sillon, .62], [...CASA_POS.taburete, .28], [...CASA_POS.brasero, .4], [...CASA_POS.banco, .3], [bx + .1, bz, .55], [bx + .1, bz - .55, .4], [bx + .1, bz + .55, .4], [CASA_POS.radio[0], CASA_POS.radio[1], .5], [CW / 2 - .2, -2.45, .3], [CW / 2 - .2, -1.9, .3], [CW / 2 - .2, -3.0, .3]];
  // la pipa, en la mano (pegada a la cámara)
  const pipa = new THREE.Group(); pipa.position.set(.22, -.24, -.5); pipa.rotation.set(.1, -.4, 0); CASA.cam.add(pipa);
  const mpi = L(0x4a2a16); add(new THREE.CylinderGeometry(.035, .028, .075, 14), mpi, 0, .03, -.12, 0, 0, 0, pipa);
  add(new THREE.CylinderGeometry(.008, .01, .2, 8), L(0x1a120c), 0, 0, -.03, Math.PI / 2 - .25, 0, 0, pipa);
  add(new THREE.SphereGeometry(.05, 12, 10).scale(1, .8, 1.4), L(0xc89878), .03, -.015, -.1, 0, 0, 0, pipa);
  CASA.brasaM = add(new THREE.CircleGeometry(.028, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a10 }), 0, .068, -.12, 0, 0, 0, pipa);
  CASA.pipa = pipa; pipa.visible = false;
  // la interfaz sentado
  const ui = document.createElement('div'); ui.id = 'casaUI'; ui.innerHTML = `<button id="cFuma"></button><button id="cMate"></button><button id="cCarne"></button><button id="cLee"></button><button id="cPar"></button>`; document.body.appendChild(ui);
  const mira2 = document.createElement('div'); mira2.id = 'mira'; document.body.appendChild(mira2);
  $('cFuma').onclick = fumar; $('cLee').onclick = () => abrirLibro('lobos'); $('cPar').onclick = () => sentarse(false); $('cMate').onclick = tomarMate; $('cCarne').onclick = voltearCarne;
  CASA.ray = new THREE.Raycaster(); CASA.ray.far = 7;
  pintarRadio();
}
function entrarCasa() { if (!CASA.scene) construirCasa(); S.phase = 'casa'; TQ.q.length = 0; CASA.pos.set(0, 1.62, CD / 2 - 1.1); CASA.yaw = 0; CASA.pitch = -.08; CASA.sentado = false; document.body.classList.add('casa'); $('near').classList.remove('show'); CERCA = null;
  $('fade').style.opacity = 1; setTimeout(() => { $('fade').style.opacity = 0; }, 60); chime(true); toast(tt('casaEntra'), 7000); if (!S.found.has('cabana')) { S.found.add('cabana'); save(); badge(); } resize(); pintarRadio(); }
function salirCasa() { sentarse(false); cerrarDiario(); S.phase = 'forest'; document.body.classList.remove('casa', 'sentado'); const c = lugar.cabana; LOBO.pos.set(c.x, 0, c.z - 5.5); LOBO.y = suelo(LOBO.pos.x, LOBO.pos.z); LOBO.yaw = Math.PI; CAM.yaw = Math.PI; chime(false); resize(); }
function sentarse(on) { CASA.sentado = on; if (on) CASA.mirarFuego = 1.4; document.body.classList.toggle('sentado', on); if (CASA.pipa) CASA.pipa.visible = on;
  if (on) { $('cFuma').textContent = tt('fumar'); $('cLee').textContent = tt('leerLibro'); $('cPar').textContent = tt('pararse'); $('cMate').textContent = tt('cMate'); $('cCarne').textContent = tt('cCarne'); toast(tt('casaSienta'), 7000); } }
function fumar() { if (CASA.fumarT > 0) return; CASA.fumarT = 4.2; CASA.argollas = Math.random() < .45 ? 2 + Math.floor(Math.random() * 3) : 0; CASA.argT = 0;
  if (AC) { const t = AC.currentTime; for (let i = 0; i < 10; i++) ruido(t + .2 + i * .09 + Math.random() * .05, .05, 2600 + Math.random() * 1500, 3, .03); } }
function tomarMate() { if (CASA.mateT > 0) return; CASA.mateT = 4.4; if (AC) { const t = AC.currentTime; ruido(t + 1.25, .75, 2200, 1.2, .035); for (let i = 0; i < 6; i++) ruido(t + 3.2 + i * .12, .1, 900 + i * 120, 4, .03); ruido(t + 4, .25, 500, 2, .05); }
  setTimeout(() => toast(tt(Math.random() < .5 ? 'mate1' : 'mate2'), 4500), 3600); }
function voltearCarne() { const K = CASA.carne; if (K.giro > 0) return; K.giro = .7; K.lado = 1 - K.lado; if (AC) { const t = AC.currentTime; ruido(t, .6, 3500, 1, .06); ruido(t + .1, 1.2, 6000, .8, .04); }
  setTimeout(() => toast(tt(K.coc > .85 ? 'carneLista' : 'carneVuelta'), 4200), 500); }
function pintarRadio() { if (!CASA.dial) return; const on = !!(BL.canal || BL.on); CASA.dial.material.color.set(on ? 0xffb050 : 0x3a2a14); }
function radio() { initAudio(); const on = !BL.canal; canalBlues(on); if (!on) BL.on = false; if (AC) { const t = AC.currentTime; ruido(t, .35, 2500, .6, .05); tono(1200, 900, t, .08, .03); } setTimeout(pintarRadio, 50); }
/* el mirar dentro de la cabaña usa los mismos gestos que afuera; un toque corto sobre algo lo usa */
addEventListener('pointerdown', (e) => { if (S.phase !== 'casa' || e.target.closest('button,#lector,#card,a,.stick,#diario,#banda')) return; CASA.look = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() }; });
addEventListener('pointermove', (e) => { const L2 = CASA.look; if (S.phase !== 'casa' || !L2 || e.pointerId !== L2.id) return; const dx = e.clientX - L2.x, dy = e.clientY - L2.y; L2.x = e.clientX; L2.y = e.clientY; const k = e.pointerType === 'touch' ? .006 : .004;
  CASA.yaw -= dx * k; CASA.pitch = clamp(CASA.pitch - dy * k, -1.1, 1.1); });
addEventListener('pointerup', (e) => { const L2 = CASA.look; CASA.look = null; if (S.phase !== 'casa' || !L2 || !CASA.ray) return; if (Math.hypot(e.clientX - L2.x0, e.clientY - L2.y0) > 8 || performance.now() - L2.t0 > 450) return;
  const nx = e.clientX / innerWidth * 2 - 1, ny = -(e.clientY / innerHeight) * 2 + 1; CASA.ray.setFromCamera({ x: nx, y: ny }, CASA.cam); const h = CASA.ray.intersectObjects(CASA.clic, true)[0];
  if (h && h.object.userData.punto) usarPunto(h.object.userData.punto); });
addEventListener('keydown', (e) => { if (S.phase !== 'casa' || e.target.closest('input,textarea,select')) return; const k = e.key.toLowerCase(); if (lector.classList.contains('open')) return;
  if (k === 'e' || k === 'r' || k === 'enter') usarCasa(); if (k === 'f' && CASA.sentado) fumar(); if (k === 'l') abrirLibro('lobos'); if (k === 'm') tomarMate();
  if ((k === ' ' || k === 'escape') && CASA.sentado) { sentarse(false); e.preventDefault(); } });
function usarCasa() { const p = CASA.cerca; if (CASA.sentado) { fumar(); return; } if (p) usarPunto(p.id); }
function usarPunto(id) {
  if (id === 'silla') sentarse(true); else if (id === 'libro') abrirLibro('lobos'); else if (id === 'idil') abrirLibro('idil'); else if (id === 'bitacora') abrirDiario();
  else if (id === 'carta') abrirCabana(); else if (id === 'puerta') salirCasa(); else if (id === 'guitarra') { BL.yo = 'guitarra'; abrirBanda(); } else if (id === 'radio') radio();
  else if (id === 'mate') tomarMate(); else if (id === 'brasero') voltearCarne();
  else if (id === 'bajo' || id === 'armonica') { BL.yo = id; abrirBanda(); toast(tt('casaInst_' + id), 4000); }
  else if (id === 'programas') abrirLibro('programas');
  else if (id.startsWith('obj:')) objetoLibro(id.slice(4)); }
/* los objetos del librero: cada uno viene de un capítulo; un toque cuenta de dónde, y abre el libro ahí */
function objetoLibro(k) { const O = OBJETOS_LIBRO[k]; if (!O) return; const B = LIBROS.lobos; toast(`${O[LANG] || O.es}`, 6500);
  cargarLibro('lobos').then((D) => { const c = D.capitulos.find(([t]) => t.toLowerCase().includes(O.cap)); if (c) { LIBROS.lobos.pag = c[1]; setTimeout(() => abrirLibro('lobos'), 1600); } }).catch(() => {}); }
function casaUpdate(dt) {
  const C2 = CASA, cam = C2.cam, quieto = S.card || lector.classList.contains('open') || DIARIO.abierto;
  if (!C2.sentado) { const inp = quieto ? { x: 0, z: 0 } : entrada(), sp = 2.2 * dt, sy = Math.sin(C2.yaw), cy = Math.cos(C2.yaw);
    if (!quieto && (K.q || K.e)) C2.yaw += (K.q ? 1 : -1) * dt * 1.6;
    C2.pos.x = clamp(C2.pos.x + (-sy * inp.z + cy * inp.x) * sp, -CW / 2 + .45, CW / 2 - .45); C2.pos.z = clamp(C2.pos.z + (-cy * inp.z - sy * inp.x) * sp, fzC() + 1.25, CD / 2 - .4); C2.pos.y = 1.62 + Math.sin(S.T * 7) * .012 * Math.min(1, Math.hypot(inp.x, inp.z));
    for (const [ox, oz, r] of C2.obst) { const d = Math.hypot(C2.pos.x - ox, C2.pos.z - oz), m = r + .28; if (d < m) { const a = Math.atan2(C2.pos.x - ox, C2.pos.z - oz); C2.pos.x = ox + Math.sin(a) * m; C2.pos.z = oz + Math.cos(a) * m; } }
    C2.sk = damp(C2.sk, 0, 4, dt); }
  else C2.sk = damp(C2.sk, 1, 2.5, dt);
  // sentado: la cámara baja al sillón y mira el fuego
  const [sx0, sz0] = CASA_POS.sillon, ang = Math.atan2(sx0 - 0, sz0 - fzC()), sx = sx0 + Math.sin(ang) * .12, sz = sz0 + Math.cos(ang) * .12, sy = 1.13;
  cam.position.set(lerp(C2.pos.x, sx, C2.sk), lerp(C2.pos.y, sy, C2.sk), lerp(C2.pos.z, sz, C2.sk));
  if (C2.sentado && C2.mirarFuego > 0) { C2.mirarFuego -= dt; C2.yaw = dampAng(C2.yaw, ang, 3, dt); C2.pitch = damp(C2.pitch, -.22, 3, dt); if (C2.look) C2.mirarFuego = 0; }
  cam.rotation.set(C2.pitch, C2.yaw, 0);
  // el fuego vive; el brasero respira; la lámpara titila
  const fl = 3.2 + Math.sin(S.T * 11) * .4 + Math.sin(S.T * 6.3) * .35 + Math.random() * .2; C2.luz.intensity = fl; HUMO.u.uFI.value = fl / 3.2; C2.llamas.forEach((l, i) => l.rotation.y = i * 1.05 + Math.sin(S.T * 1.5 + i) * .1);
  C2.luzB.intensity = 1 + Math.sin(S.T * 2.1) * .2 + Math.sin(S.T * 5.7) * .1; C2.brasas.forEach((b, i) => b.material.color.setRGB(1, .3 + .25 * Math.sin(S.T * (1.3 + i % 5 * .3) + i), .05).multiplyScalar(.55 + .45 * Math.sin(S.T * (.9 + i % 3 * .4) + i * 2)));
  C2.luzL.intensity = .9 + Math.sin(S.T * 13) * .06 + Math.random() * .04; C2.llamita.scale.y = 1 + Math.sin(S.T * 17) * .12;
  C2.crepT -= dt; if (AC && C2.crepT < 0) { C2.crepT = rand(.08, .9); ruido(AC.currentTime, .03 + Math.random() * .05, 1800 + Math.random() * 3000, 2, .02 + Math.random() * .04, rand(-.3, .3)); }
  if (AU.wind) { AU.wind.g.gain.setTargetAtTime(.03, AC.currentTime, 1); AU.water.g.gain.setTargetAtTime(0, AC.currentTime, 1); }
  // la radio: el blues suena adentro, con su color de parlante viejo
  if (BL.g && AC) { const k = BL.on && BL.canal ? .72 : 0; BL.g.gain.setTargetAtTime(k * .95, AC.currentTime, .4); BL.lp.frequency.setTargetAtTime(k ? 3400 : 500, AC.currentTime, .4); if (AU.mus) AU.mus.gain.setTargetAtTime((S.music ? .2 : 0) * AU.duck * (1 - k * .85), AC.currentTime, .8); }
  if ((C2.radioT = (C2.radioT || 0) - dt) < 0) { C2.radioT = .5; pintarRadio(); }
  // la carne se va dorando (y chisporrotea, y echa su humito)
  const Kc = C2.carne; Kc.coc = Math.min(1, Kc.coc + dt / 240); if (Kc.giro > 0) { Kc.giro -= dt; const u = 1 - Kc.giro / .7; Kc.g.rotation.z = (Kc.lado ? 1 : 0) * Math.PI * sst(0, 1, u) + (Kc.lado ? 0 : Math.PI * (1 - sst(0, 1, u))); Kc.g.position.y = .6 + Math.sin(u * Math.PI) * .08; }
  Kc.m.color.setRGB(lerp(.54, .36, Kc.coc), lerp(.17, .2, Kc.coc), lerp(.13, .1, Kc.coc)); Kc.grasa.color.setRGB(lerp(.91, .78, Kc.coc), lerp(.85, .58, Kc.coc), lerp(.75, .36, Kc.coc));
  if (Math.random() < dt * 9) { const [bx, bz] = CASA_POS.brasero; emitir(0, bx + .03 + rand(-.06, .06), .63, bz - .02 + rand(-.04, .04), rand(-.01, .01), .05, rand(-.01, .01), 5); }
  if (AC && Math.random() < dt * 3 && S.sound) ruido(AC.currentTime, .02 + Math.random() * .04, 5000 + Math.random() * 3000, 1.5, .012);
  // el mate humea apenas; al tomarlo, se levanta
  if (C2.mateT > 0) { C2.mateT -= dt; const t = 4.4 - C2.mateT, M0 = C2.mateBase, pv = C2.pava, pp = C2.pavaP; C2.mate.getWorldPosition(tv3); tv3.y -= C2.mate.position.y - M0.y;   // dónde está el mate, quieto en el banco
    // la pava deja el brasero, va sobre el mate, se inclina y lo ceba; vuelve; y uno toma
    const ir = sst(0, 1, t / 1.1), vu = sst(2.2, 3, t), a = ir * (1 - vu), inc = sst(1.05, 1.35, t) * (1 - sst(1.95, 2.2, t));
    pv.position.set(lerp(pp.x, tv3.x + .1, a), lerp(pp.y, tv3.y + .22, a) + Math.sin(a * Math.PI) * .08, lerp(pp.z, tv3.z, a)); pv.rotation.z = inc * .95;
    const ch = C2.chorro; ch.visible = inc > .6; if (ch.visible) { tv.set(-.09, .09, 0); pv.localToWorld(tv); const dy = Math.max(.02, tv.y - (tv3.y + .1)); ch.position.copy(tv); ch.scale.set(1, dy, 1); ch.position.x += (tv3.x - tv.x) * .2; }
    if (t > 1.3 && t < 2 && Math.random() < dt * 25) emitir(0, tv3.x, tv3.y + .11, tv3.z, 0, .03, 0, 3);   // el vapor del agua caliente
    const sb = sst(2.9, 3.4, t) * (1 - sst(3.9, 4.4, t)); tv2.set(.05, -.18, -.32).applyQuaternion(C2.cam.quaternion).add(C2.cam.position); C2.mate.parent.worldToLocal(tv2);
    C2.mate.position.set(lerp(M0.x, tv2.x, sb), lerp(M0.y, tv2.y, sb), lerp(M0.z, tv2.z, sb)); C2.mate.rotation.z = -sb * .5; if (C2.mateT <= 0) { C2.mate.position.copy(M0); C2.mate.rotation.z = 0; pv.position.copy(pp); pv.rotation.z = 0; ch.visible = false; } }
  // la pipa: al aspirar la brasa se enciende; luego la bocanada, a veces en argollas
  if (C2.fumarT > 0) { C2.fumarT -= dt; const t = 4.2 - C2.fumarT; C2.brasa = t < 1.4 ? Math.min(1, t / .5) : Math.max(0, 1 - (t - 1.4)); C2.pipa.position.z = -.5 + (t < 1.4 ? .12 : 0) * Math.min(1, t / .3);
    tv.set(0, -.085, -.17).applyQuaternion(cam.quaternion).add(cam.position); tv2.set(0, -.1, -1).applyQuaternion(cam.quaternion).normalize();
    if (C2.argollas > 0 && t > 1.7) { C2.argT -= dt; if (C2.argT <= 0) { C2.argT = .42 + Math.random() * .2; C2.argollas--; tv3.copy(tv2).multiplyScalar(.03).add(tv); argolla(tv3, tv2, .018, .55 + Math.random() * .2); } }
    else if (!C2.argollas && t > 1.6 && t < 2.8) { for (let k = 0; k < 5; k++) { const sp = .9 * (1 - (t - 1.6) / 1.2) + .15; emitir(1, tv.x, tv.y, tv.z, tv2.x * sp + rand(-.05, .05), tv2.y * sp + rand(-.03, .05), tv2.z * sp + rand(-.05, .05), 6 + Math.random() * 2); } } }
  else C2.brasa = damp(C2.brasa, .25, 1, dt);
  C2.brasaM.material.color.setRGB(1, .25 + C2.brasa * .5, .05).multiplyScalar(.35 + C2.brasa * .9);
  if (C2.sentado && Math.random() < dt * 14) { tv.set(0, .072, -.12); C2.pipa.localToWorld(tv); emitir(0, tv.x, tv.y, tv.z, 0, .04 + C2.brasa * .05, 0, 6.5); }
  moverHumo(dt); HUMO.u.uPx.value = innerHeight * renderer.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360));
  // lo que está cerca
  let best = null, bd = 9; if (!C2.sentado) for (const p of C2.puntos) { const d = Math.hypot(p.x - C2.pos.x, p.z - C2.pos.z); if (d < p.r && d < bd) { bd = d; best = p; } }
  if (best !== C2.cerca) { C2.cerca = best; const n = $('near'); if (best) { $('nearB').textContent = { bajo: '♪', armonica: '♪', programas: '❧', silla: '◡', libro: '❧', idil: '✠', bitacora: '✎', carta: '✉', puerta: '⌂', guitarra: '♪', radio: '◉', mate: '♨', brasero: '♨' }[best.id]; $('nearT').textContent = tt('casa_' + best.id); n.classList.add('show'); } else n.classList.remove('show'); }
  if (ACT) { ACT = false; if (S.card) cerrarCard(); else usarCasa(); }
  avisos(dt);
}
const fzC = () => -CD / 2 + .62;

/* ====== la bitácora de la cabaña: para escribir lo que uno quiera; se guarda en este equipo
   (como en Mundo Interior) y se puede bajar o subir como archivo JSON ====== */
const DIARIO = { abierto: false, lista: [], sel: null, clave: 'lobos_bitacora' };
try { DIARIO.lista = JSON.parse(localStorage.getItem(DIARIO.clave) || '[]') || []; } catch (_) { DIARIO.lista = []; }
const diario = document.createElement('div'); diario.id = 'diario'; document.body.appendChild(diario);
const css6b = document.createElement('style'); css6b.textContent = `
#diario{position:fixed;inset:0;z-index:27;display:none;place-items:center;background:radial-gradient(ellipse at 50% 60%,rgba(40,20,8,.55),rgba(4,10,6,.86))}
#diario.open{display:grid;animation:aparece .5s ease-out}
#diario .hoja{width:min(860px,95vw);height:min(88vh,900px);display:grid;grid-template-columns:minmax(150px,240px) 1fr;border-radius:14px;overflow:hidden;background:linear-gradient(170deg,#f3ead6,#e6d7b8);color:#2a2014;box-shadow:0 30px 90px -20px #000}
#diario aside{background:rgba(70,45,20,.1);border-right:1px solid rgba(90,60,20,.2);display:flex;flex-direction:column;min-height:0}
#diario aside h3{font:600 17px var(--serif);margin:16px 16px 6px}#diario aside small{font:11px var(--sans);color:#7a5a30;margin:0 16px 8px;display:block;letter-spacing:.04em}
#diario .lst{flex:1;overflow:auto;padding:0 8px}#diario .lst button{display:block;width:100%;text-align:left;border:0;background:none;padding:8px 10px;border-radius:8px;font:14px var(--serif);color:#3a2a14;cursor:pointer}
#diario .lst button.on,#diario .lst button:hover{background:rgba(120,80,30,.15)}#diario .lst i{display:block;font:11px var(--sans);font-style:normal;color:#8a6a40}
#diario main{display:flex;flex-direction:column;min-height:0;padding:16px 20px 14px}
#diario input,#diario textarea{font:18px/1.6 var(--serif);color:#2a2014;background:transparent;border:0;outline:0;width:100%}
#diario input{font-size:22px;font-weight:600;border-bottom:1px solid rgba(90,60,20,.25);padding:4px 0 8px}
#diario textarea{flex:1;resize:none;margin-top:10px;background:repeating-linear-gradient(transparent 0 28px,rgba(90,60,20,.16) 28px 29px);background-attachment:local}
#diario .meta{font:12px var(--sans);color:#8a6a40;margin-top:6px}
#diario .bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#diario .bar button,#diario .bar label{font:500 13px var(--sans);color:#5a3a14;padding:7px 14px;border-radius:99px;border:1px solid rgba(110,70,20,.4);background:rgba(255,250,235,.5);cursor:pointer}
#diario .bar .x{margin-left:auto}#diario .bar input[type=file]{display:none}
@media (max-width:620px){#diario .hoja{grid-template-columns:1fr;grid-template-rows:auto 1fr}#diario aside{max-height:30vh}}`;
document.head.appendChild(css6b);
function guardarDiario() { try { localStorage.setItem(DIARIO.clave, JSON.stringify(DIARIO.lista)); } catch (_) { toast(tt('diarioLleno'), 4000); } }
function fechaDiario(ms) { try { return new Date(ms).toLocaleString(LANG === 'es' ? 'es-CL' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }); } catch (_) { return new Date(ms).toISOString().slice(0, 16); } }
function abrirDiario() { DIARIO.abierto = true; if (!DIARIO.sel && DIARIO.lista.length) DIARIO.sel = DIARIO.lista[0].id; pintarDiario(); diario.classList.add('open'); chime(true); }
function cerrarDiario() { if (!DIARIO.abierto) return; guardarActual(); DIARIO.abierto = false; diario.classList.remove('open'); }
function guardarActual() { const e = DIARIO.lista.find((x) => x.id === DIARIO.sel), ti = $('dTi'), tx = $('dTx'); if (!e || !ti) return; if (e.titulo !== ti.value || e.texto !== tx.value) { e.titulo = ti.value; e.texto = tx.value; e.editada = Date.now(); guardarDiario(); } }
function nuevaEntrada() { guardarActual(); const e = { id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), fecha: Date.now(), titulo: '', texto: '', luna: FASE ? +FASE.f.toFixed(3) : null, lugar: 'cabaña' }; DIARIO.lista.unshift(e); DIARIO.sel = e.id; guardarDiario(); pintarDiario(); setTimeout(() => $('dTi') && $('dTi').focus(), 50); }
function borrarEntrada() { const i = DIARIO.lista.findIndex((x) => x.id === DIARIO.sel); if (i < 0) return; if (!confirm(tt('diarioBorrar'))) return; DIARIO.lista.splice(i, 1); DIARIO.sel = DIARIO.lista[0] ? DIARIO.lista[0].id : null; guardarDiario(); pintarDiario(); }
function bajarDiario() { guardarActual(); const datos = { app: 'lobos-psicologia-conjetural', tipo: 'bitacora', version: 1, exportado: new Date().toISOString(), entradas: DIARIO.lista };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' })); a.download = `bitacora-cabana-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast(tt('diarioBajado'), 3500); }
function subirDiario(f) { const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result), L2 = Array.isArray(d) ? d : d.entradas; if (!Array.isArray(L2)) throw 0; let n = 0;
    for (const e of L2) { if (!e || typeof e.texto !== 'string') continue; const id = e.id || ('e' + Math.random().toString(36).slice(2)); const ya = DIARIO.lista.find((x) => x.id === id);
      if (ya) { if ((e.editada || e.fecha || 0) > (ya.editada || ya.fecha || 0)) Object.assign(ya, e); } else { DIARIO.lista.push({ id, fecha: e.fecha || Date.now(), titulo: String(e.titulo || ''), texto: e.texto, luna: e.luna ?? null, lugar: e.lugar || '', editada: e.editada }); n++; } }
    DIARIO.lista.sort((a, b) => (b.fecha || 0) - (a.fecha || 0)); guardarDiario(); pintarDiario(); toast(tt('diarioSubido', n), 4000); } catch (_) { toast(tt('diarioMal'), 4000); } }; r.readAsText(f); }
function pintarDiario() { const e = DIARIO.lista.find((x) => x.id === DIARIO.sel);
  diario.innerHTML = `<div class="hoja"><aside><h3>${esc(tt('diarioT'))}</h3><small>${esc(tt('diarioSub'))}</small><div class="lst">${DIARIO.lista.map((x) => `<button data-id="${x.id}" class="${x.id === DIARIO.sel ? 'on' : ''}">${esc(x.titulo || tt('diarioSinT'))}<i>${esc(fechaDiario(x.fecha))}</i></button>`).join('') || `<p style="padding:10px;font:14px var(--serif);color:#7a5a30">${esc(tt('diarioVacio'))}</p>`}</div></aside>
    <main>${e ? `<input id="dTi" maxlength="140" placeholder="${esc(tt('diarioTi'))}" value="${esc(e.titulo)}"><div class="meta">${esc(fechaDiario(e.fecha))}${e.luna != null ? ' · ' + esc(tt('diarioLuna', Math.round((1 - Math.abs(1 - e.luna * 2)) * 100))) : ''}</div><textarea id="dTx" placeholder="${esc(tt('diarioTx'))}">${esc(e.texto)}</textarea>` : `<div style="flex:1;display:grid;place-items:center;font:italic 18px var(--serif);color:#7a5a30;text-align:center;padding:20px">${esc(tt('diarioInvita'))}</div>`}
    <div class="bar"><button id="dNew">${esc(tt('diarioNueva'))}</button>${e ? `<button id="dDel">${esc(tt('diarioQuitar'))}</button>` : ''}<button id="dBaja">${esc(tt('diarioBajar'))}</button><label>${esc(tt('diarioSubir'))}<input type="file" id="dSube" accept="application/json,.json"></label><button class="x" id="dX">${esc(tt('cerrar'))}</button></div></main></div>`;
  diario.querySelectorAll('.lst button').forEach((b) => b.onclick = () => { guardarActual(); DIARIO.sel = b.dataset.id; pintarDiario(); });
  $('dNew').onclick = nuevaEntrada; $('dBaja').onclick = bajarDiario; $('dX').onclick = cerrarDiario; if ($('dDel')) $('dDel').onclick = borrarEntrada;
  $('dSube').onchange = (ev) => { const f = ev.target.files[0]; if (f) subirDiario(f); };
  if (e) { let tmo = null; const auto = () => { clearTimeout(tmo); tmo = setTimeout(() => { guardarActual(); const b = diario.querySelector(`.lst button[data-id="${e.id}"]`); if (b) b.firstChild.textContent = $('dTi').value || tt('diarioSinT'); }, 600); }; $('dTi').oninput = auto; $('dTx').oninput = auto; } }
diario.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') cerrarDiario(); });
diario.addEventListener('click', (e) => { if (e.target === diario) cerrarDiario(); });

window.LOBOS.entrarCasa = () => entrarCasa(); window.LOBOS.vista = vista; window.LOBOS.libro = abrirLibro; window.LOBOS.canal = canalBlues; window.LOBOS.diario = abrirDiario;
if (window.LOBOS.dbg) Object.assign(window.LOBOS.dbg, { CASA, sentarse, fumar, argolla, HUMO, usarPunto, DIARIO, LGLB, filaLobos, retrato: (rol, modo) => { const o = GENTE.find((g) => g.rol === rol) || GENTE[0], H = humano(o), L0 = LOBO; H.root.position.set(L0.pos.x + Math.sin(L0.yaw) * 3, suelo(L0.pos.x + Math.sin(L0.yaw) * 3, L0.pos.z + Math.cos(L0.yaw) * 3), L0.pos.z + Math.cos(L0.yaw) * 3); H.root.rotation.y = L0.yaw + Math.PI; scene.add(H.root); let t0 = S.T; const tick = () => { const m = typeof modo === "function" ? modo(H, S.T - t0) : modo; animarHumano(H, 1 / 60, m); requestAnimationFrame(tick); }; tick(); return H; } });
window._CASA = CASA;
