/* ══════════════════════════════════════════════════════════════════════════
   PSICOLOGÍA CONJETURAL · el planeta de los Lobos
   Un regalo para Giorgio Tamburini · Chamalnquimyst Labs · diciembre 2026
   1 · espacio, lunas, archivos holográficos y portal
   ══════════════════════════════════════════════════════════════════════════ */
const $ = (id) => document.getElementById(id);
const $$ = (s) => [...document.querySelectorAll(s)];
const MOB = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const clamp = clampT, lerp = lerpT, sst = sstT;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const dampAng = (a, b, k, dt) => { let d = b - a; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return a + d * (1 - Math.exp(-k * dt)); };
const rand = (a, b) => a + Math.random() * (b - a);
const C = (h) => new THREE.Color(h);
const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();
if (MOB) document.body.classList.add('touch');

/* ====== idioma: español / inglés (automático, cambiable siempre) ====== */
let LANG = (() => { try { const s = localStorage.getItem('lobos_lang'); if (s === 'es' || s === 'en') return s; } catch (_) {} return (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en'; })();
const L = (o) => o == null ? '' : (typeof o === 'object' && ('es' in o || 'en' in o)) ? (o[LANG] ?? o.es) : o;
const tt = (k, ...a) => { const v = TX[LANG][k] ?? TX.es[k]; return typeof v === 'function' ? v(...a) : v; };

/* ====== estado ====== */
const S = { phase: 'space', T: 0, found: new Set(), muted: false, music: true, sound: true, dayT: .405, toastT: 0 };
try { const v = JSON.parse(localStorage.getItem('lobos_v1') || 'null'); if (v) { (v.found || []).forEach((i) => S.found.add(i)); if (v.music === false) S.music = false; if (v.sound === false) S.sound = false; } } catch (_) {}
function save() { try { localStorage.setItem('lobos_v1', JSON.stringify({ found: [...S.found], music: S.music, sound: S.sound })); } catch (_) {} }

/* ====== calidad: se ajusta a cada equipo ====== */
const Q = (() => {
  let gpu = '', gl2 = false;
  try { const c = document.createElement('canvas').getContext('webgl2'); gl2 = !!c; const e = c && c.getExtension('WEBGL_debug_renderer_info'); gpu = (c ? (e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)) : '') || ''; } catch (_) {}
  const g = gpu.toLowerCase(), mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  let t = MOB ? 1 : 2; if (mem <= 4) t--; if (cores <= 4) t--;
  if (/swiftshader|llvmpipe|softpipe|software|mali-[t4]|mali-g5\d|adreno[^0-9]*[3-5]\d\d|powervr|intel\(r\) hd graphics [2-5]\d\d|gma /.test(g)) t = 0;
  if (!MOB && /rtx|radeon rx|gtx 1[0-9]|apple m[1-9]/.test(g)) t = 2;
  t = clamp(t, 0, 2);
  let saved = null; try { saved = localStorage.getItem('lobos_q'); } catch (_) {}
  return { gl2, gpu, detected: t, auto: !(saved === '0' || saved === '1' || saved === '2'), tier: (saved === '0' || saved === '1' || saved === '2') ? +saved : t };
})();
const PERFIL = [
  { pr: 1, N: 160, trees: 4600, bush: 2400, grass: 14000, gR: 24, fog: .0084, stars: 2600, bloom: false, cull: 230 },
  { pr: 1.3, N: 224, trees: 8400, bush: 4400, grass: 36000, gR: 34, fog: .0067, stars: 5200, bloom: true, cull: 300 },
  { pr: 1.75, N: 288, trees: 13500, bush: 7200, grass: 74000, gR: 46, fog: .0055, stars: 9000, bloom: true, cull: 380 },
];
let QP = PERFIL[Q.tier];
if (!Q.gl2) { document.body.innerHTML = '<p style="font:20px Georgia;color:#dfe8b4;padding:30px;max-width:620px">Este bosque necesita WebGL 2. Prueba con un navegador actualizado (Chrome, Edge, Firefox o Safari).<br><br><i>This forest needs WebGL 2. Try an up-to-date browser.</i></p>'; throw new Error('sin webgl2'); }

/* ====== render ====== */
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: Q.tier >= 1 && devicePixelRatio < 2.5, powerPreference: 'high-performance' });
const PRMAX = Math.min(devicePixelRatio, QP.pr);
let PR = PRMAX; renderer.setPixelRatio(PR);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const U = { uTime: { value: 0 } };

/* el espacio */
const pScene = new THREE.Scene();
const pCam = new THREE.PerspectiveCamera(42, 1, .1, 3000);
const rtS = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: Q.tier >= 1 ? 4 : 0 });
const composer = new EffectComposer(renderer, rtS);
composer.addPass(new RenderPass(pScene, pCam));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .58, .5, .86); composer.addPass(bloom);
composer.addPass(new OutputPass());
bloom.enabled = QP.bloom;

function canvasTex(draw, s = 128) { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const HALO = canvasTex((x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });

const PN = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.02+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
const PVx = `varying vec3 vN;varying vec3 vP;varying vec3 vV;void main(){vP=position;vec4 wp=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}`;
const uL = { value: new THREE.Vector3(1, .42, .72).normalize() };

/* el planeta: puro bosque — coihues y lengas, estepas, cumbres nevadas, lagos; de noche, fogatas y una red micelial */
const planet = new THREE.Mesh(new THREE.SphereGeometry(10, 160, 80), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uL }, vertexShader: PVx,
  fragmentShader: `uniform float uTime;uniform vec3 uL;varying vec3 vN;varying vec3 vP;varying vec3 vV;${PN}
  void main(){vec3 n=normalize(vN),v=normalize(vV),d=normalize(vP),q=d*2.;
   float w=fb(q+vec3(1.3,.2,4.1)),w2=fb(q*3.7+w*1.4),w3=fb(q*9.+w2*2.);
   float land=smoothstep(.43,.46,w);
   float mt=smoothstep(.6,.72,w+(w2-.5)*.2);
   float snow=clamp(smoothstep(.7,.76,w+(w2-.5)*.12)+smoothstep(.8,.92,abs(d.y)),0.,1.);
   float dry=smoothstep(.56,.7,fb(q*1.7+9.))*(1.-mt);
   float lenga=smoothstep(.56,.7,fb(q*5.2+3.))*(1.-dry);
   vec3 sea=mix(vec3(.004,.03,.07),vec3(.03,.17,.21),smoothstep(.34,.44,w));
   vec3 fo=mix(vec3(.016,.07,.03),vec3(.05,.15,.05),smoothstep(.25,.75,w2));
   fo*=.8+.4*w3;
   fo=mix(fo,mix(vec3(.4,.15,.03),vec3(.55,.3,.05),w3),lenga*.6);
   fo=mix(fo,vec3(.38,.32,.14),dry*.85);
   fo=mix(fo,vec3(.2,.19,.17),mt*.8);
   fo=mix(fo,vec3(.85,.9,.93),snow);
   vec3 col=mix(sea,fo,land);
   float ndl=dot(n,uL),dif=max(ndl,0.),term=smoothstep(-.15,.25,ndl);
   float spec=pow(max(dot(reflect(-uL,n),v),0.),60.)*(1.-land)*1.2,fr=pow(1.-max(dot(n,v),0.),2.6);
   vec3 c=col*(dif*1.25+.02)+vec3(1.,.95,.85)*spec*term+vec3(.25,.85,.6)*fr*.75*(.3+.7*term);
   float night=1.-term;
   vec3 g=d*95.,id=floor(g),f=fract(g)-.5;float hh=h3(id);
   float fire=step(.986,hh)*land*(1.-snow)*(1.-mt)*exp(-dot(f,f)*26.)*(.6+.4*sin(uTime*3.+hh*40.));
   c+=vec3(1.,.5,.15)*fire*night*2.2;
   float my=pow(1.-abs(fb(q*6.+vec3(0.,uTime*.01,0.))*2.-1.),16.)*land*(1.-snow);
   c+=vec3(.15,.8,.55)*my*night*.22;
   gl_FragColor=vec4(c,1.);}` }));
