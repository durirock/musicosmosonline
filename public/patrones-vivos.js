/* ════════════════════════════════════════════════════════════════════════════
   EL QUINTO ELEMENTO · los patrones de Andrés, vivos, más allá de los planetas
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026 · ver AUTORIA.md
   ----------------------------------------------------------------------------
   Diecisiete dibujos hechos a mano. De cada uno se guardó la línea central del trazo y, en cada
   punto, cuánta tinta hay que recorrer para llegar ahí desde su nudo. Por eso la energía azul no
   pasa por encima del dibujo: entra por el nudo y corre por las líneas, como agua en un surco.

     1. EL CORAZÓN   un dibujo envuelto en una esfera; late con el bombo y los graves
     2. LAS RUNAS    dieciséis dibujos en espiral dorada a su alrededor, curvados hacia adentro.
                     Cada altura musical despierta siempre la misma runa
     3. LA CRECIDA   sin música son runas antiguas, apenas grabadas; con música o al llegar, se inundan
     4. EL REPOSO    lejos se dibujan solo los trazos largos; fuera de la mirada, nada

   Datos: patrones-vivos.bin, 4 enteros de 16 bits por punto (x, y, recorrido, grosor + fin de trazo).

     const q = crearPatrones({ THREE, camera, renderer, tactil });   padre.add(q.grupo)
     q.cuadro(dt, t)   q.nota(altura 0..127, fuerza 0..1, dura s)   q.golpe(fuerza)   q.tinte(0..1)
   ════════════════════════════════════════════════════════════════════════════ */
const RADIO = 150, TAM = 57, CORAZON = 17, NP = 5, AUREO = Math.PI * (3 - Math.sqrt(5));
// qué dibujo va en cada lugar de la espiral, de arriba abajo; el 2 es el corazón
const LUGAR = [10, 3, 15, 6, 16, 9, 1, 12, 13, 0, 14, 8, 7, 11, 5, 4];

const VS = `
  attribute vec4 aA, aB; uniform vec2 uAng; uniform float uR, uT, uGrosor, uAlto, uFaro, uGolpe, uSem; uniform vec2 uPul[${NP}];
  varying float vD, vL, vF, vLargo; varying vec2 vP;
  float ola(float d){ float e=0.; for(int i=0;i<${NP};i++){ float x=(d-uPul[i].x)*13.; e+=uPul[i].y*exp(-x*x); } return e; }
  vec3 lugar(vec4 p){                                    // del papel a la cúpula; donde pasa la energía, el trazo se levanta
    vec2 q=(p.xy*2.-1.)*uAng; float r=uR*(1.+.012*sin(q.x*7.+uT*.6+uSem)+.012*sin(q.y*9.-uT*.45+uSem*2.)) - ola(p.z)*uR*.022;
    return vec3(sin(q.x)*cos(q.y),sin(q.y),cos(q.x)*cos(q.y))*r*(1.+uGolpe); }
  void main(){
    float gb=aA.w*65535.; if(gb>255.5){ gl_Position=vec4(2.,2.,2.,1.); return; }      // aquí termina un trazo: no se une con el siguiente
    vec4 a=projectionMatrix*modelViewMatrix*vec4(lugar(aA),1.), b=projectionMatrix*modelViewMatrix*vec4(lugar(aB),1.);
    if(a.w<.2||b.w<.2){ gl_Position=vec4(2.,2.,2.,1.); return; }
    float asp=projectionMatrix[1][1]/projectionMatrix[0][0]; vec2 px=vec2(uAlto*asp,uAlto)*.5;
    vec2 sa=a.xy/a.w*px, sb=b.xy/b.w*px, dir=sb-sa; float L=length(dir); dir=L>.0001?dir/L:vec2(1.,0.); vec2 n=vec2(-dir.y,dir.x);
    vec4 c=mix(a,b,position.x); float real=gb/4000.*uR*uAng.y*uGrosor*projectionMatrix[1][1]*uAlto*.5/c.w;   // medio grosor del trazo, en píxeles
    real=min(real,uAlto*.00135);                        // de cerca la línea sigue siendo fina, como la pluma
    float w=max(real,.62)+.75; vF=clamp(real/.62,uFaro,1.)*smoothstep(3.,34.,c.w); vL=position.y*w; vLargo=w-.75; vD=mix(aA.z,aB.z,position.x); vP=mix(aA.xy,aB.xy,position.x);
    c.xy+=n*position.y*w/px*c.w; gl_Position=c; }`;
