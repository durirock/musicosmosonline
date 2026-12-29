/* ═══════════════════════════════════════════════════════════════════════════
   Proyecto humano · una nave crucero gigante que orbita a lo lejos
   © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs
   ───────────────────────────────────────────────────────────────────────────
   NaveHumana(THREE, opciones) → { grupo, frame(dt, t, camera), tapa(rayo), largo }
   Todo es procedural: cubiertas apiladas, miles de ventanas (dibujadas en el fragmento, sin texturas),
   botes, chimeneas y motores. Son pocas llamadas de dibujo, y de lejos las ventanas se funden en un brillo.
   La proa mira a +z y el largo está en unidades del mundo que la recibe.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  const VS = `varying vec3 vP,vN,vW,vNW; void main(){ vP=position; vN=normal; vNW=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const FS = `uniform float uT,uLin; uniform vec3 uSol; varying vec3 vP,vN,vW,vNW;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      vec3 n=normalize(vNW), v=normalize(cameraPosition-vW), l=normalize(uSol-vW); if(dot(n,v)<0.) n=-n;
      vec3 c=vec3(.030,.040,.075)+vec3(.20,.21,.27)*max(dot(n,l),0.);                     // casco pizarra; el Sol lo dora apenas
      c+=vec3(.10,.30,.42)*pow(1.-max(dot(n,v),0.),3.)*.8;                                // el filo recoge la luz del cielo
      float lado=smoothstep(.75,.35,abs(vN.y));                                           // las ventanas van en los costados
      vec2 cel=vec2(.62,1.); vec2 q=vec2(abs(vN.z)>.8?vP.x:vP.z, vP.y)/cel, id=floor(q), f=fract(q)-.5, w=fwidth(q);
      float r=h(id+vec2(vP.x>0.?17.:3.,0.)), on=step(.36,r), t=.82+.18*sin(uT*(.2+r)+r*40.);
      vec3 tono=mix(vec3(1.,.72,.38),vec3(.72,.90,1.),step(.88,h(id+7.)));
      float vent=smoothstep(.30+w.x,.30-w.x,abs(f.x))*smoothstep(.24+w.y,.24-w.y,abs(f.y));
      float cerca=1.-smoothstep(.35,1.1,max(w.x,w.y));                                    // lejos: el promedio, sin parpadeo
      float zona=vP.y<-5.?0.:vP.y<-2.?step(8.05,abs(vP.x)):step(vP.y,12.);                 // casco bajo y chimeneas, cerrados
      c+=lado*zona*mix(vec3(1.,.76,.46)*.17, tono*on*t*vent*1.15, cerca);
      float cub=smoothstep(.08+w.y,.0,abs(fract(vP.y)-.02)); c+=lado*vec3(.10,.22,.30)*cub*cerca*.5;   // la línea de cada cubierta
      gl_FragColor=vec4(uLin>.5?pow(c,vec3(2.2)):c,1.);                                   // si la escena corrige el color al final
    }`;

  // planta de un crucero: popa redondeada, costados rectos y proa en punta
  function planta(T, ancho, popa, proa, punta) {
    const s = new T.Shape(), a = ancho / 2; s.moveTo(-a, popa + a * .5); s.quadraticCurveTo(-a, popa, -a * .5, popa); s.lineTo(a * .5, popa); s.quadraticCurveTo(a, popa, a, popa + a * .5);
    s.lineTo(a, proa - punta); s.quadraticCurveTo(a, proa - punta * .35, 0, proa); s.quadraticCurveTo(-a, proa - punta * .35, -a, proa - punta); return s;
  }
  function piso(T, ancho, popa, proa, punta, y, alto) {
    const g = new T.ExtrudeGeometry(planta(T, ancho, popa, proa, punta), { depth: alto, bevelEnabled: false, curveSegments: 10 });
    g.rotateX(Math.PI / 2); g.translate(0, y + alto, 0); return g;          // (x, y) de la planta pasa a (x, z)
  }
  // el casco: secciones redondeadas que se afinan hacia la proa y suben hacia ella
  function casco(T) {
    const N = 44, K = 30, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, z = -50 + 104 * u, fin = Math.pow(Math.max(0, (u - .66) / .34), 1.9), pop = Math.pow(Math.max(0, (.1 - u) / .1), 2);
      const hw = 8 * (1 - fin) * (1 - .25 * pop) + .04, fondo = -9 + 8.2 * fin + 2.6 * pop, techo = 1 + 2.2 * fin;
      for (let k = 0; k <= K; k++) {
        const a = k / K * Math.PI, c = Math.cos(a), s = Math.sin(a), p = 2 / 3.6;
        pos.push(Math.sign(c) * Math.pow(Math.abs(c), p) * hw, techo + (fondo - techo) * Math.pow(s, p), z);
      }
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // junta geometrías en una sola: una llamada de dibujo para toda la nave
  function juntar(T, lista) {
    const p = [], n = []; lista.forEach((g) => { const x = g.index ? g.toNonIndexed() : g; p.push(...x.attributes.position.array); n.push(...x.attributes.normal.array); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g;
  }

  window.NaveHumana = function (T, o = {}) {
    const largo = o.largo || 150, esc = largo / 104, grupo = new T.Group(), nave = new T.Group(); grupo.add(nave); nave.scale.setScalar(esc);
    const G = [casco(T), piso(T, 15.6, -49, 46, 26, .6, .5)];
    // once cubiertas que se retiran hacia atrás a medida que suben
    for (let i = 0; i < 11; i++) { const k = i / 10; G.push(piso(T, 14.4 - i * .42, -46 + k * k * 9, 27 - i * 1.7, 9, 1.1 + i, i === 7 ? .62 : .9)); }
    G.push(piso(T, 17.6, 14.5, 18.6, 1.6, 8.1, 1));                                         // el puente, con sus alas a los costados
    for (const z of [-30, -19]) { const c = piso(T, 4.4, z - 4, z + 4, 3.4, 12, 6.2), a = c.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) - (a.getY(i) - 12) * .55); c.computeVertexNormals(); G.push(c); }
    for (const s of [-1, 1]) { const al = piso(T, 5, -48, -30, 9, -4.6, 1.3); al.translate(s * 9, 0, 0); G.push(al); }   // las dos góndolas de los motores
    const u = { uT: { value: 0 }, uLin: { value: o.lineal ? 1 : 0 }, uSol: { value: new T.Vector3() } };
    const cuerpo = new T.Mesh(juntar(T, G), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, extensions: { derivatives: true } })); nave.add(cuerpo);
    // los botes, colgados de los costados
    const bote = new T.CapsuleGeometry(.62, 2.1, 4, 8); bote.rotateX(Math.PI / 2);
    const bs = new T.InstancedMesh(bote, new T.MeshBasicMaterial({ color: 0xa8481c }), 28), m4 = new T.Matrix4();
    for (let i = 0; i < 28; i++) bs.setMatrixAt(i, m4.makeTranslation((i % 2 ? 1 : -1) * 7.9, 3.1, -33 + Math.floor(i / 2) * 3.9)); nave.add(bs);
    // las luces: motores, piscina y las dos de posición
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const brillo = new T.CanvasTexture(c), luz = (col, s, px, py, pz, op = 1) => { const l = new T.Sprite(new T.SpriteMaterial({ map: brillo, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op })); l.position.set(px, py, pz); l.scale.setScalar(s); nave.add(l); return l; };
    const motores = [luz(0x6fd8ff, 9, -9, -4, -49.4), luz(0x6fd8ff, 9, 9, -4, -49.4), luz(0x8fe4ff, 12, 0, -3, -51)];
    luz(0xff4a4a, 2.4, -8.9, 8.8, 16); luz(0x58ff9a, 2.4, 8.9, 8.8, 16); const tope = luz(0xffffff, 2.2, 0, 14.6, 10);
    const piscina = new T.Mesh(new T.PlaneGeometry(4.4, 9), new T.MeshBasicMaterial({ color: 0x2fb6d8 })); piscina.rotation.x = -Math.PI / 2; piscina.position.set(0, 12.06, -5); nave.add(piscina);
    // un casco simple, invisible, para el puntero: más grande que la nave, para que sea fácil acertar
    const toque = new T.Mesh(new T.BoxGeometry(24, 32, 112), new T.MeshBasicMaterial({ visible: false })); toque.position.y = 4; nave.add(toque);
    return {
      grupo, largo, sol: u.uSol.value,
      frame(dt, t) { u.uT.value = t; motores.forEach((l, i) => { l.material.opacity = .72 + .2 * Math.sin(t * 1.7 + i * 1.3); }); tope.material.opacity = Math.sin(t * 2.1) > .8 ? 1 : .12; },
      tapa: (rayo) => rayo.intersectObject(toque, false)[0] || null
    };
  };
})();