pScene.add(planet);
const clouds = new THREE.Mesh(new THREE.SphereGeometry(10.2, 128, 64), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uL }, vertexShader: PVx, transparent: true, depthWrite: false,
  fragmentShader: `uniform float uTime;uniform vec3 uL;varying vec3 vN;varying vec3 vP;varying vec3 vV;${PN}
  void main(){vec3 q=normalize(vP)*2.6;float c=fb(q*1.5+vec3(uTime*.016,uTime*.005,0.)+fb(q*3.2+uTime*.008)*.9);float a=smoothstep(.57,.8,c);
  float l=smoothstep(-.2,.4,dot(normalize(vN),uL));gl_FragColor=vec4(vec3(.95,1.,.96)*(.3+.75*l),a*.62);}` }));
pScene.add(clouds);
pScene.add(new THREE.Mesh(new THREE.SphereGeometry(10.7, 64, 32), new THREE.ShaderMaterial({ uniforms: { uL }, vertexShader: PVx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  fragmentShader: `uniform vec3 uL;varying vec3 vN;varying vec3 vP;varying vec3 vV;void main(){vec3 n=normalize(vN);float f=1.-max(dot(n,normalize(vV)),0.);float l=.25+.75*max(dot(n,uL),0.);gl_FragColor=vec4(mix(vec3(.2,.85,.55),vec3(.35,.75,1.),f)*1.5,pow(f,2.7)*l);}` })));
{ const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex((x, s) => { const g = x.createRadialGradient(s / 2, s / 2, s * .2, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(90,210,150,.42)'); g.addColorStop(.4, 'rgba(40,150,150,.15)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(44); glow.renderOrder = -1; pScene.add(glow); }

/* ====== las lunas ======
   Luna llena: el libro (la luna a la que aúllan los Lobos) · Luna del misterio: los programas · Luna conjetural: el blog */
const moonLibro = new THREE.Mesh(new THREE.SphereGeometry(2, 96, 48), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uL }, vertexShader: PVx,
  fragmentShader: `uniform float uTime;uniform vec3 uL;varying vec3 vN;varying vec3 vP;varying vec3 vV;${PN}
  void main(){vec3 n=normalize(vN),v=normalize(vV),d=normalize(vP);
   float m=smoothstep(.45,.62,fb(d*2.2+3.));float cr=0.;
   for(int i=0;i<2;i++){vec3 g=d*(7.+float(i)*9.),id=floor(g),f=fract(g)-.5;float hh=h3(id+float(i)*7.);float r=.18+.2*hh;float dd=length(f);cr+=step(.62,hh)*(smoothstep(r,r*.7,dd)*-.25+smoothstep(r*1.25,r,dd)*smoothstep(r*.9,r*1.1,dd)*.3);}
   vec3 col=mix(vec3(.86,.88,.9),vec3(.5,.54,.6),m)*(1.+cr)*(.85+.3*fb(d*14.));
   float dif=max(dot(n,uL),0.)*.75+.4;float fr=pow(1.-max(dot(n,v),0.),3.);
   gl_FragColor=vec4(col*dif+vec3(.7,.85,1.)*fr*.5,1.);}` }));
pScene.add(moonLibro);
{ const mg = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: 0xcfe2ff, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false })); mg.scale.setScalar(8.5); moonLibro.add(mg); }
// la luna del misterio: un holograma verde que lleva los programas
const holo = new THREE.Group(); pScene.add(holo);
const holoCore = new THREE.Mesh(new THREE.SphereGeometry(1.3, 64, 32), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uOpen: { value: 0 } }, vertexShader: PVx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  fragmentShader: `uniform float uTime,uOpen;varying vec3 vN;varying vec3 vP;varying vec3 vV;
  void main(){vec3 d=normalize(vP);float lat=asin(clamp(d.y,-1.,1.)),lon=atan(d.z,d.x+(abs(d.x)<1e-4?1e-4:0.));
   float gl=smoothstep(.06,0.,abs(fract(lat*5.73+uTime*.05)-.5)-.44)+smoothstep(.06,0.,abs(fract(lon*3.82-uTime*.03)-.5)-.45);
   float fr=max(0.,1.-abs(dot(normalize(vN),normalize(vV))));float scan=.6+.4*sin(vP.y*40.-uTime*3.);
   vec3 c=vec3(.45,1.,.6)*(gl*.45*scan+pow(fr,2.)*.6)+vec3(.3,.7,1.)*pow(fr,6.)*.5;
   gl_FragColor=vec4(c*(1.+uOpen*.3),min(1.,(gl*.5+pow(fr,2.)*.8)*(.85+.15*scan)));}` })); holo.add(holoCore);
