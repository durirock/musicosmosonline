/* ============================================================================
   LA ENERGÍA VIVA · el quinto elemento que inunda los trazos
   Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · 2026
   ----------------------------------------------------------------------------
   Los trazos de los dibujos son runas antiguas: están quietos, azul profundo, hasta que alguien
   pasa. Entonces la energía viva entra por la línea, la llena y tarda en irse.

     1. EL TRAZO   cada dibujo viaja a la tarjeta gráfica como un campo de distancias. La línea se
                   dibuja por píxel: nítida a cualquier altura y del grosor que se quiera
     2. EL COLOR   calipso, azul vivo, azul profundo y un poco de morado. El tema de la banda corre
                   el tono; la velocidad lo lleva del azul hondo al calipso
     3. LA ESTELA  lo que ya recorriste queda encendido un rato
   ========================================================================== */
const Energia = window.Energia = (function () {
'use strict';
const lim = THREE.MathUtils.clamp, MOV = IS_MOBILE, V4 = () => new THREE.Vector4(), leer = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isFinite(v) ? v : d; } catch (_) { return d; } };
let NI = MOV ? 3 : 5; const NE = MOV ? 6 : 12, C = h => new THREE.Color(h);
const vacia = new THREE.DataTexture(new Uint8Array([0, 0, 0, 8]), 1, 1, THREE.RGBAFormat); vacia.needsUpdate = true;
const U = { uViva: { value: 0 }, uTin: { value: [] }, uIsA: { value: [] }, uIsB: { value: [] }, uIsC: { value: [] }, uGrosor: { value: leer('planetafunk.grosor', 32) / 100 }, uFuerza: { value: leer('planetafunk.energia', 100) / 100 }, uEst: { value: Array.from({ length: NE }, V4) }, uYo: { value: V4() }, uFlu: { value: 0 },
  uE1: { value: C(0x17e8df) }, uE2: { value: C(0x1f7dff) }, uE3: { value: C(0x0b2f9e) }, uE4: { value: C(0x8a4dff) } };
for (let i = 0; i < 5; i++) { U.uTin.value.push(vacia); U.uIsA.value.push(V4()); U.uIsB.value.push(V4()); U.uIsC.value.push(V4()); }

/* ══ CÓMO SE PINTAN · la original o la energía azul ══════════════════════ */
const viva = () => U.uViva.value > .5, alCambiar = [], F = { uFlu: U.uFlu, uE1: { value: C(0x17e8df) }, uE2: { value: C(0x1f7dff) }, uE4: { value: C(0x8a4dff) } };
try { U.uViva.value = localStorage.getItem('planetafunk.trazos') === 'viva' ? 1 : 0; } catch (_) {}
function modo(v) { if (v === undefined || v === viva()) return viva(); U.uViva.value = v ? 1 : 0; try { localStorage.setItem('planetafunk.trazos', v ? 'viva' : 'original'); } catch (_) {} pintaCambia(v); alCambiar.forEach(f => f(v)); return v; }

/* ══ 2 · EL COLOR ══════════════════════════════════════════════════════════ */
/* cada tema corre el tono (−: hacia el calipso, +: hacia el morado) y dice cuánto morado lleva */
const TEMA = { raiz: [.015, .5], uno: [0, .45], pulgar: [-.03, .2], nave: [.045, .9], caza: [-.02, .15], tambor: [-.045, .1], espejo: [.03, .75], felino: [.02, .6], paquidermo: [.01, .3] };
const BASE = [C(0x17e8df), C(0x1f7dff), C(0x0b2f9e), C(0x8a4dff)], t0 = C(0), cl = C(0); let rapidez = 0, tema = [0, .45];
function color(dt, ritmo, tempo, vel, ca, cb) {
  const T = TEMA[ritmo] || TEMA.uno, k = Math.min(1, dt * .7); tema[0] += (T[0] - tema[0]) * k; tema[1] += (T[1] - tema[1]) * k;
  const r = lim((tempo - .6) * .55 + vel * .55, 0, 1); rapidez += (r - rapidez) * Math.min(1, dt * .9);
  [U.uE1, U.uE2, U.uE3, U.uE4].forEach((u, i) => { t0.copy(BASE[i]).offsetHSL(tema[0], 0, (rapidez - .4) * (i === 2 ? .10 : .13)); if (i === 1) t0.lerp(cl.copy(BASE[0]), rapidez * .45); if (i === 0) t0.lerp(cl.copy(BASE[1]), (1 - rapidez) * .35); if (i === 3) t0.lerp(cl.copy(BASE[1]), 1 - tema[1]); u.value.copy(t0); });
  U.uFlu.value += dt * (.35 + rapidez * 1.5);
  /* los felinos llevan el color que corre por el suelo: el de la energía o, en la original, el del tema */
  if (viva()) { F.uE1.value.copy(U.uE1.value); F.uE2.value.copy(U.uE2.value); F.uE4.value.copy(U.uE4.value); } else if (ca) { F.uE1.value.copy(ca); F.uE2.value.copy(cb); F.uE4.value.copy(ca).lerp(cb, .5); }
}

