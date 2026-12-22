/* ══════════════════════════════════════════════════════════════════════════
   3 · los cuerpos: el lobo sigma, su jauría (una familia) y la fauna en paz
   Etología (de «Lo que el perro olvidó», bitácora de Wild Medicine):
   · el aullido es una señal de espaciamiento; las respuestas no son automáticas
   · cada lobo tiene su voz (fundamental entre 270 y 900 Hz); los del bosque, graves y planos
   · el coro suena a más lobos de los que hay (efecto Beau Geste)
   · el aullido sigue al vínculo: se aúlla por quien se va
   · la manada es una familia (padres, jóvenes, cachorros), no una jerarquía
   · en los bordes entre territorios viven los ciervos: el espacio que nadie reclama es refugio
   ══════════════════════════════════════════════════════════════════════════ */
const RIM = { value: new THREE.Color(.15, .18, .2) }, AURA = { value: new THREE.Color(0, 0, 0) };
const matPelaje = new THREE.MeshLambertMaterial({ vertexColors: true });
matPelaje.onBeforeCompile = (sh) => { sh.uniforms.uRim = RIM; sh.uniforms.uAura = AURA; sh.uniforms.uTime = U.uTime; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim,uAura;uniform float uTime;')
  .replace('#include <opaque_fragment>', 'float fr=1.-abs(dot(normalize(normal),normalize(vViewPosition)));outgoingLight+=uRim*pow(fr,2.4);outgoingLight+=uAura*(pow(fr,1.6)*.9+.06)*(.85+.15*sin(uTime*1.3));\n#include <opaque_fragment>'); };
matPelaje.customProgramCacheKey = () => 'pelaje';
function grad(g, top, bot, a = .25, b = .85, extra) { g.computeBoundingBox(); const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, t = C(top), bo = C(bot), k = new THREE.Color();
  for (let i = 0; i < n; i++) { const u = sst(a, b, (p.getY(i) - y0) / Math.max(1e-4, y1 - y0)); k.copy(bo).lerp(t, u); if (extra) extra(k, p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); if (!g.index) g = mergeVertices(g, 1e-4); return g; }
const elip = (rx, ry, rz, x, y, z, s = 18) => new THREE.SphereGeometry(1, s, Math.max(9, Math.round(s * .7))).scale(rx, ry, rz).translate(x, y, z);
const unir = (a) => { const g = mergeGeometries(a.map((q) => { q = q.index ? q : mergeVertices(q, 1e-4); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'color' && k !== 'normal') q.deleteAttribute(k); if (!q.attributes.normal) q.computeVertexNormals(); return q; }), false); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };
const hueso = (r0, r1, len, s = 10) => new THREE.CapsuleGeometry((r0 + r1) / 2, len, 4, s).translate(0, -len / 2, 0).scale(1, 1, 1);
/* proporciones: un lobo gris mide ~0,8 m a la cruz y ~1,5 m de hocico a cola */
const ESPECIE = {
  lobo: { torso: [[.25, .3, .3, 0, .96, .3], [.2, .25, .36, 0, .95, -.02], [.21, .24, .26, 0, .97, -.32]], neck: { p: [0, 1.06, .44], len: .38, r0: .17, r1: .13, ang: -.62 },
    head: { sk: [.15, .14, .18], sn: [.24, .085, .05], ear: [.065, .17], ruff: true, ojo: '#ffb640' }, tail: { p: [0, 1.0, -.55], len: .72, r: .1, ang: -1.12 },
    legs: { f: [.13, .96, .3, .3, .32, .2], b: [.13, .99, -.36, .34, .34, .24], r: [.072, .05, .038] }, gait: 1, walk: 4, run: true },
  huemul: { torso: [[.26, .32, .34, 0, 1.06, .34], [.24, .29, .46, 0, 1.03, 0], [.24, .29, .32, 0, 1.05, -.38]], neck: { p: [0, 1.18, .5], len: .6, r0: .14, r1: .095, ang: -1.05 },
    head: { sk: [.12, .13, .17], sn: [.2, .085, .055], ear: [.07, .2], ojo: '#1a1410' }, tail: { p: [0, 1.12, -.64], len: .15, r: .055, ang: -.5 },
    legs: { f: [.13, 1.0, .34, .38, .36, .28], b: [.13, 1.03, -.4, .4, .38, .3], r: [.06, .04, .028] }, gait: .8, walk: 2 },
  guanaco: { torso: [[.26, .31, .33, 0, 1.24, .34], [.25, .29, .5, 0, 1.2, 0], [.24, .29, .33, 0, 1.22, -.4]], neck: { p: [0, 1.36, .46], len: .85, r0: .12, r1: .095, ang: -1.32 },
    head: { sk: [.11, .12, .16], sn: [.19, .08, .056], ear: [.048, .16], ojo: '#1a1410' }, tail: { p: [0, 1.28, -.68], len: .2, r: .065, ang: -1.15 },
    legs: { f: [.13, 1.18, .36, .46, .42, .3], b: [.13, 1.2, -.4, .48, .44, .3], r: [.065, .045, .032] }, gait: .75, walk: 2 },
};
function cuadrupedoP(tipo, col, opt = {}) {
  const sp = ESPECIE[tipo], root = new THREE.Group(), pitch = new THREE.Group(), body = new THREE.Group(); root.add(pitch); pitch.add(body);
  const mk = (g) => new THREE.Mesh(g, matPelaje);
  const oscuro = (k, x, y, z) => { if (y > sp.torso[1][4] + sp.torso[1][1] * .5 && Math.abs(x) < .15) k.multiplyScalar(.74); };
  body.add(mk(grad(unir(sp.torso.map(([a, b, c, x, y, z]) => elip(a, b, c, x, y, z, 22))), col.top, col.bot, .12, .62, col.silla ? oscuro : null)));
  const neck = new THREE.Group(); neck.position.set(...sp.neck.p); neck.rotation.x = sp.neck.ang; body.add(neck);
  neck.add(mk(grad(new THREE.CylinderGeometry(sp.neck.r1, sp.neck.r0, sp.neck.len, 14, 3).rotateX(Math.PI / 2).translate(0, 0, sp.neck.len * .45), col.top, col.bot, .3, .7)));
  const head = new THREE.Group(); head.position.set(0, 0, sp.neck.len * .92); head.rotation.x = -sp.neck.ang * .85; neck.add(head);
  const H = sp.head, sk = H.sk, partes = [];
  partes.push(grad(elip(sk[0], sk[1], sk[2], 0, 0, 0, 18), col.top, col.cara || col.bot, .2, .75));
  partes.push(grad(new THREE.CylinderGeometry(H.sn[2], H.sn[1], H.sn[0], 14, 2).rotateX(Math.PI / 2).translate(0, -sk[1] * .3, sk[2] * .7 + H.sn[0] * .5), col.hocico || col.bot, col.cara || col.bot, .2, .9));
  partes.push(grad(elip(.04, .033, .035, 0, -sk[1] * .14, sk[2] * .7 + H.sn[0] * .98, 10), '#111111', '#111111'));
  [-1, 1].forEach((s) => { partes.push(grad(new THREE.ConeGeometry(H.ear[0], H.ear[1], 8).rotateZ(-s * .25).rotateX(-.15).translate(s * sk[0] * .55, sk[1] * .85, -sk[2] * .15), col.oreja || col.top, col.top));
    partes.push(grad(elip(.022, .02, .016, s * sk[0] * .6, sk[1] * .28, sk[2] * .62, 10), H.ojo, H.ojo)); });
  if (H.ruff) partes.push(grad(elip(sk[0] * 1.35, sk[1] * 1.25, sk[2] * .85, 0, -.04, -sk[2] * .5, 16), col.top, col.bot, .1, .9));
  if (opt.astas) [-1, 1].forEach((s) => { partes.push(grad(new THREE.CylinderGeometry(.012, .02, .32, 6).rotateZ(-s * .45).translate(s * .1, sk[1] + .13, -.03), '#d6c8a8', '#a89878'));
    partes.push(grad(new THREE.CylinderGeometry(.009, .015, .19, 6).rotateX(.7).rotateZ(-s * .25).translate(s * .13, sk[1] + .19, .06), '#d6c8a8', '#a89878')); });
  head.add(mk(unir(partes)));
  const jaw = new THREE.Group(); jaw.position.set(0, -sk[1] * .55, sk[2] * .45); head.add(jaw);
  jaw.add(mk(grad(new THREE.CapsuleGeometry(H.sn[1] * .45, H.sn[0] * .75, 3, 10).rotateX(Math.PI / 2).translate(0, 0, H.sn[0] * .5), col.bot, col.bot)));
  // patas de tres segmentos: hombro/muslo, antebrazo/pierna, metacarpo/metatarso (el corvejón dobla hacia atrás)
  const legs = []; const R = sp.legs.r;
  [['f', -1], ['f', 1], ['b', -1], ['b', 1]].forEach(([fb, s]) => { const P = sp.legs[fb], front = fb === 'f', hip = new THREE.Group(); hip.position.set(s * P[0], P[1], P[2]); body.add(hip);
    const th = front ? 1.15 : 1.55;
    hip.add(mk(grad(unir([hueso(R[0] * th, R[0], P[3], 12), elip(R[0] * th * 1.1, R[0] * th * 1.25, R[0] * th * 1.2, 0, -P[3] * .2, 0, 12)]), col.top, col.pata || col.bot, .1, .9)));
    const knee = new THREE.Group(); knee.position.y = -P[3]; hip.add(knee);
    knee.add(mk(grad(hueso(R[1], R[1] * .85, P[4], 10), col.pata || col.bot, col.pata || col.bot)));
    const ank = new THREE.Group(); ank.position.y = -P[4]; knee.add(ank);
    ank.add(mk(unir([grad(hueso(R[2], R[2] * .9, P[5], 8), col.pata || col.bot, col.pie || col.pata || col.bot, 0, 1), grad(elip(R[2] * 1.45, R[2] * .95, R[2] * 2.1, 0, -P[5] - R[2] * .4, R[2] * .7, 10), col.pie || '#3a3530', col.pie || '#3a3530')])));
    const pie = new THREE.Object3D(); pie.position.set(0, -P[5] - R[2] * 1.3, 0); ank.add(pie); const anca = new THREE.Object3D(); anca.position.set(0, -P[3] * .25 - R[0] * th * 1.2, -.04); hip.add(anca);
    legs.push({ hip, knee, ank, front, side: s, len: P[3] + P[4] + P[5], pie, anca }); });
  const pecho = new THREE.Object3D(); pecho.position.set(0, sp.torso[0][4] - sp.torso[0][1], sp.torso[0][5]); body.add(pecho); const vientre = new THREE.Object3D(); vientre.position.set(0, sp.torso[1][4] - sp.torso[1][1], 0); body.add(vientre);
  const tail = new THREE.Group(); tail.position.set(...sp.tail.p); tail.rotation.x = sp.tail.ang; body.add(tail); const T = sp.tail;
  const tail2 = new THREE.Group(); tail2.position.z = -T.len * .45; tail.add(tail2);
  tail.add(mk(grad(new THREE.CapsuleGeometry(T.r * .8, T.len * .4, 4, 10).rotateX(Math.PI / 2).translate(0, 0, -T.len * .22), col.top, col.top)));
  tail2.add(mk(grad(new THREE.CapsuleGeometry(T.r, T.len * .45, 4, 10).rotateX(Math.PI / 2).translate(0, 0, -T.len * .25), col.punta || col.top, col.top, .0, 1)));
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(.75, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: HALO, color: 0x000000, transparent: true, opacity: .36, depthWrite: false }));
  sombra.scale.set(1, 1, 1.7); sombra.renderOrder = 1; root.add(sombra);
  const s = opt.s || 1; root.scale.setScalar(s);
  return { root, pitch, body, neck, head, jaw, legs, tail, tail2, sombra, sp, pecho, vientre, plantY: 0, ph: Math.random(), seed: Math.random() * 9, tipo, s, g: { w: 1, t: 0, r: 0 } };
}
/* la marcha: cada pata alterna apoyo (el pie queda plantado y retrocede) y vuelo (se recoge y avanza).
   paso lateral (0, ¼, ½, ¾), trote diagonal y galope rotatorio, mezclados según la velocidad */