const holoRings = []; [[1.9, .3, .2], [2.25, -.5, .9], [2.65, 1.2, -.3]].forEach(([r, a, b], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .008 + i * .003, 6, 160), new THREE.MeshBasicMaterial({ color: i === 1 ? 0x7fd7ff : 0x9ff5a0, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.set(a, b, 0); holo.add(m); holoRings.push(m); });
const holoTiles = new THREE.Group(); holo.add(holoTiles);
{ const ld = new THREE.TextureLoader(); ld.setCrossOrigin('anonymous');
  VIDEOS.forEach((vd, i) => { const mat = new THREE.MeshBasicMaterial({ color: 0x9ff5c0, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false });
    const t = new THREE.Mesh(new THREE.PlaneGeometry(.56, .32), mat); const a = i / VIDEOS.length * 6.2832; t.position.set(Math.cos(a) * 2.3, Math.sin(a * 2) * .3, Math.sin(a) * 2.3); t.lookAt(0, t.position.y, 0); holoTiles.add(t);
    t.add(new THREE.LineSegments(new THREE.EdgesGeometry(t.geometry), new THREE.LineBasicMaterial({ color: 0xe8ffe8, transparent: true, opacity: .8, blending: THREE.AdditiveBlending })));
    ld.load(`https://i.ytimg.com/vi/${vd.id}/mqdefault.jpg`, (tx) => { tx.colorSpace = THREE.SRGBColorSpace; mat.map = tx; mat.color.set(0xd8ffe6); mat.opacity = .9; mat.needsUpdate = true; }, undefined, () => {}); }); }
// la luna conjetural: un planeta pequeño escrito con líneas doradas, como páginas
const moonBlog = new THREE.Mesh(new THREE.SphereGeometry(1.35, 96, 48), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uL }, vertexShader: PVx,
  fragmentShader: `uniform float uTime;uniform vec3 uL;varying vec3 vN;varying vec3 vP;varying vec3 vV;${PN}
  void main(){vec3 n=normalize(vN),v=normalize(vV),d=normalize(vP);
   float lat=asin(clamp(d.y,-1.,1.)),lon=atan(d.z,d.x+(abs(d.x)<1e-4?1e-4:0.))+uTime*.02;
   float row=floor(lat*15.),fr_=fract(lat*15.);float line=smoothstep(.13,.0,abs(fr_-.5)-.06);
   float seg=fract(lon*(9.+h3(vec3(row))*7.)+h3(vec3(row,1.,2.))*9.);float dash=step(.18,seg)*step(seg,.86+.1*h3(vec3(row,3.,1.)));
   float ink=line*dash*step(.22,h3(vec3(row,floor(lon*3.),5.)))*(1.-smoothstep(1.25,1.45,abs(lat)));
   float w=fb(d*2.6+vec3(uTime*.01,0.,0.));
   vec3 col=mix(vec3(.02,.12,.14),vec3(.05,.26,.24),w)+vec3(.95,.72,.35)*ink*.9;
   float dif=max(dot(n,uL),0.)*.9+.12,fr=pow(1.-max(dot(n,v),0.),2.5);
   gl_FragColor=vec4(col*dif+vec3(.9,.7,.35)*ink*.25+vec3(.95,.75,.4)*fr*.55,1.);}` }));
pScene.add(moonBlog);
{ const mg = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: 0xe8b860, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false })); mg.scale.setScalar(5.4); moonBlog.add(mg); }
const hit = (r, luna) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); m.userData.luna = luna; return m; };
const hitLibro = hit(3.6, 'libro'), hitVideos = hit(3.8, 'videos'), hitBlog = hit(2.8, 'blog');
moonLibro.add(hitLibro); holo.add(hitVideos); moonBlog.add(hitBlog);
{ const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.copy(uL.value).multiplyScalar(50); pScene.add(dl); pScene.add(new THREE.AmbientLight(0x3a6a5a, .4)); }