/* ══ 1 · EL TRAZO ══════════════════════════════════════════════════════════ */
/* distancia al alma del trazo (su línea central, de un punto de ancho), medida en medios anchos del propio trazo. Así la línea
   se puede afinar cuanto se quiera sin que se corte. Corre en un Worker */
function campo(s, W, H) {
  const N = W * H, D = Math.SQRT2, LADO = [[1, 2], [W, 2 * W], [W + 1, 2 * W + 2], [W - 1, 2 * W - 2]], a = new Uint8Array(N), d = new Float32Array(N); let vivos = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (s[i] > 100) a[i] = 1; else if (s[i] > 42) { const v = s[i]; for (const [u, t] of LADO) if (v >= s[i - u] && v >= s[i + u] && v - s[i - t] > 9 && v - s[i + t] > 9) { a[i] = 2; break; } } }
  /* los trazos tenues también son trazo: antes se cortaban. Solo se botan las motas sueltas */
  { const p = []; for (let i = 0; i < N; i++) if (a[i] === 2) { p.length = 0; p.push(i); a[i] = 3; let firme = false; for (let h = 0; h < p.length; h++) for (const [u] of LADO) for (const j of [p[h] - u, p[h] + u]) { if (a[j] === 1) firme = true; else if (a[j] === 2) { a[j] = 3; p.push(j); } } if (!firme && p.length < 9) for (const j of p) a[j] = 0; } }
  for (let i = 0; i < N; i++) if (a[i]) { a[i] = 1; d[i] = 1e3; vivos.push(i); }
  for (let i = W; i < N; i++) if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + D, d[i - W + 1] + D);
  for (let i = N - W - 1; i > 0; i--) if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + D, d[i + W - 1] + D);
  /* se pela por los bordes hasta dejar solo el alma (Zhang y Suen) */
  let borde = vivos; for (let v = 0; v < 60; v++) { let q = 0; for (let f = 0; f < 2; f++) { const fuera = []; for (const i of borde) { if (!a[i]) continue;
      const p2 = a[i - W], p3 = a[i - W + 1], p4 = a[i + 1], p5 = a[i + W + 1], p6 = a[i + W], p7 = a[i + W - 1], p8 = a[i - 1], p9 = a[i - W - 1], b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9; if (b < 2 || b > 6) continue;
      const c = (p2 < p3) + (p3 < p4) + (p4 < p5) + (p5 < p6) + (p6 < p7) + (p7 < p8) + (p8 < p9) + (p9 < p2); if (c !== 1) continue; if (f ? p2 & p4 & p8 || p2 & p6 & p8 : p2 & p4 & p6 || p4 & p6 & p8) continue; fuera.push(i); } for (const i of fuera) a[i] = 0; q += fuera.length; } if (!q) break; borde = borde.filter(i => a[i]); }
  /* desde el alma hacia afuera: la distancia y el ancho que tenía el trazo ahí */
  let e = new Float32Array(N).fill(99); const w = new Float32Array(N).fill(1.5), de = new Int32Array(N).fill(-1); for (const i of borde) { e[i] = 0; de[i] = i; w[i] = Math.max(1.3, Math.min(2.3, d[i])); }
  const pasa = (i, j, k) => { if (e[j] + k < e[i]) { e[i] = e[j] + k; w[i] = w[j]; de[i] = de[j]; } };
  for (let i = W + 1; i < N; i++) { pasa(i, i - 1, 1); pasa(i, i - W, 1); pasa(i, i - W - 1, D); pasa(i, i - W + 1, D); } for (let i = N - W - 2; i >= 0; i--) { pasa(i, i + 1, 1); pasa(i, i + W, 1); pasa(i, i + W + 1, D); pasa(i, i + W - 1, D); }
  /* el alma sale del dibujo en peldaños de un punto: se vuelve una curva, cada punto tirando de sus vecinos. Después, cerca del trazo,
     se guarda hacia dónde queda esa curva y no solo a qué distancia: entre un punto y otro eso sigue siendo exacto, y de cerca es un hilo parejo */
  const VE8 = [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1], id = new Int32Array(N).fill(-1), M = borde.length; borde.forEach((i, n) => { id[i] = n; });
  const vec = borde.map(i => { const q = []; for (const k of VE8) { if (id[i + k] < 0) continue; if (Math.abs(k) === 1 || Math.abs(k) === W) { q.push(id[i + k]); continue; } const x = Math.abs(k) === W + 1 ? Math.sign(k) : -Math.sign(k), y = Math.sign(k) * W; if (id[i + x] < 0 && id[i + y] < 0) q.push(id[i + k]); } return q; });      // en diagonal solo si no hay un paso recto
  let X = Float32Array.from(borde, i => i % W), Y = Float32Array.from(borde, i => (i / W) | 0); for (let v = 0; v < 12; v++) { const x2 = X.slice(), y2 = Y.slice(); for (let n = 0; n < M; n++) { const q = vec[n]; if (q.length < 2) continue; let x = 0, y = 0; for (const m of q) { x += X[m]; y += Y[m]; } x2[n] = (X[n] + x / q.length) / 2; y2[n] = (Y[n] + y / q.length) / 2; } X = x2; Y = y2; }
  const o = new Uint8Array(N * 4), cabe = v => Math.max(0, Math.min(255, Math.round((v / 10 + .5) * 254))); for (let i = 0; i < N; i++) { o[i * 4] = o[i * 4 + 1] = 255; if (e[i] > 5 || de[i] < 0) continue; const x = i % W, y = (i / W) | 0, c = id[de[i]]; let vx = X[c] - x, vy = Y[c] - y, me = vx * vx + vy * vy;
    const tramo = (a, b) => { const dx = X[b] - X[a], dy = Y[b] - Y[a], l = dx * dx + dy * dy; if (l < 1e-6) return; const t = Math.max(0, Math.min(1, ((x - X[a]) * dx + (y - Y[a]) * dy) / l)), px = X[a] + dx * t - x, py = Y[a] + dy * t - y, m = px * px + py * py; if (m < me) { me = m; vx = px; vy = py; } };
    for (const a of vec[c]) { tramo(c, a); for (const b of vec[a]) if (b !== c) { tramo(a, b); for (const g of vec[b]) if (g !== a) tramo(b, g); } } o[i * 4] = cabe(vx); o[i * 4 + 1] = cabe(vy); }
  for (let p = 0; p < 2; p++) { const b = e.slice(); for (let i = W + 1; i < N - W - 1; i++) if (e[i] < 24) b[i] = (e[i] * 4 + (e[i - 1] + e[i + 1] + e[i - W] + e[i + W]) * 2 + e[i - W - 1] + e[i - W + 1] + e[i + W - 1] + e[i + W + 1]) / 16; e = b; }      // sin escalones
  for (let i = 0; i < N; i++) { o[i * 4 + 2] = 255 * Math.max(0, 1 - Math.max(0, e[i] - .45) / w[i] / 4); o[i * 4 + 3] = Math.min(255, w[i] * 8); } return o;
}
let ob = null, ocupado = false; const tex = new Map();       // dibujo → textura (null mientras se prepara)
function prepara(d) {
  if (ocupado) return; ocupado = true; tex.set(d.file, null);
  const lista = o => { const g2 = renderer.capabilities.isWebGL2, t = new THREE.DataTexture(g2 ? null : o, d.SW, d.SH, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = g2 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = Math.min(Caudal.EQ.nivel < 2 ? 2 : 4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; if (g2) { renderer.initTexture(t); sube = { t, o, d, y: 0 }; } else { ocupado = false; tex.set(d.file, t); } };
  try { if (!ob) ob = new Worker(URL.createObjectURL(new Blob([campo.toString() + ';onmessage=e=>{const m=e.data,o=campo(m.s,m.W,m.H);postMessage(o,[o.buffer])}'], { type: 'text/javascript' }))); ob.onmessage = e => lista(e.data); ob.onerror = () => { ob = null; lista(campo(d.sharp, d.SW, d.SH)); }; ob.postMessage({ s: d.sharp, W: d.SW, H: d.SH }); }
  catch (_) { lista(campo(d.sharp, d.SW, d.SH)); }
}
let sube = null;                                             // la textura entra por franjas, una por cuadro, para no tironear
function franja() { const { t, o, d, y } = sube, h = Math.min(64, d.SH - y), q = d.SW * 4; t.generateMipmaps = y + h === d.SH; renderer.copyTextureToTexture({ x: 0, y }, { isDataTexture: true, image: { width: d.SW, height: h, data: o.subarray(y * q, (y + h) * q) } }, t); sube.y += h; if (sube.y === d.SH) { sube = null; ocupado = false; tex.set(d.file, t); } }
const puestas = [null, null, null, null, null]; let tI = 0;
function islas(dt) {
  if (sube) franja();
  for (let i = 0; i < NI; i++) { const p = puestas[i], c = U.uIsC.value[i]; if (p) c.x += ((p.sale ? 0 : 1) - c.x) * Math.min(1, dt * (p.sale ? 5 : 1.6)); if (p && p.sale && c.x < .02) { puestas[i] = null; c.x = 0; U.uTin.value[i] = vacia; } }
  tI -= dt; if (tI > 0) return; tI = .35; const x = VIEW.focusX, z = VIEW.focusZ, q = []; if (TINTA.MODE !== 'procedural') { const a = Math.round(x / TINTA.CELL), b = Math.round(z / TINTA.CELL); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) { const s = tintaIsland(i, j); if (s) q.push([Math.hypot(s.cx - x, s.cz - z), s]); } }
  q.sort((a, b) => a[0] - b[0]); const van = q.slice(0, NI).map(a => a[1]); for (const p of puestas) if (p && !van.includes(p.s)) p.sale = true; else if (p) p.sale = false;
  for (const s of van) { if (puestas.some(p => p && p.s === s)) continue; if (!tex.has(s.d.file)) { prepara(s.d); continue; } const t = tex.get(s.d.file); if (!t) continue; const i = puestas.slice(0, NI).indexOf(null); if (i < 0) break;
    puestas[i] = { s, sale: false }; U.uTin.value[i] = t; U.uIsA.value[i].set(s.cx, s.cz, s.cos, s.sin); U.uIsB.value[i].set(s.k / s.d.W, s.k / s.d.H, s.ph, s.k * s.d.sk); U.uIsC.value[i].set(0, 0, 0, 0); }
  if (tex.size > (MOV ? 4 : 7)) for (const [f, t] of tex) if (t && !U.uTin.value.includes(t)) { t.dispose(); tex.delete(f); break; }
}

/* ══ 3 · LA ESTELA ═════════════════════════════════════════════════════════ */
let ie = 0, ux = 1e9, uz = 1e9;
function estela(t, P) { if (Math.hypot(P.x - ux, P.z - uz) < 75) return; ux = P.x; uz = P.z; U.uEst.value[ie = (ie + 1) % NE].set(P.x, P.z, t, 1); }

/* lo que se agrega al suelo. tintaPinta() deja listo gL (línea) y gE (cuánta energía) para la luz */
const glsl = () => {
  const una = i => `if(uIsC[${i}].x>0.){ vec2 d=w-uIsA[${i}].xy; mat2 R=mat2(uIsA[${i}].z,-uIsA[${i}].w,uIsA[${i}].w,uIsA[${i}].z); vec2 l=(R*d)*uIsB[${i}].xy, q=abs(l)*2.;
    if(max(q.x,q.y)<1.1){ float m=1.; if(dot(q,q)>${(Math.max(.05, (1 - 2 * TINTA.EDGE) / 1.12) ** 2).toFixed(3)}){ float a=atan(l.y,l.x+1e-6), r=pow(pow(q.x,2.6)+pow(q.y,2.6),.3846)*(1.+.07*sin(a*5.+uIsB[${i}].z)+.04*sin(a*11.-uIsB[${i}].z*2.)); m=1.-smoothstep(${(1 - 2 * TINTA.EDGE).toFixed(2)},1.,r); } m*=uIsC[${i}].x;
    if(m>0.){ vec4 t=TEXG(uTin[${i}],l+.5,(R*wx)*uIsB[${i}].xy,(R*wy)*uIsB[${i}].xy); cub=max(cub,smoothstep(0.,.05,m)*uIsC[${i}].x); m=smoothstep(0.,.5,m); float anc=max(1.3,t.a*31.9), le=(1.-t.b)*4., rel; vec2 va=(t.xy*255./254.-.5)*10.; float lv=length(va); va/=max(lv,.02); rel=lv/anc; rel=mix(rel,max(rel,le),smoothstep(.35,.6,le)); float fw=clamp(pas*uIsB[${i}].w/anc,.002,3.); fw=mix(clamp(length(vec2(dot(va,R*wx),dot(va,R*wy)))*uIsB[${i}].w/anc,fw*.3,fw),fw,smoothstep(.12,.4,fw)); float g=max(min(uGrosor*1.15,.035+fw*uGrosor*4.),min(fw*.5,.9));      /* de cerca no engorda: la línea se mantiene fina en la pantalla */ float li=(1.-smoothstep(g-fw*.6,g+fw*.6,rel))*mix(1.,.6,smoothstep(1.2,3.,fw)); gL=max(gL,li*m); gH=max(gH,exp(-max(0.,rel-g)*1.7)*m*(1.-smoothstep(1.,3.,fw)*.6)); } } }`;
  return `#define ENERGIA
#if __VERSION__>=300
#define TEXG(s,u,a,b) textureGrad(s,u,a,b)
#else
#define TEXG(s,u,a,b) texture2D(s,u)
#endif
uniform sampler2D uTin[5]; uniform vec4 uIsA[5],uIsB[5],uIsC[5],uEst[${NE}],uYo; uniform float uGrosor,uFuerza,uFlu,uViva; uniform vec3 uE1,uE2,uE3,uE4; float gL=0.,gH=0.,gE=0.; vec3 gC=vec3(0.);
void tintaPinta(inout vec3 c, vec2 p, float vieja, float fu){
  vec2 w=p+${TINTA.WARP.toFixed(1)}*vec2(sin(p.y*.0017+1.3)*cos(p.x*.0011),sin(p.x*.0019+4.1)*cos(p.y*.0013)); float cub=0.; vec2 wx=dFdx(p), wy=dFdy(p); float pas=mix(sqrt(abs(wx.x*wy.y-wx.y*wy.x)),length(vec4(wx,wy))*.71,.35);
  ${Array.from({ length: NI }, (_, i) => una(i)).join('\n  ')}
  float lej=smoothstep(.25+.5*(1.-uGrosor),.95,vieja); gL=mix(lej,gL,cub); gH=mix(lej*.6,gH,cub);
  if(uViva<.5){ c=mix(c,vec3(.07,.055,.045),gL*fu); return; }      // la original: la misma tinta de siempre, ahora en línea fina
  float dy=distance(p,uYo.xy); gE=exp(-dy*dy/(uYo.z*uYo.z))*uYo.w; for(int i=0;i<${NE};i++){ vec4 o=uEst[i]; float ed=uT-o.z; if(o.w>0.&&ed<34.){ float d=distance(p,o.xy); gE=max(gE,exp(-d*d*.000055)*(1.-smoothstep(5.,34.,ed))*.8*uYo.w); } }
  float n1=vn(p*.017+vec2(uFlu*.55,-uFlu*.4)), n2=vn(p*.0065-vec2(uFlu*.12,uFlu*.17)), n3=vn(p*.05-vec2(uFlu*1.1,uFlu*.8));
  gE*=.42+.95*smoothstep(.18,.8,n1*.65+n3*.35); gC=mix(mix(uE3,uE2,smoothstep(.05,.45,n1)),uE1,smoothstep(.42,.85,n1*.6+n3*.4)); gC=mix(gC,uE4,smoothstep(.55,.85,n2)*.6);
  c=mix(c,mix(uE3*.42,gC*.38,min(1.,gE)),gL*max(fu,min(1.,gE*1.3*uFuerza))); c=mix(c,c*.72+uE3*.1,gH*gE*.5*uFuerza);
}
`; };
/* la luz: la onda del bajo y la energía que inunda */
const luz = `if(uViva<.5){ float hil=.5+.5*sin(vMu.x*.031+vMu.z*.027+uT*.5); totalEmissiveRadiance+=mix(uCA,uCB,hil)*gL*(lu*(.34+2.1*uNoche)+uBajo*.05*uNoche+.055*uNoche); } else { float en=gE+lu*(.55+1.5*uNoche)+uBajo*.05*uNoche+.10*uNoche; en=en/(1.+en*.45); totalEmissiveRadiance+=gC*uFuerza*(gL*en*(1.7-.3*uNoche)+gH*en*(.16+.20*uNoche)+gL*gL*uE1*gE*.22); }`;
function cuadro(dt, o) {
  islas(dt); color(dt, o.ritmo, o.tempo, o.vel, o.ca, o.cb); const P = camera.position, mapa = VIEW.birdness; if (!(window.Hondo && Hondo.dentro)) estela(o.t, P);
  U.uYo.value.set(mapa > .5 ? VIEW.focusX : P.x, mapa > .5 ? VIEW.focusZ : P.z, 170 + mapa * 900 + lim(P.y * .35, 0, 260), 1);
}
const grosor = v => { U.uGrosor.value = v / 100; try { localStorage.setItem('planetafunk.grosor', v); } catch (_) {} }, fuerza = v => { U.uFuerza.value = v / 100; try { localStorage.setItem('planetafunk.energia', v); } catch (_) {} };

/* ══ LAS CORRIENTES · cintas de aire: suben calipso, bajan violeta ═══════════ */
const aire = (function () {
  const N = MOV ? 260 : 620, R = MOV ? 420 : 560, SEG = 12; let m = null, A, B, base, w, f, y, cur = 0;
  function crea() {
    const g = new THREE.InstancedBufferGeometry(), p = [], ix = []; for (let i = 0; i <= SEG; i++) p.push(i / SEG, -1, 0, i / SEG, 1, 0); for (let i = 0; i < SEG; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); A = new Float32Array(N * 4); B = new Float32Array(N * 4); base = new Float32Array(N * 2); w = new Float32Array(N); f = new Float32Array(N); y = new Float32Array(N);
    for (let i = 0; i < N; i++) { base[i * 2] = Math.random() * R * 2; base[i * 2 + 1] = Math.random() * R * 2; f[i] = Math.random(); y[i] = NaN; B[i * 4 + 1] = Math.random() * 6.283; B[i * 4 + 3] = Math.random(); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = N;
    m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uV: { value: new THREE.Vector2() }, uCurvature: CURV_U },
      vertexShader: `attribute vec4 aA,aB; uniform float uT,uCurvature; uniform vec2 uV; varying float vS,vU,vW,vAl;
      vec3 en(float u){ float s=aA.w>=0.?1.:-1., fu=min(abs(aA.w),6.), L=34.+fu*17., h=(u-.5)*L+s*(aB.x-.5)*(46.+fu*12.), g=h*.045+aB.y+uT*.35*s; return aA.xyz+vec3(uV.x*h*.20+sin(g)*(2.2+fu*.9),h,uV.y*h*.20+cos(g*.9)*(2.2+fu*.9)); }
      void main(){ float u=position.x; vec3 p=en(u), t=normalize(en(u+.04)-en(u-.04)); vec3 v=normalize(cameraPosition-p); float d=distance(p,cameraPosition); float a=.16+.42*sin(3.1416*u); p+=normalize(cross(t,v)+vec3(1e-4))*position.y*a*(1.+d*.0045);
        float q=distance(p.xz,cameraPosition.xz); p.y-=q*q*uCurvature; vS=position.y; vU=aA.w>=0.?u:1.-u; vW=aA.w; vAl=aB.z*smoothstep(4.,26.,d); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying float vS,vU,vW,vAl; void main(){ float b=1.-vS*vS; float c=smoothstep(0.,.75,vU)*(1.-smoothstep(.82,1.,vU)); vec3 k=vW>=0.?mix(vec3(.10,.85,.86),vec3(.86,1.,.97),vU):mix(vec3(.26,.16,.78),vec3(.58,.50,1.),vU); gl_FragColor=vec4(k,b*c*vAl); }` })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  }
  const mo = (a, n) => ((a % n) + n) % n;
  function cuadro(dt, P, ver) {
    if (!m) { if (!ver) return; crea(); } m.visible = ver; if (!ver) return; const u = m.material.uniforms; u.uT.value += dt; const k = Math.min(1, dt * .8); u.uV.value.x += (pg.windDir.x - u.uV.value.x) * k; u.uV.value.y += (pg.windDir.z - u.uV.value.y) * k;
    const t = performance.now() / 1000, por = Math.ceil(N / (MOV ? 12 : 8)), hx = pg.windDir.x * pg.windStrength * dt * .5, hz = pg.windDir.z * pg.windStrength * dt * .5; for (let s = 0; s < por; s++) { const i = cur = (cur + 1) % N, o = i * 4, x = A[o], z = A[o + 2], g = Math.max(SEA_LEVEL, noise.get(x, z)), sue = g + 16 + B[o + 3] * 70, me = Math.max(sue, P.y - 150 + B[o + 3] * 330); if (isNaN(y[i])) { y[i] = A[o + 1] = me; } else y[i] = me; w[i] = airAt(x, A[o + 1], z, g, t, true).w; }
    for (let i = 0; i < N; i++) { const o = i * 4; base[i * 2] += hx; base[i * 2 + 1] += hz; const x = P.x + mo(base[i * 2] - P.x, R * 2) - R, z = P.z + mo(base[i * 2 + 1] - P.z, R * 2) - R; if (Math.abs(x - A[o]) > R || Math.abs(z - A[o + 2]) > R) { y[i] = NaN; A[o + 1] = P.y; B[o + 2] = 0; A[o + 3] = w[i] = 0; } A[o] = x; A[o + 2] = z;
      if (!isNaN(y[i])) A[o + 1] += (y[i] - A[o + 1]) * Math.min(1, dt * .7); const an = A[o + 3]; A[o + 3] += (w[i] - an) * Math.min(1, dt * 1.6); const aw = Math.abs(A[o + 3]);
      f[i] += dt * (.10 + Math.min(aw, 6) * .055); f[i] -= Math.floor(f[i]); B[o] = f[i]; const bo = 1 - Math.hypot(x - P.x, z - P.z) / R, met = isNaN(y[i]) ? 0 : lim((aw - .3) / 1.6, 0, 1) * lim(bo * 2.4, 0, 1) * .8; B[o + 2] = met * Math.sin(Math.PI * f[i]); }
    m.geometry.attributes.aA.needsUpdate = m.geometry.attributes.aB.needsUpdate = true;
  }
  return { cuadro };
})();