const MARCHAS = { w: { off: [.25, .75, 0, .5], beta: .64, A: .32, K: .75 }, t: { off: [.5, 0, 0, .5], beta: .5, A: .46, K: 1.0 }, r: { off: [.58, .5, 0, .1], beta: .32, A: .84, K: 1.3 } };
const REPOSO = { f: [-.1, .16, -.06], b: [.36, -.78, .44] };
function piernaPose(front, u, M, out) {      // u: fase 0..1 de esta pata
  const b = M.beta; let h, fl;
  if (u < b) { const k = u / b; h = M.A * (1 - 2 * k); fl = Math.sin(k * Math.PI) * .08; }                    // apoyo: el cuerpo pasa sobre la pata
  else { const k = (u - b) / (1 - b), e = .5 - .5 * Math.cos(k * Math.PI); h = -M.A + 2 * M.A * e; fl = Math.sin(k * Math.PI) * M.K; }   // vuelo
  if (front) { out[0] = REPOSO.f[0] + h; out[1] = REPOSO.f[1] - fl * 1.25; out[2] = REPOSO.f[2] + fl * .9; }
  else { out[0] = REPOSO.b[0] + h * 1.05; out[1] = REPOSO.b[1] - fl * .7; out[2] = REPOSO.b[2] + fl * .65; }
  return out; }
const _p1 = [0, 0, 0], _p2 = [0, 0, 0], _pp = [0, 0, 0];
function animarP(A, dt, v, st) {
  const sp = A.sp, vv = v / A.s, mov = clamp(vv / .6, 0, 1), how = st.howl || 0, sit = Math.max(st.sit || 0, how), lie = st.lie || 0, graze = st.graze || 0, swim = st.swim || 0, air = st.air || 0;
  // pesos de marcha según la velocidad (lobo: paso < 2,2 m/s, trote < 7, galope)
  const lobo = !!sp.run, gw = A.g, tW = lobo ? sst(1.6, 2.8, vv) * (1 - sst(6.5, 8.5, vv)) : sst(1.8, 3.2, vv), rW = lobo ? sst(6.5, 8.5, vv) : 0, wW = 1 - tW - rW;
  gw.w = damp(gw.w, wW, 6, dt); gw.t = damp(gw.t, tW, 6, dt); gw.r = damp(gw.r, rW, 6, dt);
  const frec = lerp(.9 + Math.min(vv, 5) * .38, 2.05 + Math.max(0, vv - 8) * .06, gw.r) * (sp.gait || 1); A.ph = (A.ph + dt * frec * (air ? 0 : mov)) % 1;   // en el aire las patas no siguen corriendo
  const k = 1 - Math.exp(-dt * 18), ks = 1 - Math.exp(-dt * 9);
  A.legs.forEach((lg, i) => {
    _pp[0] = _pp[1] = _pp[2] = 0;
    for (const [M, w] of [[MARCHAS.w, gw.w], [MARCHAS.t, gw.t], [MARCHAS.r, gw.r]]) { if (w < .01) continue; piernaPose(lg.front, (A.ph + M.off[i] + (lg.front ? 0 : 0)) % 1, M, _p1); _pp[0] += _p1[0] * w; _pp[1] += _p1[1] * w; _pp[2] += _p1[2] * w; }
    const base = lg.front ? REPOSO.f : REPOSO.b; let a0 = lerp(base[0], _pp[0], mov), a1 = lerp(base[1], _pp[1], mov), a2 = lerp(base[2], _pp[2], mov);
    if (swim) { const q = (S.T * 1.6 + i * .5) % 1; piernaPose(lg.front, q, MARCHAS.t, _p2); a0 = _p2[0] * (lg.front ? 1.3 : .6) + (lg.front ? .25 : -.2); a1 = _p2[1]; a2 = _p2[2]; }
    if (air) { const u = clamp((st.vy || 0) / 6.5, -1, 1), cima = lg.front ? [.4, -1.05, .65] : [.5, -1.15, .75], sube = lg.front ? [.85, -.3, .12] : [-.55, -.25, .25], baja = lg.front ? [.7, -.15, .05] : [.25, -.95, .65];
      const o = u > 0 ? sube : baja, w = Math.abs(u); a0 = lerp(cima[0], o[0], w); a1 = lerp(cima[1], o[1], w); a2 = lerp(cima[2], o[2], w); }
    if (lg.front) { a0 = lerp(a0, -.28, sit); a1 = lerp(a1, -.05, sit); a2 = lerp(a2, -.1, sit); a0 = lerp(a0, 1.45, lie); a1 = lerp(a1, -.1, lie); a2 = lerp(a2, .1, lie); }
    else { a0 = lerp(a0, 1.55, sit); a1 = lerp(a1, -2.4, sit); a2 = lerp(a2, 1.25, sit); a0 = lerp(a0, 1.55, lie); a1 = lerp(a1, -2.5, lie); a2 = lerp(a2, 1.3, lie); }
    lg.hip.rotation.x += (-a0 - lg.hip.rotation.x) * k; lg.knee.rotation.x += (-a1 - lg.knee.rotation.x) * k; lg.ank.rotation.x += (-a2 - lg.ank.rotation.x) * k;
  });
  // el cuerpo: sube y baja con los apoyos; en el galope se arquea
  const ph2 = A.ph * 6.2832, bob = (gw.w * .012 * Math.cos(ph2 * 2) + gw.t * .03 * Math.abs(Math.cos(ph2)) + gw.r * .07 * Math.sin(ph2 + .6)) * mov;
  const cab = gw.r * .1 * Math.sin(ph2) * mov, roll = gw.w * .03 * Math.sin(ph2) * mov;
  if (!air && !swim && A.root.visible) { A.root.updateMatrixWorld(true); let mn = 9; const ry = A.root.position.y, sc = A.s;
    for (const lg of A.legs) { mn = Math.min(mn, lg.pie.getWorldPosition(tv3).y - ry); if (sit > .2 || lie > .2) mn = Math.min(mn, lg.anca.getWorldPosition(tv3).y - ry); }
    if (lie > .2) { mn = Math.min(mn, A.pecho.getWorldPosition(tv3).y - ry, A.vientre.getWorldPosition(tv3).y - ry); }
    A.plantY = clamp(damp(A.plantY, A.plantY - (mn - .015) / sc, 10, dt), -.7, .35); } else A.plantY = damp(A.plantY, 0, 6, dt);
  A.body.position.y += ((bob + A.plantY - swim * .5) - A.body.position.y) * ks;
  A.body.rotation.x += ((-sit * .55 + cab * 1.3 + (air ? -clamp(st.vy || 0, -7, 7) * .045 : 0)) - A.body.rotation.x) * ks;
  const sh = st.shake || 0; A.body.rotation.z = roll + Math.sin(S.T * 36) * .26 * sh;
  const k3 = 1 - Math.exp(-dt * 6), nod = (gw.w * .05 * Math.sin(ph2 * 2) + gw.t * .025 * Math.sin(ph2 * 2) - gw.r * .1 * Math.sin(ph2)) * mov;
  A.neck.rotation.x += ((sp.neck.ang - how * .8 + graze * 1.35 - (st.alert || 0) * .2 - swim * .35 + sit * .2 * (1 - how) + lie * .45 + nod + gw.r * mov * .25) - A.neck.rotation.x) * k3;
  A.neck.rotation.z = Math.sin(S.T * 36 + .9) * .4 * sh;
  A.head.rotation.x += ((-sp.neck.ang * .85 - how * .3 + graze * .3 - lie * .3 - nod * .6) - A.head.rotation.x) * k3;
  A.head.rotation.y += ((st.look || 0) - A.head.rotation.y) * (1 - Math.exp(-dt * 4));
  A.jaw.rotation.x += ((how * .42 + (st.pant || 0) * (.1 + .05 * Math.sin(S.T * 10))) - A.jaw.rotation.x) * (1 - Math.exp(-dt * 10));
  const wag = st.wag || 0, tA = sp.tail.ang + gw.t * mov * .3 + gw.r * mov * .75 - how * .35 + wag * .25 + lie * .3 + swim * .9;
  A.tail.rotation.x += (tA - A.tail.rotation.x) * k3; A.tail2.rotation.x = Math.sin(ph2 * 2) * .08 * mov - gw.r * .15;
  A.tail.rotation.y = Math.sin(S.T * (1.6 + wag * 7) + A.seed) * (.12 + wag * .3) * (1 - gw.r * .7) + Math.sin(ph2) * .1 * mov;
  A.tail.rotation.z = Math.sin(S.T * 36 + 2) * .6 * sh;
}
const suelo = (x, z) => Math.max(hGrid(W, x, z), -.5);   // con el agua, el cuerpo flota