const FS = `
  uniform float uT, uLlena, uLuz, uLargoT, uTinte, uSem, uGolpe; uniform vec2 uPul[${NP}]; varying float vD, vL, vF, vLargo; varying vec2 vP;
  void main(){
    float borde=1.-smoothstep(vLargo-.45,vLargo+.75,abs(vL)); if(borde<.01) discard;
    float agua=1.-smoothstep(uLlena-.05,uLlena,vD), frente=exp(-pow((vD-uLlena)*34.,2.))*step(.02,uLlena)*step(uLlena,1.02);
    float s=vD*uLargoT, corre=pow(.5+.5*sin(s*.42-uT*2.1+uSem),6.)*.55+pow(.5+.5*sin(s*.17-uT*1.3+uSem*3.),10.)*.6;      // la corriente que nunca se detiene
    float e=0.; for(int i=0;i<${NP};i++){ float x=vD-uPul[i].x; e+=uPul[i].y*(x<0.?exp(x*9.):exp(-x*x*22000.)); }      // cada nota: cabeza brillante y estela
    float k=.5+.5*sin(vP.x*3.1+vP.y*2.3+uSem+uT*.12);
    vec3 piedra=vec3(.045,.075,.21), hondo=vec3(.02,.13,.72), vivo=vec3(.03,.42,1.), calipso=vec3(.05,.92,.95), morado=vec3(.40,.18,1.);
    vec3 cuerpo=mix(mix(hondo,vivo,k),morado,smoothstep(.62,1.,k)*mix(.30,.62,uTinte));
    vec3 c=piedra*(1.-agua)+cuerpo*agua*(.40+corre)+mix(calipso,vec3(.75,1.,1.),.35)*frente*.9;
    c+=mix(mix(vivo,calipso,.65),morado,uTinte*.45)*e*.85+vec3(.45,.9,1.)*e*e*.22; c*=1.+uGolpe*5.;
    gl_FragColor=vec4(c*borde*vF*uLuz,1.); }`;

