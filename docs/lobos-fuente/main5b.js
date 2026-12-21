/* ══════════════════════════════════════════════════════════════════════════
   5b · la manta chilena: tela de verdad
   una pieza de lana que cae desde los hombros, por delante y por detrás, hasta los pies
   (la de los hombres; la de las mujeres hasta la cadera). Es una red de puntos con su peso:
   la sostienen los hombros, choca con el cuerpo y las piernas, se queda atrás cuando uno
   camina, se infla con el viento y se asienta cuando uno se detiene.
   ══════════════════════════════════════════════════════════════════════════ */
const VIENTO = { a: .6, f: .5, t: 0, v: new THREE.Vector3() };
function vientoUpdate(dt) { VIENTO.t += dt; VIENTO.a += Math.sin(VIENTO.t * .05) * dt * .08;
  const racha = .35 + .65 * Math.max(0, Math.sin(VIENTO.t * .21) * Math.sin(VIENTO.t * .53 + 1.3)) + .15 * Math.sin(VIENTO.t * 1.7);
  VIENTO.f = racha; VIENTO.v.set(Math.sin(VIENTO.a), 0, Math.cos(VIENTO.a)).multiplyScalar(racha * 2.2); }
const MNX = 11;
function crearManta(H) {
  const o = H.o, largo = !o.f || o.largo, W = 1.08, L = largo ? 1.4 : .72, nB = largo ? 11 : 7, nx = MNX, ny = nB * 2 + 1;
  const n = nx * ny, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), R0 = new Float32Array(n * 3), pin = new Uint8Array(n), peso = new Float32Array(n);
  // la forma en reposo (espacio del cuerpo): la loma sobre los hombros y dos paños que caen
  for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const k = r * nx + i, x = (i / (nx - 1) - .5) * W, ax = Math.abs(x);
    const yR = 1.475 - Math.max(0, ax - .2) * .5, t = Math.abs(r - nB) / nB, lado = r < nB ? -1 : 1;
    const y = r === nB ? yR : yR - .04 - t * L, z = r === nB ? 0 : lado * (.2 + Math.min(1, t * 4) * .02 + Math.max(0, ax - .2) * .05);
    R0.set([x, y, z], k * 3); pin[k] = (r === nB && ax < .3) || (Math.abs(r - nB) === 1 && ax < .2) ? 1 : 0; peso[k] = Math.min(1, t * 1.6 + .15); }
  // los hilos que la sostienen: vecinos, diagonales y uno de cada dos (para que no se arrugue como papel)
  const cons = []; const add = (a, b) => { const dx = R0[a * 3] - R0[b * 3], dy = R0[a * 3 + 1] - R0[b * 3 + 1], dz = R0[a * 3 + 2] - R0[b * 3 + 2]; cons.push(a, b, Math.hypot(dx, dy, dz)); };
  for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const k = r * nx + i; if (i < nx - 1) add(k, k + 1); if (r < ny - 1) add(k, k + nx); if (i < nx - 1 && r < ny - 1) { add(k, k + nx + 1); add(k + 1, k + nx); } if (i < nx - 2) add(k, k + 2); if (r < ny - 2) add(k, k + 2 * nx); }
  const C3 = new Float32Array(cons);
  // la malla y sus colores: lana con dos guardas cerca del borde, una lista al costado, y la franja del cuello
  const g = new THREE.BufferGeometry(), idx = [], col = new Float32Array(n * 3), uv = new Float32Array(n * 2), base = C(o.poncho), b2 = C(o.poncho2 || o.poncho), fr = C(o.franja || '#d8b46a'), tmp = new THREE.Color();
  for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const k = r * nx + i, t = Math.abs(r - nB) / nB, e = Math.min(i, nx - 1 - i);
    tmp.copy(base).lerp(b2, t); if (t > .86 && t < .93 || t > .76 && t < .79) tmp.copy(fr); else if (e === 0) tmp.copy(fr).multiplyScalar(.75); else if (t < .06) tmp.copy(fr).multiplyScalar(.8); else if (t > .97) tmp.multiplyScalar(.75);
    tmp.multiplyScalar(.92 + .16 * Math.sin(i * 2.7 + r * 1.3) * .5); col.set([tmp.r, tmp.g, tmp.b], k * 3); uv.set([i / (nx - 1), r / (ny - 1)], k * 2); }
  for (let r = 0; r < ny - 1; r++) for (let i = 0; i < nx - 1; i++) { const a = r * nx + i; idx.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(g, matManta()); mesh.frustumCulled = false; H.root.add(mesh);
  const M = { mesh, g, P, Q, R0, pin, peso, C: C3, n, nx, ny, nB, listo: false, prev: new THREE.Matrix4(), inv: new THREE.Matrix4(), cinv: new THREE.Matrix4(), dorm: 0, t: Math.random() * 9, ry: 0, pp: new THREE.Vector3() };
  H.manta = M; return M;
}
let _matManta = null;
function matManta() { if (_matManta) return _matManta; const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { matHumano.onBeforeCompile(sh); }; m.customProgramCacheKey = () => 'manta'; return (_matManta = m); }
const _mv = new THREE.Vector3(), _mw = new THREE.Vector3(), _mm = new THREE.Matrix4();
function mantaReposo(H) { const M = H.manta, c = H.cuerpo; c.updateMatrix(); for (let k = 0; k < M.n; k++) { _mv.fromArray(M.R0, k * 3).applyMatrix4(c.matrix); _mv.toArray(M.P, k * 3); _mv.toArray(M.Q, k * 3); } M.listo = true; }
function mantaUpdate(H, dt, sit) {
  const M = H.manta; if (!M) return; const R = H.root; R.updateMatrix();
  const lejos = camera.position.distanceToSquared(R.position) > 75 * 75; if (!R.visible || lejos) { M.dorm = 1; M.prev.copy(R.matrix); return; }
  const sc = R.scale.x, salto = M.listo && (Math.abs(Math.atan2(Math.sin(R.rotation.y - M.ry), Math.cos(R.rotation.y - M.ry))) > .6 || R.position.distanceToSquared(M.pp) > 2.25); M.ry = R.rotation.y; M.pp.copy(R.position);
  if (!M.listo || M.dorm || sc < .5 || salto) { mantaReposo(H); M.prev.copy(R.matrix); M.dorm = 0; if (sc < .5) return; }
  // lo que se movió el cuerpo en el mundo: la tela no lo sabe todavía (así se queda atrás y flamea)
  M.inv.copy(R.matrix).invert(); _mm.multiplyMatrices(M.inv, M.prev); M.prev.copy(R.matrix);
  const P = M.P, Q = M.Q, n = M.n;
  for (let k = 0; k < n; k++) { _mv.fromArray(P, k * 3).applyMatrix4(_mm); _mv.toArray(P, k * 3); _mv.fromArray(Q, k * 3).applyMatrix4(_mm); _mv.toArray(Q, k * 3); }
  const c = H.cuerpo; c.updateMatrix(); M.cinv.copy(c.matrix).invert();
  // el viento, visto desde la persona
  _mw.copy(VIENTO.v).applyAxisAngle(EJE_Y, -R.rotation.y).multiplyScalar(1 / sc);
  const pasos = 2, h = Math.min(dt, 1 / 30) / pasos, g = -9.8 / sc, amort = Math.pow(.08, h);   // la lana pesa, pero el aire la frena
  for (let s = 0; s < pasos; s++) { M.t += h;
    for (let k = 0; k < n; k++) { const b = k * 3; if (M.pin[k]) continue; const w = M.peso[k], ru = .55 + .45 * Math.sin(M.t * 2.3 + k * .37) * Math.sin(M.t * .9 + k * .11);
      const x = P[b], y = P[b + 1], z = P[b + 2], vx = (x - Q[b]) * amort, vy = (y - Q[b + 1]) * amort, vz = (z - Q[b + 2]) * amort; Q[b] = x; Q[b + 1] = y; Q[b + 2] = z;
      P[b] = x + vx + _mw.x * w * ru * h * h * .9; P[b + 1] = y + vy + g * h * h; P[b + 2] = z + vz + _mw.z * w * ru * h * h * .9; }
    // memoria de la lana: una tirita suave hacia su caída natural, para que nunca quede enredada
    const mem = h * .9; for (let k = 0; k < n; k++) { if (M.pin[k]) continue; const b = k * 3; _mv.fromArray(M.R0, b).applyMatrix4(c.matrix); P[b] += (_mv.x - P[b]) * mem; P[b + 1] += (_mv.y - P[b + 1]) * mem * .5; P[b + 2] += (_mv.z - P[b + 2]) * mem; }
    // los hombros sostienen
    for (let k = 0; k < n; k++) if (M.pin[k]) { _mv.fromArray(M.R0, k * 3).applyMatrix4(c.matrix); _mv.toArray(P, k * 3); _mv.toArray(Q, k * 3); }
    for (let it = 0; it < 3; it++) { const Cc = M.C;
      for (let j = 0; j < Cc.length; j += 3) { const a = Cc[j] * 3, b = Cc[j + 1] * 3, L0 = Cc[j + 2]; const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const pa = M.pin[Cc[j]], pb = M.pin[Cc[j + 1]]; if (pa && pb) continue; let f = (d - L0) / d; if (d < L0) f *= .4;   // la tela cede al estirarse poco, y casi no se comprime
        const wa = pa ? 0 : pb ? 1 : .5, wb = pb ? 0 : pa ? 1 : .5; P[a] += dx * f * wa; P[a + 1] += dy * f * wa; P[a + 2] += dz * f * wa; P[b] -= dx * f * wb; P[b + 1] -= dy * f * wb; P[b + 2] -= dz * f * wb; }
      // el cuerpo: torso, piernas (o muslos si está sentado) y el suelo
      for (let k = 0; k < n; k++) { if (M.pin[k]) continue; const b = k * 3; _mv.fromArray(P, b).applyMatrix4(M.cinv); let ch = false; const y = _mv.y;
        if (y > .78 && y < 1.5) { const ex = _mv.x / (y > .85 ? .3 : .24), ez = _mv.z / .21, r = Math.hypot(ex, ez); if (r < 1) { const s2 = 1 / Math.max(r, 1e-3); _mv.x *= s2; _mv.z *= s2; ch = true; } }
        if (sit > .5) { if (y < .96 && y > .5 && _mv.z > -.12 && _mv.z < .88 && Math.abs(_mv.x) < .26) { _mv.y = .96; ch = true; } }
        else if (y <= .78 && y > 0) { const ex = _mv.x / .22, ez = _mv.z / .17, r = Math.hypot(ex, ez); if (r < 1) { const s2 = 1 / Math.max(r, 1e-3); _mv.x *= s2; _mv.z *= s2; ch = true; } }
        if (ch) _mv.applyMatrix4(c.matrix).toArray(P, b);
        if (P[b + 1] < .03) { P[b + 1] = .03; Q[b] = P[b] * .3 + Q[b] * .7; Q[b + 2] = P[b + 2] * .3 + Q[b + 2] * .7; } } } }
  M.g.attributes.position.needsUpdate = true; M.g.computeVertexNormals();
}