/* ====== el lobo sigma ====== */
const PELAJES = {
  sigma: { top: '#3e4146', bot: '#bdb6a8', silla: true, cara: '#8f877b', hocico: '#9d9487', pata: '#8a8276', pie: '#4f4a43', punta: '#18191b', oreja: '#2f3236' },
  padre: { top: '#29292b', bot: '#5e5a53', silla: true, cara: '#4c4842', hocico: '#77716a', pata: '#3f3c37', pie: '#252321', punta: '#0e0e0e', oreja: '#1e1e1f' },
  madre: { top: '#5d6166', bot: '#c3bcae', silla: true, cara: '#a49c8f', hocico: '#d3ccbd', pata: '#9c9487', pie: '#5f5a52', punta: '#222222', oreja: '#45484c' },
  crema: { top: '#8d8068', bot: '#d3c8b2', cara: '#b8ab92', hocico: '#ddd3bf', pata: '#ada08a', pie: '#6f6553', punta: '#3c3428', oreja: '#6e624e' },
  pardo: { top: '#4d3e30', bot: '#a8977b', silla: true, cara: '#8a785f', hocico: '#b5a487', pata: '#7a6750', pie: '#433729', punta: '#1c1712', oreja: '#3a2e23' },
  cria1: { top: '#6b665e', bot: '#b9b1a3', cara: '#9e968a', hocico: '#c4bcae', pata: '#938b7e', pie: '#5d574f' },
  cria2: { top: '#57504a', bot: '#a69c8d', cara: '#8d8377', hocico: '#b3a99a', pata: '#857b6e', pie: '#524a42' },
  huemul: { top: '#76624c', bot: '#cdbd9f', cara: '#9a8670', hocico: '#3a3028', pata: '#6a5846', pie: '#2a2420' },
  guanaco: { top: '#b37b45', bot: '#f0e8d8', cara: '#5a4a40', hocico: '#6a5a4c', pata: '#c99a68', pie: '#5a4636' },
  blanco: { top: '#c9c4ba', bot: '#f2efe8', cara: '#e6e1d6', ojo: '#e8c070', mezcla: .1 },
  negro: { top: '#18181a', bot: '#3a3835', cara: '#2c2a28', ojo: '#ffcc55', mezcla: .1 },
  rojizo: { top: '#7a4a2c', bot: '#d2b08a', cara: '#b88a62', ojo: '#ffb640' },
  plata: { top: '#55595e', bot: '#d9d6cf', cara: '#b9b4aa', ojo: '#ffc860' },
  canela: { top: '#8c6a44', bot: '#e0cfb0', cara: '#c4aa86', ojo: '#ffb640' },
  pudu: { top: '#6b4a32', bot: '#8a6a50', cara: '#5a3e2a', hocico: '#2a2018', pata: '#5a3e2a', pie: '#2a2018' },
};
const LOBO = { A: null, pos: new THREE.Vector3(INICIO.x, 0, INICIO.z), yaw: 0, v: 0, vy: 0, y: 0, air: false, swim: false, howl: 0, howlT: 0, run: false, stepD: 0, lado: 1, trail: [], trailD: 0, quieto: 0, lastHowl: -99,
  wasSwim: false, sed: .32, mojado: 0, shakeT: 0, shake: 0, drink: 0, lapT: 0, diveT: 0, sniffT: 0, sniff: 0 };
const CAM = { yaw: 0, pitch: .32, dist: 7.5, dragT: -9, T: new THREE.Vector3() };
function troncoEn(x, z, m) { const i = Math.floor((x + 500) / CELL), j = Math.floor((z + 500) / CELL), a = F.coll.get(ckey(i, j)); if (!a) return false; for (let k = 0; k < a.length; k += 3) if (Math.hypot(a[k] - x, a[k + 1] - z) < a[k + 2] + m) return true; return false; }
const VOZ_SIGMA = { f0: 372, forma: 'plano', dur: 3.6, vib: 5.2 };

/* ====== entradas: teclado, ratón, toque, mando ====== */
const K = {}; let JUMP = false, HOWL = false, ACT = false, SNIFF = false; const AUTO = { on: false, tx: 0, tz: 0, t: 0, run: false, pausa: 0 };
const STK = { id: null, x: 0, y: 0, ox: 0, oy: 0, mx: 0, my: 0 }, LOOK = { id: null, x: 0, y: 0 };
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; const k = e.key.toLowerCase(); K[k] = true; tocar();
  if (S.phase === 'forest') {
    if (k === ' ') { JUMP = true; e.preventDefault(); } if (k === 'h') HOWL = true; if (k === 'f') SNIFF = true; if (k === 'g') errante(!AUTO.on); if ('wasd'.includes(k) && AUTO.on) errante(false); if (k === 'r' || k === 'enter') ACT = true; if (k === 'b') toggleBita(); if (k === 'p') salirBosque();
    if (k === 'escape') { if ($('help').classList.contains('open')) $('help').classList.remove('open'); else if (S.card) cerrarCard(); else if ($('bita').classList.contains('open')) toggleBita(false); }
    if (k === '?') $('help').classList.toggle('open'); if (k.startsWith('arrow')) e.preventDefault();
  } else if (S.phase === 'space') {
    if (LUNA.mode && LUNA.mode !== 'blog' && ARCH_ACTIVO) { if (k === 'arrowleft') ARCH_ACTIVO.step(0, -1); else if (k === 'arrowright') ARCH_ACTIVO.step(0, 1); else if (k === 'arrowup') ARCH_ACTIVO.step(-1, 0); else if (k === 'arrowdown') ARCH_ACTIVO.step(1, 0);
      else if (k === 'enter') $('aZ').click(); else if (k === 'escape') $('aX').click(); if (k.startsWith('arrow')) e.preventDefault(); return; }
    if (LUNA.mode === 'blog' && k === 'escape') { lunaEnd(); return; }
    if (!LUNA.mode) { if (k === 'arrowright' || k === 'arrowleft') { FOCO.i = (FOCO.i + (k === 'arrowright' ? 1 : 3)) % 4; e.preventDefault(); } else if (k === 'enter') { if (FOCO.i) lunaStart(FOCOS[FOCO.i]); else entrar(); } }
  } });
addEventListener('keyup', (e) => { K[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in K) K[k] = false; });
const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => { if (S.phase !== 'forest') return; tocar(); if (e.pointerType === 'touch' && e.clientX < innerWidth * .42) return; LOOK.id = e.pointerId; LOOK.x = e.clientX; LOOK.y = e.clientY; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (e.pointerId !== LOOK.id) return; const dx = e.clientX - LOOK.x, dy = e.clientY - LOOK.y; LOOK.x = e.clientX; LOOK.y = e.clientY; const k = e.pointerType === 'touch' ? .0075 : .005;
  CAM.yaw -= dx * k; CAM.pitch = clamp(CAM.pitch + dy * k * .8, -.2, 1.15); CAM.dragT = S.T; });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => cv.addEventListener(n, (e) => { if (e.pointerId === LOOK.id) LOOK.id = null; }));
cv.addEventListener('wheel', (e) => { if (S.phase !== 'forest') return; e.preventDefault(); CAM.dist = clamp(CAM.dist * (1 + e.deltaY * .0012), 2.6, 32); }, { passive: false });
{ const T2 = new Map(); let d0 = 0, k0 = 0; cv.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) T2.set(t.identifier, t); if (T2.size === 2) { const [a, b] = [...T2.values()]; d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); k0 = CAM.dist; } }, { passive: true });
  cv.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (T2.has(t.identifier)) T2.set(t.identifier, t); if (T2.size === 2 && S.phase === 'forest') { const [a, b] = [...T2.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (d0 > 10) CAM.dist = clamp(k0 * d0 / d, 2.6, 32); } }, { passive: true });
  ['touchend', 'touchcancel'].forEach((n) => cv.addEventListener(n, (e) => { for (const t of e.changedTouches) T2.delete(t.identifier); }, { passive: true })); }
{ const st = $('stL'), knob = st.querySelector('i');
  st.addEventListener('pointerdown', (e) => { STK.id = e.pointerId; const r = st.getBoundingClientRect(); STK.ox = r.left + r.width / 2; STK.oy = r.top + r.height / 2; st.setPointerCapture(e.pointerId); mueve(e); tocar(); });
  const mueve = (e) => { if (e.pointerId !== STK.id) return; let dx = e.clientX - STK.ox, dy = e.clientY - STK.oy; const d = Math.hypot(dx, dy), m = 52; if (d > m) { dx *= m / d; dy *= m / d; } STK.mx = dx / m; STK.my = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  st.addEventListener('pointermove', mueve);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => st.addEventListener(n, (e) => { if (e.pointerId === STK.id) { STK.id = null; STK.mx = STK.my = 0; knob.style.transform = ''; } })); }
$('bHowl').onclick = () => { HOWL = true; tocar(); }; $('bJump').onclick = () => { JUMP = true; tocar(); };
$('bRun').onclick = () => { LOBO.run = !LOBO.run; $('bRun').setAttribute('aria-pressed', LOBO.run); };
$('nearB').onclick = () => { ACT = true; }; $('bNose').onclick = () => { SNIFF = true; tocar(); }; $('bAuto').onclick = () => { errante(!AUTO.on); tocar(); };
const PAD = { prev: [] };
function leerMando() { const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null; if (!gp) return null; const ax = gp.axes, b = gp.buttons.map((x) => x.pressed), dz = (v) => Math.abs(v) < .16 ? 0 : v;
  const pr = (i) => b[i] && !PAD.prev[i]; if (pr(0)) JUMP = true; if (pr(2)) HOWL = true; if (pr(3)) SNIFF = true; if (pr(1)) ACT = true; if (pr(8)) salirBosque(); if (pr(9)) toggleBita(); PAD.prev = b;
  if (Math.abs(dz(ax[2] || 0)) + Math.abs(dz(ax[3] || 0)) > 0) { CAM.yaw -= dz(ax[2]) * .045; CAM.pitch = clamp(CAM.pitch + dz(ax[3]) * .03, -.2, 1.15); CAM.dragT = S.T; tocar(); }
  const x = dz(ax[0] || 0), y = dz(ax[1] || 0); if (x || y) tocar(); return { x, z: -y, run: b[7] || b[5] || b[10] }; }