/* fondo cósmico: nebulosa en tonos verdes y azules horneada en cubemap + estrellas que titilan */
{ const nm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vD;${PN}
  void main(){vec3 d=normalize(vD);vec3 bn=normalize(vec3(.32,1.,.4));float db=dot(d,bn);float band=exp(-db*db*7.);
   float n=fb(d*2.1),n2=fb(d*4.3+n*1.9),n3=fb(d*8.5+n2*1.3+3.);
   vec3 abismo=vec3(.01,.03,.09),azul=vec3(.02,.13,.32),turq=vec3(.0,.36,.36),esm=vec3(.03,.36,.17),indigo=vec3(.07,.05,.2);
   vec3 col=mix(abismo,azul,smoothstep(.32,.68,n));col=mix(col,esm,smoothstep(.44,.72,n2));
   col=mix(col,turq,smoothstep(.48,.78,fb(d*3.+vec3(7.,1.,4.))));col=mix(col,indigo,smoothstep(.68,.88,n3)*.4);
   float dens=smoothstep(.3,.85,n2)*(.28+band*1.05)+smoothstep(.62,.9,n)*.18;
   float dust=smoothstep(.5,.74,fb(d*10.+5.))*band;
   vec3 o=col*dens*1.35+vec3(.2,.32,.3)*band*.07;o*=1.-dust*.7;
   o+=vec3(.25,.9,.6)*pow(smoothstep(.72,.95,n3),3.)*band*.4;
   gl_FragColor=vec4(o,1.);}` });
  const ns = new THREE.Scene(); ns.add(new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), nm));
  const rt = new THREE.WebGLCubeRenderTarget(MOB ? 512 : 1024, { type: THREE.HalfFloatType }); const cc = new THREE.CubeCamera(1, 1000, rt); cc.update(renderer, ns);
  pScene.background = rt.texture; nm.dispose();
  const N1 = Math.round(QP.stars * .3), N2 = QP.stars - N1, N = N1 + N2, p = new Float32Array(N * 3), c = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N);
  const bn = new THREE.Vector3(.32, 1, .4).normalize(), bU = new THREE.Vector3(1, 0, 0).cross(bn).normalize(), bV = bn.clone().cross(bU).normalize(), v = new THREE.Vector3();
  const tint = [[.6, 1, .82], [.55, .9, 1], [.8, .95, 1], [1, 1, 1], [.7, 1, .9], [.75, .85, 1]];
  for (let i = 0; i < N; i++) { const r = 900 + Math.random() * 1500; if (i < N1) v.randomDirection(); else { const a = Math.random() * 6.2832, h = (Math.random() + Math.random() + Math.random() - 1.5) * .13; v.copy(bU).multiplyScalar(Math.cos(a)).addScaledVector(bV, Math.sin(a)).addScaledVector(bn, h).normalize(); }
    p.set([v.x * r, v.y * r, v.z * r], i * 3); const t = tint[Math.floor(Math.pow(Math.random(), .8) * tint.length)], k = i < N1 ? .55 + Math.random() * .45 : .35 + Math.random() * .5;
    c.set([t[0] * k, t[1] * k, t[2] * k], i * 3); sz[i] = (i < N1 ? .8 : .5) + Math.pow(Math.random(), 4) * 4; ph[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  const st = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `attribute float aSize;attribute float aPh;uniform float uTime;varying vec3 vC;varying float vT;void main(){vC=color;vT=.7+.3*sin(uTime*(.5+aPh*2.5)+aPh*40.);
     vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,aSize*(520./-mv.z));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vC;varying float vT;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(vC,(exp(-d*d*9.)*.95+exp(-d*3.5)*.18)*vT);}` }));
  st.frustumCulled = false; pScene.add(st); }

/* ====== cámara del espacio ====== */
let enterFrom = new THREE.Vector3(), enterLook = new THREE.Vector3();
const SPD = { yaw: 0, pit: .2, vy: 0, vp: 0, id: null, x: 0, y: 0 };
const FOCO = { i: 0, k: 0, d: 11, t: new THREE.Vector3(), look: new THREE.Vector3(), tip: false };   // 0 planeta · 1 libro · 2 programas · 3 blog
const FOCOS = [null, 'libro', 'videos', 'blog'];
let CAMK = 1; if (window.Salto && Salto.llegada && Salto.llegada.activa) { CAMK = 7; Salto.alFrenar((e) => { CAMK = 1 + 6 * Math.pow(1 - e, 2.2); }); }
const lunaObj = (l) => l === 'libro' ? moonLibro : l === 'videos' ? holo : moonBlog;
function orbitDist() { const asp = innerWidth / innerHeight; return 10 / (.5 * Math.tan(21 * Math.PI / 180) * Math.min(1, asp)); }
function orbitCamPos(out) { const a = S.T * .025 + SPD.yaw, dist = CAMK * orbitDist(), cp = Math.cos(Math.atan(SPD.pit)), sp = Math.sin(Math.atan(SPD.pit)); return out.set(Math.sin(a) * dist * cp, dist * sp + Math.sin(S.T * .2) * .6, Math.cos(a) * dist * cp); }
$('intro').addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; SPD.down = { x: e.clientX, y: e.clientY }; if (LUNA.mode && LUNA.mode !== 'blog') return; SPD.id = e.pointerId; SPD.x = e.clientX; SPD.y = e.clientY; $('intro').setPointerCapture(e.pointerId); $('intro').style.cursor = 'grabbing'; });
$('intro').addEventListener('pointerup', (e) => { const d = SPD.down; SPD.down = null; if (!d || e.target.closest('button') || S.phase !== 'space') return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) lunaTap(e.clientX, e.clientY); });
$('intro').addEventListener('pointermove', (e) => { if (e.pointerId !== SPD.id) return; const dx = e.clientX - SPD.x, dy = e.clientY - SPD.y; SPD.x = e.clientX; SPD.y = e.clientY; if (LUNA.mode === 'blog') { LUNA.spin -= dx * .006; if (LUNA.active) portalActive(false); return; }
  SPD.vy = -dx * .006; SPD.vp = dy * .004; SPD.yaw += SPD.vy; SPD.pit = clamp(SPD.pit + SPD.vp, -.9, .95); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => $('intro').addEventListener(n, (e) => { if (e.pointerId === SPD.id) { SPD.id = null; $('intro').style.cursor = ''; } }));
let hovT = 0; $('intro').addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || LUNA.mode || S.phase !== 'space') return; const n = performance.now(); if (n - hovT < 120) return; hovT = n; const l = pickLuna(e.clientX, e.clientY); $('intro').style.cursor = l ? 'pointer' : ''; if (l) { const i = FOCOS.indexOf(l); if (FOCO.i !== i) FOCO.i = i; } });

function spaceUpdate(dt) {
  if (SPD.id === null) { SPD.yaw += SPD.vy; SPD.pit = clamp(SPD.pit + SPD.vp, -.9, .95); const k = Math.exp(-dt * 2.2); SPD.vy *= k; SPD.vp *= k; SPD.pit += (.2 - SPD.pit) * (1 - Math.exp(-dt * .25)); }
  planet.rotation.y += dt * .016; clouds.rotation.y += dt * .022;
  if (!LUNA.freeze) { LUNA.a1 += dt * .045; LUNA.a2 += dt * .03; LUNA.a3 += dt * .06; }
  moonLibro.position.set(Math.cos(LUNA.a1) * 27, 3 + Math.sin(LUNA.a1 * .7) * 5, Math.sin(LUNA.a1) * 27); moonLibro.rotation.y += dt * .03;
  holo.position.set(Math.cos(LUNA.a2) * 35, 8 + Math.sin(LUNA.a2 * .9) * 3, Math.sin(LUNA.a2) * 35);
  moonBlog.position.set(Math.cos(LUNA.a3) * 19.5, -2 + Math.sin(LUNA.a3 * 1.1) * 3, Math.sin(LUNA.a3) * 19.5); moonBlog.rotation.y += dt * .05;
  updateHolo(dt); ARCH.forEach((A) => A.update(dt));
  const asp = innerWidth / innerHeight;
  if (S.phase === 'space' && (LUNA.mode || LUNA.back)) lunaCam(dt);
  else if (S.phase === 'space') {
    orbitCamPos(pCam.position); enterLook.set(0, asp < 1 ? 2.5 : 1.5, 0);
    const fb = FOCOS[FOCO.i] ? lunaObj(FOCOS[FOCO.i]) : null; FOCO.k = damp(FOCO.k, fb ? 1 : 0, 2.4, dt);
    if (fb) { if (FOCO.k < .02) FOCO.t.copy(fb.position); else FOCO.t.lerp(fb.position, 1 - Math.exp(-dt * 4)); FOCO.d = damp(FOCO.d, fb === holo ? 13 : fb === moonBlog ? 9 : 12, 3, dt); }
    if (FOCO.k > .001) { tv2.copy(pCam.position).sub(FOCO.t).normalize().multiplyScalar(FOCO.d).add(FOCO.t); tv2.y += FOCO.d * .18; pCam.position.lerp(tv2, FOCO.k); FOCO.look.lerpVectors(enterLook, FOCO.t, FOCO.k); pCam.lookAt(FOCO.look); } else pCam.lookAt(enterLook);
    if (fb) { const v = tv.copy(fb.position).project(pCam), tip = $('moonTip'); tip.textContent = tt(FOCO.i === 1 ? 'moonLibro' : FOCO.i === 2 ? 'moonVideos' : 'moonBlog'); tip.style.left = ((v.x * .5 + .5) * innerWidth) + 'px'; tip.style.top = ((-v.y * .5 + .5) * innerHeight - innerHeight * .12) + 'px'; tip.classList.add('show'); FOCO.tip = true; }
    else if (FOCO.tip) { $('moonTip').classList.remove('show'); FOCO.tip = false; }
  } else if (S.phase === 'rise') {   // del bosque al espacio: la entrada, al revés
    S.riseT += dt / 3.2; const t = Math.min(1, S.riseT), e = t < .5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2;
    orbitCamPos(enterFrom); enterLook.set(0, asp < 1 ? 2.5 : 1.5, 0);
    const dest = tv.copy(enterFrom).normalize().multiplyScalar(10.25); pCam.position.lerpVectors(dest, enterFrom, e); pCam.lookAt(tv2.copy(enterLook).multiplyScalar(e));
    $('fade').style.opacity = 1 - sst(0, .35, t);
    if (t > .55) $('intro').classList.remove('gone'); if (t >= 1) S.phase = 'space';
  } else if (S.phase === 'dive') {   // caer al bosque
    S.diveT += dt / 3.4; const t = Math.min(1, S.diveT), e = t < .5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const dest = tv.copy(enterFrom).normalize().multiplyScalar(10.25); pCam.position.lerpVectors(enterFrom, dest, e); pCam.lookAt(tv2.copy(enterLook).multiplyScalar(1 - e));
    $('fade').style.opacity = sst(.55, 1, t); if (t >= 1 && !S.diving) { S.diving = true; $('load').classList.add('show'); setTimeout(startForest, 60); }
  }
}

/* ====== lunas: tocar, acercarse, abrir ====== */
const LUNA = { mode: null, t: 0, back: false, from: new THREE.Vector3(), q0: new THREE.Quaternion(), qT: new THREE.Quaternion(), lookFrom: new THREE.Vector3(), look: new THREE.Vector3(), a1: 0, a2: 2.2, a3: 4.1, freeze: false, eco: false, ecoT: 0, camT: new THREE.Vector3(), lookT: new THREE.Vector3(), pdir: new THREE.Vector3(), spin: 0, pk: 0, pOpen: false, active: false, arrived: false };
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m4 = new THREE.Matrix4();
function pickLuna(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, pCam); const h = ray.intersectObjects([hitLibro, hitVideos, hitBlog], false); return h.length ? h[0].object.userData.luna : null; }
function lunaTap(x, y) { if (LUNA.mode) return; const l = pickLuna(x, y); if (l) lunaStart(l); }
function portalDist() { const T = Math.min(1.12 * innerHeight, .98 * innerWidth), th = Math.tan(pCam.fov * Math.PI / 360); return 3.7 * 1.35 * innerHeight / (2 * th * T); }
function lunaStart(mode) {
  if (LUNA.mode || S.phase !== 'space') return; FOCO.i = 0; FOCO.k = 0; if (FOCO.tip) { $('moonTip').classList.remove('show'); FOCO.tip = false; }
  initAudio(); LUNA.mode = mode; LUNA.back = false; LUNA.t = 0; LUNA.arrived = false; LUNA.freeze = true; LUNA.from.copy(pCam.position); LUNA.q0.copy(pCam.quaternion);
  document.body.classList.add('luna'); chime(true);
  if (mode === 'blog') { LUNA.pdir.copy(pCam.position).sub(moonBlog.position).normalize(); LUNA.spin = 0; LUNA.pk = 0; }
  else { const A = mode === 'libro' ? ARCH_LIBRO : ARCH_VIDEOS; A.build(); A.sel(A.mainRow, 0, true); }
}
function lunaEnd() {
  if (!LUNA.mode) return; const m = LUNA.mode; if (m === 'blog') closePortal(); else (m === 'libro' ? ARCH_LIBRO : ARCH_VIDEOS).close();
  LUNA.mode = null; LUNA.back = true; LUNA.t = 0; LUNA.from.copy(pCam.position); pCam.getWorldDirection(tv); LUNA.lookFrom.copy(pCam.position).addScaledVector(tv, 25);
  setTimeout(() => { if (!LUNA.mode) document.body.classList.remove('luna'); }, 700); chime(false);
}
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function lunaCam(dt) {
  LUNA.t = Math.min(1, LUNA.t + dt / 1.8); const e = ease(LUNA.t);
  if (LUNA.mode === 'blog') { const c = moonBlog.position; if (LUNA.spin) { LUNA.pdir.applyAxisAngle(tv2.set(0, 1, 0), LUNA.spin); LUNA.spin = 0; }
    LUNA.camT.copy(c).addScaledVector(LUNA.pdir, portalDist());
    if (!LUNA.arrived) { pCam.position.lerpVectors(LUNA.from, LUNA.camT, e); _m4.lookAt(pCam.position, c, pCam.up); LUNA.qT.setFromRotationMatrix(_m4); pCam.quaternion.copy(LUNA.q0).slerp(LUNA.qT, Math.min(1, e * 1.4)); if (LUNA.t >= 1) { LUNA.arrived = true; openPortal(); } }
    else { pCam.position.lerp(LUNA.camT, 1 - Math.exp(-dt * 7.7)); pCam.lookAt(c); }
    updatePortal(dt);
  } else if (LUNA.mode) { const A = LUNA.mode === 'libro' ? ARCH_LIBRO : ARCH_VIDEOS; A.camTarget(LUNA.camT, LUNA.lookT); _m4.lookAt(LUNA.camT, LUNA.lookT, pCam.up); LUNA.qT.setFromRotationMatrix(_m4);
    if (!LUNA.arrived) { pCam.position.lerpVectors(LUNA.from, LUNA.camT, e); pCam.quaternion.copy(LUNA.q0).slerp(LUNA.qT, e); if (LUNA.t >= 1) { LUNA.arrived = true; A.open(); } }
    else { pCam.position.lerp(LUNA.camT, 1 - Math.exp(-dt * 4)); pCam.quaternion.slerp(LUNA.qT, 1 - Math.exp(-dt * 6)); }
  } else { orbitCamPos(LUNA.camT); LUNA.lookT.set(0, innerWidth < innerHeight ? 2.5 : 1.5, 0); pCam.position.lerpVectors(LUNA.from, LUNA.camT, e); LUNA.look.lerpVectors(LUNA.lookFrom, LUNA.lookT, e); pCam.lookAt(LUNA.look); if (LUNA.t >= 1) { LUNA.back = false; LUNA.freeze = false; } }
}
/* ahorro: con el portal abierto 4 s, Three.js casi se detiene y la página tiene prioridad */
function setEco(on) { if (LUNA.eco === on) return; LUNA.eco = on; bloom.enabled = !on && QP.bloom; renderer.setPixelRatio(on ? Math.min(PR, .6) : PR); resize(); }
function openPortal() { if (LUNA.mode !== 'blog') return; const f = $('portalF'); if (!f.src || f.src === 'about:blank') f.src = SITIOS.blog.url; LUNA.pOpen = true; LUNA.pk = 0; portalActive(false); $('portal').classList.add('open'); $('pBar').classList.add('open'); clearTimeout(LUNA.ecoT); LUNA.ecoT = setTimeout(() => { if (LUNA.mode === 'blog') setEco(true); }, 4000); }
function closePortal() { LUNA.pOpen = false; $('portal').classList.remove('open'); $('pBar').classList.remove('open'); clearTimeout(LUNA.ecoT); setEco(false); setTimeout(() => { if (!LUNA.pOpen) { $('portal').style.display = 'none'; $('portalF').src = 'about:blank'; } }, 700); }
function updatePortal(dt) { const P = $('portal'); if (!LUNA.pOpen) return; P.style.display = 'block'; LUNA.pk = damp(LUNA.pk, 1, 2.6, dt);
  const v = tv.copy(moonBlog.position).project(pCam), cx = (v.x * .5 + .5) * innerWidth, cy = (-v.y * .5 + .5) * innerHeight, d = pCam.position.distanceTo(moonBlog.position);
  const pr = (1.35 / d) * (innerHeight / (2 * Math.tan(pCam.fov * Math.PI / 360))), sz = pr * 2 * 1.9 * LUNA.pk;
  P.style.width = P.style.height = sz + 'px'; P.style.left = (cx - sz / 2) + 'px'; P.style.top = (cy - sz / 2) + 'px';
  const B = $('pBar'); B.style.left = cx + 'px'; B.style.top = Math.min(innerHeight - 56, cy + sz * .5 * .86) + 'px'; }
function portalActive(on) { LUNA.active = on; $('portalF').style.pointerEvents = on ? 'auto' : 'none'; $('pGlass').style.display = on ? 'none' : 'block'; $('portal').classList.toggle('active', on); }
let pClickT = null; $('pGlass').addEventListener('click', () => { if (pClickT) { clearTimeout(pClickT); pClickT = null; abrir(SITIOS.blog.url); } else pClickT = setTimeout(() => { pClickT = null; portalActive(true); }, 260); });
function abrir(url) { chime(true); const w = window.open(url, '_blank'); if (w) try { w.opener = null; } catch (_) {} }
$('pX').onclick = (e) => { e.stopPropagation(); lunaEnd(); }; $('pGo').onclick = (e) => { e.stopPropagation(); abrir(SITIOS.blog.url); }; $('pIdil').onclick = (e) => { e.stopPropagation(); abrir(SITIOS.idil.url); };

/* ====== archivos holográficos (CSS3D): el libro y los programas ====== */
let cssR = null;
function ensureCSS() { if (cssR) return; cssR = new CSS3DRenderer(); cssR.setSize(innerWidth, innerHeight); cssR.domElement.id = 'arch3d'; document.body.appendChild(cssR.domElement); }
function escH(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
const ICO = { play: '<svg viewBox="0 0 24 24"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>' };
const HPK = 2.5;   // las tarjetas se dibujan grandes y se achican en 3D: nítidas al acercarse
function Archivo(cfg) {
  const A = { cfg, scene: new THREE.Scene(), cards: [], rows: [], row: cfg.mainRow, col: 0, selI: -1, zoom: -1, oy: 0, op: .06, od: 0, ly: 0, vy: 0, vp: 0, drag: null, opened: false, k: 0, built: false, floor: null, hov: -1, moved: false, mainRow: cfg.mainRow };
  A.html = (r, it, i) => cfg.html(r, it, i);
  A.build = () => { if (A.built) return; A.built = true; ensureCSS();
    cfg.rows.forEach((R, r) => { const row = []; R.items.forEach((it, i) => { const el = document.createElement('article'); el.className = 'hp ' + R.cls; el.innerHTML = A.html(r, it, i) + '<i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i>';
      el.style.zoom = HPK; const wr = document.createElement('div'); wr.style.width = 'max-content'; wr.appendChild(el); const o = new CSS3DObject(wr); o.scale.setScalar(.0095 / HPK); A.scene.add(o); const idx = A.cards.length, card = { o, el, r, i, it, th: 0, s: 1 }; A.cards.push(card); row.push(idx);
      el.addEventListener('click', (ev) => { if (A.moved) return; const pl = ev.target.closest('.play'); if (pl) { ev.preventDefault(); ev.stopPropagation(); if (A.zoom !== idx) A.zoomTo(idx); cfg.play && cfg.play(card); return; }
        const a = ev.target.closest('a'); if (a) { ev.preventDefault(); ev.stopPropagation(); abrir(a.href); return; }
        ev.stopPropagation(); if (A.zoom !== idx) A.zoomTo(idx); });
      el.addEventListener('pointerenter', () => { A.hov = idx; }); el.addEventListener('pointerleave', () => { if (A.hov === idx) A.hov = -1; }); }); A.rows.push(row); });
    A.rows.forEach((row, r) => row.forEach((idx, k) => { A.cards[idx].th = k / row.length * 6.2832 + r * .17; }));
    const g = new THREE.Group(); for (let k = 1; k <= 4; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(k * 2.6 - .02, k * 2.6 + .02, 128), new THREE.MeshBasicMaterial({ color: k % 2 ? 0x9ff5a0 : 0x7fd7ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; g.add(m); }
    A.floor = g; pScene.add(g); };
  A.refresh = () => { A.cards.forEach((c) => { const z = c.el.classList.contains('zoom'), s = c.el.classList.contains('sel'); c.el.innerHTML = A.html(c.r, c.it, c.i) + '<i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i>'; }); };
  A.R = (r) => { const R = cfg.rows[r]; return { y: cfg.RS * Math.sin(R.lat), R: cfg.RS * Math.cos(R.lat), lat: R.lat }; };
  A.sel = (r, i, silent) => { A.row = r; const row = A.rows[r]; if (!row) return; A.col = (i % row.length + row.length) % row.length; const idx = row[A.col]; A.selI = idx;
    A.cards.forEach((c, k) => c.el.classList.toggle('sel', k === idx)); const c = A.cards[idx]; let t2 = c.th; while (t2 - A.oy > Math.PI) t2 -= 6.2832; while (A.oy - t2 > Math.PI) t2 += 6.2832; A.oy = t2; A.ly = A.R(r).y; A.op = .06; A.vy = A.vp = 0;
    if (!silent) bellNote(r * 3 + A.col); };
  A.near = (r, th) => { const row = A.rows[r]; let best = 0, bd = 9; row.forEach((idx, k) => { const d = Math.abs(Math.atan2(Math.sin(A.cards[idx].th - th), Math.cos(A.cards[idx].th - th))); if (d < bd) { bd = d; best = k; } }); return best; };
  A.step = (dr, dc) => { if (A.selI < 0) { A.sel(A.mainRow, A.near(A.mainRow, A.oy)); return; } let r = A.row, i = A.col + dc; if (dr) { r = clamp(A.row + dr, 0, A.rows.length - 1); i = A.near(r, A.cards[A.selI].th); }
    if (A.zoom >= 0) { const row = A.rows[r], col = (i % row.length + row.length) % row.length; A.zoomTo(row[col]); } else A.sel(r, i); };
  A.zoomTo = (idx) => { A.zoomK = 1; if (A.zoom >= 0 && A.zoom !== idx && cfg.stop) cfg.stop(A.cards[A.zoom]); A.zoom = idx; A.cards.forEach((c, k) => c.el.classList.toggle('zoom', k === idx)); if (idx >= 0) { const c = A.cards[idx]; if (A.selI !== idx) A.sel(c.r, c.i, true); chime(true); } };
  A.open = () => { A.build(); A.opened = true; cssR.domElement.classList.add('open'); $('archHud').classList.add('open'); $('aT').textContent = tt(cfg.title); $('aS').textContent = tt(cfg.sub); A.zoomTo(-1); A.selI = -1; A.cards.forEach((c) => c.el.classList.remove('sel')); A.ly = 0; A.op = .1; ARCH_ACTIVO = A; };
  A.close = () => { if (A.zoom >= 0 && cfg.stop) cfg.stop(A.cards[A.zoom]); A.opened = false; A.od = 0; A.selI = -1; A.zoomTo(-1); if (cssR) cssR.domElement.classList.remove('open'); $('archHud').classList.remove('open'); };
  A.fit = (el) => { const th = Math.tan(pCam.fov * Math.PI / 360), asp = innerWidth / innerHeight, sc = .0095 * 1.08 * 1.16; return Math.max(2.5, el.offsetHeight * sc / (2 * th), el.offsetWidth * sc / (2 * th * asp)); };
  A.camTarget = (camT, lookT) => { const c = cfg.center.position;
    if (A.zoom >= 0 && A.cards[A.zoom]) { const o = A.cards[A.zoom]; tv.set(0, 0, 1).applyQuaternion(o.o.quaternion); camT.copy(o.o.position).addScaledVector(tv, A.fit(o.el) * (A.zoomK || 1)); lookT.copy(o.o.position); return; }
    if (!A.od) A.od = innerWidth < innerHeight ? 22 : 17; lookT.set(c.x, c.y + A.ly * .9, c.z); const d = A.R(A.mainRow).R + A.od, cp = Math.cos(A.op);
    camT.set(lookT.x - Math.sin(A.oy) * cp * d, lookT.y + Math.sin(A.op) * d, lookT.z - Math.cos(A.oy) * cp * d); };
  A.update = (dt) => { A.k = damp(A.k, A.opened ? 1 : 0, 2.2, dt); if (!A.built) return; const c = cfg.center.position;
    if (A.floor) { A.floor.position.set(c.x, c.y - cfg.RS * .72, c.z); A.floor.rotation.y += dt * .03; A.floor.children.forEach((m) => m.material.opacity = A.k * .14); }
    if (A.k < .01 && !A.opened) { A.cards.forEach((cd) => { if (cd.el.style.opacity !== '0') { cd.el.style.opacity = '0'; cd.el.style.pointerEvents = 'none'; } }); return; }
    if (!A.drag && LUNA.arrived) { A.oy -= A.vy * .9; A.op = clamp(A.op + A.vp * .8, -.55, .75); A.vy *= Math.exp(-dt * 4); A.vp *= Math.exp(-dt * 4); }
    pCam.getWorldDirection(tv2); tv2.setY(0).normalize(); const cf = tv2.clone();
    A.cards.forEach((cd, k) => { const R = A.R(cd.r), sel = k === A.selI, zm = k === A.zoom, hv = k === A.hov && A.zoom < 0, rr = R.R * (.35 + .65 * A.k) + (sel ? .7 : hv ? .35 : 0) + Math.sin(S.T * .6 + k) * .05;
      const yk = (.35 + .65 * A.k) * (1 + (rr - R.R * (.35 + .65 * A.k)) / cfg.RS);
      cd.o.position.set(c.x - Math.sin(cd.th) * rr, c.y + R.y * yk + Math.sin(S.T * .5 + k * 1.3) * .08, c.z - Math.cos(cd.th) * rr); _e.set(-R.lat, cd.th + Math.PI, 0, 'YXZ'); cd.o.quaternion.setFromEuler(_e);
      tv.copy(cd.o.position).project(pCam); const gd = Math.hypot(tv.x * Math.min(1.6, innerWidth / innerHeight), tv.y), gz = tv.z < 1 && A.zoom < 0 ? Math.exp(-gd * gd / .16) : 0;
      cd.s = damp(cd.s, zm ? 1.08 : 1 + .13 * gz + (hv ? .16 : 0) + (sel ? .04 : 0), 7, dt); cd.o.scale.setScalar(.0095 / HPK * cd.s);
      tv.set(-Math.sin(cd.th), 0, -Math.cos(cd.th)); const facing = -tv.dot(cf);
      const vis = A.k * clamp((facing - .05) / .5, 0, 1) * (A.zoom >= 0 && !zm ? .16 : 1); cd.el.style.opacity = vis.toFixed(3); cd.el.style.pointerEvents = vis > .4 && A.k > .6 ? 'auto' : 'none'; }); };
  return A;
}
let ARCH_ACTIVO = null;
// el libro: tres anillos — la manada arriba, la metáfora al centro, las herramientas abajo
const FRAG_I = FRAG.filter((f) => f.k === 'idea'), FRAG_H = FRAG.filter((f) => f.k === 'herr');
const RUNAS = ['ᚱ', 'ᛟ', 'ᚨ', 'ᛉ', 'ᛞ', 'ᚦ', 'ᛇ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛒ', 'ᛏ', 'ᛁ', 'ᚹ', 'ᛊ', 'ᚷ'];
const glifo = (f) => RUNAS[FRAG.indexOf(f) % RUNAS.length];
const ARCH_LIBRO = Archivo({ center: moonLibro, RS: 11.2, mainRow: 1, title: 'libroT', sub: 'libroS',
  rows: [{ lat: .5, cls: 'w0', items: MANADA }, { lat: 0, cls: 'w1', items: FRAG_I }, { lat: -.5, cls: 'w2', items: FRAG_H }],
  html: (r, it, i) => {
    if (r === 0) return `<div class="glyph" style="font-size:44px;letter-spacing:.06em">${escH(it.n[0])}</div><header><h3>${escH(it.n)}</h3><small>${escH(L(it.s))}</small></header><div class="hb"><p>${escH(L(it.d))}</p><blockquote>${escH(L(it.q))}</blockquote></div>`;
    const f = it, k = f.k === 'idea' ? tt('idea') : tt('herr'), nota = f.k === 'idea' ? `<h4>${tt('mirar')}</h4><p>${escH(L(f.n))}</p>` : `<h4>${tt('practica')}</h4><p>${escH(L(f.p))}</p>`;
    return `<div class="glyph">${glifo(f)}</div><span class="n">${k}</span><header><h3>${escH(L(f.t))}</h3><small>${escH(L(f.cap))}</small></header><div class="hb"><blockquote>«${escH(L(f.q))}»</blockquote>${nota}</div>`;
  } });
// los programas: un anillo con los ocho, y arriba los caminos de Giorgio
const CAMINOS = [{ u: SITIOS.canal.url, t: SITIOS.canal.nombre, g: '▶' }, { u: SITIOS.blog.url, t: SITIOS.blog.nombre, g: '✎' }, { u: SITIOS.idil.url, t: SITIOS.idil.nombre, g: '❦' }];
const fecha = (f) => { const [y, m, d] = f.split('-'); const M = LANG === 'es' ? ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return `${+d} ${M[+m - 1]} ${y}`; };
const ARCH_VIDEOS = Archivo({ center: holo, RS: 10.4, mainRow: 1, title: 'videosT', sub: 'videosS',
  rows: [{ lat: .55, cls: 'w0', items: CAMINOS }, { lat: 0, cls: 'wv', items: VIDEOS }],
  html: (r, it, i) => {
    if (r === 0) return `<div class="glyph">${it.g}</div><header><h3>${escH(L(it.t))}</h3></header><footer><a class="cta" href="${it.u}" target="_blank" rel="noopener">↗</a></footer>`;
    return `<div class="ph vid" style="background-image:url('https://i.ytimg.com/vi/${it.id}/hqdefault.jpg')"><span class="n">${String(i + 1).padStart(2, '0')}</span><button class="play" aria-label="${tt('play')}">${ICO.play}</button></div>
      <header><h3>${escH(L(it.t))}</h3><small>${fecha(it.f)} · ${it.dur}</small></header>
      <div class="hb"><h4>${tt('esencia')}</h4><p>${escH(L(it.e))}</p><h4>${tt('desc')}</h4><p>${escH(L(it.d))}</p></div>
      <footer><button class="cta trx" data-v="${i}">${tt('transcripcion')}</button><a href="https://www.youtube.com/watch?v=${it.id}" target="_blank" rel="noopener">${tt('youtube')} ↗</a></footer>`;
  },
  play: (card) => { const ph = card.el.querySelector('.ph'); if (!ph || ph.querySelector('iframe')) return; const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${card.it.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=1&cc_lang_pref=${LANG}&hl=${LANG}`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = L(card.it.t); ph.appendChild(f); ph.querySelector('.play')?.remove(); duck(true); },
  stop: (card) => { const f = card.el.querySelector('.ph iframe'); if (f) { card.el.querySelector('.ph').innerHTML = `<span class="n">${String(card.i + 1).padStart(2, '0')}</span><button class="play" aria-label="${tt('play')}">${ICO.play}</button>`; duck(false); } } });
