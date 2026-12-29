/* ============================================================================
   LOS FELINOS · pantera, jaguar y puma
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   Un solo cuerpo hecho por código (la piel se funde desde volúmenes de músculo; ver felino.bin)
   y tres pelajes. No hay animaciones grabadas: cada paso se calcula. Las garras buscan el suelo
   real, la columna se arquea en el galope y la zancada va enganchada al pulso del núcleo funk:
   el felino pisa en el Uno.

     const f = Felino.crear(THREE, await (await fetch('funk/felino.bin')).arrayBuffer());
     scene.add(f.grupo);  f.especie('pantera');
     f.cuadro(dt, { x, z, yaw, v, giro, suelo:(x,z)=>altura, y, aire, vy, sigilo, fase, cam })
   ========================================================================== */
(function (raiz) {
'use strict';
const lim = (x, a, b) => x < a ? a : x > b ? b : x, mez = (a, b, t) => a + (b - a) * t, sua = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const frac = x => x - Math.floor(x), TAU = Math.PI * 2;
const ESPECIES = {          // tamaño, grosor, cabeza, y los colores del pelo
  pantera: { esc: 1.0, gr: .000, cab: 1.12, n: 0, base: 0x17141c, claro: 0x231e2a, mancha: 0x050407, ojo: 0xb9e04a, voz: 'rugido' },
  jaguar:  { esc: .98, gr: .009, cab: 1.19, n: 1, base: 0xd8923c, claro: 0xf3e6cc, mancha: 0x1d120b, ojo: 0xe2b436, voz: 'rugido' },
  puma:    { esc: .97, gr: -.006, cab: 1.02, n: 2, base: 0xb58258, claro: 0xe9d9c2, mancha: 0x4a3324, ojo: 0xc9b45a, voz: 'ronroneo' }
};
const RUIDO = `
float fh(vec3 p){ p=fract(p*vec3(443.897,441.423,437.195)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
vec3 fh3(vec3 p){ return vec3(fh(p),fh(p+7.7),fh(p+13.3)); }
float fn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec2 celda(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 r=g+fh3(i+g)*.8+.1-f; float d=dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; } return sqrt(vec2(a,b)); }
`;
function crear(THREE, buf, op) {
  op = op || {}; const ligero = !!op.ligero;
  /* ── leer la piel ── */
  const dv = new DataView(buf), ml = dv.getUint32(0, true), M = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, ml))); let o = 4 + ml; const n = M.n;
  const q = new Int16Array(buf.slice(o, o + n * 6)), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 20000; o += n * 6 + (n * 3 % 2 ? 2 : 0);
  const na = new Int8Array(buf.slice(o, o + n * 4)); o += n * 4; const nor = new Float32Array(n * 3), ao = new Float32Array(n);
  for (let i = 0; i < n; i++) { nor[i * 3] = na[i * 4] / 127; nor[i * 3 + 1] = na[i * 4 + 1] / 127; nor[i * 3 + 2] = na[i * 4 + 2] / 127; ao[i] = na[i * 4 + 3] / 127; }
  const si = new Uint8Array(buf.slice(o, o + n * 4)); o += n * 4; const swb = new Uint8Array(buf.slice(o, o + n * 4)); o += n * 4; const sw = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) sw[i] = swb[i] / 255;
  const idx = new Uint16Array(buf.slice(o, o + M.t * 6));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aSombra', new THREE.BufferAttribute(ao, 1));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, .1), 3);

  const v3 = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), J = {}; for (const k in M.J) J[k] = v3(...M.J[k]);
  /* ── huesos: todos sueltos bajo la raíz; la pose les da lugar y giro ── */
  const HU = M.huesos.map(([nom, a, b]) => { const h = { nom, a: v3(...a), b: v3(...b), bone: new THREE.Bone(), A: v3(), B: v3(), side: v3(1, 0, 0) }; h.m0 = base(h.b.clone().sub(h.a), v3(1, 0, 0)).invert(); return h; }), H = {}; HU.forEach(h => H[h.nom] = h);
  function base(d, x) { const f = d.clone().normalize(), s = x.clone().addScaledVector(f, -x.dot(f)).normalize(), u = v3().crossVectors(f, s); return new THREE.Matrix4().makeBasis(s, u, f); }
  const inv = HU.map(h => new THREE.Matrix4().makeTranslation(-h.a.x, -h.a.y, -h.a.z)), esq = new THREE.Skeleton(HU.map(h => h.bone), inv);

  /* ── el pelo ── */
  const U = { uEsp: { value: 0 }, uBase: { value: new THREE.Color() }, uClaro: { value: new THREE.Color() }, uMancha: { value: new THREE.Color() }, uGr: { value: 0 }, uCab: { value: 1 }, uRim: { value: new THREE.Color(0x9fb8ff) }, uRimK: { value: .32 }, uLatido: { value: 0 }, uLatC: { value: new THREE.Color(0xff5ad0) }, uAire: { value: v3() }, uFluK: { value: .3 } }, FL = op.flujo || { uFlu: { value: 0 }, uE1: { value: new THREE.Color(0x17e8df) }, uE2: { value: new THREE.Color(0x1f7dff) }, uE4: { value: new THREE.Color(0x8a4dff) } };
  ['uFlu', 'uE1', 'uE2', 'uE4'].forEach(k => U[k] = FL[k]);
  const CAPAS = ligero ? 3 : 7, mallas = [], grupo = new THREE.Group(); grupo.name = 'felino';
  function pelaje(capa) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, metalness: 0, skinning: true }); const uC = { value: capa / CAPAS };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uCapa: uC });
      s.vertexShader = 'attribute float aSombra; varying float vAo; varying vec3 vR; uniform float uCapa,uGr,uCab; uniform vec3 uAire;\n' + s.vertexShader.replace('#include <begin_vertex>', `
        vec3 transformed = position; vR = position; vAo = aSombra;
        float cara = smoothstep(-.47,-.63,position.z)*smoothstep(.62,.72,position.y), pata = smoothstep(.30,.08,position.y)*step(position.z,.6);
        transformed = mix(transformed, vec3(0.,.79,-.585)+(transformed-vec3(0.,.79,-.585))*uCab, cara);
        transformed += normal*uGr*(1.-cara)*(1.-pata*.4);
        float largo = mix(.0165,.006,max(cara*.9,pata)) * mix(1.,1.35,smoothstep(.55,.45,position.y)*(1.-pata));
        transformed += (normal*(.75) + vec3(0.,-.18,.42)*uCapa + uAire*uCapa)*largo*uCapa;`);
      s.fragmentShader = `varying float vAo; varying vec3 vR; uniform float uCapa,uEsp,uRimK,uLatido,uFlu,uFluK; uniform vec3 uE1,uE2,uE4; uniform vec3 uBase,uClaro,uMancha,uRim,uLatC;\n${RUIDO}` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 ojo = vec3(abs(vR.x),vR.yz)-vec3(0.0414,0.8172,-0.7066); float cuenca = length(ojo*vec3(1.,1.18,1.));
        if (uCapa > 0. && cuenca < .0195) discard;
        float hebra = fh(floor(vR*vec3(520.,520.,300.)));
        if (uCapa > 0. && hebra < uCapa*uCapa*.86+.10) discard;
        float barr = smoothstep(.535,.45,vR.y)*(1.-smoothstep(.050,.085,abs(vR.x)))*step(.36,vR.y)*(1.-smoothstep(.50,.58,vR.z));
        float cara = smoothstep(-.56,-.64,vR.z)*step(.68,vR.y), boca = cara*smoothstep(.792,.772,vR.y)*smoothstep(-.70,-.74,vR.z);
        vec3 pe = mix(uBase, uClaro, clamp(max(barr, boca)+ (uEsp>.5? .0 : 0.),0.,1.)*.92);
        pe *= .82 + .36*fn(vR*vec3(60.,60.,18.));
        float mota = 0., linea = 0.;
        if (uEsp < 1.5) {
          float tr = smoothstep(.34,.46,vR.y)*(1.-cara)*(1.-smoothstep(.55,.68,vR.z));       // rosetas en el tronco, motas en patas, cara y cola
          vec3 p = vR + .012*vec3(fn(vR*40.),fn(vR*40.+9.),fn(vR*40.+17.));
          vec2 c = celda(p*vec3(9.5,11.5,9.)); float bor = c.y-c.x, rot = fn(vR*46.);
          float ros = smoothstep(.10,.16,bor)*(1.-smoothstep(.30,.36,bor)) * smoothstep(.30,.42,rot+.12);
          vec2 c2 = celda(p*vec3(9.5,11.5,9.)*3.1+4.); ros = max(ros, (1.-smoothstep(.16,.24,c2.x))*step(.42,bor)*step(.52,rot));
          vec2 c3 = celda(p*vec3(26.,24.,24.)); float mo = 1.-smoothstep(.27,.36,c3.x);
          float an = smoothstep(.62,.74,vR.z)*smoothstep(.35,.6,sin(vR.z*62.+fn(vR*30.)*2.)); mota = mix(max(mo*(1.-smoothstep(.62,.7,vR.z)),an), ros, tr);
          if (cara > .5) mota *= smoothstep(.79,.82,vR.y)*.8;
          pe = mix(pe, pe*vec3(.90,.72,.5), tr*step(.36,bor)*.45*step(.5,uEsp));
          linea = mota;
        } else { vec3 p = vR*vec3(7.,9.,6.) + .35*vec3(fn(vR*11.),fn(vR*11.+5.),fn(vR*11.+9.)); vec2 c = celda(p); linea = (1.-smoothstep(.035,.085,c.y-c.x))*smoothstep(.16,.36,vR.y)*(1.-cara)*.8;      // el puma lleva las runas finas de los dibujos
          pe = mix(pe, uMancha, smoothstep(1.22,1.34,vR.z)*.9); pe = mix(pe, pe*.78, smoothstep(.70,.78,vR.y)*(1.-cara)*.5); }
        pe = mix(pe, uMancha, mota*(uEsp<.5?.75:.94));
        float oreja = smoothstep(.868,.885,vR.y)*step(vR.z,-.55); pe = mix(pe, uMancha, oreja*step(-.612,vR.z)*.85); pe = mix(pe, mix(uClaro,vec3(.75,.5,.45),.35)*(uEsp<.5?.8:1.), oreja*(1.-step(-.616,vR.z))*.7);
        float labio = cara*(1.-smoothstep(.0,.005,abs(vR.y-.752-.03*abs(vR.x))))*smoothstep(-.70,-.73,vR.z); float lagri = cara*smoothstep(.012,.004,abs(abs(vR.x)-.034+ (vR.y-.83)*.35))*smoothstep(-.70,-.73,vR.z)*smoothstep(.79,.81,vR.y)*(1.-smoothstep(.835,.845,vR.y));
        pe = mix(pe, uMancha*.6, max(labio, lagri*.7));
        pe = mix(vec3(.018,.013,.012), pe, smoothstep(.0165,.0215,cuenca)); pe = mix(pe, uClaro, (1.-smoothstep(.003,.010,abs(cuenca-.033)))*step(.5,uEsp)*.28*smoothstep(-.004,-.014,ojo.y));
        diffuseColor.rgb = pe * (.42+.58*vAo) * (uCapa > 0. ? mix(.74,1.14,uCapa) : mix(.5,.74,step(.5,uEsp)));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 vd = normalize(vViewPosition); float fr = pow(1.-clamp(dot(normalize(vNormal),vd),0.,1.),2.6);
          totalEmissiveRadiance += (uRim*uRimK + uLatC*uLatido*.9)*fr*(.35+.65*vAo)*(uEsp<.5?1.:.5);
          // las líneas llevan la energía viva: el mismo color que corre por los trazos del suelo
          float o1 = fn(vec3(vR.xy*3.,vR.z*3.2-uFlu*.9)), o2 = fn(vR*2.1+vec3(0.,uFlu*.3,uFlu*.5)); vec3 fl = mix(mix(uE2,uE1,smoothstep(.30,.68,o1)),uE4,smoothstep(.52,.78,o2)*.65);
          totalEmissiveRadiance += fl*linea*uFluK*(.35+.9*smoothstep(.25,.75,o1))*(.4+.6*vAo); }`);
    };
    m.customProgramCacheKey = () => 'felino' + (capa ? 'capa' : 'piel'); return m;
  }
  for (let c = 0; c <= CAPAS; c++) { const s = new THREE.SkinnedMesh(geo, pelaje(c)); s.frustumCulled = false; s.castShadow = c === 0; s.receiveShadow = true; s.bindMode = 'detached'; s.bind(esq, new THREE.Matrix4()); mallas.push(s); grupo.add(s); }
  HU.forEach(h => grupo.add(h.bone)); mallas.forEach(m => m.bindMode = 'attached');

  /* ── ojos, nariz, bigotes: viven en el hueso de la cabeza ── */
  const cab = H.cabeza, enCab = (x, y, z) => v3(x, y - .010, z + .015).sub(cab.a), cara = new THREE.Group(), ojoU = { uIris: { value: new THREE.Color() }, uBrillo: { value: .25 }, uPar: { value: 0 }, uPiel: { value: new THREE.Color() } };
  [-1, 1].forEach(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(.0172, 22, 16), new THREE.ShaderMaterial({ uniforms: ojoU, vertexShader: 'varying vec3 vP,vN,vV; void main(){ vP=normalize(position); vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform vec3 uIris,uPiel; uniform float uBrillo,uPar; varying vec3 vP,vN,vV;
      void main(){ vec2 q=vec2(vP.x,vP.y+.06); float r=length(q); float an=atan(q.y,q.x);
        vec3 c=mix(uIris*1.15,uIris*.42,smoothstep(.30,.66,r))*(.82+.18*sin(an*34.)); c+=uIris*uBrillo*smoothstep(.75,.35,r); c=mix(vec3(.006),c,smoothstep(.25,.31,r)); c=mix(c,vec3(.05,.04,.035),smoothstep(.60,.70,r));
        c*=.62+.38*smoothstep(.42,-.1,vP.y);                                         // la sombra del párpado
        c+=vec3(pow(max(dot(reflect(-vV,vN),normalize(vec3(.35,.8,.45))),0.),70.))*.9;
        float ar=1.-pow(abs(vP.x)/.90,2.2), arriba=(.36-uPar*.95)*ar, abajo=-(.50-uPar*.35)*ar; float fu=max(vP.y-arriba,abajo-vP.y); if(vP.z>0.) fu=1.;
        vec3 pa=mix(vec3(.02,.014,.012),uPiel*.62,smoothstep(.05,.24,fu)); gl_FragColor=vec4(mix(c,pa,smoothstep(-.03,.01,fu)),1.); }` }));
    m.position.set(0.0414 * s, 0.0272, -0.1216); m.rotation.set(-.04, -0.604 * s, .10 * s); m.scale.set(1, .92, 1); cara.add(m); });
  cab.bone.add(cara);
  { const g = new THREE.SphereGeometry(.0165, 14, 10); g.scale(1.05, .68, .7); const nz = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2a1a1c, roughness: .28 })); nz.position.copy(enCab(0, .7965, -.8085)); cara.add(nz); crear.nariz = nz;
    const p = []; [-1, 1].forEach(s => { for (let i = 0; i < 7; i++) { const y = .775 - (i % 4) * .006, z = -.785 + (i % 3) * .012; let a = enCab(.030 * s, y, z); for (let k = 1; k <= 5; k++) { const t = k / 5, b = enCab(s * (.030 + .15 * t), y + (.02 - i * .008) * t - .03 * t * t, z + .05 * t); p.push(a.x, a.y, a.z, b.x, b.y, b.z); a = b; } } });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cara.add(new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: 0xf4efe6, transparent: true, opacity: .5 }))); }

  let E = ESPECIES.pantera, nomE = 'pantera';
  function especie(k) { E = ESPECIES[k] || ESPECIES.pantera; nomE = k; U.uEsp.value = E.n; U.uBase.value.setHex(E.base); U.uClaro.value.setHex(E.claro); U.uMancha.value.setHex(E.mancha); U.uGr.value = E.gr; U.uCab.value = E.cab; cara.scale.setScalar(E.cab); ojoU.uIris.value.setHex(E.ojo); ojoU.uPiel.value.setHex(E.base); crear.nariz.material.color.setHex(E.n === 0 ? 0x140e12 : E.n === 1 ? 0x6b3b38 : 0x7a4a45); }
  especie('pantera');

  /* ── el andar ──────────────────────────────────────────────────────────────── */
  const PATAS = [{ n: 'i', del: 0, x: -1 }, { n: 'd', del: 0, x: 1 }, { n: 'i', del: 1, x: -1 }, { n: 'd', del: 1, x: 1 }];
  const DESF = { paso: [0, .5, .25, .75], trote: [0, .5, .5, 0], galope: [0, .11, .50, .62] };       // cuándo pisa cada pata dentro del ciclo
  const LEN = {}; const dist = (a, b) => J[a].distanceTo(J[b]); ['i', 'd'].forEach(k => { LEN['f' + k] = [dist('hom' + k, 'cod' + k), dist('cod' + k, 'mun' + k)]; LEN['h' + k] = [dist('cad' + k, 'rod' + k), dist('rod' + k, 'tar' + k)]; });
  const S = { f: 0, vv: 0, pit: 0, rol: 0, y: null, agacha: 0, cae: 0, caeV: 0, aire: 0, mira: 0, pest: 3, t: 0, giro: 0, suelos: [0, 0, 0, 0], pisa: [0, 0, 0, 0], ruge: 0, curva: 0, hp: 0, ht: 0 };
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), RB = new THREE.Matrix4(), centro = v3(0, .60, .05), lum = J.lumbar, tor = J.torax, T = {};
  let topePelo = CAPAS, fl = 0, ff = 0, alza = 0, curv = 0, recX = 0, recY = 0, recZ = 0;
  function rotX(p, c, a) { const y = p.y - c.y, z = p.z - c.z, k = Math.cos(a), s = Math.sin(a); p.y = c.y + y * k - z * s; p.z = c.z + y * s + z * k; return p; }
  function tronco(p) {                       // un punto del cuerpo en reposo → dónde está ahora
    const r = p.clone(); if (r.z > lum.z) rotX(r, lum, fl * sua(lum.z, .40, r.z)); else if (r.z < tor.z + .1) rotX(r, tor, ff * sua(tor.z + .1, -.40, r.z));
    r.x += curv * (r.z - .05) * Math.abs(r.z - .05); r.y -= centro.y; r.z -= centro.z; r.applyMatrix4(RB); r.x += recX; r.y += centro.y + alza + recY; r.z += centro.z + recZ; return r;
  }
  function ik(A, C, l1, l2, dob) {          // dos huesos en el plano del cuerpo; dob: hacia dónde dobla
    const dx = C.x - A.x, dy = C.y - A.y, dz = C.z - A.z; let d = Math.hypot(dy, dz) || 1e-5; const mx = (l1 + l2) * .992, mn = Math.abs(l1 - l2) * 1.08 + .02; let k = 1; if (d > mx) k = mx / d; else if (d < mn) k = mn / d;
    C.y = A.y + dy * k; C.z = A.z + dz * k; d *= k; const a = Math.acos(lim((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * dob, an = Math.atan2(C.z - A.z, C.y - A.y) + a;
    return v3(A.x + dx * .5, A.y + Math.cos(an) * l1, A.z + Math.sin(an) * l1);
  }
  function poner(h, A, B, X) { h.bone.position.copy(A); _m.copy(base(v3().subVectors(B, A), X)).multiply(h.m0); h.bone.quaternion.setFromRotationMatrix(_m); }

  function cuadro(dt, s) {
    dt = Math.min(dt, .05); S.t += dt; const esc = E.esc, fa = s.fase, bpm = fa ? fa.bpm : 100, seg = 60 / bpm;
    S.vv += (s.v - S.vv) * Math.min(1, dt * 7); const v = S.vv, quieto = 1 - sua(.12, .7, v), gal = sua(6.2, 8.6, v), tro = sua(2.0, 3.6, v) * (1 - gal), pas = Math.max(0, 1 - gal - tro);
    /* la zancada, enganchada al pulso */
    const nb = v > 2.6 ? 1 : 2, cic = nb * seg; let r = 1 / cic; if (fa) { const meta = nb === 1 ? fa.pulso : frac(fa.paso / 8); let e = frac(meta - S.f + .5) - .5; r *= 1 + lim(e * 3, -.45, .45); } S.f = frac(S.f + r * dt);
    S.aire += ((s.aire ? 1 : 0) - S.aire) * Math.min(1, dt * (s.aire ? 11 : 16)); const ai = S.aire;
    if (s.cae) S.caeV -= Math.min(3.2, s.cae * .32); S.caeV += (-S.cae * 190 - S.caeV * 19) * dt; S.cae += S.caeV * dt; S.cae = lim(S.cae, -.24, .06);
    S.agacha += ((s.sigilo ? 1 : 0) - S.agacha) * Math.min(1, dt * 5); S.giro += (lim(s.giro || 0, -4, 4) - S.giro) * Math.min(1, dt * 6);
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), sue = (lx, lz) => s.suelo(s.x + (lx * cy + lz * sy) * esc, s.z + (-lx * sy + lz * cy) * esc);

    /* el cuerpo sobre la ladera */
    const cp = Math.cos(S.pit), g0 = sue(0, -.42 * cp), g1 = sue(0, .42 * cp), gl = sue(-.22, 0), gr = sue(.22, 0), gm = Math.max((g0 + g1) / 2, (gl + gr) / 2 - .1);
    if (S.y === null) S.y = gm; const pt = ai > .5 ? lim((s.vy || 0) * .055, -.5, .5) : lim(Math.atan2((g0 - g1) / esc, .84 * Math.max(.45, cp)), -1.15, 1.15), rt = ai > .5 ? 0 : lim(Math.atan2((gr - gl) / esc, .44), -.6, .6) * .7;
    S.pit += (pt - S.pit) * Math.min(1, dt * (ai > .5 ? 4 : 10)); S.rol += (rt - S.rol) * Math.min(1, dt * 7);
    S.y += (gm - S.y) * Math.min(1, dt * (gm > S.y ? 22 : 14)); const y0 = s.aire ? s.y : S.y;
    const F = S.f, c = Math.cos, sn = Math.sin;
    const boteP = .010 * c(TAU * (F * 2 + .1)), boteT = .024 * c(TAU * F * 2 + .4), boteG = .075 * c(TAU * (F * 2 - .62)) + .015;
    const resp = quieto * .004 * sn(S.t * 2.1), nod = fa ? Math.pow(Math.max(0, 1 - fa.pulso * 2.2), 2) : 0, energia = fa ? fa.energia : 0;
    alza = (pas * boteP + tro * boteT + gal * boteG) * (1 - quieto) * (1 - ai) + resp + S.cae * (1 - ai * .6) - S.agacha * .17 - quieto * nod * .012 * energia;
    const flG = .40 * c(TAU * (F - .30)); fl = -(gal * flG * (1 - ai)) + ai * (s.vy > 0 ? -.20 : .24) - S.cae * 1.2 - .08 * S.agacha; ff = gal * flG * .40 * (1 - ai) + ai * (s.vy > 0 ? .14 : -.14) + S.agacha * .16;
    curv = lim(-S.giro * .10, -.32, .32) * (1 - ai * .5); const ladeo = lim(S.giro * v * .016, -.42, .42), cimP = gal * .10 * sn(TAU * (F - .06)) * (1 - ai);
    RB.makeRotationFromEuler(_e.set(S.pit + cimP, 0, S.rol + ladeo + pas * .03 * sn(TAU * F) * (1 - quieto), 'YXZ'));
    const X = v3(1, 0, 0).applyMatrix4(RB), dy = (S.y - y0);

    // en la ladera el cuerpo cuelga de su propia perpendicular: así los hombros quedan sobre las manos y ninguna pata se descoyunta
    recZ = .60 * sn(S.pit) * .58 * (1 - ai); recX = -.60 * sn(S.rol) * .8 * (1 - ai); recY = -.60 * (1 - cp * c(S.rol)) * .58 * (1 - ai);

    /* tronco, cuello y cabeza: el cuerpo se mueve, la mirada no */
    ['pelvis', 'lumbar', 'torax'].forEach(k => T[k] = tronco(J[k])); T.c0 = tronco(J.c0);
    S.mira += (lim(s.mira || 0, -1, 1) - S.mira) * Math.min(1, dt * 5); T.cuello = tronco(J.cuello);
    const baja = S.agacha * .10 + gal * .055 + ai * .02, cb = v3().subVectors(J.craneo, J.cuello), est = lim(S.pit * .45, -.5, .5);
    cb.y -= baja; cb.z -= baja * .7; cb.y += quieto * (nod * -.030 * (.4 + energia)) ; rotX(cb, v3(), est - .15 * S.agacha); cb.x += S.mira * -.10 + curv * .10; T.craneo = T.cuello.clone().add(cb.multiplyScalar(J.craneo.distanceTo(J.cuello) / cb.length()));
    const hc = v3().subVectors(J.hocico, J.craneo); rotX(hc, v3(), est * .8 + quieto * nod * .16 * (.3 + energia) + (S.ruge > 0 ? -.45 * Math.sin(Math.min(1, S.ruge * 1.4) * Math.PI) : 0) + S.agacha * .08); hc.applyAxisAngle(v3(0, 1, 0), S.mira * .65 + curv * .8); T.hocico = T.craneo.clone().add(hc); if (S.ruge > 0) S.ruge -= dt * .7;
    const Xc = v3(1, 0, 0).applyAxisAngle(v3(0, 1, 0), S.mira * .65 + curv * .8);
    poner(H.pelvis, T.c0, T.pelvis, X); poner(H.lumbar, T.pelvis, T.lumbar, X); poner(H.torax, T.lumbar, T.torax, X); poner(H.pecho, T.torax, T.cuello, X); poner(H.cuello, T.cuello, T.craneo, X.clone().lerp(Xc, .5)); poner(H.cabeza, T.craneo, T.hocico, Xc);

    /* la cola equilibra y lleva el contratiempo */
    { let A = T.c0.clone(); const azote = fa ? Math.pow(Math.max(0, 1 - Math.abs(frac(fa.paso / 8 - .5) * 8) * .9), 2) : 0; let el = 0;
      for (let i = 0; i < 6; i++) { const d = v3().subVectors(J['c' + (i + 1)], J['c' + i]), w = i / 5; el = S.pit * .6 + gal * (.42 + .22 * sn(TAU * F - w * 1.6)) + tro * .16 + ai * .5 * (s.vy > 0 ? .3 : 1) + S.agacha * .05; rotX(d, v3(), el * (.5 + w * .5));
        d.applyAxisAngle(v3(0, 1, 0), (sn(S.t * 1.3 - w * 2.2) * .34 * (1 - gal * .6) + sn(S.t * 3.1 - w * 3.4) * .12 * w + S.giro * .22 + azote * .5 * w * (sn(S.t * .7) > 0 ? 1 : -1)) * (.35 + w)); const B = A.clone().add(d); poner(H['cola' + i], A, B, v3(1, 0, 0)); A = B; } }

    /* las cuatro patas */
    PATAS.forEach((p, i) => {
      const pre = p.del ? 'f' : 'h', k = p.n, w = pas + tro + gal || 1, a = DESF.paso[i], b = a + (frac(DESF.trote[i] - a + .5) - .5), g = a + (frac(DESF.galope[i] - a + .5) - .5), des = (a * pas + b * tro + g * gal) / w;
      let duty = pas * .64 + tro * .46 + gal * .24; const paso = v * cic / esc, tope = p.del ? .74 : .80; duty = Math.min(duty, tope / Math.max(.1, paso)); const zan = paso * duty, u = frac(F - des);
      const rest = J[p.del ? 'man' + k : 'pie' + k]; let z0 = rest.z + (p.del ? -.02 : .0) + gal * (p.del ? -.05 : -.05), lz, lift = 0, dob = 0;
      if (u < duty) { const t = u / duty; lz = z0 - zan / 2 + zan * t; dob = sua(.55, 1, t) * (p.del ? .5 : .75); if (!S.pisa[i]) { S.pisa[i] = 1; if (cuadro.alPisar && quieto < .5 && ai < .3) cuadro.alPisar(i, v, p.del); } }
      else { S.pisa[i] = 0; const t = (u - duty) / (1 - duty), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; lz = z0 + zan / 2 - (zan + zan * .08 * sn(t * Math.PI)) * e; lift = Math.pow(sn(Math.PI * Math.pow(t, .82)), 1.15) * (pas * .07 + tro * .12 + gal * (p.del ? .13 : .16)); dob = sn(Math.PI * Math.min(1, t * 1.25)) * (p.del ? 1.55 : 1.1) * (pas * .6 + tro * .9 + gal); }
      lz = mez(lz, z0, quieto); lift *= 1 - quieto; dob *= 1 - quieto; const lx = rest.x * (1 - gal * .28 - pas * (1 - quieto) * .22) + curv * lz * Math.abs(lz);
      // en el aire: subiendo, las manos adelante y las patas atrás; bajando, las manos buscan el suelo
      const sube = lim((s.vy || 0) * .2, -1, 1), az = p.del ? mez(-.62, -.72, (sube + 1) / 2) : mez(.16, .86, (sube + 1) / 2), ay = p.del ? mez(.14, .40, (sube + 1) / 2) : mez(.20, .26, (sube + 1) / 2);
      const cs = Math.cos(S.pit), py = sue(lx, lz * cs); let gy = (py - S.y) / esc; S.suelos[i] += (gy - S.suelos[i]) * Math.min(1, dt * 26); gy = lim(S.suelos[i], -1.05, 1.05);
      const tz = mez(lz * cs, az, ai), ty = mez(rest.y + gy + lift + dy / esc, ay + S.pit * -az * .6, ai);
      const PB = v3(lx, ty, tz), alf = mez(dob, p.del ? .9 : .75, ai) - (ai > .5 ? 0 : S.pit) * -1 * (u < duty ? 1 : .5);
      if (p.del) {
        const ho = J['hom' + k].clone(), es = J['esc' + k].clone(), sl = lim((lz - z0) * .16, -.07, .07) * (1 - ai) - ai * .05; ho.z += sl; es.z -= sl * .4; es.y += (u < duty ? .016 : -.012) * (1 - quieto) + S.agacha * .045; const A = tronco(ho), Es = tronco(es);
        const of = v3().subVectors(J['mun' + k], J['man' + k]), od = v3().subVectors(J['ded' + k], J['man' + k]); rotX(of, v3(), -dob * .55 + S.pit * .8); rotX(od, v3(), -dob * .9 + S.pit * (1 - ai)); const C = PB.clone().add(of), C0 = C.clone(), co = ik(A, C, LEN['f' + k][0], LEN['f' + k][1], -1); const des2 = v3().subVectors(C, C0), D = PB.clone().add(des2).add(od);
        poner(H['esc' + k], Es, A, X); poner(H['hum' + k], A, co, X); poner(H['rad' + k], co, C, X); poner(H['mano' + k], C, D, X);
      } else {
        const A = tronco(J['cad' + k]), of = v3().subVectors(J['tar' + k], J['pie' + k]), od = v3().subVectors(J['dep' + k], J['pie' + k]); rotX(of, v3(), -dob * .62 + S.pit * .55 + ai * .5); rotX(od, v3(), -dob * .8 + S.pit * (1 - ai)); const C = PB.clone().add(of), C0 = C.clone(), ro = ik(A, C, LEN['h' + k][0], LEN['h' + k][1], 1), des2 = v3().subVectors(C, C0), PP = PB.clone().add(des2), D = PP.clone().add(od);
        poner(H['fem' + k], A, ro, X); poner(H['tib' + k], ro, C, X); poner(H['met' + k], C, PP, X); poner(H['pata' + k], PP, D, X);
      }
    });
    /* parpadeo, brillo, viento en el pelo */
    S.pest -= dt; if (S.pest < 0) S.pest = 2.5 + Math.random() * 4; ojoU.uPar.value = S.pest < .13 ? Math.sin(S.pest / .13 * Math.PI) * .45 : S.agacha * .12 + quieto * .03;
    U.uAire.value.set(-S.giro * .06, Math.sin(S.t * 5) * .05, lim(v * .03, 0, .5));
    grupo.position.set(s.x, y0, s.z); grupo.rotation.set(0, s.yaw, 0); grupo.scale.setScalar(esc);
    const maxC = topePelo, lejos = s.cam ? s.cam.distanceTo(grupo.position) : 5; mallas.forEach((m, i) => { m.visible = i === 0 || (i <= maxC && (lejos < (ligero ? 7 : 11) || (lejos < 20 && i < 3))); });
  }
  return { grupo, cuadro, especie, pelo: n => { topePelo = n; }, get nombre() { return nomE; }, get voz() { return E.voz; }, U, ojoU, S, alPisar: f => cuadro.alPisar = f, rugir: () => { S.ruge = 1; }, ESPECIES };
}
raiz.Felino = { crear, ESPECIES };
})(window);