/* el humito de las pipas afuera (Jack y Damián): pocas volutas que suben y se deshacen */
const HUMITO = { n: 180, i: 0, pts: null };
function humitoCrear() { const n = HUMITO.n, g = new THREE.BufferGeometry(); HUMITO.P = new Float32Array(n * 3); HUMITO.V = new Float32Array(n * 3); HUMITO.age = new Float32Array(n).fill(99);
  g.setAttribute('position', new THREE.BufferAttribute(HUMITO.P, 3)); HUMITO.aA = new THREE.BufferAttribute(new Float32Array(n), 1); HUMITO.aS = new THREE.BufferAttribute(new Float32Array(n), 1); g.setAttribute('aA', HUMITO.aA); g.setAttribute('aS', HUMITO.aS);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMap: { value: HALO }, uPx: { value: 600 } },
    vertexShader: 'attribute float aA,aS;uniform float uPx;varying float vA;void main(){vA=aA;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(aS*uPx/-mv.z,1.,120.);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform sampler2D uMap;varying float vA;void main(){float a=texture2D(uMap,gl_PointCoord).a*vA;gl_FragColor=vec4(vec3(.72,.72,.74),a);}' });
  HUMITO.pts = new THREE.Points(g, m); HUMITO.pts.frustumCulled = false; scene.add(HUMITO.pts); }