function entrada() { let x = 0, z = 0, run = !!K.shift || LOBO.run;
  if (K.w || K.arrowup) z += 1; if (K.s || K.arrowdown) z -= 1; if (K.a || K.arrowleft) x -= 1; if (K.d || K.arrowright) x += 1;
  if (STK.id !== null) { x += STK.mx; z -= STK.my; if (Math.hypot(STK.mx, STK.my) > .92) run = true; }
  const g = leerMando(); if (g) { x += g.x; z += g.z; run = run || g.run; }
  if (AUTO.on && (x || z) && STK.id !== null) errante(false);
  if (AUTO.on && !x && !z) return guiaErrante();
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } return { x, z, run, m: Math.min(1, m) }; }
/* modo errante: el lobo recorre el bosque solo; tú escuchas */
function errante(on) { AUTO.on = on; AUTO.t = 0; const b = $('bAuto'); if (b) b.setAttribute('aria-pressed', on); if (on) { nuevoDestino(); toast(tt('autoOn'), 5000); } else toast(tt('autoOff'), 2500); }
function nuevoDestino() { const L0 = LOBO, R = Math.random(); let p = null;
  const ag = L0.sed > .6 ? aguaCerca(L0.pos) : null; if (ag) p = { x: ag.sx, z: ag.sz };
  else if (JUNTA.activa && !JUNTA.amanecio && JUNTA.sitio && R < .7) p = JUNTA.sitio;
  else if (R < .45) { const pend = F.stones.filter((s) => !S.found.has(s.f.id)).sort((a, b) => Math.hypot(a.x - L0.pos.x, a.z - L0.pos.z) - Math.hypot(b.x - L0.pos.x, b.z - L0.pos.z)); if (pend.length) p = pend[Math.floor(Math.random() * Math.min(3, pend.length))]; }
  if (!p) for (let k = 0; k < 30 && !p; k++) { const a = Math.random() * 6.2832, r = rand(60, 180), x = clamp(L0.pos.x + Math.sin(a) * r, -460, 460), z = clamp(L0.pos.z + Math.cos(a) * r, -460, 460), h = hGrid(W, x, z); if (h > .5 && h < 70) p = { x, z }; }
  p = p || { x: INICIO.x, z: INICIO.z }; AUTO.tx = p.x; AUTO.tz = p.z; AUTO.t = 0; AUTO.run = Math.random() < .3; }
function guiaErrante() { const L0 = LOBO, dx = AUTO.tx - L0.pos.x, dz = AUTO.tz - L0.pos.z, d = Math.hypot(dx, dz); AUTO.t += 1 / 60;
  if (AUTO.pausa > 0) { AUTO.pausa -= 1 / 60; return { x: 0, z: 0, run: false, m: 0 }; }
  if (d < (L0.sed > .6 ? 1.6 : 5) || AUTO.t > 70) { AUTO.pausa = L0.sed > .6 ? 9 : rand(3, 9); if (ENV.night > .5 && Math.random() < .5) HOWL = true; nuevoDestino(); return { x: 0, z: 0, run: false, m: 0 }; }
  let ang = Math.atan2(dx, dz); const st = 5; for (const da of [0, .5, -.5, 1, -1, 1.6, -1.6]) { const a = ang + da, x = L0.pos.x + Math.sin(a) * st, z = L0.pos.z + Math.cos(a) * st; if (hGrid(W, x, z) - hGrid(W, L0.pos.x, L0.pos.z) < st * 1.2) { ang = a; break; } }
  ang += Math.sin(S.T * .4) * .15; const rel = ang - CAM.yaw; return { x: -Math.sin(rel), z: Math.cos(rel), run: AUTO.run, m: 1 }; }
const AGUAC = { t: -9, p: null };
function aguaCerca(P) { if (S.T - AGUAC.t < 2 && AGUAC.p && Math.hypot(AGUAC.de.x - P.x, AGUAC.de.z - P.z) < 10) return AGUAC.p; AGUAC.t = S.T; AGUAC.de = { x: P.x, z: P.z }; AGUAC.p = null;
  for (let r = 6; r < 300 && !AGUAC.p; r += 7) for (let k = 0, n = Math.max(12, Math.round(r / 3)); k < n; k++) { const a = k / n * 6.2832, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (Math.abs(x) > 480 || Math.abs(z) > 480) continue;
    if (hGrid(W, x, z) < -.45) { let sx = x, sz = z; for (let b = 0; b < 30; b++) { sx -= Math.sin(a) * 1; sz -= Math.cos(a) * 1; if (hGrid(W, sx, sz) > -.1) break; } AGUAC.p = { x, z, sx: sx - Math.sin(a) * .6, sz: sz - Math.cos(a) * .6, d: r }; break; } }
  return AGUAC.p; }
let idleT = 0; function tocar() { idleT = 0; document.body.classList.remove('idle'); }

/* ====== el lobo: andar, nadar, saltar, aullar ====== */
const BORDE = 486; const avisado = {};
function avisar(k, ms) { if (avisado[k] && S.T - avisado[k] < 40) return; avisado[k] = S.T; toast(tt(k), ms); }
function moverLobo(dt) {
  if (LOBO.fijo) { const A = LOBO.A, F0 = LOBO.fijo; A.root.position.set(LOBO.pos.x, LOBO.y + (F0.y || 0), LOBO.pos.z); A.root.rotation.y = LOBO.yaw; A.root.visible = !CAM.fp; animar(A, dt, F0.v, F0.st || {}); return; }   // (solo para retratos de prueba)
  const L0 = LOBO, inp = S.card ? { x: 0, z: 0, m: 0, run: false } : entrada();
  const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw), dx = fx * inp.z - fz * inp.x, dz = fz * inp.z + fx * inp.x, dm = Math.min(1, Math.hypot(dx, dz));
  if (!TOCA.on && (K.q || K.e)) { CAM.yaw += (K.q ? 1 : -1) * dt * 1.9; CAM.dragT = S.T; }
  const g0 = hGrid(W, L0.pos.x, L0.pos.z); L0.swim = g0 < -.55;
  L0.prof = L0.swim && !TOCA.on ? clamp((L0.prof || 0) + ((K.z ? 1 : 0) - (K.x ? 1 : 0)) * dt * 1.6 + (!K.z && !K.x ? -dt * .25 : 0), 0, Math.max(0, -g0 - 1.1)) : 0;
  const vmax = (inp.run ? 12.5 : 4.6) * (L0.swim ? .42 : 1) * (L0.howl > .3 ? 0 : 1) * (inp.m || 1) * (L0.humano ? (inp.run ? .38 : .36) : 1) * (L0.sed > .9 ? .86 : 1);
  L0.v = damp(L0.v, dm * vmax, dm > .05 ? 3.6 : 6, dt);
  if (dm > .05 && L0.howl < .3) L0.yaw = dampAng(L0.yaw, Math.atan2(dx, dz), L0.v > 8 ? 5 : 8, dt);
  const sx = Math.sin(L0.yaw) * L0.v * dt, sz = Math.cos(L0.yaw) * L0.v * dt;
  if (sx || sz) { const st = Math.hypot(sx, sz); let nx = L0.pos.x + sx, nz = L0.pos.z + sz, g1 = hGrid(W, nx, nz), sube = (g1 - g0) / Math.max(1e-4, st);
    if (!L0.swim && !L0.air && sube > .5) { const f = clamp(1 - (sube - .5) / 2.4, .35, 1); nx = L0.pos.x + sx * f; nz = L0.pos.z + sz * f; L0.v = damp(L0.v, L0.v * f, 4, dt); }   // cuesta arriba se va más lento, pero se sube
    if (L0.swim || L0.air || sube < 2.8 || g1 < g0) { L0.pos.x = nx; L0.pos.z = nz; }
    else { let ok = false; for (const da of [.6, -.6, 1.1, -1.1]) { const yy = L0.yaw + da, tx = L0.pos.x + Math.sin(yy) * st, tz = L0.pos.z + Math.cos(yy) * st; if ((hGrid(W, tx, tz) - g0) / st < 1.8) { L0.pos.x = tx; L0.pos.z = tz; ok = true; break; } }   // bordea la roca
      L0.v *= ok ? .92 : .6; if (g0 > 60 && L0.pos.x > 200) avisar('east'); } }
  colPush(L0.pos, .42);
  if (L0.pos.x < -BORDE) { L0.pos.x = -BORDE; avisar('west'); } if (L0.pos.x > BORDE) { L0.pos.x = BORDE; avisar('east'); }
  if (L0.pos.z < -BORDE) { L0.pos.z = -BORDE; avisar('north'); } if (L0.pos.z > BORDE) { L0.pos.z = BORDE; avisar('south'); }
  const gs = suelo(L0.pos.x, L0.pos.z), base = L0.swim ? -.5 - L0.prof + Math.sin(S.T * 2.4) * .04 * (L0.prof > .2 ? 0 : 1) : gs;
  if (L0.humano) JUMP = false;
  if (JUMP && !S.card) { if (L0.swim) { if (L0.diveT <= 0) { L0.diveT = 1.3; chapoteo(L0.pos, 1); gotas(L0.pos, 34, 4.5); avisar('dive', 4000); } }
    else if (!L0.air) { L0.vy = L0.v > 8 ? 8.6 : 7.0; L0.air = true; L0.v = Math.max(L0.v * 1.08, 3.5); L0.vAire = L0.v; sonidoSalto(); } } JUMP = false;
  let buceo = 0; if (L0.diveT > 0) { L0.diveT -= dt; buceo = Math.sin(Math.PI * clamp(1 - L0.diveT / 1.3, 0, 1)) * 1.25; if (L0.diveT <= 0) { chapoteo(L0.pos, .6); gotas(L0.pos, 24, 3.5); } }
  if (L0.air) { L0.vy -= 14.5 * dt; L0.y += L0.vy * dt; L0.v = Math.max(L0.v, (L0.vAire || 0) * .96); if (L0.y <= base) { L0.y = base; L0.air = false; L0.vy = 0; if (L0.v > 9) huella(L0.pos.x, L0.pos.z, L0.yaw, 1); } } else L0.y = damp(L0.y, base - buceo, 18, dt);
  // al salir del agua, se sacude
  if (L0.swim) L0.mojado = 1; if (L0.wasSwim && !L0.swim) L0.salida = .55; L0.wasSwim = L0.swim;
  if (L0.salida > 0) { L0.salida -= dt; if (L0.salida <= 0 && !L0.swim) { L0.shakeT = 1.15; L0.mojado = 0; gotas(L0.pos, 46, 3.2, 1.1); sonidoSacude(); avisar('sacude', 4200); } }
  if (L0.shakeT > 0) L0.shakeT -= dt; L0.shake = damp(L0.shake, L0.shakeT > 0 && L0.v < 3 ? 1 : 0, 14, dt);
  // beber en la orilla
  const ox = L0.pos.x + Math.sin(L0.yaw) * 1.25, oz = L0.pos.z + Math.cos(L0.yaw) * 1.25, orilla = !L0.swim && hGrid(W, ox, oz) < -.25 && hGrid(W, L0.pos.x, L0.pos.z) < 2.2;
  L0.drink = damp(L0.drink, orilla && L0.quieto > 1.2 && L0.howl < .1 ? 1 : 0, 3, dt);
  if (L0.drink > .8) { L0.lapT -= dt; if (L0.lapT < 0) { L0.lapT = .42; lamer(); } if (!avisado.bebe) avisar('bebe', 3800); }
  // la sed: sube con el tiempo y con la carrera; baja al beber. El cuerpo avisa
  const s0 = L0.sed; L0.sed = clamp(s0 + dt * (1 / 400 + (L0.v > 8 ? 1 / 140 : 0) + (L0.humano ? -1 / 400 : 0)) - (L0.drink > .8 ? dt / 4.5 : 0), 0, 1);
  if (s0 < .62 && L0.sed >= .62) toast(tt('sed'), 6500); if (s0 < .9 && L0.sed >= .9) toast(tt('sedMucha'), 6000); if (s0 > .08 && L0.sed <= .08 && L0.drink > .5) toast(tt('sedBien'), 4200);
  const sedEl = $('sed'); if (sedEl) { sedEl.style.setProperty('--s', L0.sed.toFixed(3)); sedEl.classList.toggle('show', L0.sed > .45 || L0.drink > .5); sedEl.classList.toggle('alta', L0.sed > .85); }
  // olfatear: la nariz encuentra el rastro de la piedra más cercana que aún no lees
  if (SNIFF && !S.card) olfatear(); SNIFF = false; if (L0.sniffT > 0) L0.sniffT -= dt; L0.sniff = damp(L0.sniff, L0.sniffT > 0 ? 1 : 0, 6, dt);
  if (L0.swim && !avisado.swim) avisar('swim');
  // aullar
  if (HOWL && L0.howl < .05 && !S.card && !L0.humano) aullarLobo(); HOWL = false;
  if (L0.howlT > 0) { L0.howlT -= dt; L0.howl = damp(L0.howl, 1, 5, dt); } else L0.howl = damp(L0.howl, 0, 4, dt);
  // huellas y rastro (la jauría camina en fila por donde pasaste)
  if (!L0.swim && !L0.air && L0.v > .5) { L0.stepD += L0.v * dt; if (L0.stepD > .82) { L0.stepD = 0; if (!L0.humano) huella(L0.pos.x, L0.pos.z, L0.yaw, L0.lado); L0.lado = -L0.lado; pisada(L0.v); } }
  L0.trailD += L0.v * dt; if (L0.trailD > 1.1 || !L0.trail.length) { L0.trailD = 0; L0.trail.unshift({ x: L0.pos.x, z: L0.pos.z }); if (L0.trail.length > 70) L0.trail.pop(); }
  L0.quieto = L0.v < .3 ? L0.quieto + dt : 0;
  // el cuerpo
  const A = L0.A; A.root.position.set(L0.pos.x, L0.y, L0.pos.z); A.root.rotation.y = L0.yaw;
  if (!L0.swim) { const ca = Math.sin(L0.yaw) * .65, sa = Math.cos(L0.yaw) * .65, hf = suelo(L0.pos.x + ca, L0.pos.z + sa), hb = suelo(L0.pos.x - ca, L0.pos.z - sa); A.pitch.rotation.x = damp(A.pitch.rotation.x, -Math.atan2(hf - hb, 1.3) * .85, 8, dt); }
  else A.pitch.rotation.x = damp(A.pitch.rotation.x, -.15, 4, dt);
  A.sombra.visible = !L0.swim; A.sombra.position.y = (gs - L0.y) / A.s + .03; A.sombra.material.opacity = L0.air ? .2 : .34;
  const quieto = L0.drink < .3 && L0.sniff < .3 ? L0.quieto : 0;
  if (L0.swim && L0.v > .5 && Math.random() < dt * 6) gotas({ x: L0.pos.x + Math.sin(L0.yaw) * .5, z: L0.pos.z + Math.cos(L0.yaw) * .5 }, 2, 1.2, -.3);
  animar(A, dt, L0.v, { vy: L0.vy, howl: L0.howl, swim: L0.swim ? 1 : 0, air: L0.air ? 1 : 0, pant: L0.v > 9 || L0.sed > .75 ? 1 : 0, shake: L0.shake, graze: Math.max(L0.drink, L0.sniff * .75),
    sit: quieto > 9 ? sst(9, 11, quieto) * (1 - sst(24, 27, quieto)) : 0, lie: sst(24, 28, quieto), look: L0.sniff > .5 ? Math.sin(S.T * 5) * .35 : 0 });
  if (L0.mojado && !L0.swim && Math.random() < dt * 8) gotas(L0.pos, 1, .4);
}
/* gotas de agua (al sacudirse, al zambullirse) */
const GOTAS = { n: 140, i: 0, p: null, v: null, t: null, pts: null };
function crearGotas() { const n = GOTAS.n; GOTAS.p = new Float32Array(n * 3); GOTAS.v = new Float32Array(n * 3); GOTAS.t = new Float32Array(n).fill(9);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(GOTAS.p, 3).setUsage(THREE.DynamicDrawUsage));
  GOTAS.pts = new THREE.Points(g, new THREE.PointsMaterial({ map: HALO, size: .16, color: 0xd8eef4, transparent: true, opacity: .85, depthWrite: false, sizeAttenuation: true }));
  GOTAS.pts.frustumCulled = false; GOTAS.pts.renderOrder = 7; scene.add(GOTAS.pts); }