const ARCH = [ARCH_LIBRO, ARCH_VIDEOS];
function updateHolo(dt) { const k = ARCH_VIDEOS.k; holoCore.material.uniforms.uOpen.value = k; holo.rotation.y += dt * .12; holoRings.forEach((r, i) => { r.rotation.z += dt * (.2 + i * .13) * (i % 2 ? -1 : 1); r.rotation.x += dt * .05; }); holoTiles.rotation.y -= dt * .22; holoTiles.visible = k < .5; }
// arrastrar, rueda y pellizco dentro del archivo
addEventListener('pointerdown', (e) => { const A = ARCH_ACTIVO; if (!A || !A.opened || !cssR || !cssR.domElement.contains(e.target)) return; if (A.zoom >= 0 && e.target.closest('.hb,iframe')) return; A.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; A.moved = false; }, true);
addEventListener('pointermove', (e) => { const A = ARCH_ACTIVO; if (!A || !A.drag || e.pointerId !== A.drag.id) return; const dx = e.clientX - A.drag.x, dy = e.clientY - A.drag.y; A.drag.x = e.clientX; A.drag.y = e.clientY;
  if (Math.hypot(e.clientX - A.drag.x0, e.clientY - A.drag.y0) > 8) { if (!A.moved && A.zoom >= 0) A.zoomTo(-1); A.moved = true; }
  if (A.moved) { const k = (pCam.fov / 58) * .0042 * (innerWidth < 700 ? 1.5 : 1); A.oy -= dx * k * .9; A.op = clamp(A.op + dy * k * .8, -.55, .75); A.vy = dx * k; A.vp = dy * k; } });
