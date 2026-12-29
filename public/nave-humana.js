/* ═══════════════════════════════════════════════════════════════════════════
   Proyecto humano · una nave errante, gigante, que cruza a lo lejos
   © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs
   ───────────────────────────────────────────────────────────────────────────
   NaveHumana(THREE, opciones) → { grupo, largo, sol, frame(dt, t), tapa(rayo), empuja(punto, margen) }
   Mitad nave, mitad crucero: fuselaje de nariz redonda, cubiertas habitadas arriba y abajo, un anillo que
   gira para dar peso, cápsulas de luz fría en los flancos y cuatro motores. Todo es procedural; las ventanas
   se dibujan en el fragmento, sin texturas, y de lejos se funden en un brillo.
   La nariz mira a +z y el largo está en unidades del mundo que la recibe.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  const VS = `attribute float aP; varying float vQ; varying vec3 vP,vN,vW,vNW; void main(){ vQ=aP; vP=position; vN=normal; vNW=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  // vQ: 0 fuselaje · 1 cubiertas · 2 metal sin ventanas · 3 anillo
  const FS = `uniform float uT,uLin; uniform vec3 uSol; varying float vQ; varying vec3 vP,vN,vW,vNW;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      vec3 n=normalize(vNW), v=normalize(cameraPosition-vW), l=normalize(uSol-vW); if(dot(n,v)<0.) n=-n;
      float anillo=step(2.5,vQ), metal=step(1.5,vQ)*(1.-anillo), cub=step(.5,vQ)*(1.-step(1.5,vQ)), casco=1.-step(.5,vQ);
      vec2 s=anillo>.5?vec2(atan(vP.y,vP.x)*19.,vP.z):vec2(abs(vN.z)>.8?vP.x:vP.z, vP.y);
      // planchas del fuselaje, con sus juntas
      vec2 pl=s/vec2(4.6,2.1); pl.x+=.5*mod(floor(pl.y),2.); vec2 pf=abs(fract(pl)-.5), pw=fwidth(pl); float pc=1.-smoothstep(.2,.9,max(pw.x,pw.y));
      float junta=max(smoothstep(.5-.02-pw.x,.5,pf.x),smoothstep(.5-.03-pw.y,.5,pf.y))*pc;
      vec3 base=mix(vec3(.050,.056,.078),vec3(.036,.040,.058),metal)*(1.+(h(floor(pl))-.5)*.5*pc);
      vec3 c=base+vec3(.27,.28,.33)*max(dot(n,l),0.)*(.8+.2*h(floor(pl)))*(1.-.45*junta); c*=1.-.35*junta;
      c+=vec3(.10,.30,.42)*pow(1.-max(dot(n,v),0.),3.)*.7;                                // el filo recoge la luz del cielo
      float lado=anillo>.5?smoothstep(.45,.8,length(vN.xy)):smoothstep(.8,.4,abs(vN.y));
      vec2 q=s/vec2(.62,1.), id=floor(q), f=fract(q)-.5, w=fwidth(q); if(w.x>3.) w.x=1.;
      float r=h(id+vec2(vP.x>0.?17.:3.,vQ*5.)), on=step(.42,r), t=.82+.18*sin(uT*(.2+r)+r*40.);
      vec3 tono=mix(vec3(1.,.74,.42),vec3(.62,.88,1.),step(.80,h(id+7.)));
      float vent=smoothstep(.30+w.x,.30-w.x,abs(f.x))*smoothstep(.24+w.y,.24-w.y,abs(f.y)), cerca=1.-smoothstep(.35,1.1,max(w.x,w.y));
      float faja=casco*step(abs(vP.y-1.5),1.)*step(abs(vP.z+2.),44.)+cub+anillo*step(abs(vP.z+6.),1.);     // el fuselaje solo lleva dos filas de luz
      c+=lado*faja*mix(vec3(1.,.78,.50)*.17, tono*on*t*vent*1.1, cerca);
      // el puente: una franja de vidrio que abraza la nariz
      float br=casco*smoothstep(42.6,43.4,vP.z)*smoothstep(1.7+.05,1.7,abs(vP.y-2.2)); c=mix(c,vec3(.05,.20,.29)+vec3(.30,.55,.65)*pow(1.-max(dot(n,v),0.),2.),br*.85);
      gl_FragColor=vec4(uLin>.5?pow(c,vec3(2.2)):c,1.);                                   // si la escena corrige el color al final
    }`;

  const parte = (T, g, k) => { g = g.index ? g.toNonIndexed() : g; g.setAttribute('aP', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; };
  // un cuerpo por secciones: f(u) da el centro (y, z), el medio ancho, el medio alto y qué tan cuadrada es la sección
  function cuerpo(T, f, N = 48, K = 40) {
    const pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const s = f(i / N); for (let k = 0; k <= K; k++) { const a = k / K * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), p = 2 / s.e; pos.push((s.x || 0) + Math.sign(c) * Math.pow(Math.abs(c), p) * s.a, s.y + Math.sign(n) * Math.pow(Math.abs(n), p) * s.h, s.z); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // una cubierta: planta de extremos redondos, como una gota larga
  function cubierta(T, ancho, popa, proa, y, alto) {
    const s = new T.Shape(), a = ancho / 2, r = Math.min(a * 2.2, (proa - popa) * .45), q = a * .8;
    s.moveTo(-a, popa + q); s.bezierCurveTo(-a, popa + q * .3, -a * .6, popa, 0, popa); s.bezierCurveTo(a * .6, popa, a, popa + q * .3, a, popa + q); s.lineTo(a, proa - r);
    s.bezierCurveTo(a, proa - r * .4, a * .62, proa, 0, proa); s.bezierCurveTo(-a * .62, proa, -a, proa - r * .4, -a, proa - r); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: alto, bevelEnabled: false, curveSegments: 14 }); g.rotateX(Math.PI / 2); g.translate(0, y + alto, 0); return g;
  }
  // junta geometrías en una sola: una llamada de dibujo
  function juntar(T, lista) {
    const d = { position: [], normal: [], aP: [] }; lista.forEach((g) => { for (const k in d) { const A = g.attributes[k].array; for (let i = 0; i < A.length; i++) d[k].push(A[i]); } });
    const g = new T.BufferGeometry(); for (const k in d) g.setAttribute(k, new T.Float32BufferAttribute(d[k], k === 'aP' ? 1 : 3)); return g;
  }

  window.NaveHumana = function (T, o = {}) {
    const largo = o.largo || 150, esc = largo / 104, grupo = new T.Group(), nave = new T.Group(); grupo.add(nave); nave.scale.setScalar(esc);
    const G = [], pon = (k, ...g) => g.forEach((x) => G.push(parte(T, x, k)));
    // el fuselaje: nariz roma, vientre parejo y una popa que se recoge hacia los motores
    pon(0, cuerpo(T, (u) => { const z = -50 + 102 * u, na = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (z - 31) / 21), 2.7))), po = 1 - .34 * Math.pow(Math.max(0, (-24 - z) / 26), 1.6); return { a: 11.5 * na * po + .001, h: 6.2 * Math.pow(na, .85) * po + .001, y: 0, z, e: 2.9 }; }, 64));
    pon(2, cuerpo(T, (u) => ({ a: 7.8 * (u < .5 ? 1 : (1 - u) * 1.7), h: 4.1 * (u < .5 ? 1 : (1 - u) * 1.7), y: 0, z: -50 - Math.min(u, .5) * 6, e: 2.9 }), 8));   // la tapa de popa
    // cubiertas habitadas: siete arriba, tres abajo; ninguna es un barco: la nave no tiene agua debajo
    for (let i = 0; i < 7; i++) pon(1, cubierta(T, 16.5 - i * 1.55, -38 + i * 2.6, 27 - i * 4.1, 5.4 + i, .84));
    for (let i = 0; i < 3; i++) pon(1, cubierta(T, 14 - i * 2.6, -30 + i * 5, 20 - i * 6, -6.3 - i, .84));
    pon(2, cubierta(T, 4.2, -30, -8, 12.3, 1.5), cubierta(T, 1.1, -27, -21, 13.6, 5));         // lomo y antena mayor
    // cuatro motores, en góndolas unidas por aletas
    for (const s of [-1, 1]) for (const v of [-1, 1]) pon(2, cuerpo(T, (u) => { const k = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (u - .55) / .45), 2.2))) * (u < .08 ? .82 : 1); return { x: s * 15.5, y: v * 5.2, z: -56 + 30 * u, a: 2.9 * k + .001, h: 2.9 * k + .001, e: 2 }; }, 20, 22));
    for (const s of [-1, 1]) for (const v of [-1, 1]) { const al = new T.BoxGeometry(9, .9, 11); al.rotateZ(s * v * .38); al.translate(s * 11.5, v * 3.7, -42); pon(2, al); }
    const u = { uT: { value: 0 }, uLin: { value: o.lineal ? 1 : 0 }, uSol: { value: new T.Vector3() } };
    const mat = new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, extensions: { derivatives: true } });
    nave.add(new T.Mesh(juntar(T, G), mat));
    // el anillo que gira: ahí adentro hay peso
    const A = [], R = 19, sec = new T.LatheGeometry([[R - 1.3, -2.2], [R + .9, -2.2], [R + 1.5, -1.4], [R + 1.5, 1.4], [R + .9, 2.2], [R - 1.3, 2.2], [R - 1.3, -2.2]].map(([x, y]) => new T.Vector2(x, y)), 96); sec.rotateX(Math.PI / 2); sec.translate(0, 0, -6); A.push(parte(T, sec, 3));
    for (let i = 0; i < 3; i++) { const r = new T.CylinderGeometry(.55, .55, 2 * R - 2, 8); r.rotateZ(i * Math.PI / 3 + .3); r.translate(0, 0, -6); A.push(parte(T, r, 2)); }
    const anillo = new T.Mesh(juntar(T, A), mat); nave.add(anillo);
    // las cápsulas de los flancos: luz fría, quieta
    const cap = new T.CapsuleGeometry(.5, 1.5, 4, 8), n = 52, cs = new T.InstancedMesh(cap, new T.MeshBasicMaterial({ color: 0x59b9d8 }), n), m4 = new T.Matrix4();
    for (let i = 0; i < n; i++) cs.setMatrixAt(i, m4.makeTranslation((i % 2 ? 1 : -1) * 11.35, -1.6, -27 + Math.floor(i / 2) * 2.05)); nave.add(cs);
    // las luces: motores y las de posición
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const brillo = new T.CanvasTexture(c), luz = (col, s, px, py, pz, op = 1) => { const l = new T.Sprite(new T.SpriteMaterial({ map: brillo, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op })); l.position.set(px, py, pz); l.scale.setScalar(s); nave.add(l); return l; };
    const motores = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([s, v]) => luz(0x6fd8ff, 11, s * 15.5, v * 5.2, -57.5)); motores.push(luz(0x8fe4ff, 13, 0, 0, -54.5));
    luz(0xff4a4a, 2.6, -18.6, 5.2, -36); luz(0x58ff9a, 2.6, 18.6, 5.2, -36); const tope = luz(0xffffff, 2.6, 0, 19.2, -24);
    // un cuerpo simple e invisible para el puntero, algo más grande que la nave
    const toque = new T.Mesh(new T.BoxGeometry(44, 44, 116), new T.MeshBasicMaterial({ visible: false })); nave.add(toque);
    const _q = new T.Quaternion(), _v = new T.Vector3(), EJ = [22, 22, 60];
    return {
      grupo, largo, sol: u.uSol.value,
      frame(dt, t) { u.uT.value = t; anillo.rotation.z = t * .1; motores.forEach((l, i) => { l.material.opacity = .72 + .2 * Math.sin(t * 1.7 + i * 1.3); }); tope.material.opacity = Math.sin(t * 2.1) > .8 ? 1 : .12; },
      tapa: (rayo) => rayo.intersectObject(toque, false)[0] || null,
      // la nave es sólida: si el punto quedó adentro, lo devuelve a su piel. true si lo movió
      empuja(p, margen = 0) {
        _q.copy(grupo.quaternion).invert(); _v.copy(p).sub(grupo.position).applyQuaternion(_q); const e = EJ.map((k) => k * esc + margen), k = Math.hypot(_v.x / e[0], _v.y / e[1], _v.z / e[2]);
        if (k >= 1) return false; if (k < 1e-4) _v.set(0, e[1], 0); else _v.divideScalar(k); p.copy(_v.applyQuaternion(grupo.quaternion).add(grupo.position)); return true;
      }
    };
  };
})();
