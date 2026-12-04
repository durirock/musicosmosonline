// El planeta soñado: tres continentes en un mar vivo.
// La forma del triángulo sale de las coordenadas reales (distancias comprimidas para que se distingan)
// y el tamaño de cada continente de sus hectáreas. La selva espesa con cada registro.
// El agua adapta a una esfera la de La Botica (labs/): olas direccionales, Fresnel y destellos.
window.PVContinentes = function ({ THREE, M, de, kmEntre, halo, polvo, camara, capaRotulos, alTocarNombre, escena, redonda, circulo }) {
  const R = 20, V = THREE.Vector3, T = M.territorios;
  const chico = Math.min(innerWidth, innerHeight) < 700;
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const grupo = new THREE.Group();

  /* ── dónde va cada continente: triángulo real con distancias^0,35 ── */
  const lat0 = T.reduce((s, t) => s + t.lat, 0) / T.length, lon0 = T.reduce((s, t) => s + t.lon, 0) / T.length;
  const km = t => [(t.lon - lon0) * 111.32 * Math.cos(lat0 * Math.PI / 180), (t.lat - lat0) * 110.95];
  const d = (a, b) => Math.pow(kmEntre(a, b), .35) * .193;           // radianes
  const [A, B, C] = T;                                                // lenca, puelo, curarrehue
  const pa = km(A), pb = km(B), rumbo = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
  const ab = Math.max(d(A, B), 1.15), ac = Math.max(d(A, C), 1.4), bc = Math.max(d(B, C), 1.4);   // Lenca y Puelo, bien separados
  const x = (ac * ac - bc * bc + ab * ab) / (2 * ab), y = Math.sqrt(Math.max(0, ac * ac - x * x));
  const gira = (u, v) => [u * Math.cos(rumbo) - v * Math.sin(rumbo), u * Math.sin(rumbo) + v * Math.cos(rumbo)];
  const plano = [[0, 0], gira(ab, 0), gira(x, y)];
  const mx = (plano[0][0] + plano[1][0] + plano[2][0]) / 3, my = (plano[0][1] + plano[1][1] + plano[2][1]) / 3;
  const conts = T.map((t, i) => {
    const u = plano[i][0] - mx, v = plano[i][1] - my, a = Math.hypot(u, v), s = a ? Math.sin(a) / a : 1;
    return { t, i, dir: new V(u * s, v * s, Math.cos(a)).normalize(), r: .36 * Math.sqrt((t.ha || 1)) ** .95, color: new THREE.Color(t.color) };
  });

  /* ── ruido y relieve (única fuente: de aquí salen tierra, costa, árboles y agua) ── */
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const mez = (a, b, t) => a + (b - a) * t;
  function ruido(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
    return mez(mez(mez(hash(i, j, k), hash(i + 1, j, k), u), mez(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
               mez(mez(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), mez(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
  }
  const fbm = (x, y, z, n) => { let a = .5, s = 0; for (let o = 0; o < n; o++) { s += a * ruido(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s / (1 - .5 ** n); };
  /* elevación en [-1, 1]; > 0 es tierra. Devuelve también de qué continente es */
  function relieve(p) {
    const warp = (fbm(p.x * 4.1, p.y * 4.1, p.z * 4.1, 4) - .5) * .85;
    let m = -1, quien = 0, segundo = -1;
    for (const c of conts) {
      const k = 1 - Math.acos(Math.min(1, p.dot(c.dir))) / c.r + warp;
      if (k > m) { segundo = m; m = k; quien = c.i; } else if (k > segundo) segundo = k;
    }
    if (segundo > -.12) m -= (segundo + .12) * .9 * Math.max(0, 1 - (m - segundo) * 4);   // canal entre vecinos
    if (m <= 0) return { e: Math.max(-1, m), quien };
    const cresta = 1 - Math.abs(fbm(p.x * 7 + 11, p.y * 7, p.z * 7, 4) * 2 - 1);
    const monte = Math.pow(cresta, 4) * Math.min(1, m * 2.2);
    return { e: Math.min(1, m * .22 + monte * .85), quien };
  }

  /* ── esfera de seis caras (índices compartidos, normales sin costura) ── */
  const N = chico ? 84 : 132;
  const nv = 6 * (N + 1) * (N + 1);
  const pTierra = new Float32Array(nv * 3), nTierra = new Float32Array(nv * 3), pMar = new Float32Array(nv * 3), elev = new Float32Array(nv), indices = [];
  const caras = [[[1,0,0],[0,0,-1],[0,1,0]], [[-1,0,0],[0,0,1],[0,1,0]], [[0,1,0],[1,0,0],[0,0,-1]], [[0,-1,0],[1,0,0],[0,0,1]], [[0,0,1],[1,0,0],[0,1,0]], [[0,0,-1],[-1,0,0],[0,1,0]]];
  const alto = e => R + (e > 0 ? e * 2.1 + .03 : e * .8);
  const p = new V(), t1 = new V(), t2 = new V(), a = new V(), b = new V(), n = new V(), q = new V();
  let v = 0;
  caras.forEach(([f, ux, uy], cara) => {
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++, v++) {
      const s = Math.tan((i / N * 2 - 1) * Math.PI / 4), t = Math.tan((j / N * 2 - 1) * Math.PI / 4);
      p.set(f[0] + ux[0] * s + uy[0] * t, f[1] + ux[1] * s + uy[1] * t, f[2] + ux[2] * s + uy[2] * t).normalize();
      const e = relieve(p).e; elev[v] = e;
      q.copy(p).multiplyScalar(R).toArray(pMar, v * 3);
      q.copy(p).multiplyScalar(alto(e)).toArray(pTierra, v * 3);
      n.copy(p);
      if (e > -.1) {
        t1.set(p.y, -p.x, 0); if (t1.lengthSq() < 1e-4) t1.set(0, p.z, -p.y); t1.normalize(); t2.crossVectors(p, t1);
        const paso = 1.4 / N;
        a.copy(p).addScaledVector(t1, paso).normalize(); a.multiplyScalar(alto(relieve(a).e));
        b.copy(p).addScaledVector(t2, paso).normalize(); b.multiplyScalar(alto(relieve(b).e));
        q.copy(p).multiplyScalar(alto(e));
        n.crossVectors(a.sub(q), b.sub(q)).normalize(); if (n.dot(p) < 0) n.negate();
      }
      n.toArray(nTierra, v * 3);
    }
    const base = cara * (N + 1) * (N + 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = base + j * (N + 1) + i;
      indices.push(k, k + 1, k + N + 2, k, k + N + 2, k + N + 1);
    }
  });
  const aElev = new THREE.BufferAttribute(elev, 1), idx = new THREE.BufferAttribute(new Uint32Array(indices), 1);
  const geo = (pos, nor) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aElev', aElev); g.setIndex(idx); return g; };

  const U = { uT: { value: 0 }, uSol: { value: new V(1, 1, 1).normalize() }, uNeon: { value: 1 } };
  const RUIDO = `float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s*1.07;}`;
  const ATMOS = `vec3 cielo(vec3 R, vec3 up, vec3 sol){
    float h=clamp(dot(R,up),0.,1.);
    vec3 c=mix(vec3(.42,.86,.78),vec3(.02,.12,.26),pow(h,.55));
    c+=vec3(1.,.78,.45)*pow(max(dot(R,sol),0.),12.)*.45;
    return c*(.25+.75*smoothstep(-.35,.55,dot(up,sol)));}`;

  /* ── tierra ── */
  const tierra = new THREE.Mesh(geo(pTierra, nTierra), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `attribute float aElev; uniform float uNeon; varying float vE; varying vec3 vN,vW,vO;
      void main(){vE=aElev; vO=position; float l=length(position); vec3 u=position/l;
        vN=normalize(mat3(modelMatrix)*mix(normal,u,uNeon));
        vec4 w=modelMatrix*vec4(u*mix(l,${(R + .06).toFixed(2)},uNeon),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uT; uniform float uNeon; uniform vec3 uSol; varying float vE; varying vec3 vN,vW,vO;
      ${RUIDO}
      void main(){
        if(vE<mix(-.06,0.,step(.5,uNeon))) discard;
        vec3 up=normalize(vW), N=normalize(vN);
        float g=n(vO*2.4)*.6+n(vO*9.)*.4;
        float pend=1.-clamp(dot(N,up),0.,1.);
        vec3 c=mix(vec3(.012,.085,.030),vec3(.085,.26,.055),g);
        c=mix(c,vec3(.22,.34,.09),smoothstep(.66,.82,n(vO*1.3+7.)));
        c=mix(vec3(.50,.43,.27),c,smoothstep(.008,.035,vE));
        c=mix(c,vec3(.13,.125,.10),smoothstep(.2,.42,pend)*smoothstep(.22,.45,vE));
        c=mix(c,vec3(.82,.90,.92),smoothstep(.74,.86,vE+(g-.5)*.16));
        float dia=max(dot(N,uSol),0.), amb=.34+.25*max(dot(up,uSol),0.);
        vec3 col=c*(vec3(.35,.55,.62)*amb+vec3(1.25,1.08,.82)*dia*1.35);
        vec3 V=normalize(cameraPosition-vW);
        col+=vec3(.10,.42,.34)*pow(1.-max(dot(up,V),0.),3.)*.55;
        vec3 q=normalize(vO);
        float selva=fbm(q*11.);
        vec3 nb=mix(vec3(.015,.13,.05),vec3(.2,.55,.15),selva);
        nb=mix(nb,vec3(.55,.75,.28),smoothstep(.62,.74,fbm(q*2.3+fbm(q*4.)*.7)));
        float rio=pow(1.-abs(fbm(q*4.5+7.)*2.-1.),12.);
        float savia=.55+.45*sin(uT*1.6-q.y*9.+q.x*5.);
        float costa=1.-smoothstep(0.,.04,vE);
        vec3 neon=nb*(.2+clamp(dot(up,uSol)*.75+.35,0.,1.))+vec3(.35,1.,.65)*(rio*savia*.95+costa*(.6+.55*savia));
        neon+=vec3(.25,1.,.55)*pow(1.-max(dot(up,V),0.),2.6)*.85;
        gl_FragColor=vec4(mix(pow(col,vec3(.4545)),neon,uNeon),1.);
      }`
  }));

  /* ── agua ── */
  const NW = 16; let semilla = 11; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const olas = [], fases = new Float32Array(NW), vel = [];
  for (let i = 0; i < NW; i++) {
    const f = i / (NW - 1), k = 1.6 * Math.pow(26, f), u = az() * 2 - 1, ang = az() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    olas.push(new THREE.Vector4(s * Math.cos(ang) * k, s * Math.sin(ang) * k, u * k, .034 * (1 - .3 * f)));
    vel.push(Math.sqrt(9.81 * k) * .2);
  }
  const mar = new THREE.Mesh(geo(pMar), new THREE.ShaderMaterial({
    uniforms: { ...U, uOlas: { value: olas }, uFase: { value: fases } },
    vertexShader: `attribute float aElev; varying float vE; varying vec3 vW,vO;
      void main(){vE=aElev; vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `precision highp float;
      uniform mat4 modelMatrix; uniform float uNeon; uniform float uT; uniform vec3 uSol; uniform vec4 uOlas[${NW}]; uniform float uFase[${NW}];
      varying float vE; varying vec3 vW,vO;
      ${ATMOS}
      ${RUIDO}
      void main(){
        vec3 up=normalize(vW);
        float fp=length(fwidth(vO))+1e-5;
        vec3 g=vec3(0.);
        for(int i=0;i<${NW};i++){
          vec3 k=uOlas[i].xyz; float lk=length(k);
          float fade=1.-smoothstep(.5,1.9,lk*fp);
          if(fade<=0.) continue;
          g+=uOlas[i].w*cos(dot(k,vO)+uFase[i])*(k/lk)*fade;
        }
        g=mat3(modelMatrix)*g; g-=up*dot(g,up);
        vec3 N=normalize(up-g);
        vec3 I=normalize(vW-cameraPosition);
        vec3 Rf=reflect(I,N); Rf+=up*max(0.,.02-dot(Rf,up));
        float ct=clamp(dot(-I,N),0.,1.);
        float F=.02+.98*pow(1.-ct,5.);
        float hondo=clamp(-vE*2.6,0.,1.);
        vec3 cuerpo=mix(vec3(.03,.55,.50),vec3(.004,.11,.24),pow(hondo,.55));
        float luz=.18+.82*smoothstep(-.3,.7,dot(up,uSol));
        float cresta=clamp(.5+dot(g,I)*7.,0.,1.);
        cuerpo*=luz*(.8+.7*cresta);
        vec3 col=mix(cuerpo,cielo(Rf,up,uSol),F);
        float sp=max(dot(Rf,uSol),0.);
        col+=vec3(1.,.86,.6)*(pow(sp,900.)*9.+pow(sp,160.)*.8+pow(sp,26.)*.07);
        float orilla=1.-smoothstep(0.,.11,-vE);
        float espuma=orilla*smoothstep(.55,.98,sin(vE*190.+uT*1.9+sin(vO.x*3.1+vO.y*4.3)*2.)*.5+.5);
        espuma+=(1.-smoothstep(0.,.016,-vE))*.7;
        col=mix(col,vec3(.82,.97,.93)*luz,clamp(espuma,0.,.85));
        col+=vec3(.08,.45,.38)*pow(1.-max(dot(up,-I),0.),3.5)*.6;
        col=col/(1.+col*.18);
        vec3 q=normalize(vO);
        float Ln=clamp(dot(up,uSol)*.75+.35,0.,1.);
        vec3 neon=mix(vec3(0.,.07,.09),vec3(.02,.27,.25),smoothstep(.38,.66,fbm(q*3.+fbm(q*5.)*.6)))*(.2+Ln);
        float savia=.55+.45*sin(uT*1.6-q.y*9.+q.x*5.);
        neon+=vec3(.2,.9,.55)*(1.-smoothstep(0.,.14,-vE))*(.25+.3*savia);
        neon+=vec3(.3,1.,.6)*pow(1.-abs(fbm(q*6.+3.)*2.-1.),16.)*savia*.28;
        neon+=vec3(.25,1.,.55)*pow(1.-max(dot(up,-I),0.),2.6)*.85;
        gl_FragColor=vec4(mix(pow(col,vec3(.4545)),neon,uNeon),1.);
      }`
  }));
  grupo.add(mar, tierra);

  /* ── la selva: más densa con cada registro ── */
  const arbolG = new THREE.ConeGeometry(.5, 1.6, 5, 1); arbolG.translate(0, .75, 0);
  const cupos = conts.map(c => Math.round(Math.min(3200, (650 + de(c.t.id).length * 45) * (c.t.ha || 1) ** .6) * (chico ? .5 : 1)));
  const selva = new THREE.InstancedMesh(arbolG, new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `uniform float uT; uniform float uNeon; uniform vec3 uSol; varying vec3 vC;
      void main(){
        vec4 m=modelMatrix*instanceMatrix*vec4(position*(1.-uNeon),1.);
        vec3 pie=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        m.xyz+=cross(normalize(pie),vec3(.3,.9,.2))*sin(uT*1.3+pie.x*1.7+pie.z*2.3)*.025*position.y;
        vec3 up=normalize(pie);
        vec3 N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
        float dia=max(dot(N,uSol),0.);
        vec3 base=instanceColor*(.45+.55*clamp(position.y/1.5,0.,1.));
        vC=pow(base*(.3+.3*max(dot(up,uSol),0.)+dia*1.5),vec3(.4545));
        gl_Position=projectionMatrix*viewMatrix*m;}`,
    fragmentShader: `varying vec3 vC; void main(){gl_FragColor=vec4(vC,1.);}`
  }), cupos.reduce((s, x) => s + x, 0));
  const obj = new THREE.Object3D(), arriba = new V(0, 1, 0), color = new THREE.Color();
  let puestos = 0;
  conts.forEach((c, ci) => {
    let van = 0;
    for (let intento = 0; intento < cupos[ci] * 12 && van < cupos[ci]; intento++) {
      p.randomDirection().multiplyScalar(c.r * 1.2 * Math.sqrt(Math.random())).add(c.dir).normalize();
      const r = relieve(p);
      if (r.quien !== ci || r.e < .03 || r.e > .62) continue;
      obj.position.copy(p).multiplyScalar(alto(r.e) - .02);
      obj.quaternion.setFromUnitVectors(arriba, p);
      const s = .11 + Math.random() * .17; obj.scale.set(s * .85, s * (1 + Math.random() * .5), s * .85); obj.updateMatrix();
      selva.setMatrixAt(puestos, obj.matrix);
      color.setHSL(.27 + Math.random() * .13, .62, .07 + Math.random() * .12);
      selva.setColorAt(puestos, color);
      puestos++; van++;
    }
  });
  selva.count = puestos;
  grupo.add(selva);

  /* ── nubes y aire ── */
  const nubes = new THREE.Mesh(new THREE.SphereGeometry(R + 2.7, 96, 64), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vO,vW; void main(){vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uT; uniform float uNeon; uniform vec3 uSol; varying vec3 vO,vW;
      ${RUIDO}
      void main(){
        vec3 p=vO*.17+vec3(uT*.012,0.,uT*.008);
        float f=n(p)*.5+n(p*2.1+n(p*3.))*.3+n(p*5.3)*.2;
        float a=smoothstep(.56,.8,f);
        float luz=.2+.8*smoothstep(-.3,.7,dot(normalize(vW),uSol));
        float cerca=smoothstep(2.,11.,length(cameraPosition-vW));
        gl_FragColor=vec4(mix(vec3(1.),vec3(.8,.95,.88),uNeon)*luz,a*mix(.16,.5,uNeon)*cerca);
      }`
  }));
  const aire = new THREE.Mesh(new THREE.SphereGeometry(R + 4.6, 72, 48), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN,vW; void main(){vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uSol; uniform float uNeon; varying vec3 vN,vW;
      void main(){vec3 V=normalize(cameraPosition-vW); float k=pow(max(dot(-vN,V),0.),3.2);
        gl_FragColor=vec4(mix(vec3(.3,.68,1.),vec3(.15,.9,.45),uNeon)*k*mix(1.9,2.2,uNeon)*(.45+.55*smoothstep(-.4,.6,dot(vN,uSol))),1.);}`
  }));
  const esporas = polvo(chico ? 350 : 700, R + 1.5, R + 11, 0xc9ff9a, .24, .75);
  grupo.add(nubes, aire, esporas);

  /* ── micelio sobre el mar ── */
  const pulsos = [];
  for (let i = 0; i < conts.length; i++) for (let j = i + 1; j < conts.length; j++) {
    const pts = [], u = conts[i].dir, w = conts[j].dir, ang = u.angleTo(w);
    for (let k = 0; k <= 48; k++) {
      const f = k / 48;
      pts.push(new V().addScaledVector(u, Math.sin((1 - f) * ang)).addScaledVector(w, Math.sin(f * ang)).normalize().multiplyScalar(R + 1.6 + Math.sin(f * Math.PI) * ang * 2.4));
    }
    const curva = new THREE.CatmullRomCurve3(pts);
    grupo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x9dffc4, transparent: true, opacity: .4 })));
    for (let k = 0; k < 3; k++) { const s = halo('#9dffc4', .9); grupo.add(s); pulsos.push({ s, curva, f: k / 3 }); }
  }

  /* ── los recuerdos de cada continente, suspendidos sobre su selva ── */
  const cartas = [], videos = [];
  let tamano = 1, neon = 1, dia = false;
  const negro = new THREE.Color(0x000000), celeste = new THREE.Color(0x5fa8dd), fondo = new THREE.Color();
  const disco = signo => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.strokeStyle = '#c9ffe0'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 40, 0, 7); g.stroke(); g.fillStyle = '#eafff2'; g.font = '40px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(signo, 64, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  for (const c of conts) {
    const centro = c.dir.clone().multiplyScalar(alto(Math.max(0, relieve(c.dir).e)));
    const u = new V(c.dir.y, -c.dir.x, 0); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize();
    const w = new V().crossVectors(c.dir, u);
    c.cima = c.dir.clone().multiplyScalar(R + 4.2);
    grupo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([centro, c.cima]), new THREE.LineBasicMaterial({ color: c.color, transparent: true, opacity: .55 })));
    c.luz = halo(c.t.color, 3.2); c.luz.position.copy(c.cima); grupo.add(c.luz);
    const todo = de(c.t.id).filter(m => m.tipo !== 'audio');
    const lista = [...todo.filter(m => m.destacado), ...todo.filter(m => !m.destacado).reverse()].slice(0, chico ? 4 : 7);
    const anillo = lista.length ? lista : [null];
    anillo.forEach((m, k) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m ? null : disco('◎'), color: m ? 0x1c4a34 : 0xffffff, transparent: true, depthWrite: false }));
      s.userData = { c, m, a: k / anillo.length * Math.PI * 2, u, w, R: m ? (lista.length > 1 ? 2.2 + (k % 2) * .8 : 0) : 0, h: R + (m && lista.length === 1 ? 6.4 : 4.2 + (k % 2) * .9), w2: 1.4, h2: 1.4 };
      grupo.add(s); cartas.push(s);
      if (!m) return;
      const mini = () => redonda(m.mini, c.t.color, tx => { s.material.map = tx; s.material.color.set(0xffffff); s.material.needsUpdate = true; s.userData.w2 = s.userData.h2 = 2.5; });
      if (m.tipo === 'video' && videos.length < 2) {
        const vd = Object.assign(document.createElement('video'), { src: m.src, muted: true, loop: true, playsInline: true, preload: 'none' });
        vd.onloadeddata = () => { const tx = new THREE.VideoTexture(vd); tx.colorSpace = THREE.SRGBColorSpace; const q = vd.videoWidth / vd.videoHeight || 1;
          tx.repeat.set(Math.min(1, 1 / q), Math.min(1, q)); tx.offset.set((1 - tx.repeat.x) / 2, (1 - tx.repeat.y) / 2);
          s.material.map = tx; s.material.alphaMap = circulo; s.material.color.set(0xffffff); s.material.needsUpdate = true; s.userData.w2 = s.userData.h2 = 2.9; };
        videos.push(vd);
      } else mini();
    });
    const e = document.createElement('button'); e.className = 'rot nombre';
    const cuantos = de(c.t.id).length;
    e.textContent = c.t.nombre.split(' · ')[0];
    const sm = document.createElement('small'); sm.textContent = cuantos ? cuantos + (cuantos === 1 ? ' registro' : ' registros') : 'por sembrar'; e.append(sm);
    e.onclick = ev => alTocarNombre(c.t.id, ev.detail === 0);
    capaRotulos.append(e); c.rotulo = e;
  }

  /* ── sobrevuelo guiado ── */
  let enTour = false, tTour = 0, foco = null;
  const POR = 11;                                   // segundos sobre cada continente
  const ojo = new V(), mira = new V(), vPos = new V(), vMira = new V(), miraActual = new V();
  function pose(c, giro, cerca) {
    const u = new V(c.dir.y, -c.dir.x, 0); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize();
    const w = new V().crossVectors(c.dir, u);
    const lado = u.multiplyScalar(Math.cos(giro)).addScaledVector(w, Math.sin(giro));
    const ang = c.r * (cerca ? 1.35 : 1.8);
    vPos.copy(c.dir).multiplyScalar(Math.cos(ang)).addScaledVector(lado, Math.sin(ang)).normalize().multiplyScalar(R + (cerca ? 9.5 : 14) + (camara.aspect < .8 ? 10 : 0));
    vMira.copy(c.dir).multiplyScalar(R + 2.4);
  }
  const orden = [2, 0, 1];                           // de norte a sur
  function volar(dt) {
    tTour += dt;
    const k = Math.floor(tTour / POR) % orden.length, f = (tTour % POR) / POR, c = conts[orden[k]];
    pose(c, k * 2.1 + tTour * .11, f > .12 && f < .86);
    const s = 1 - Math.exp(-dt * 1.25);
    const largo = mez(camara.position.length(), vPos.length(), s);
    camara.position.lerp(vPos, s);
    const salto = camara.position.angleTo(vPos);      // por encima de la curva, nunca a través del planeta
    camara.position.setLength(Math.max(largo, R + 8 + salto * 9));
    miraActual.lerp(vMira, 1 - Math.exp(-dt * 1.9));
    camara.up.lerp(c.dir, s * .8).normalize();
    camara.lookAt(miraActual);
    return c;
  }

  const proyectada = new V(), haciaCam = new V(), der = new V(), alza = new V(), frente = new V();
  let reproduciendo = false;
  const conReloj = [];
  return {
    grupo, R,
    centro: id => conts.find(c => c.t.id === id)?.dir,
    /* vista de partida: mirando el corazón del triángulo */
    inicio: k => new V(0, .1, 1).normalize().multiplyScalar(76 * k ** .78),
    recorrer(si, miraDesde) {
      enTour = si; tTour = 0; foco = null;
      if (si) miraActual.copy(miraDesde); else camara.up.set(0, 1, 0);
    },
    get enTour() { return enTour; },
    get dia() { return dia; },
    ponerDia(si, yaMismo) { dia = si; if (yaMismo) neon = si ? 0 : 1; },
    tamanoDe(k) { tamano = k; },
    activar(si) {
      reproduciendo = si && !calma;
      for (const vd of videos) reproduciendo ? vd.play().catch(() => {}) : vd.pause();
      if (!si) { for (const c of conts) c.rotulo.style.display = 'none'; escena.background = null; }
    },
    despertar(id) { foco = { id, v: 1 }; },
    /* ¿qué se tocó? una carta o la tierra de un continente */
    tocar(rayo) {
      const golpeMar = rayo.intersectObject(mar)[0];
      const carta = rayo.intersectObjects(cartas.filter(s => s.visible))[0];
      if (carta && (!golpeMar || carta.distance < golpeMar.distance)) return { id: carta.object.userData.c.t.id, item: carta.object.userData.m };
      if (!golpeMar) return null;
      const dir = grupo.worldToLocal(golpeMar.point.clone()).normalize(), r = relieve(dir);
      return { id: r.e > -.12 ? conts[r.quien].t.id : null };   // id null: tocaron el mar
    },
    paso(dt, t, visibles) {
      U.uT.value = t;
      neon += ((dia ? 0 : 1) - neon) * (1 - Math.exp(-dt * 2.4));
      U.uNeon.value = neon; selva.visible = neon < .98;
      /* día despejado: cielo celeste al acercarse, espacio oscuro desde lejos */
      const cerca = THREE.MathUtils.clamp((62 - (camara.position.length() - R)) / 45, 0, 1);
      escena.background = fondo.copy(negro).lerp(celeste, (1 - neon) * (.12 + .88 * cerca));
      esporas.visible = neon > .5 || cerca < .5;
      for (let i = 0; i < NW; i++) fases[i] = (t * vel[i]) % (Math.PI * 2);
      camara.updateMatrixWorld();
      camara.matrixWorld.extractBasis(der, alza, frente);
      U.uSol.value.set(0, 0, 0).addScaledVector(frente, .5).addScaledVector(der, .72).addScaledVector(alza, .48).normalize();
      nubes.rotation.y = t * .012; esporas.rotation.y = t * .03; esporas.rotation.z = t * .012;
      const enFoco = enTour ? volar(dt) : null;
      for (const c of conts) {
        c.luz.scale.setScalar(3.2 * (1 + Math.sin(t * 1.05 + c.i * 2) * .12 + (foco?.id === c.t.id ? foco.v * 1.6 : 0)));
      }
      if (foco) { foco.v -= dt * 1.3; if (foco.v <= 0) foco = null; }
      for (const s of cartas) {
        const d = s.userData, g = d.a + t * .16, grande = enFoco === d.c ? 1.45 : 1;
        s.position.copy(d.c.dir).multiplyScalar(d.h + Math.sin(t * .8 + d.a * 2) * .22).addScaledVector(d.u, Math.cos(g) * d.R).addScaledVector(d.w, Math.sin(g) * d.R);
        s.visible = tamano > 0 || !d.m;
        s.scale.set(d.w2 * grande * (tamano || 1), d.h2 * grande * (tamano || 1), 1);
      }
      for (const p of pulsos) p.curva.getPoint((p.f + t * .06) % 1, p.s.position);
      for (const c of conts) {
        grupo.localToWorld(proyectada.copy(c.dir).multiplyScalar(R + 1.5));
        haciaCam.copy(camara.position).normalize();
        const ver = visibles && !enTour && c.dir.dot(haciaCam) > .35;
        proyectada.project(camara);
        c.rotulo.style.display = ver ? 'block' : 'none';
        if (ver) { c.rotulo.style.left = (proyectada.x + 1) / 2 * innerWidth + 'px'; c.rotulo.style.top = (1 - proyectada.y) / 2 * innerHeight + 'px'; }
      }
      return enFoco ? enFoco.t : null;
    }
  };
};