addEventListener('pointerup', (e) => { const A = ARCH_ACTIVO; if (A && A.drag && e.pointerId === A.drag.id && !A.moved && A.opened && !e.target.closest('.hp')) { if (A.zoom >= 0) A.zoomTo(-1); else $('aX').click(); }   // un toque en el espacio vacío: salir
  if (A && A.drag && e.pointerId === A.drag.id) { A.drag = null; setTimeout(() => { A.moved = false; }, 30); } });
addEventListener('wheel', (e) => { const A = ARCH_ACTIVO; if (!A || !A.opened || !cssR || !cssR.domElement.contains(e.target)) return;
  if (A.zoom >= 0) { const hb = e.target.closest('.hb'); if (hb && hb.scrollHeight > hb.clientHeight + 2 && ((e.deltaY > 0 && hb.scrollTop + hb.clientHeight < hb.scrollHeight - 1) || (e.deltaY < 0 && hb.scrollTop > 0))) return;
    e.preventDefault(); A.zoomK = clamp((A.zoomK || 1) + e.deltaY * .0016, .8, 2.4); if (A.zoomK >= 2.35 && e.deltaY > 0) A.zoomTo(-1); return; }
  e.preventDefault(); A.od = clamp((A.od || 17) + e.deltaY * .012, 3, 28); }, { passive: false });
{ let pin = null; addEventListener('touchmove', (e) => { const A = ARCH_ACTIVO; if (!A || !A.opened || e.touches.length !== 2) return; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pin) { if (A.zoom >= 0) A.zoomK = clamp((A.zoomK || 1) * (pin / d), .8, 2.4); else A.od = clamp(A.od * (pin / d), 3, 28); } pin = d; }, { passive: true }); addEventListener('touchend', () => { pin = null; }); }
$('aX').onclick = () => { const A = ARCH_ACTIVO; if (A && A.zoom >= 0) A.zoomTo(-1); else lunaEnd(); };
$('aL').onclick = () => ARCH_ACTIVO && ARCH_ACTIVO.step(0, -1); $('aR').onclick = () => ARCH_ACTIVO && ARCH_ACTIVO.step(0, 1);
$('aU').onclick = () => ARCH_ACTIVO && ARCH_ACTIVO.step(-1, 0); $('aD').onclick = () => ARCH_ACTIVO && ARCH_ACTIVO.step(1, 0);
$('aZ').onclick = () => { const A = ARCH_ACTIVO; if (!A) return; if (A.zoom >= 0) A.zoomTo(-1); else if (A.selI >= 0) A.zoomTo(A.selI); else A.step(0, 0); };
$('sLibro').onclick = () => lunaStart('libro'); $('sVideos').onclick = () => lunaStart('videos'); $('sBlog').onclick = () => lunaStart('blog');