/* ══ LOS ASTROS · geometría pura, como al principio: un poliedro que gira dentro de otro ══ */
const astros = (function () {
  /* cada triángulo sabe a qué distancia de sus aristas está: la línea sale nítida a cualquier tamaño */
  function cuerpo(det) { const g = new THREE.IcosahedronGeometry(1, det), q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, b = new Float32Array(n * 3), c = new Float32Array(n * 3), p = q.attributes.position; for (let i = 0; i < n; i++) { b[i * 3 + i % 3] = 1; const t = i - i % 3; for (let e = 0; e < 3; e++) c[i * 3 + e] = (p.array[t * 3 + e] + p.array[t * 3 + 3 + e] + p.array[t * 3 + 6 + e]) / 3; } q.setAttribute('aB', new THREE.BufferAttribute(b, 3)); q.setAttribute('aC', new THREE.BufferAttribute(c, 3)); return q; }
  const VS = 'attribute vec3 aB,aC; varying vec3 vB; varying float vF,vZ; void main(){ vB=aB; vec3 n=normalize(normalMatrix*aC); vZ=n.z; vF=dot(n,normalize(vec3(-.35,.62,.70))); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const FS = `varying vec3 vB; varying float vF,vZ; uniform vec3 uA,uB,uC; uniform float uL,uAl,uCa,uAn;
    void main(){ vec3 w=fwidth(vB)*uAn, e=smoothstep(w*.35,w*1.35,vB); float li=1.-min(e.x,min(e.y,e.z)); vec3 cara=mix(uA,uB,smoothstep(-.35,.95,vF)); float at=smoothstep(-.35,.35,vZ);
      vec3 co=mix(cara,uC,li*(.75+.25*uL)); float a=mix(uCa,1.,li)*mix(.30,1.,at)*uAl; gl_FragColor=vec4(co*(1.+.10*uL),a); }`;
  const HV = 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', HF = 'varying vec2 vQ; uniform vec3 uC; uniform float uAl,uL; void main(){ float r=length(vQ), h=max(0.,1.-r); gl_FragColor=vec4(uC,h*h*h*uAl*(.55+.25*uL)); }';
  const C3 = h => ({ value: new THREE.Color(h) }), mat = (o, x) => new THREE.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, fog: false, extensions: { derivatives: true }, vertexShader: VS, fragmentShader: FS, uniforms: { uA: C3(o[0]), uB: C3(o[1]), uC: C3(o[2]), uL: { value: 0 }, uAl: { value: 1 }, uCa: { value: o[3] }, uAn: { value: o[4] } } }, x));
  function crea(n) {
    const g = new THREE.Group(), pal = n ? [[0x8fa9d6, 0xe9f2ff, 0xffffff, 1, 1.0], [0, 0, 0x9fe6f2, 0, 1.1], 0x86aef0] : [[0xf0b94a, 0xfff0bd, 0xfffdf2, 1, 1.0], [0, 0, 0xfff0c0, 0, 1.2], 0xffe2a0];
    const h = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, vertexShader: HV, fragmentShader: HF, uniforms: { uC: C3(pal[2]), uAl: { value: 1 }, uL: { value: 0 } } })), a = new THREE.Mesh(cuerpo(1), mat(pal[0])), b = new THREE.Mesh(cuerpo(0), mat(pal[1], { side: THREE.DoubleSide })); h.scale.setScalar(2.7); b.scale.setScalar(1.42); a.scale.setScalar(.92);
    [h, a, b].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = -52 + i; g.add(m); }); g.userData = { h, a, b }; scene.add(g); return g;
  }
  let S = null, L = null; const v = [0, 0], cen = new THREE.Vector3();
  return { cuadro(dt, n, ojo) { if (!S) { S = crea(0); L = crea(1); } [[S, sunMesh, 520, n[0]], [L, moonMesh, 400, n[1]]].forEach(([g, an, R, l], i) => { v[i] += (l - v[i]) * Math.min(1, dt * 6); const { h, a, b } = g.userData, k = v[i], f = i ? .55 + .45 * (1 - lim(sunElevation * 4 + .5, 0, 1)) : 1;
    g.position.copy(an.position); g.scale.setScalar(R * (1 + k * .07)); h.quaternion.copy(_vs.q); const w = dt * (.22 + k * .9); a.rotation.y += w; a.rotation.x += w * .37; b.rotation.y -= w * .7; b.rotation.z += w * .45; [h, a, b].forEach(m => { m.material.uniforms.uL.value = k; m.material.uniforms.uAl.value = f; }); }); } };
})();
return { U, F, modo, alCambiar, glsl, luz, cuadro, grosor, fuerza, aire, astros, get listas() { return puestas.filter(Boolean).length; } };
})();
