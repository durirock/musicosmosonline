/* ════════════════════════════════════════════════════════════════════
   SOL VERDE · el sol que crece con quienes nutren Chamalnquimyst
   Módulo compartido: lo usan la página Nutrir y el Sol de Voluntad (chamalnquimyst.html).
     const sol = crearSolVerde(THREE, { calidad: 'alta' | 'media', escala: 1 });
     scene.add(sol.grupo);  sol.ponerLuces(nutridores, resumen);  sol.animar(dt, camera);
   Plasma orgánico: granulación + células (como clorofila vista al microscopio) + hebras de plasma
   y arcos que nacen y vuelven a la superficie. Cada persona que nutre es una luz que lo orbita:
   crece con lo que nutre; si deja de nutrir, su luz queda quieta, detenida en el tiempo.
   ════════════════════════════════════════════════════════════════════ */

const NOISE = `
float h13(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
vec3 h33(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x), mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x), mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
float celda(vec3 p){ vec3 i=floor(p), f=fract(p); float d1=8.0, d2=8.0;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g=vec3(float(x),float(y),float(z)); vec3 r=g+h33(i+g)-f; float d=dot(r,r);
    if(d<d1){ d2=d1; d1=d; } else if(d<d2){ d2=d; } }
  return sqrt(d2)-sqrt(d1); }   // borde de célula: 0 en la membrana
`;