export function crearPatrones({ THREE, camera, renderer, tactil }) {
  const grupo = new THREE.Group(), giro = new THREE.Group(); grupo.add(giro); grupo.name = 'quinto-elemento';
  const T = { value: 0 }, alto = { value: 800 }, tinte = { value: 0 }, grosor = { value: .62 }, runas = [], _v = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion();
  let corazon = null, lista = false, pidiendo = null, latido = 0, musica = 0, calidad = 1, lento = 0, sueltos = 0, abre = 1;
  const cuad = new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]);

  function runa(buf, i, o) {
    const dv = new DataView(buf), h = 4 + i * 24, ini = dv.getUint32(h, true), n = dv.getUint32(h + 4, true), ex = [8, 12, 16, 20].map((k) => dv.getFloat32(h + k, true));
    const ib = new THREE.InstancedInterleavedBuffer(new Uint16Array(buf, ini, n * 4), 4, 1), g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(cuad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aA', new THREE.InterleavedBufferAttribute(ib, 4, 0, true)); g.setAttribute('aB', new THREE.InterleavedBufferAttribute(ib, 4, 4, true));   // el mismo dato, corrido un punto
    const u = { uT: T, uAlto: alto, uTinte: tinte, uGrosor: grosor, uAng: { value: o.ang }, uR: { value: o.R }, uFaro: { value: 0 }, uGolpe: { value: 0 }, uSem: { value: i * 2.4 }, uPul: { value: Array.from({ length: NP }, () => new THREE.Vector2(-9, 0)) }, uLlena: { value: 0 }, uLuz: { value: 1 }, uLargoT: { value: 260 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    g.instanceCount = n - 1; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, o.R * (o.esfera ? 0 : 1)), o.esfera ? o.R * 1.2 : TAM * 1.25); m.raycast = () => {};
    return Object.assign(m, { userData: { u, n: n - 1, ex, pul: Array.from({ length: NP }, () => ({ t: 9, f: 0, v: .5 })), k: 0, llena: 0, sed: 0, dib: i } });
  }
  function cargar() {
    return pidiendo || (pidiendo = fetch(new URL('patrones-vivos.bin', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((buf) => {
      // el corazón: el dibujo envuelve media esfera y su espejo la cierra, así las líneas se encuentran en la costura
      corazon = [1, -1].map((z) => { const m = runa(buf, 2, { ang: new THREE.Vector2(Math.PI / 2, 1.62), R: CORAZON, esfera: true }); m.scale.z = z; giro.add(m); return m; });
      LUGAR.forEach((d, k) => {
        const m = runa(buf, d, { ang: new THREE.Vector2(TAM / RADIO, TAM / RADIO), R: RADIO }), y = 1 - 2 * (k + .5) / LUGAR.length, r = Math.sqrt(1 - y * y), a = k * AUREO;
        m.scale.x = -1;                                                                // se leen al derecho desde adentro
        m.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(_v.set(Math.cos(a) * r, y, Math.sin(a) * r), _c.set(0, 0, 0), new THREE.Vector3(0, 1, 0)));
        giro.add(m); runas.push(m);
      });
      polen(); lista = true;
    }).catch((e) => { console.warn('Quinto Elemento', e); pidiendo = null; }));
  }
  /* motas que salen del corazón hacia las runas: dan hondura al vacío que hay entre ellas */
  let motas = null;
  function polen() {
    const n = tactil ? 260 : 520, p = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) p[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(p, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), RADIO);
    motas = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: T, uAlto: alto, uF: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aS; uniform float uT,uAlto,uF; varying float vA; void main(){ float f=fract(aS.x+uT*(.012+.012*aS.y)), y=aS.z*2.-1., a=aS.w*6.2832+f*2.4+uT*.02, r=sqrt(1.-y*y); vec3 p=vec3(cos(a)*r,y,sin(a)*r)*mix(${CORAZON}.,${RADIO}.,f);
        vec4 mv=modelViewMatrix*vec4(p,1.); vA=smoothstep(0.,.12,f)*smoothstep(1.,.75,f)*(.25+.75*uF); gl_PointSize=clamp((.5+aS.y)*uAlto*.0016*220./-mv.z,1.,5.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(vec3(.10,.55,1.)*vA*exp(-d*d*16.)*.8,1.); }` }));
    motas.raycast = () => {}; giro.add(motas);
  }
  const pulso = (m, f, v) => { const d = m.userData, p = d.pul[d.k = (d.k + 1) % NP]; p.t = 0; p.f = Math.min(1, f); p.v = v; };

  return {
    grupo, RADIO, runas, cargar, grosor,
    get lista() { return lista; },
    /* cada altura vive en su runa; las notas cortas corren más rápido */
    nota(altura, fuerza, dura) { if (!lista || !(fuerza > .04)) return; const m = runas[(Math.round(altura) * 5 % runas.length + runas.length) % runas.length]; pulso(m, .35 + fuerza * .75, dura > 1.2 ? .28 : dura > .4 ? .42 : .62); m.userData.sed = 1; musica = 1; },
    golpe(f) { if (!lista) return; latido = Math.max(latido, f); corazon.forEach((m) => pulso(m, f, .8)); musica = 1; },
    tinte(k) { tinte.meta = k; },
    /* qué runa toca un rayo (la más cercana a su eje) */
    apunta(ray) {
      if (!lista) return -1; grupo.updateWorldMatrix(true, true); grupo.getWorldPosition(_c); let mejor = -1, d0 = 1;
      const o = ray.origin.clone().sub(_c), b = o.dot(ray.direction), h = b * b - o.lengthSq() + RADIO * RADIO; if (h < 0) return -1;
      const s = Math.sqrt(h), t = -b - s > 1 ? -b - s : -b + s; if (t < 0) return -1; const p = o.addScaledVector(ray.direction, t);
      runas.forEach((m, k) => { const d = this.centro(k, _v).sub(_c).angleTo(p); if (d < TAM / RADIO * 1.05 && d < d0) { d0 = d; mejor = k; } }); return mejor;
    },
    centro(k, out) { return out.set(0, 0, RADIO).applyQuaternion(runas[k].getWorldQuaternion(_q)).add(grupo.getWorldPosition(new THREE.Vector3())); },
    despierta(k) { if (runas[k]) { pulso(runas[k], 1, .45); runas[k].userData.llena = 0; runas[k].userData.sed = 1; } },
    cuadro(dt, t, foco) {
      if (!lista) return; T.value = t; alto.value = renderer.domElement.height;
      const dist = camera.position.distanceTo(grupo.getWorldPosition(_c)), cerca = THREE.MathUtils.clamp((620 - dist) / 260, 0, 1);
      if (foco < 0 || foco === undefined) giro.rotation.y += dt * .018;
      latido *= Math.exp(-dt * 5.5); musica = Math.max(0, musica - dt / 6); tinte.value += ((tinte.meta || 0) - tinte.value) * Math.min(1, dt * .8);
      // si el equipo se cansa se dibujan menos trazos cortos; los largos quedan siempre
      if (cerca > 0) { lento += ((dt > .034 ? 1 : 0) - lento) * .03; sueltos += dt; if (sueltos > 1.5) { if (lento > .6 && calidad > .4) { calidad -= .12; sueltos = 0; } else if (lento < .08 && calidad < 1) { calidad += .04; sueltos = 0; } } }
      const cuanto = Math.min(1, Math.max(.14, 420 / Math.max(dist - RADIO, 1) * (tactil ? .75 : 1))) * calidad, faro = .02 + .05 * (1 - cerca), hondo = Math.sin(t * .628) * .5 + .5;
      abre += ((foco >= 0 ? 0 : 1) - abre) * Math.min(1, dt * 2);                       // frente a una runa, el corazón se hace a un lado
      const vive = (m, meta, luz) => {
        const d = m.userData, u = d.u; d.sed = Math.max(0, d.sed - dt / 9);
        d.llena += Math.max(-dt * .07, Math.min(dt * .17, meta - d.llena)); u.uLlena.value = d.llena; u.uLuz.value = luz; u.uFaro.value = faro;
        d.pul.forEach((p, i) => { p.t += dt; const x = p.t * p.v; u.uPul.value[i].set(x, x > 1.25 ? 0 : p.f * Math.min(1, 1.35 - x)); });
        m.geometry.instanceCount = Math.max(1, Math.floor(d.n * cuanto)); };
      // llegar las despierta; la música las llena; en silencio, respiran
      runas.forEach((m, k) => vive(m, Math.max(cerca * (.72 + .33 * (Math.sin(t * .35 + k * .8) * .5 + .5)), musica * .45, m.userData.sed * 1.08), 1 + (k === foco ? .15 : -.55 * (1 - abre))));
      corazon.forEach((m) => { m.userData.u.uGolpe.value = latido * .1 + hondo * .015; vive(m, 1.1, (.16 + latido * .34) * abre); });
      motas.material.uniforms.uF.value = Math.max(cerca * .6, musica);
    }
  };
}