function gotas(pos, n, vel, alto = .6) { if (!GOTAS.p) return; for (let k = 0; k < n; k++) { const i = GOTAS.i, a = Math.random() * 6.2832, r = Math.random();
  GOTAS.p.set([pos.x + Math.cos(a) * .3, LOBO.y + alto + Math.random() * .4, pos.z + Math.sin(a) * .3], i * 3); GOTAS.v.set([Math.cos(a) * vel * (.4 + r), 1.5 + Math.random() * vel * .8, Math.sin(a) * vel * (.4 + r)], i * 3); GOTAS.t[i] = 0; GOTAS.i = (i + 1) % GOTAS.n; } }
function moverGotas(dt) { if (!GOTAS.p) return; const P = GOTAS.p, V = GOTAS.v; let vivas = 0;
  for (let i = 0; i < GOTAS.n; i++) { if (GOTAS.t[i] > 1.4) { P[i * 3 + 1] = -999; continue; } vivas++; GOTAS.t[i] += dt; V[i * 3 + 1] -= 11 * dt; P[i * 3] += V[i * 3] * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt; P[i * 3 + 2] += V[i * 3 + 2] * dt; }
  GOTAS.pts.visible = vivas > 0; if (vivas) GOTAS.pts.geometry.attributes.position.needsUpdate = true; }
/* los rastros: hebras de olor sutiles que flotan sobre el suelo hacia lo que hay cerca:
   la junta (ámbar, la más viva), una piedra, los animales, la cabaña */
const RASTRO = { hebras: [], t: 0 };
function crearRastro() { for (let h = 0; h < 8; h++) { const n = 130, A = new Float32Array(n), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) A[i] = i / n;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.BufferAttribute(A, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uData: { value: DATA }, uDW: { value: W.W }, uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uK: { value: 0 }, uMap: { value: HALO }, uC: { value: C('#ffd27a') } },
    vertexShader: `attribute float aT;uniform float uTime,uK;uniform vec2 uA,uB;varying float vA;${DATAF}void main(){float f=fract(aT+uTime*.09);vec2 d=uB-uA;vec2 nn=normalize(vec2(-d.y,d.x)+1e-5);
     vec2 wp=mix(uA,uB,f)+nn*sin(uTime*1.1+aT*41.)*(.3+f*1.2);float h=max(dataAt(wp).r,-.5);vec3 p=vec3(wp.x,h+.5+sin(uTime*1.7+aT*30.)*.25+f*.5,wp.y);
     vA=uK*sin(f*3.1416)*(.45+.55*sin(uTime*2.3+aT*60.));vec4 mv=viewMatrix*vec4(p,1.);gl_PointSize=clamp((6.+8.*fract(aT*7.))*(95./-mv.z)*(1.+f),2.5,30.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform sampler2D uMap;uniform vec3 uC;varying float vA;void main(){float a=texture2D(uMap,gl_PointCoord).a*vA;gl_FragColor=vec4(uC*a,a);}` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; pts.visible = false; scene.add(pts); RASTRO.hebras.push({ pts, k: 0, on: false, kmax: 1 }); } }
function olfatear() { const L0 = LOBO; if (L0.sniffT > 0 || L0.swim) return; L0.sniffT = 2.2; olfateo();
  // cada olor tiene su color: ámbar la fogata de blues, turquesa las piedras, y un color por cada animal
  const P = L0.pos, metas = [], dist = (o) => Math.hypot(o.x - P.x, o.z - P.z);
  const ag = aguaCerca(P); if (ag && (L0.sed > .4 || ag.d < 140)) metas.push({ x: ag.x, z: ag.z, c: '#5fc8ff', k: L0.sed > .6 ? 1.5 : .8, msg: L0.sed > .4 ? tt('olfatoAgua', Math.round(ag.d)) : null });
  if (JUNTA.activa && !JUNTA.amanecio && JUNTA.sitio) metas.push({ x: JUNTA.sitio.x, z: JUNTA.sitio.z, c: '#ffa040', k: 1.5, msg: tt('juntaRastro') });
  const pend = F.stones.filter((s) => !S.found.has(s.f.id)).sort((a, b) => dist(a) - dist(b)); if (pend[0]) metas.push({ x: pend[0].x, z: pend[0].z, c: '#7fe8c8', k: 1, msg: tt('olfato', L(ZONAS[pend[0].f.z]), Math.round(dist(pend[0]))) });
  const COL = { huemul: '#ffb07a', guanaco: '#fff0a0', pudu: '#ff8fc8' };
  for (const t of ['huemul', 'guanaco', 'pudu']) { const a = FAUNA.animales.filter((q) => q.tipo === t && dist(q.pos) > 10).sort((x, y) => dist(x.pos) - dist(y.pos))[0]; if (a && dist(a.pos) < 420) metas.push({ x: a.pos.x, z: a.pos.z, c: COL[t], k: .85, msg: null }); }
  const jw = JA.m.find((w) => w.st !== 'lejos'); if (jw && dist(jw.pos) > 12) metas.push({ x: jw.pos.x, z: jw.pos.z, c: '#b8d0ff', k: .8, msg: null });
  metas.push({ x: lugar.cabana.x, z: lugar.cabana.z + 6, c: '#ffd8a0', k: .55, msg: pend.length ? null : tt('olfatoCab') });
  RASTRO.hebras.forEach((h, i) => { const m = metas[i]; h.on = !!m; if (!m) return; const d = Math.hypot(m.x - P.x, m.z - P.z), lim = Math.min(d, 120), ux = (m.x - P.x) / Math.max(d, 1e-3), uz = (m.z - P.z) / Math.max(d, 1e-3), u = h.pts.material.uniforms;
    u.uA.value.set(P.x + ux * 1.2, P.z + uz * 1.2); u.uB.value.set(P.x + ux * lim, P.z + uz * lim); u.uC.value.set(m.c); h.kmax = m.k; h.pts.visible = true; });
  RASTRO.t = 14; const msgs = metas.map((m) => m.msg).filter(Boolean); msgs.slice(0, 2).forEach((m, i) => setTimeout(() => toast(m, 4500), 900 + i * 200)); if (metas.length > 2) setTimeout(() => toast(tt('olfatoColores'), 5500), 1600); }
