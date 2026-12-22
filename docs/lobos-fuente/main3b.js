/* ══════════════════════════════════════════════════════════════════════════
   3b · el lobo de carne y pelo: el modelo de Dennis Haupt (3DHaupt, CC BY-NC-SA 4.0)
   cinco movimientos grabados (paso, carrera, acecho, reposo, sentarse) que se mezclan
   según la velocidad, y encima lo que el planeta le pide: aullar a la luna, olfatear,
   beber, saltar recogido, echarse. Cada lobo con su pelaje: como en la humanidad
   singular de Giorgio, no hay dos iguales.
   ══════════════════════════════════════════════════════════════════════════ */
const RUTA_MOD = 'modelos/';
const LGLB = { g: null, clips: {}, listo: false, tex: {}, err: false };
(function cargarLoboGLB() {
  try { new GLTFLoader().load(RUTA_MOD + 'lobo.glb', (g) => {
    const nom = { '01': 'run', '02': 'walk', '03': 'creep', '04': 'idle', '05': 'sit' };
    for (const c of g.animations) { const k = nom[c.name.slice(0, 2)]; if (k) LGLB.clips[k] = c; }
    g.scene.traverse((o) => { if (o.isMesh && o.material) { const n = o.material.name; if (n === 'Wolf_1') LGLB.tex.cuerpo = o.material.map; if (n === 'Wolf_Fur') LGLB.tex.pelo = o.material.map; if (n === 'Wolf Eyes') LGLB.tex.ojo = o.material.map; } });
    for (const t of Object.values(LGLB.tex)) if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
    LGLB.g = g; LGLB.listo = !!(LGLB.clips.walk && LGLB.clips.run && LGLB.clips.sit);
    // si el bosque ya despertó con los lobos de antes, se cambian por estos
    if (LGLB.listo && typeof W !== 'undefined' && W) renovarLobos();
  }, undefined, () => { LGLB.err = true; }); } catch (_) { LGLB.err = true; }
})();

/* el pelaje: el mapa del modelo trae la luz y el pelo; el color lo pone cada lobo.
   la luminancia del mapa decide entre el tono del lomo (oscuro) y el del vientre (claro) */