const VERT = `varying vec3 vObj; varying vec3 vWN; varying vec3 vWP;
  void main(){ vObj = position; vWN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position,1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;

function texturaRadial(THREE, c1, c2) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, c1); gr.addColorStop(0.35, c2); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function semilla(id) { let h = 2166136261; for (const c of String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
const tamanoLuz = (total) => 0.35 + Math.log10(1 + (total || 0) / 1000) * 0.55;
const tamanoSol = (total) => 1 + Math.log10(1 + (total || 0) / 20000) * 0.45;
const VIVO_MS = 40 * 864e5;

export function crearSolVerde(THREE, opts = {}) {
  const calidad = opts.calidad || 'alta', E = opts.escala || 1, R0 = 1.6 * E;
  const grupo = new THREE.Group(); grupo.name = 'SolVerde';
  // paleta: 'verde' (Sol Verde, por defecto) u 'oro' (Estrella de Mu del Banco Tagua Tagua)
  const PAL = opts.paleta === 'oro'
    ? { hondo: [0.12, 0.04, 0.0], vivo: [1.0, 0.58, 0.08], lima: [1.0, 0.92, 0.55], hebra: [1.0, 0.75, 0.3], luz: 0xffb347, halo: ['rgba(255,240,200,0.55)', 'rgba(255,170,60,0.22)', 'rgba(255,210,140,0.16)'] }
    : { hondo: [0.01, 0.10, 0.04], vivo: [0.18, 0.95, 0.42], lima: [0.86, 1.0, 0.52], hebra: [0.45, 1.0, 0.55], luz: 0x7dffb0, halo: ['rgba(200,255,215,0.55)', 'rgba(90,240,150,0.22)', 'rgba(170,255,200,0.16)'] };
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const U = { uTime: { value: 0 }, uInt: { value: 0.55 }, uVida: { value: 0 }, uHondo: { value: v3(PAL.hondo) }, uVivo: { value: v3(PAL.vivo) }, uLima: { value: v3(PAL.lima) }, uHebra: { value: v3(PAL.hebra) } };

  // ── núcleo: plasma verde con células vivas ──
  const nucleoMat = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: VERT,
    fragmentShader: NOISE + `
      uniform float uTime; uniform float uInt; uniform float uVida; uniform vec3 uHondo; uniform vec3 uVivo; uniform vec3 uLima; varying vec3 vObj; varying vec3 vWN; varying vec3 vWP;
      void main(){
        vec3 N = normalize(vWN), V = normalize(cameraPosition - vWP), p = normalize(vObj);
        vec3 w = vec3(fbm(p*2.6 + uTime*0.04), fbm(p*2.6 - uTime*0.035 + 5.2), fbm(p*2.6 + vec3(2.1, uTime*0.05, 7.3)));
        float g = fbm(p*4.5 + w*1.6 + vec3(0.0, uTime*0.06, 0.0));
        float m = celda(p*7.0 + w*0.9 + vec3(uTime*0.02));            // membranas de las células
        float memb = 1.0 - smoothstep(0.0, 0.16, m);
        float mu = max(dot(N, V), 0.0);
        vec3 hondo = uHondo, vivo = uVivo, lima = uLima;
        vec3 col = mix(hondo, vivo, smoothstep(0.30, 0.62, g));
        col = mix(col, lima, smoothstep(0.58, 0.85, g) * 0.8);
        col += lima * memb * (0.18 + 0.14 * sin(uTime*1.3 + g*9.0));    // las membranas laten
        col *= pow(mu, 0.5) * (0.38 + uInt * 0.55);
        col += vivo * pow(1.0 - mu, 2.2) * (0.35 + uInt * 0.45);          // limbo: el borde arde
        col *= (1.0 + uVida * 0.35) * 0.62;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(R0, calidad === 'alta' ? 10 : 7), nucleoMat);
  nucleo.userData = { type: 'sol_verde', name: 'Sol Verde' };
  grupo.add(nucleo);

  // ── piel de plasma: hebras que fluyen ──
  const pielMat = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: VERT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    fragmentShader: NOISE + `
      uniform float uTime; uniform float uInt; uniform vec3 uHebra; varying vec3 vObj; varying vec3 vWN; varying vec3 vWP;
      void main(){
        vec3 p = normalize(vObj);
        vec3 w = vec3(fbm(p*3.0 + uTime*0.05), fbm(p*3.0 - uTime*0.04 + 7.1), fbm(p*3.0 + vec3(3.3, uTime*0.06, 1.7)));
        float f = fbm(p*6.0 + w*2.4 + vec3(0.0, uTime*0.09, 0.0));
        float hebra = pow(1.0 - abs(f*2.0 - 1.0), 7.0);
        float mu = max(dot(normalize(vWN), normalize(cameraPosition - vWP)), 0.0);
        float limbo = pow(1.0 - mu, 2.0);
        vec3 c = uHebra;
        gl_FragColor = vec4(c * hebra * (0.45 + limbo * 1.3) * (0.22 + uInt * 0.55), 1.0);
      }`,
  });
  const piel = new THREE.Mesh(new THREE.IcosahedronGeometry(R0 * 1.06, calidad === 'alta' ? 8 : 5), pielMat);
  piel.raycast = () => {}; nucleo.add(piel);

  // ── corona: dos halos de rayos que giran en sentidos opuestos (siempre miran a la cámara) ──
  function texturaCorona(semillaRayos) {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'); g.translate(N / 2, N / 2);
    const base = g.createRadialGradient(0, 0, N * 0.08, 0, 0, N / 2);
    base.addColorStop(0, PAL.halo[0]); base.addColorStop(0.3, PAL.halo[1]); base.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = base; g.beginPath(); g.arc(0, 0, N / 2, 0, 6.2832); g.fill();
    g.globalCompositeOperation = 'lighter';
    let x = semillaRayos;
    const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    for (let k = 0; k < 46; k++) {
      const a = rnd() * 6.2832, largo = N * (0.22 + rnd() * 0.26), ancho = 0.02 + rnd() * 0.05;
      const gr = g.createLinearGradient(0, 0, Math.cos(a) * largo, Math.sin(a) * largo);
      gr.addColorStop(0, PAL.halo[2]); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
      g.lineTo(Math.cos(a - ancho) * largo, Math.sin(a - ancho) * largo); g.lineTo(Math.cos(a + ancho) * largo, Math.sin(a + ancho) * largo); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const coronas = [11, 97].map((sem, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaCorona(sem), transparent: true, opacity: i ? 0.55 : 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.setScalar(R0 * (i ? 5.2 : 4.4)); sp.raycast = () => {}; grupo.add(sp); return sp;
  });
  const corona = coronas[0];

  // ── arcos de plasma (protuberancias) ──
  const arcoMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uInt: U.uInt, uFase: { value: 0 }, uHebra: U.uHebra }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uTime; uniform float uInt; uniform float uFase; uniform vec3 uHebra; varying vec2 vUv;
      void main(){
        float vida = 0.5 + 0.5 * sin(uTime*0.33 + uFase);
        float rec = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
        float flujo = 0.6 + 0.4 * sin(vUv.x*30.0 - uTime*2.6 + uFase);
        gl_FragColor = vec4(uHebra * rec * flujo * vida * (0.3 + uInt * 0.8), 1.0);
      }`,
  });
  for (let k = 0; k < (calidad === 'alta' ? 6 : 4); k++) {
    const eje = new THREE.Vector3().randomDirection(), lado = new THREE.Vector3().randomDirection().cross(eje).normalize();
    const abre = 0.12 + Math.random() * 0.16, alto = R0 * (0.12 + Math.random() * 0.22), pts = [];
    for (let j = 0; j <= 24; j++) { const u = j / 24; pts.push(eje.clone().applyAxisAngle(lado, (u - 0.5) * abre * 2).normalize().multiplyScalar(R0 + Math.sin(u * Math.PI) * alto)); }
    const m = arcoMat.clone(); m.uniforms.uTime = U.uTime; m.uniforms.uInt = U.uInt; m.uniforms.uHebra = U.uHebra; m.uniforms.uFase = { value: k * 1.7 };
    const arco = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, R0 * 0.018, 5, false), m);
    arco.raycast = () => {}; nucleo.add(arco);
  }

  const luz = new THREE.PointLight(PAL.luz, 1.2, 60 * E); grupo.add(luz);

  // ── las luces de quienes nutren ──
  const TEX = texturaRadial(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0.45)');
  const orbitas = new THREE.Group(); grupo.add(orbitas);
  let luces = [];          // { sprite, nucleo, n, r, incl, nodoAng, fase, vel, vivo, tam }
  let escalaObj = 1, escala = 1;

  function colorDe(sd, vivo) {
    // verdes, limas, turquesas y algún oro: nunca dos iguales
    const h = 0.22 + sd * 0.26 + (sd > 0.9 ? -0.12 : 0);
    return new THREE.Color().setHSL(h, vivo ? 0.95 : 0.25, vivo ? 0.62 : 0.55);
  }

  function ponerLuces(lista, resumen) {
    luces.forEach((l) => { orbitas.remove(l.sprite); l.sprite.material.dispose(); l.nucleo.material.dispose(); });
    luces = [];
    const total = (resumen && resumen.total) || (lista || []).reduce((s, n) => s + (n.total || 0), 0);
    escalaObj = tamanoSol(total);
    (lista || []).slice(0, 600).forEach((n) => {
      const sd = semilla(n.id || n.nombre), vivo = Date.now() - (n.ultimo || 0) < VIVO_MS;
      const tam = tamanoLuz(n.total) * E * 0.55;
      const mat = new THREE.SpriteMaterial({ map: TEX, color: colorDe(sd, vivo), transparent: true, opacity: vivo ? 0.95 : 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
      const sp = new THREE.Sprite(mat); sp.scale.setScalar(tam);
      const nm = new THREE.SpriteMaterial({ map: TEX, color: 0xffffff, transparent: true, opacity: vivo ? 0.9 : 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
      const nu = new THREE.Sprite(nm); nu.scale.setScalar(0.35); nu.raycast = () => {}; sp.add(nu);
      const r = R0 * (1.7 + sd * 1.9) + tam;
      // detenida: queda donde estaba la última vez que nutrió (no salta al recargar)
      const fase = sd * 6.283 + (vivo ? 0 : ((n.ultimo || 0) / 864e5) * 0.2);
      const l = { sprite: sp, nucleo: nu, n, r, incl: (semilla((n.id || '') + 'i') - 0.5) * 1.1, nodoAng: semilla((n.id || '') + 'n') * 6.283,
        fase, vel: vivo ? 0.35 / Math.pow(r / R0, 1.2) : 0, vivo, tam };
      sp.userData = { type: 'nutridor', nutridor: n };
      orbitas.add(sp); luces.push(l);
    });
  }

  // ── tu luz, la que aún no nace (solo en la página Nutrir) ──
  let previa = null, previaTam = 0, previaObj = 0, previaMensual = false;
  function vistaPrevia(monto, ritmo) {
    if (!previa) {
      previa = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX, color: 0xfff3b0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      const nu = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX, color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
      nu.scale.setScalar(0.4); previa.add(nu); previa.raycast = () => {}; grupo.add(previa);
    }
    previaObj = monto > 0 ? tamanoLuz(monto) * E * 0.6 * (ritmo === 'mensual' ? 1.25 : 1) : 0;
    previaMensual = ritmo === 'mensual';
    U.uVida.value = Math.min(1, U.uVida.value + 0.6);         // el sol responde: un latido
  }

  let t = 0; const v = new THREE.Vector3();
  function posOrbita(l, ang, out) {
    out.set(Math.cos(ang) * l.r, 0, Math.sin(ang) * l.r);
    out.applyAxisAngle(new THREE.Vector3(1, 0, 0), l.incl);
    out.applyAxisAngle(new THREE.Vector3(0, 1, 0), l.nodoAng);
    return out;
  }

  function animar(dt, camera) {
    t += dt; U.uTime.value = t;
    escala += (escalaObj - escala) * Math.min(1, dt * 0.8);
    const respira = 1 + Math.sin(t * 0.9) * 0.015;
    nucleo.scale.setScalar(escala * respira);
    coronas.forEach((c, i) => { c.scale.setScalar(R0 * (i ? 5.2 : 4.4) * escala * (1 + Math.sin(t * (0.6 + i * 0.3)) * 0.04)); c.material.rotation += dt * (i ? -0.02 : 0.013); c.material.opacity = (i ? 0.45 : 0.7) * (0.8 + U.uInt.value * 0.3 + U.uVida.value * 0.3); });
    nucleo.rotation.y += dt * 0.04;
    U.uVida.value = Math.max(0, U.uVida.value - dt * 0.6);
    U.uInt.value = 0.5 + Math.min(0.4, (escala - 1) * 0.25) + U.uVida.value * 0.15;
    luz.intensity = 1.0 + U.uVida.value;

    for (const l of luces) {
      const ang = l.fase + t * l.vel;
      posOrbita(l, ang, l.sprite.position).multiplyScalar(Math.max(1, escala * 0.9));
      if (l.vivo) l.sprite.scale.setScalar(l.tam * (1 + Math.sin(t * 2 + l.fase * 3) * 0.08));
    }
    if (previa) {
      previaTam += (previaObj - previaTam) * Math.min(1, dt * 4);
      const pulso = 1 + Math.sin(t * 3.2) * 0.12;
      previa.scale.setScalar(Math.max(0.0001, previaTam * pulso));
      previa.visible = previaTam > 0.01;
      // tu luz espera cerca del sol, hacia la cámara; si es mensual ya empieza a orbitar despacio
      const r = R0 * 2.3 * Math.max(1, escala * 0.9), a = (previaMensual ? t * 0.25 : 0) + 0.6;
      previa.position.set(Math.cos(a) * r, Math.sin(t * 0.8) * 0.15 + 0.2, Math.sin(a) * r * 0.5 + r * 0.45);
    }
  }

  function tocar(raycaster) {
    const hits = raycaster.intersectObjects(orbitas.children, false);
    return hits.length ? hits[0].object.userData.nutridor : null;
  }

  return { grupo, nucleo, ponerLuces, vistaPrevia, animar, tocar, uniforms: U, get escala() { return escala; }, get previa() { return previa; } };
}