function moverRastro(dt) { RASTRO.t -= dt; for (const h of RASTRO.hebras) { h.k = damp(h.k, RASTRO.t > 0 && h.on ? h.kmax : 0, RASTRO.t > 0 ? 1.4 : 2.4, dt); h.pts.material.uniforms.uK.value = h.k * (.85 + ENV.night * .4); h.pts.visible = h.k > .01; } }
function moverCamara(dt) {
  const L0 = LOBO; if (CAM.fp) { camaraPrimera(dt); return; } if (L0.A && !L0.A.root.visible && !L0.humano) L0.A.root.visible = true; if (L0.v > 1.2 && S.T - CAM.dragT > 1.6) CAM.yaw = dampAng(CAM.yaw, L0.yaw, 1.1 * clamp(L0.v / 6, .3, 1.4), dt); if (AUTO.on && S.T - CAM.dragT > 4) CAM.yaw += dt * .05;
  const T = CAM.T.set(L0.pos.x, Math.max(L0.y, -.5 - (L0.prof || 0)) + 1.15 + L0.howl * .3 + (LOBO.humano ? .55 : 0), L0.pos.z), cp = Math.cos(CAM.pitch), d = CAM.dist * (1 + L0.howl * .25);
  tv.set(T.x - Math.sin(CAM.yaw) * cp * d, T.y + Math.sin(CAM.pitch) * d, T.z - Math.cos(CAM.yaw) * cp * d);
  // brazo de cámara: si una ladera se interpone entre el lobo y la cámara, la cámara se acerca
  let fr = 1; for (let k = 1; k <= 9; k++) { const u = k / 9, px = T.x + (tv.x - T.x) * u, pz = T.z + (tv.z - T.z) * u, py = T.y + (tv.y - T.y) * u, gh = Math.max(hGrid(W, px, pz), -.2);
    if (gh + .45 > py || (py - gh < 9 && troncoEn(px, pz, .55))) { fr = Math.max(.22, (k - 1) / 9); break; } }
  CAM.fr = damp(CAM.fr ?? 1, fr, fr < (CAM.fr ?? 1) ? 14 : 2.5, dt); tv.sub(T).multiplyScalar(CAM.fr).add(T);
  const gmin = Math.max(hGrid(W, tv.x, tv.z), -.2) + .6; if (tv.y < gmin) tv.y = gmin;
  camera.position.lerp(tv, 1 - Math.exp(-dt * 7)); { const gc = Math.max(hGrid(W, camera.position.x, camera.position.z), -.2) + .45; if (camera.position.y < gc) camera.position.y = gc; } tv2.set(T.x + Math.sin(L0.yaw) * .5, T.y - .1 + L0.howl * .8, T.z + Math.cos(L0.yaw) * .5); camera.lookAt(tv2);
}

/* ====== la jauría: una familia que aparece de pronto, camina contigo un rato y se va ====== */
const JA = { m: [], next: 30, activa: false, t: 0, dur: 90, fase: '', vista: false, coroT: 0, vinculo: 0, ultimoLlamado: -99, dir: 0 };
try { JA.vinculo = +(localStorage.getItem('lobos_vinculo') || 0); } catch (_) {}
const FAMILIA = [
  { n: 'padre', col: 'padre', s: 1.06, voz: { f0: 318, forma: 'plano', dur: 4.2, vib: 4.6 } }, { n: 'madre', col: 'madre', s: .98, voz: { f0: 410, forma: 'sube', dur: 4, vib: 5.4 } },
  { n: 'joven', col: 'blanco', s: .92, voz: { f0: 468, forma: 'quiebre', dur: 3.2, vib: 6 } }, { n: 'joven2', col: 'rojizo', s: .94, voz: { f0: 436, forma: 'plano', dur: 3.4, vib: 5.6 } },
  { n: 'cria', col: 'cria1', s: .6, cria: true, voz: { f0: 640, forma: 'quiebre', dur: 1.8, vib: 7.5 } }, { n: 'cria2', col: 'cria2', s: .56, cria: true, voz: { f0: 705, forma: 'quiebre', dur: 1.5, vib: 8 } },
];
function crearJauria() { JA.m = FAMILIA.map((f) => { const A = cuadrupedo('lobo', PELAJES[f.col], { s: f.s }); A.root.visible = false; scene.add(A.root);
  return { ...f, A, pos: new THREE.Vector3(), yaw: 0, v: 0, st: 'lejos', y: 0, howl: 0, howlT: 0, sit: 0, lie: 0, wag: 0, look: 0, slot: 0, juego: Math.random() * 9, pausa: rand(0, 3) }; }); }
function puntoTierra(cx, cz, r0, r1, ang) { for (let k = 0; k < 24; k++) { const a = ang + (k % 2 ? 1 : -1) * Math.floor(k / 2) * .35, r = r0 + (k % 3) / 2 * (r1 - r0), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (Math.abs(x) < 480 && Math.abs(z) < 480 && hGrid(W, x, z) > .8) return { x, z, a }; } return null; }
function llegaJauria(desdeAng) {
  if (JA.activa) return; const quien = JA.m.filter((w) => !w.cria || Math.random() < .8); const n = clamp(Math.round(rand(3, 6.4)), 3, quien.length), grupo = [quien[0], quien[1], ...quien.slice(2).sort(() => Math.random() - .5)].slice(0, n);
  const ang = desdeAng ?? (LOBO.yaw + Math.PI + rand(-1.2, 1.2)); const p = puntoTierra(LOBO.pos.x, LOBO.pos.z, 62, 74, ang); if (!p) { JA.next = 20; return; }
  JA.activa = true; JA.t = 0; JA.dur = rand(75, 130); JA.fase = 'llega'; JA.dir = p.a;
  grupo.forEach((w, i) => { w.st = 'llega'; w.pos.set(p.x + rand(-4, 4), 0, p.z + rand(-4, 4)); w.y = suelo(w.pos.x, w.pos.z); w.yaw = Math.atan2(LOBO.pos.x - w.pos.x, LOBO.pos.z - w.pos.z); w.slot = i; w.A.root.visible = true; w.v = 0; w.pausa = i * .35; });
  if (!JA.vista) { JA.vista = true; setTimeout(() => toast(tt('jauria1'), 6500), 2600); }
}
function seVaJauria() { if (JA.fase === 'va') return; JA.fase = 'va'; const ang = LOBO.yaw + rand(-1.4, 1.4);
  const act = JA.m.filter((w) => w.st !== 'lejos'); act.forEach((w, i) => { w.st = 'va'; w.vaAng = ang + rand(-.25, .25); w.pausa = i * .4; });
  // antes de irse, un coro de reunión
  coro(act, 0); JA.vinculo++; try { localStorage.setItem('lobos_vinculo', JA.vinculo); } catch (_) {}
  // y al rato, a lo lejos, aúllan por quien se queda
  setTimeout(() => { if (S.phase === 'forest') { const w = act[0]; if (w) aullido(w.voz, { gain: .3, lp: 1400, wet: .9, pan: Math.sin(ang - CAM.yaw) * -.7 }); toast(tt('jauriaVa'), 6000); } }, rand(14000, 19000)); }
function coro(lista, base) { lista.forEach((w, i) => { const d = (base || 0) + .4 + i * rand(.5, 1.1); setTimeout(() => { w.howlT = w.voz.dur * .9 + .4; aullido(w.voz, { gain: .55 * (w.cria ? .7 : 1), pan: panDe(w.pos), lp: 4200, wet: .6 }); }, d * 1000); });
  // Beau Geste: el coro suena a más lobos de los que hay
  if (lista.length >= 2) setTimeout(() => { aullido({ f0: rand(500, 560), forma: 'quiebre', dur: 2.6, vib: 6.6 }, { gain: .26, pan: rand(-.6, .6), lp: 3000, wet: .8 }); aullido({ f0: rand(345, 380), forma: 'sube', dur: 3, vib: 5 }, { gain: .22, pan: rand(-.6, .6), lp: 2600, wet: .8, delay: .7 }); }, ((base || 0) + 1.6) * 1000);
  if (lista.length >= 3 && !JA.beau) { JA.beau = true; setTimeout(() => toast(tt('coro'), 6000), 5200); } }