function humitoSoltar(x, y, z) { if (!HUMITO.pts) humitoCrear(); const i = HUMITO.i; HUMITO.i = (i + 1) % HUMITO.n; HUMITO.P.set([x, y, z], i * 3); HUMITO.V.set([(Math.random() - .5) * .03, .1 + Math.random() * .05, (Math.random() - .5) * .03], i * 3); HUMITO.age[i] = 0; }
function humitoUpdate(dt) { if (!HUMITO.pts) return; const P = HUMITO.P, V = HUMITO.V, w = VIENTO.v;
  for (let i = 0; i < HUMITO.n; i++) { const a = HUMITO.age[i]; if (a > 4) { if (a < 90) { HUMITO.aA.setX(i, 0); HUMITO.age[i] = 99; } continue; } const ag = a + dt; HUMITO.age[i] = ag; const b = i * 3;
    P[b] += (V[b] + w.x * .12 * ag + Math.sin(ag * 3 + i) * .02) * dt; P[b + 1] += V[b + 1] * dt; P[b + 2] += (V[b + 2] + w.z * .12 * ag + Math.cos(ag * 2.6 + i) * .02) * dt;
    HUMITO.aS.setX(i, .03 + ag * .07); HUMITO.aA.setX(i, Math.min(1, ag * 6) * (1 - ag / 4) * .22); }
  HUMITO.pts.geometry.attributes.position.needsUpdate = true; HUMITO.aA.needsUpdate = HUMITO.aS.needsUpdate = true; HUMITO.pts.material.uniforms.uPx.value = innerHeight * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360)); }
const _pb = new THREE.Vector3();
function pipaUpdate(H, dt) { if (!H.brasa || !H.root.visible) return; H.pT = (H.pT || Math.random() * 8) - dt; const fum = H.pT < 1.2;   // cada tanto, una pitada
  if (H.pT < 0) H.pT = 6 + Math.random() * 7; H.brasa.material.color.setRGB(1, .3 + (fum ? .4 : .1) + Math.random() * .08, .08).multiplyScalar(fum ? 1.2 : .55);
  if (Math.random() < dt * (fum ? 2 : 5) && camera.position.distanceToSquared(H.root.position) < 900) { H.brasa.getWorldPosition(_pb); humitoSoltar(_pb.x, _pb.y + .02, _pb.z); }
  if (H.pT > 0 && H.pT < .5 && camera.position.distanceToSquared(H.root.position) < 900 && Math.random() < dt * 12) { H.cuerpo.localToWorld(_pb.set(0, 1.53, .2)); humitoSoltar(_pb.x, _pb.y, _pb.z); } }