function matLobo(mapa, col, alpha) {
  const m = new THREE.MeshLambertMaterial({ map: mapa, side: THREE.DoubleSide, alphaTest: alpha ? .42 : 0, transparent: false });
  const uO = { value: C(col.top).lerp(C(col.bot), .12) }, uCl = { value: C(col.bot) }, uCa = { value: C(col.cara || col.bot) }, uMx = { value: col.mezcla ?? .25 };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uRim: RIM, uAura: AURA, uTime: U.uTime, uO, uCl, uCa, uMx });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim,uAura,uO,uCl,uCa;uniform float uTime,uMx;')
      .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);float lu=dot(tx.rgb,vec3(.3,.59,.11));float t=smoothstep(.07,.42,lu);
        vec3 base=mix(uO,uCl,t);float det=clamp(lu/mix(.1,.36,t),.6,1.4);vec3 pel=base*det*1.18;
        diffuseColor.rgb*=mix(pel,tx.rgb,uMx*.35);
        ${alpha ? 'diffuseColor.a*=tx.a;' : ''}`)
      .replace('#include <opaque_fragment>', 'float fr=1.-abs(dot(normalize(normal),normalize(vViewPosition)));float ia=length(uAura);vec3 suyo=normalize(pel+.04)*1.7;outgoingLight+=uRim*pow(fr,2.4);outgoingLight+=mix(uAura,suyo*ia,.8)*(pow(fr,1.6)*.85+.05)*(.85+.15*sin(uTime*1.3));outgoingLight+=pel*ia*.9;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'loboGLB' + (alpha ? 'a' : '');
  m.userData.u = { uO, uCl, uCa, uMx }; return m;
}
/* cada individuo varía un poco su abrigo (como en la naturaleza: nunca dos iguales) */
function variar(col, seed) { const R = rngT(Math.floor(seed * 1e5)), j = (h, a) => { const c = C(h), hsl = {}; c.getHSL(hsl); c.setHSL((hsl.h + (R() - .5) * .03 + 1) % 1, clamp(hsl.s * (1 + (R() - .5) * a), 0, 1), clamp(hsl.l * (1 + (R() - .5) * a), 0, 1)); return '#' + c.getHexString(); };
  return { ...col, top: j(col.top, .35), bot: j(col.bot, .2) }; }

const HUESOS = { cuello: 'Hals_013', cabeza: 'Kopf_03', mandibula: 'Unterkiefer_012', pecho: 'Brust_029', vientre: 'Bauch_032', pelvis: 'Becken_05',
  cola: ['Schwanz_037', 'Schwanz_001_036', 'Schwanz_002_039'], brazos: ['Oberarm_L_024', 'Oberarm_R_028'], muslos: ['Oberschenkel_L_041', 'Oberschenkel_R_044'],
  antebrazos: ['Unterarm_L_027', 'Unterarm_R_034'], piernas: ['Unterschenkel_L_040', 'Unterschenkel_R_045'],
  patas: ['Vorderpfote_L_026', 'Vorderpfote_R_035', 'Pfote2_L_043', 'Pfote2_R_047'], orejas: ['Ohr_L_08', 'Ohr_R_015'] };
const ESCALA_LOBO = 2.05;   // el modelo mide 0,42 a la cruz; aquí, como sus hermanos del planeta, ~0,86 m
function loboGLB(col, opt = {}) {
  const sp = ESPECIE.lobo, root = new THREE.Group(), pitch = new THREE.Group(), body = new THREE.Group(); root.add(pitch); pitch.add(body);
  const seed = opt.seed ?? Math.random(), pel = variar(col, seed);
  const m = skClone(LGLB.g.scene); m.scale.setScalar(ESCALA_LOBO); body.add(m);
  const mats = []; m.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = false; const n = o.material.name;
    if (n === 'Wolf_1') { o.material = matLobo(LGLB.tex.cuerpo, pel, false); mats.push(o.material); }
    else if (n === 'Wolf_Fur') { o.material = matLobo(LGLB.tex.pelo, pel, true); mats.push(o.material); }
    else if (n === 'Wolf Eyes') { o.material = new THREE.MeshBasicMaterial({ map: LGLB.tex.ojo, color: C(col.ojo || '#ffd08a') }); o.material.userData.ojo = true; mats.push(o.material); }
    else if (n === 'Wolf_claws' || n === 'Wolf Teeth') o.material = new THREE.MeshLambertMaterial({ color: n === 'Wolf Teeth' ? 0xd8d2c2 : 0x2a2622 });
    else o.visible = false; });
  const B = {}; for (const [k, v] of Object.entries(HUESOS)) B[k] = Array.isArray(v) ? v.map((n) => m.getObjectByName(n)) : m.getObjectByName(v);
  const mixer = new THREE.AnimationMixer(m), act = {};
  const mk = (k, clip, t) => { const a = mixer.clipAction(clip.clone(), m); a.play(); a.paused = true; a.setEffectiveWeight(0); a.time = t || 0; act[k] = a; return a; };
  mk('idle', LGLB.clips.idle, Math.random() * 10); mk('walk', LGLB.clips.walk); mk('run', LGLB.clips.run); mk('sit', LGLB.clips.sit, 2.6);
  mk('lie', LGLB.clips.creep || LGLB.clips.sit, .4); mk('ext', LGLB.clips.run, 0); mk('tuck', LGLB.clips.run, .17); mk('swim', LGLB.clips.walk);
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(.75, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: HALO, color: 0x000000, transparent: true, opacity: .36, depthWrite: false }));
  sombra.scale.set(.85, 1, 1.75); sombra.renderOrder = 1; root.add(sombra);
  const s = opt.s || 1; root.scale.setScalar(s);
  const rest = {}; for (const k of ['brazos', 'muslos', 'antebrazos', 'piernas']) rest[k] = B[k].map((b) => b.quaternion.clone());
  return { glb: true, root, pitch, body, model: m, mixer, act, B, rest, mats, sombra, sp, s, tipo: 'lobo', ph: Math.random(), seed: seed * 9, plantY: 0, legs: [],
    w: { idle: 1, walk: 0, run: 0, sit: 0, lie: 0, ext: 0, tuck: 0, swim: 0 }, k: { how: 0, graze: 0, look: 0, jaw: 0, alert: 0, wag: 0, lieY: 0, amp: 1 }, col: pel, opt };
}
/* rotar un hueso alrededor de un eje expresado en el espacio del lobo (x: costado, y: arriba, z: hocico) */
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _ax = new THREE.Vector3(), _qi = new THREE.Quaternion();
const _hn = new THREE.Vector3(), _hd = new THREE.Vector3(), _hc = new THREE.Vector3();
const EJE_X = new THREE.Vector3(1, 0, 0), EJE_Y = new THREE.Vector3(0, 1, 0), EJE_Z = new THREE.Vector3(0, 0, 1);
function girar(A, b, eje, ang) { if (!b || Math.abs(ang) < 1e-4) return; A.model.getWorldQuaternion(_qa); b.parent.getWorldQuaternion(_qb);
  _ax.copy(eje).applyQuaternion(_qa).applyQuaternion(_qb.invert()).normalize(); _qa.setFromAxisAngle(_ax, ang); b.quaternion.premultiply(_qa); b.updateWorldMatrix(false, true); }
/* alargar el tranco: amplifica el giro de muslos y brazos respecto al reposo */
function ampliar(b, q0, k) { if (!b || Math.abs(k - 1) < .01) return; _qa.copy(q0).invert().multiply(b.quaternion); if (_qa.w < 0) { _qa.x *= -1; _qa.y *= -1; _qa.z *= -1; _qa.w *= -1; }
  const ang = 2 * Math.acos(clamp(_qa.w, -1, 1)); if (ang < 1e-4) return; const sn = Math.sin(ang / 2); _ax.set(_qa.x / sn, _qa.y / sn, _qa.z / sn); _qa.setFromAxisAngle(_ax, ang * k); b.quaternion.copy(q0).multiply(_qa); }
function animarGLB(A, dt, v, st) {
  const vv = v / A.s, how = st.howl || 0, sit = Math.max(st.sit || 0, how * .85), lie = st.lie || 0, graze = st.graze || 0, swim = st.swim || 0, air = st.air || 0, w = A.w, a = A.act;
  // pesos: reposo / paso / carrera, y encima las posturas
  const mov = sst(.12, .6, vv), rn = sst(2.4, 4.2, vv), post = Math.max(sit, lie) * (1 - mov);
  const T = { idle: (1 - mov) * (1 - post), walk: mov * (1 - rn), run: mov * rn, sit: sit * (1 - mov) * (1 - lie), lie: lie * (1 - mov), ext: 0, tuck: 0, swim: 0 };
  if (swim) { for (const k in T) T[k] = 0; T.swim = 1; }
  if (air) { const u = clamp((st.vy || 0) / 7, -1, 1); for (const k in T) T[k] = 0; T.ext = Math.abs(u) * .85 + .15 * (u < 0 ? 1 : 0); T.tuck = 1 - T.ext; }
  const kk = air ? 14 : 6; let sum = 0; for (const k in w) { w[k] = damp(w[k], T[k], kk, dt); sum += w[k]; } sum = Math.max(sum, 1e-3);
  // la fase de la marcha: compartida por el paso y la carrera para que el cambio no tropiece
  const fW = clamp(vv / 1.45, .45, 1.6), stride = 2.1 * (1 + clamp((vv - 6) / 9, 0, .5)), fR = clamp(vv / stride, 1.05, 2.35), f = lerp(fW, fR, rn) * (swim ? .7 : 1);
  if (!air) A.ph = (A.ph + dt * f * Math.max(mov, swim)) % 1;
  a.walk.time = A.ph * a.walk.getClip().duration; a.run.time = ((A.ph + .62) % 1) * a.run.getClip().duration; a.swim.time = ((S.T * .55 + A.seed) % 1) * a.swim.getClip().duration;
  a.idle.time = (a.idle.time + dt * .9) % a.idle.getClip().duration;
  for (const k in w) a[k].setEffectiveWeight(w[k] / sum);
  A.mixer.update(0); A.root.updateMatrixWorld(true);
  // el tranco largo del galope (los muslos y brazos se abren más)
  A.k.amp = damp(A.k.amp, 1 + clamp((vv - 6.5) / 7, 0, .42) * (1 - air), 4, dt);
  if (A.k.amp > 1.01) { for (const g of ['brazos', 'muslos']) A.B[g].forEach((b, i) => ampliar(b, A.rest[g][i], A.k.amp)); A.root.updateMatrixWorld(true); }
  // en el aire: el salto majestuoso, las patas recogidas bajo el pecho
  if (w.tuck > .05) { A.B.antebrazos.forEach((b) => girar(A, b, EJE_X, -.55 * w.tuck)); A.B.piernas.forEach((b) => girar(A, b, EJE_X, .45 * w.tuck)); }
  // cuello y cabeza: aullar a la luna, olfatear o beber, mirar
  const K = A.k; K.how = damp(K.how, how, 4, dt); K.graze = damp(K.graze, graze, 5, dt); K.look = damp(K.look, st.look || 0, 4, dt); K.alert = damp(K.alert, st.alert || 0, 4, dt);
  K.jaw = damp(K.jaw, how * .5 + (st.pant || 0) * (.16 + .07 * Math.sin(S.T * 10)), 10, dt);
  girar(A, A.B.cuello, EJE_X, -K.how * .75 + K.graze * .85 - K.alert * .15 - swim * .25); girar(A, A.B.cabeza, EJE_X, -K.how * .55 + K.graze * .35);
  girar(A, A.B.cuello, EJE_Y, K.look * .55); girar(A, A.B.cabeza, EJE_Y, K.look * .35);
  // el hocico nunca atraviesa la tierra: si al pastar o beber queda bajo el suelo, el cuello sube lo justo
  if (K.graze > .04 || K.lieY < -.05) { A.B.cabeza.getWorldPosition(_hn); A.model.getWorldDirection(_hd); const lg = ESCALA_LOBO * A.s;
    _hn.addScaledVector(_hd, .2 * lg); _hn.y -= .025 * lg; const g0 = Math.max(hGrid(W, _hn.x, _hn.z), -.02) + .03;
    if (_hn.y < g0) { A.B.cuello.getWorldPosition(_hc); const d = Math.max(.25, _hc.distanceTo(_hn)); girar(A, A.B.cuello, EJE_X, -Math.min(1, (g0 - _hn.y) / d * 1.1)); } }
  girar(A, A.B.mandibula, EJE_X, K.jaw * .6);
  if (K.how > .3) A.B.orejas.forEach((b, i) => girar(A, b, EJE_X, .25 * K.how));
  // la cola: alegre cuando juega, baja al aullar, flotando al nadar
  K.wag = damp(K.wag, st.wag || 0, 3, dt); const cola = Math.sin(S.T * (1.6 + K.wag * 8) + A.seed) * (.1 + K.wag * .4);
  girar(A, A.B.cola[0], EJE_Y, cola); girar(A, A.B.cola[1], EJE_Y, cola * .8); girar(A, A.B.cola[0], EJE_X, K.how * .35 - swim * .5 - K.wag * .3);
  // sacudirse el agua
  const sh = st.shake || 0; if (sh > .02) { girar(A, A.B.pecho, EJE_Z, Math.sin(S.T * 36) * .35 * sh); girar(A, A.B.cuello, EJE_Z, Math.sin(S.T * 36 + .9) * .45 * sh); girar(A, A.B.pelvis, EJE_Z, Math.sin(S.T * 36 + 2) * .25 * sh); }
  // echado: el cuerpo baja hasta tocar la tierra; nadando, flota con el lomo afuera
  K.lieY = damp(K.lieY, lie * -.2 - swim * .62, 4, dt); A.body.position.y = K.lieY;
  A.body.rotation.x = damp(A.body.rotation.x, air ? -clamp(st.vy || 0, -7, 7) * .04 : 0, 8, dt);
  // de noche, los ojos devuelven la luz (el tapetum lucidum) y el pelaje brilla apenas
  for (const mt of A.mats) if (mt.userData.ojo) mt.color.setRGB(1, .82, .5).multiplyScalar(.5 + ENV.night * 1.1);
}
function ojoLobo(A, out) { if (A.glb) { A.B.cabeza.getWorldPosition(out); return out; } A.head.getWorldPosition(out); return out; }

/* las dos puertas: el lobo de antes (por si el modelo no llega) o el nuevo */
function cuadrupedo(tipo, col, opt = {}) { if (tipo === 'lobo' && LGLB.listo) return loboGLB(col, opt); return cuadrupedoP(tipo, col, opt); }
function animar(A, dt, v, st) { if (A.glb) return animarGLB(A, dt, v, st); return animarP(A, dt, v, st); }
/* si el modelo llegó tarde, cambia los cuerpos ya creados */
function renovarLobos() { const cambiar = (A, col, s) => { if (!A || A.glb) return A; const N = loboGLB(col, { s }); N.root.position.copy(A.root.position); N.root.rotation.copy(A.root.rotation); N.root.visible = A.root.visible; scene.remove(A.root); scene.add(N.root); return N; };
  if (LOBO.A) LOBO.A = cambiar(LOBO.A, PELAJES.sigma, 1);
  JA.m.forEach((w) => { w.A = cambiar(w.A, PELAJES[w.col], w.s); });
  if (typeof JUNTA !== 'undefined' && JUNTA.lista) JUNTA.lista.forEach((q, i) => { if (q.L) q.L = cambiar(q.L, PELAJES[ABRIGOS[i % ABRIGOS.length]], q.L.s); }); }

/* (prueba) una fila con todos los pelajes */
function filaLobos() { const L0 = LOBO, ks = ['sigma', 'padre', 'madre', 'blanco', 'negro', 'rojizo', 'plata', 'canela', 'crema', 'pardo']; const out = [];
  ks.forEach((k, i) => { const A = loboGLB(PELAJES[k], { s: 1 }), a = L0.yaw + Math.PI / 2, d = (i - 4.5) * 1.3; A.root.position.set(L0.pos.x + Math.sin(a) * d + Math.sin(L0.yaw) * 4, 0, L0.pos.z + Math.cos(a) * d + Math.cos(L0.yaw) * 4); A.root.position.y = suelo(A.root.position.x, A.root.position.z); A.root.rotation.y = L0.yaw + Math.PI / 2; scene.add(A.root); out.push(A); });
  const tick = () => { out.forEach((A) => animarGLB(A, 1 / 60, 0, {})); requestAnimationFrame(tick); }; tick(); return ks; }