const panDe = (p) => { const a = Math.atan2(p.x - camera.position.x, p.z - camera.position.z) - CAM.yaw; return clamp(-Math.sin(a), -1, 1) * .85; };
function moverJauria(dt) {
  if (!JA.activa) { JA.next -= dt * (S.card ? 0 : 1); if (JA.next <= 0 && !LOBO.swim) { llegaJauria(); JA.next = rand(110, 190); } return; }
  JA.t += dt; if (JA.fase !== 'va' && JA.t > JA.dur) seVaJauria();
  const act = JA.m.filter((w) => w.st !== 'lejos'); let quedan = 0; const tr = LOBO.trail, quieto = LOBO.quieto > 3.5;
  act.forEach((w, i) => { w.pausa -= dt; let tx = w.pos.x, tz = w.pos.z, vmax = 0, mirar = null;
    const dl = Math.hypot(LOBO.pos.x - w.pos.x, LOBO.pos.z - w.pos.z);
    if (w.st === 'llega') { tx = LOBO.pos.x; tz = LOBO.pos.z; vmax = 10.5; if (dl < 6.5) { w.st = 'con'; w.wag = 1; w.saludo = 3.5; } }
    else if (w.st === 'con') {
      if (quieto) { const a = w.slot * 1.15 + 2.2 + Math.sin(S.T * .05 + w.slot) * .2, r = w.cria ? 2.6 + Math.sin(S.T * 1.3 + w.juego) * 1.6 : 3.4 + w.slot * .6;
        tx = LOBO.pos.x + Math.sin(LOBO.yaw + a) * r; tz = LOBO.pos.z + Math.cos(LOBO.yaw + a) * r; vmax = w.cria ? 4.5 + Math.sin(S.T * 2 + w.juego) * 2 : 2.4; }
      else { const k = Math.min(tr.length - 1, Math.round((3.4 + w.slot * 2.8) / 1.1)); const p = tr[Math.max(0, k)] || LOBO.pos; tx = p.x; tz = p.z; vmax = Math.max(LOBO.v * 1.05, 1) + Math.max(0, Math.hypot(tx - w.pos.x, tz - w.pos.z) - 1.5) * 1.4; vmax = Math.min(vmax, 13.5); }
      if (dl > 95) { w.st = 'llega'; } }
    else if (w.st === 'va') { if (w.pausa < 0) { tx = w.pos.x + Math.sin(w.vaAng) * 30; tz = w.pos.z + Math.cos(w.vaAng) * 30; vmax = 9.5; } if (dl > 105) { w.st = 'lejos'; w.A.root.visible = false; } }
    if (w.st !== 'lejos') quedan++;
    const ddx = tx - w.pos.x, ddz = tz - w.pos.z, dd = Math.hypot(ddx, ddz);
    let vobj = w.pausa > 0 && w.st !== 'con' ? 0 : dd > .6 ? Math.min(vmax, dd * 2.2) : 0; if (w.howlT > 0) vobj = 0;
    w.v = damp(w.v, vobj, 2.2, dt);
    if (dd > .6 && vobj > .2) w.yaw = dampAng(w.yaw, Math.atan2(ddx, ddz), 3.2, dt); else if (quieto && w.st === 'con') w.yaw = dampAng(w.yaw, Math.atan2(LOBO.pos.x - w.pos.x, LOBO.pos.z - w.pos.z) + (w.cria ? Math.sin(S.T + w.juego) : 0), 2, dt);
    w.pos.x += Math.sin(w.yaw) * w.v * dt; w.pos.z += Math.cos(w.yaw) * w.v * dt; colPush(w.pos, .4 * w.s);
    for (const o of act) if (o !== w) { const ox = w.pos.x - o.pos.x, oz = w.pos.z - o.pos.z, od = Math.hypot(ox, oz), rr = .9 * (w.s + o.s) * .6; if (od < rr && od > 1e-4) { w.pos.x += ox / od * (rr - od) * .5; w.pos.z += oz / od * (rr - od) * .5; } }
    { const ox = w.pos.x - LOBO.pos.x, oz = w.pos.z - LOBO.pos.z, od = Math.hypot(ox, oz); if (od < 1.1 && od > 1e-4) { w.pos.x += ox / od * (1.1 - od); w.pos.z += oz / od * (1.1 - od); } }
    const g = hGrid(W, w.pos.x, w.pos.z), nada = g < -.55; w.y = damp(w.y, nada ? -.5 : g, 10, dt);
    w.saludo = Math.max(0, (w.saludo || 0) - dt); w.wag = damp(w.wag, (w.saludo > 0 || (quieto && w.cria)) ? 1 : .15, 2, dt);
    if (w.howlT > 0) { w.howlT -= dt; w.howl = damp(w.howl, 1, 5, dt); } else w.howl = damp(w.howl, 0, 4, dt);
    const descansa = quieto && w.st === 'con' && !w.cria && w.v < .4; w.sit = damp(w.sit, descansa && (w.slot % 2 === 0) ? 1 : 0, 2, dt); w.lie = damp(w.lie, descansa && (w.slot % 2 === 1) && LOBO.quieto > 12 ? 1 : 0, 1.5, dt);
    if (w.cria && quieto && Math.random() < dt * .4 && !w.air) { w.vy = 3.4; w.air = true; }
    if (w.air) { w.vy -= 16 * dt; w.saltoY = (w.saltoY || 0) + w.vy * dt; if (w.saltoY <= 0) { w.saltoY = 0; w.air = false; } }
    const A = w.A; A.root.position.set(w.pos.x, w.y + (w.saltoY || 0), w.pos.z); A.root.rotation.y = w.yaw; A.sombra.visible = !nada;
    const ca = Math.sin(w.yaw) * .6, sa = Math.cos(w.yaw) * .6; A.pitch.rotation.x = nada ? -.15 : damp(A.pitch.rotation.x, -Math.atan2(suelo(w.pos.x + ca, w.pos.z + sa) - suelo(w.pos.x - ca, w.pos.z - sa), 1.2) * .85, 8, dt);
    animar(A, dt, w.v, { howl: w.howl, sit: w.sit, lie: w.lie, swim: nada ? 1 : 0, wag: w.wag, air: w.air ? 1 : 0, pant: w.v > 8 ? 1 : 0, look: quieto ? Math.sin(S.T * .3 + w.juego) * .5 : 0 }); });
  if (!quedan) { JA.activa = false; JA.fase = ''; }
}
/* el aullido del lobo sigma, y quién responde */
const VECINOS = { pulsos: [] };
function aullarLobo() {
  const L0 = LOBO; L0.howlT = VOZ_SIGMA.dur + .3; aullido(VOZ_SIGMA, { gain: .62, pan: 0, lp: 6000, wet: .55 });
  const noche = ENV.night > .5, lunaArriba = ENV.moonY > .06, desde = S.T - L0.lastHowl; L0.lastHowl = S.T;
  const fatiga = desde < 22 ? .25 : 1, base = (noche && lunaArriba ? .82 : .42) * fatiga;
  toast(noche && lunaArriba ? tt('howlNight') : tt('howlDay'), 4200);
  let alguien = false;
  // la jauría, si está contigo, se une al coro
  const act = JA.m.filter((w) => w.st === 'con' || w.st === 'llega');
  if (act.length) { coro(act, rand(.2, .8)); alguien = true; }
  else if (Math.random() < base * (.55 + .45 * Math.min(1, JA.vinculo / 3)) && !JA.activa) {
    // tu familia responde desde lejos y viene a acompañarte un rato
    const ang = rand(0, 6.28), w = JA.m[Math.floor(rand(0, 2))]; alguien = true;
    setTimeout(() => { aullido(w.voz, { gain: .32, lp: 1600, wet: .9, pan: clamp(-Math.sin(ang - CAM.yaw), -1, 1) * .8 }); setTimeout(() => llegaJauria(ang), 3800); }, rand(2400, 4600)); }
  // otras manadas dicen dónde están (espaciamiento): responden, pero no vienen
  F.fogatas.forEach((f, i) => { if (Math.random() < (noche ? .34 : .14) * fatiga) { alguien = true; const d = rand(3, 8.5);
    setTimeout(() => { const pan = panDe(f); const voz = { f0: 300 + (i * 47) % 260, forma: ['plano', 'sube', 'quiebre'][i % 3], dur: rand(2.6, 4.4), vib: 4.5 + (i % 4) * .6 };
      aullido(voz, { gain: .2, lp: 1100, wet: .95, pan }); if (Math.random() < .6) aullido({ ...voz, f0: voz.f0 * 1.19 }, { gain: .12, lp: 1000, wet: .95, pan, delay: .8 });
      VECINOS.pulsos.push({ f, t: 0 }); f.k = 1; if (!JA.vecinos) { JA.vecinos = true; toast(tt('vecinos'), 6500); } }, d * 1000); } });
  if (noche && S.T - (VECINOS.realT ?? -999) > 140 && Math.random() < .6) { VECINOS.realT = S.T; setTimeout(() => grabacionLejana(), rand(7000, 12000)); }
  if (!alguien) setTimeout(() => toast(tt('silencio'), 4500), 6500);
}
/* una grabación real, de dominio público (Yellowstone, NPS), muy lejos y muy bajo */
const GRAB = ['https://www.nps.gov/nps-audiovideo/legacy/mp3/imr/avElement/yell-YELLWolves20160111T20ms2.mp3', 'https://www.nps.gov/nps-audiovideo/legacy/mp3/imr/avElement/yell-YELLWolfvCar20160111T22ms2.mp3', 'https://www.nps.gov/nps-audiovideo/legacy/mp3/imr/avElement/yell-YELLWolvesDec252013.mp3'];
function grabacionLejana() { if (!S.sound || S.phase !== 'forest') return; try { const a = new Audio(GRAB[Math.floor(Math.random() * GRAB.length)]); a.volume = 0; a.play().then(() => {
  let t = 0; const iv = setInterval(() => { t += .1; a.volume = Math.max(0, Math.min(.22, t * .06, (14 - t) * .06)) * (S.sound ? 1 : 0); if (t > 14 || S.phase !== 'forest') { a.pause(); clearInterval(iv); } }, 100); }).catch(() => {}); } catch (_) {} }

/* ====== la fauna, en paz: huemules en los bordes, guanacos en la estepa, pudúes en lo hondo del bosque ====== */
const FAUNA = { animales: [], aves: null, condores: null, bandadas: [], cond: [] };
function crearFauna() {
  const R = rngT(2718), pool = [];
  for (let k = 0; k < 3000; k++) { const x = -460 + R() * 920, z = -460 + R() * 920, h = hGrid(W, x, z); if (h < 2 || h > 80 || pendiente(x, z) > .45) continue; pool.push({ x, z, h, dr: campo(W, W.dry, x, z), dn: campo(W, W.dens, x, z) }); }
  const usados = [];
  const pon = (tipo, n, filtro, cerca) => { let best = null, bd = 1e9; for (const p of pool) { if (!filtro(p) || usados.some((u) => Math.hypot(u.x - p.x, u.z - p.z) < 90)) continue; const d = cerca ? cerca(p) : R(); if (d < bd) { bd = d; best = p; } } if (!best) return; usados.push(best);
    for (let i = 0; i < n; i++) { const esp = tipo === 'pudu' ? 'huemul' : tipo, a = cuadrupedo(esp, PELAJES[tipo], { s: tipo === 'pudu' ? .5 : tipo === 'huemul' ? (i ? .92 : 1) : 1 + (i % 3) * .04, astas: tipo === 'huemul' && i === 0 });
      a.root.visible = false; scene.add(a.root); const px = best.x + rand(-7, 7), pz = best.z + rand(-7, 7);
      FAUNA.animales.push({ tipo, A: a, home: { x: best.x, z: best.z }, pos: new THREE.Vector3(px, 0, pz), yaw: rand(0, 6.28), v: 0, st: 'pasta', t: rand(2, 10), tx: px, tz: pz, alert: 0, graze: 1, y: 0 }); } };
  // los bordes entre territorios: puntos medios entre manadas vecinas
  const bordes = []; F.fogatas.forEach((a, i) => F.fogatas.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, a.z - b.z) < 330) bordes.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); }));
  for (let k = 0; k < 4; k++) { const b = bordes[k % Math.max(1, bordes.length)] || { x: 0, z: 0 }; pon('huemul', 3 + (k % 3), (p) => p.dn > .12 && p.dn < .75 && p.dr < .4 && p.h < 46, (p) => Math.hypot(p.x - b.x, p.z - b.z) + R() * 30); }
  for (let k = 0; k < 3; k++) pon('guanaco', 5 + (k % 3), (p) => p.dr > .5);
  for (let k = 0; k < 5; k++) pon('pudu', 1, (p) => p.dn > .78);
  crearAves();
}
function moverFauna(dt) {
  for (const a of FAUNA.animales) { const dl = Math.hypot(a.pos.x - LOBO.pos.x, a.pos.z - LOBO.pos.z); const vis = dl < QP.cull * .62; a.A.root.visible = vis; if (!vis) continue;
    a.t -= dt; let vobj = 0; const huye = dl < (a.tipo === 'pudu' ? 9 : 8);
    a.alert = damp(a.alert, dl < 18 ? 1 : 0, 2, dt);
    if (huye) { const ang = Math.atan2(a.pos.x - LOBO.pos.x, a.pos.z - LOBO.pos.z); a.tx = a.pos.x + Math.sin(ang) * 6; a.tz = a.pos.z + Math.cos(ang) * 6; a.st = 'camina'; vobj = a.tipo === 'guanaco' ? 2.6 : 2.2; a.t = rand(4, 8); }
    else if (a.st === 'pasta') { if (a.t < 0 && a.alert < .5) { const r = rand(3, 11), an = rand(0, 6.28); a.tx = clamp(a.home.x + Math.sin(an) * r, -470, 470); a.tz = clamp(a.home.z + Math.cos(an) * r, -470, 470); if (hGrid(W, a.tx, a.tz) > .8) a.st = 'camina'; a.t = rand(5, 12); } }
    else { vobj = a.tipo === 'pudu' ? .9 : 1.1; if (Math.hypot(a.tx - a.pos.x, a.tz - a.pos.z) < .8) { a.st = 'pasta'; a.t = rand(4, 14); } }
    if (a.st === 'camina') { const ddx = a.tx - a.pos.x, ddz = a.tz - a.pos.z; if (Math.hypot(ddx, ddz) > .3) a.yaw = dampAng(a.yaw, Math.atan2(ddx, ddz), 3, dt); } else vobj = 0;
    if (hGrid(W, a.pos.x + Math.sin(a.yaw) * 1.5, a.pos.z + Math.cos(a.yaw) * 1.5) < .5) { vobj = 0; a.st = 'pasta'; }
    a.v = damp(a.v, vobj, 3, dt); a.pos.x += Math.sin(a.yaw) * a.v * dt; a.pos.z += Math.cos(a.yaw) * a.v * dt; colPush(a.pos, .35 * a.A.s);
    a.graze = damp(a.graze, a.st === 'pasta' && a.alert < .5 ? 1 : 0, 2, dt);
    a.y = damp(a.y, hGrid(W, a.pos.x, a.pos.z), 12, dt); const A = a.A; A.root.position.set(a.pos.x, a.y, a.pos.z); A.root.rotation.y = a.yaw;
    const look = a.alert > .5 ? clamp(Math.atan2(LOBO.pos.x - a.pos.x, LOBO.pos.z - a.pos.z) - a.yaw, -1, 1) * .8 : 0;
    animar(A, dt, a.v, { graze: a.graze, alert: a.alert, look: ((look + Math.PI) % 6.2832) - Math.PI });
    if (a.tipo === 'huemul' && dl < 24 && !avisado.bordes) { avisado.bordes = S.T; toast(tt('bordes'), 7000); }
    if (a.tipo === 'guanaco' && dl < 30 && !avisado.guanacos) { avisado.guanacos = S.T; toast(tt('guanacos'), 4500); } }
}
/* aves: bandurrias y caiquenes en bandadas; cóndores que planean sobre la cordillera */
function geoAve(env, largo) { const g = new THREE.BufferGeometry(); const V = [0, 0, largo * .6, -.12, 0, -largo * .3, .12, 0, -largo * .3,   // cuerpo
    0, 0, .15, -env, 0, -.05, 0, 0, -.25, 0, 0, .15, 0, 0, -.25, env, 0, -.05,   // alas
    -env, 0, -.05, -env * 1.18, 0, -.2, -env * .7, 0, -.22, env, 0, -.05, env * .7, 0, -.22, env * 1.18, 0, -.2];
  const Wt = [0, 0, 0, 0, .9, 0, 0, 0, .9, .9, 1, .7, .9, .7, 1]; g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(Wt, 1)); return g; }
function matAve(col, frec, amp) { return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uC: { value: C(col) }, uF: { value: frec }, uA: { value: amp }, ...UF },
  vertexShader: `attribute float aW;uniform float uTime,uF,uA;varying float vW;${FOGV}void main(){vec3 p=position;float ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21;float f=sin(uTime*uF+ph);
   p.y+=aW*f*uA*abs(p.x)*1.2+aW*uA*.15;vW=aW;vec4 mv=viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.);vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `uniform vec3 uC,uAmb,uLCol;varying float vW;${FOGF}void main(){vec3 c=uC*(uAmb*1.4+uLCol*.35)*(1.-vW*.25);gl_FragColor=vec4(niebla(c),1.);${TONE}}` }); }
function crearAves() { const R = rngT(1414), nB = 4, nC = 2, por = 8;
  FAUNA.aves = new THREE.InstancedMesh(geoAve(.55, .9), matAve('#5a5246', 9, .9), (nB + nC) * por + 2); FAUNA.aves.frustumCulled = false; scene.add(FAUNA.aves);
  for (let i = 0; i < nB + nC; i++) { let p = null; for (let k = 0; k < 40 && !p; k++) { const x = -420 + R() * 840, z = -420 + R() * 840, h = hGrid(W, x, z); if (h > -1 && h < 50) p = { x, z }; } p = p || { x: 0, z: 0 };
    FAUNA.bandadas.push({ home: p, r1: 50 + R() * 70, r2: 40 + R() * 60, w: .05 + R() * .05, ph: R() * 6, alt: 16 + R() * 18, v: i >= nB, of: Array.from({ length: por }, (_, k) => i >= nB ? [(k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.6, 0, -Math.ceil(k / 2) * 1.9] : [R() * 6 - 3, R() * 2.5 - 1.2, R() * 6 - 3]), pa: R() * 9 }); }
  FAUNA.condores = new THREE.InstancedMesh(geoAve(1.55, 1.4), matAve('#1c1c1e', 1.6, .25), 3); FAUNA.condores.frustumCulled = false; scene.add(FAUNA.condores);
  for (let i = 0; i < 3; i++) { let p = null; for (let k = 0; k < 80 && !p; k++) { const x = 150 + R() * 330, z = -420 + R() * 840, h = hGrid(W, x, z); if (h > 70) p = { x, z, h }; } p = p || { x: 300, z: 0, h: 90 }; FAUNA.cond.push({ ...p, r: 40 + R() * 50, w: .045 + R() * .03, ph: R() * 6 }); } }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _eu = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(1, 1, 1);
function moverAves(dt) { if (!FAUNA.aves) return; const dia = 1 - ENV.night; FAUNA.aves.visible = FAUNA.condores.visible = dia > .25; if (!FAUNA.aves.visible) return; let n = 0;
  FAUNA.bandadas.forEach((b) => { const t = S.T * b.w + b.ph, cx = b.home.x + Math.cos(t) * b.r1, cz = b.home.z + Math.sin(t * 1.3) * b.r2, dx = -Math.sin(t) * b.r1, dz = Math.cos(t * 1.3) * 1.3 * b.r2, yaw = Math.atan2(dx, dz);
    const cy = Math.max(hGrid(W, cx, cz), 0) + b.alt + Math.sin(t * 3) * 3;
    b.of.forEach((o, k) => { const c = Math.cos(yaw), s = Math.sin(yaw), ox = o[0] + (b.v ? 0 : Math.sin(S.T * .7 + k) * 1.2), oz = o[2] + (b.v ? 0 : Math.cos(S.T * .6 + k * 2) * 1.2);
      _eu.set(0, yaw, Math.sin(t * 2 + k) * .15); _q.setFromEuler(_eu); _m.compose(tv.set(cx + ox * c + oz * s, cy + o[1] + Math.sin(S.T + k) * .4, cz - ox * s + oz * c), _q, _s); FAUNA.aves.setMatrixAt(n++, _m); }); });
  FAUNA.aves.count = n; FAUNA.aves.instanceMatrix.needsUpdate = true;
  FAUNA.cond.forEach((c, i) => { const t = S.T * c.w + c.ph, x = c.x + Math.cos(t) * c.r, z = c.z + Math.sin(t) * c.r, y = c.h + 28 + Math.sin(t * .7) * 6;
    _eu.set(0, Math.atan2(-Math.sin(t), Math.cos(t)), -.32); _q.setFromEuler(_eu); _m.compose(tv.set(x, y, z), _q, tv2.set(1.6, 1.6, 1.6)); FAUNA.condores.setMatrixAt(i, _m);
    if (!avisado.condor && Math.hypot(x - LOBO.pos.x, z - LOBO.pos.z) < 150) { avisado.condor = S.T; toast(tt('condor'), 4500); } });
  FAUNA.condores.instanceMatrix.needsUpdate = true;
  if (Math.random() < dt * .25 && dia > .6) { const b = FAUNA.bandadas[Math.floor(Math.random() * FAUNA.bandadas.length)]; if (b && !b.v) { const t = S.T * b.w + b.ph, cx = b.home.x + Math.cos(t) * b.r1, cz = b.home.z + Math.sin(t * 1.3) * b.r2; if (Math.hypot(cx - LOBO.pos.x, cz - LOBO.pos.z) < 90) bandurria(panDe({ x: cx, z: cz })); } } }
