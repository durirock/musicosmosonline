/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// espacio.js: el planeta desde lejos, hecho con las mismas manos que Yemanyá y Lobos: la misma luz, la misma
// atmósfera, los mismos tamaños y las mismas órbitas. Cuatro lunas giran de verdad alrededor del planeta,
// pasan por delante y por detrás, y cada una guarda una web original (las abre lunas.js).
import { THREE, sin, cos, PI, min, max, exp, V, CAL, damp } from './base.js';
import { R } from './render.js';
export const ESPA = new THREE.Scene(); export const camE = new THREE.PerspectiveCamera(42, 1, .1, 4000);
const Te = { value: 0 }, uL = { value: V(1, .42, .72).normalize() };

/* ruido y vértices: los de Lobos y Yemanyá, con azar entero para que ninguna tarjeta gráfica deje costuras */
const PN = `float h3(vec3 p){uvec3 q=uvec3(ivec3(floor(p+.5))+20011);q=q*1664525u+1013904223u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;q^=q>>16u;q.x+=q.y*q.z;return float(q.x>>8u)/16777216.;}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.02+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
const PVx = 'varying vec3 vN;varying vec3 vP;varying vec3 vV;void main(){vP=position;vec4 wp=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}';
const esfera = (r, a, b, f, o = {}, u = {}) => new THREE.Mesh(new THREE.SphereGeometry(r, a, b), new THREE.ShaderMaterial({ uniforms: { uTime: Te, uL, ...u }, vertexShader: PVx, fragmentShader: `uniform float uTime;uniform vec3 uL;varying vec3 vN;varying vec3 vP;varying vec3 vV;${PN}\nvoid main(){${f}}`, ...o }));
const VELO = { transparent: true, depthWrite: false }, SUMA = { ...VELO, blending: THREE.AdditiveBlending };
/* halo: un velo de luz siempre de frente, que cae suave hasta cero */
const halo = (c, s, k = 1) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { C: { value: V(...c).multiplyScalar(k) }, s: { value: s } }, vertexShader: 'varying vec2 u;uniform float s;void main(){u=uv*2.-1.;vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);q.xy+=position.xy*s;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 u;uniform vec3 C;void main(){float d=min(length(u),1.),e=1.-smoothstep(.36,1.,d);gl_FragColor=vec4(C*e*e,1.);}', ...SUMA })); q.renderOrder = -1; return q; };

/* cada mapa se hornea una vez en un cubo: mucho más detalle que calculándolo en cada cuadro, y casi gratis */
function hornear(tam, f) {
  const rt = new THREE.WebGLCubeRenderTarget(tam, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), s = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vD;${PN}
  float fn(vec3 p,int o){float s=0.,a=.5,t=0.;for(int i=0;i<o;i++){s+=a*n3(p);t+=a;p=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64)*p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s/t;}
  float cr(vec3 p,int o){float a=.5,r=0.,t=0.,w=1.;for(int i=0;i<o;i++){float n=1.-abs(n3(p)*2.-1.);n*=n;r+=a*n*w;t+=a;w=clamp(n*1.6,0.,1.);p=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64)*p*2.1+1.7;a*=.55;}return r/t;}
  void main(){vec3 d=normalize(vD);${f}}` });
  const e = new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), m); s.add(e); new THREE.CubeCamera(1, 1000, rt).update(R, s); m.dispose(); e.geometry.dispose(); return { value: rt.texture };
}
const TA = [512, 768, 1024][CAL.q];
/* tierra: r altura · g humedad · b flor · a red de ki */
const tT = hornear(TA, `vec3 p=d*1.5+vec3(4.3,1.2,7.6),k=vec3(fn(p+1.7,5),fn(p+9.2,5),fn(p+5.1,5))-.5,q=p+k*1.3;float c=fn(q,10),t=smoothstep(.49,.60,c),a=c+cr(q*2.8+k,8)*.13*t;
  float hu=fn(p*2.2+k*2.4+8.,8),fl=smoothstep(.50,.66,fn(p*2.9+k*3.+21.,8)*.72+fn(d*34.,4)*.28);gl_FragColor=vec4(a,hu,fl,pow(cr(d*5.8+k*1.5+2.,5),3.2));`);
/* nubes: remolinos suaves. r densidad · g velo alto */
const tN = hornear(TA, `vec3 s=d;for(int i=0;i<6;i++){float f=float(i),g0=mod(f,2.)*2.-1.;vec3 c=normalize(vec3(sin(f*2.4+.6),g0*(.35+.08*f),cos(f*2.4+.6)));float e=1.-dot(d,c),g=g0*2.3*exp(-e*(24.+f*5.));s=s*cos(g)+cross(c,s)*sin(g)+c*dot(c,s)*(1.-cos(g));}
  vec3 q=s*vec3(1.9,3.,1.9)+3.3,k=vec3(fn(q,5),fn(q+4.1,5),fn(q+8.3,5))-.5;float a=fn(q+k*1.5,9),b=fn(s*9.+k*3.,6);gl_FragColor=vec4(smoothstep(.590,.84,a*.76+b*.26+.05*sin(s.y*9.+k.x*3.)),pow(fn(s*vec3(3.,11.,3.)+k*4.,6),2.2)*smoothstep(.4,.62,fn(s*1.7+5.,4)),0.,1.);`);

/* ═══ el planeta: mar hondo, praderas de jade, bosques en flor y cordillera; de noche, el ki de quienes practican ═══ */
const gi = { value: new THREE.Matrix3() }, gn = { value: new THREE.Matrix3() };
export const planeta = esfera(10, 160, 80, `vec3 n=normalize(vN),v=normalize(vV),d=normalize(vP);vec4 t=texture(tT,d);
   vec3 ta=normalize(cross(d,vec3(.02,1.,.01))),tb=cross(d,ta);float e=${(2.6 / TA).toFixed(5)};vec2 g=vec2(texture(tT,d+ta*e).r-texture(tT,d-ta*e).r,texture(tT,d+tb*e).r-texture(tT,d-tb*e).r)/e;
   float w=t.r,land=smoothstep(.498,.506,w),mt=smoothstep(.635,.72,w),pe=min(length(g)*.35,1.);
   float snow=clamp(smoothstep(.735,.80,w+abs(d.y)*.06)+smoothstep(.84,.90,abs(d.y)+(w-.5)*.35+(t.g-.5)*.2),0.,1.);
   vec3 sea=mix(vec3(.004,.012,.055),vec3(.010,.055,.170),smoothstep(.36,.47,w));sea=mix(sea,vec3(.030,.270,.360),pow(smoothstep(.455,.502,w),2.));
   vec3 fo=mix(vec3(.190,.165,.075),vec3(.020,.105,.055),smoothstep(.40,.56,t.g));fo=mix(fo,vec3(.012,.060,.045),smoothstep(.56,.70,t.g));
   fo=mix(fo,vec3(.480,.150,.260),t.b*.62*(1.-mt)*smoothstep(.40,.52,t.g));fo=mix(fo,vec3(.130,.105,.130)*(.7+.6*t.g),clamp(mt+pe*.35,0.,1.)*.85);fo=mix(fo,vec3(.780,.830,.920),snow);
   vec3 col=mix(sea,fo,land),m=normalize(n-gn*(ta*g.x+tb*g.y)*.15*land);
   float s=dot(n,uL),dif=max(dot(m,uL),0.)*smoothstep(-.06,.10,s),term=smoothstep(-.15,.25,s),nv=max(dot(n,v),0.);
   vec3 qs=normalize(gi*normalize(n+uL*.018));float som=texture(tN,qs).r;
   vec3 hv=normalize(uL+v);float nh=max(dot(n,hv),0.),spec=(pow(nh,40.)*.16+pow(nh,300.)*.34)*(1.-land),fr=pow(1.-nv,2.6);
   vec3 sol=mix(vec3(1.,.52,.34),vec3(1.,.97,.93),smoothstep(-.02,.32,s));
   vec3 c=col*(dif*sol*2.3*(1.-som*.62)+vec3(.05,.07,.13)*(.45+.55*term))+sol*spec*term*(1.-som*.8)+mix(vec3(.80,.30,.72),vec3(.26,.52,1.),term)*fr*.50*(.25+.75*term);
   float night=smoothstep(.12,-.20,s),ola=.6+.4*sin(uTime*.5-d.y*5.+t.g*9.);
   vec3 q=d*80.,id=floor(q);float ch=0.;for(int i=0;i<8;i++){vec3 k=id+vec3(i&1,(i>>1)&1,(i>>2)&1),z=q-(k+.2+.6*vec3(h3(k+3.),h3(k+17.),h3(k+41.)));ch+=exp(-dot(z,z)*22.)*step(.52,h3(k+77.))*(.35+1.2*h3(k+5.));}
   vec3 kc=mix(vec3(.10,.55,1.),vec3(1.,.24,.58),smoothstep(.42,.58,t.b+.5*(t.g-.5)+.25*d.x));
   c+=(kc*smoothstep(.10,.62,t.a)*.55*(land*.7+.3)*ola+mix(kc,vec3(1.,.82,.55),.7)*ch*land*smoothstep(.44,.60,t.g)*1.6)*night*(1.-snow*.6)*(1.-som*.6);
   gl_FragColor=vec4(c,1.);`, {}, { tT, tN, gi, gn }); planeta.material.fragmentShader = 'uniform samplerCube tT,tN;uniform mat3 gi,gn;' + planeta.material.fragmentShader; ESPA.add(planeta);
const nubes = esfera(10.12, 128, 64, `vec3 d=normalize(vP),n=normalize(vN);vec4 t=texture(tN,d);float s=dot(n,uL),a=clamp(t.r*1.02+t.g*.20,0.,1.),l=smoothstep(-.12,.5,s);
  vec3 L2=normalize(uL*gn);float cu=clamp(1.-(texture(tN,normalize(d+L2*.014)).r*.55+texture(tN,normalize(d+L2*.032)).r*.5)*.62,0.,1.);
  vec3 sol=mix(vec3(1.,.50,.36),vec3(1.,.98,.97),smoothstep(-.02,.34,s));gl_FragColor=vec4(sol*l*(.20+.72*cu)+vec3(.045,.050,.110)*(.4+l),a*.92);`, VELO, { tN, gn: { value: new THREE.Matrix3() } }); nubes.material.fragmentShader = 'uniform samplerCube tN;uniform mat3 gn;' + nubes.material.fragmentShader; ESPA.add(nubes);
/* el aire: grueso y luminoso junto a la tierra, y se apaga suave hacia afuera, sin borde. a: radio del suelo, b: hasta dónde llega */
const AIRE = (a, b, dia, noche, k) => `vec3 n=normalize(vN);float nv=max(dot(n,normalize(vV)),0.),h=(${b.toFixed(2)}*sqrt(1.-nv*nv)-${a.toFixed(2)})/${(b - a).toFixed(2)},f=h>0.?pow(1.-min(h,1.),2.6):exp(h*${(3.4).toFixed(1)}),s=dot(n,uL);
  gl_FragColor=vec4(mix(vec3(${noche}),vec3(${dia}),smoothstep(-.30,.35,s))*f*(.10+.90*smoothstep(-.45,.55,s))*${k.toFixed(2)},1.);`;
const aire = esfera(11.5, 128, 64, AIRE(10, 11.5, '.30,.60,1.', '.80,.24,.62', .78), SUMA); ESPA.add(aire);
ESPA.add(halo([.060, .088, .200], 44));

/* ═══ las dos hebras: una estela fina de luz alrededor del planeta ═══ */
const hebras = (() => {
  const n = [1400, 2600, 4200][CAL.q], p = new Float32Array(n * 3), a = new Float32Array(n), c = new Float32Array(n * 3), T = [[.12, .74, 1], [1, .20, .50], [.22, .92, .50]];
  for (let i = 0; i < n; i++) { a[i] = Math.random(); c.set(T[i % 9 === 8 ? 2 : i % 2], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 1)); g.setAttribute('co', new THREE.BufferAttribute(c, 3));
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uTime: Te }, ...SUMA,
    vertexShader: `attribute float aS;attribute vec3 co;uniform float uTime;varying float vA;varying vec3 vC;void main(){float k=fract(aS*977.3),ang=aS*6.2831+uTime*(.05+k*.03),la=co.r>co.g?0.:3.1416;float r=14.8+sin(ang*3.+la)*.45+(k-.5)*1.5;
      vec3 p=vec3(cos(ang)*r,cos(ang*3.+la)*.40+(fract(aS*311.7)-.5)*.5,sin(ang)*r);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min((1.+2.*pow(fract(aS*613.1),3.))*80./-mv.z,5.);vA=(.20+.55*fract(aS*431.7))*(.6+.4*sin(uTime*2.+aS*50.));vA*=smoothstep(6.,20.,-mv.z);vC=co;}`,
    fragmentShader: 'varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC*1.6,pow(1.-d*2.,1.5)*vA);}' }));
  o.rotation.set(.34, 0, -.20); o.frustumCulled = false; ESPA.add(o); return o;
})();

/* ═══ las lunas ═══ */
const G = (...x) => { const g = new THREE.Group(); g.add(...x); ESPA.add(g); return g; };
const veloL = (a, b, dia, noche) => esfera(b, 64, 32, AIRE(a, b, dia, noche, .62), SUMA);
/* 0 · la primera web: una luna llena de cráteres, pálida y azulada */
const l0 = esfera(2, 96, 48, `vec3 n=normalize(vN),v=normalize(vV),d=normalize(vP);float m=smoothstep(.45,.62,fb(d*2.2+3.)),cr=0.;
   for(int i=0;i<2;i++){vec3 g=d*(6.+float(i)*9.),id=floor(g),f=fract(g)-.5;float hh=h3(id+float(i)*7.),r=.18+.2*hh,dd=length(f);cr+=step(.62,hh)*(smoothstep(r,r*.7,dd)*-.25+smoothstep(r*1.25,r,dd)*smoothstep(r*.9,r*1.1,dd)*.3);}
   vec3 col=mix(vec3(.80,.85,.92),vec3(.40,.47,.60),m)*(1.+cr)*(.85+.3*fb(d*14.));float s=dot(n,uL),dif=max(s,0.)*.85+.16,fr=pow(1.-max(dot(n,v),0.),3.);
   gl_FragColor=vec4(col*dif+vec3(.55,.78,1.)*fr*.5*(.35+.65*smoothstep(-.3,.4,s)),1.);`);
/* las otras tres son mundos pequeños: los mapas del planeta grande vistos desde otro lado y con otra materia */
const mundo = (r, gira, cuerpo) => { const m = esfera(r, 96, 64, `vec3 n=normalize(vN),v=normalize(vV),d=normalize(vP),dg=GR*d;vec4 t=texture(tT,dg);
   vec3 ta=normalize(cross(dg,vec3(.02,1.,.01))),tb=cross(dg,ta);float e=.006;vec2 g=vec2(texture(tT,dg+ta*e).r-texture(tT,dg-ta*e).r,texture(tT,dg+tb*e).r-texture(tT,dg-tb*e).r)/e;vec3 gw=gn*(transpose(GR)*(ta*g.x+tb*g.y));
   float w=t.r,s=dot(n,uL),term=smoothstep(-.18,.25,s),nv=max(dot(n,v),0.),fr=pow(1.-nv,2.6),nh=max(dot(n,normalize(uL+v)),0.);vec3 sol=mix(vec3(1.,.55,.38),vec3(1.,.97,.94),smoothstep(-.02,.32,s)),c;
   ${cuerpo}gl_FragColor=vec4(c,1.);`, {}, { tT, gn: { value: new THREE.Matrix3() } }); m.material.fragmentShader = `uniform samplerCube tT;uniform mat3 gn;const mat3 GR=mat3(${cos(gira[0]).toFixed(4)},${sin(gira[0]).toFixed(4)},0.,${(-sin(gira[0])).toFixed(4)},${cos(gira[0]).toFixed(4)},0.,0.,0.,1.)*mat3(1.,0.,0.,0.,${cos(gira[1]).toFixed(4)},${sin(gira[1]).toFixed(4)},0.,${(-sin(gira[1])).toFixed(4)},${cos(gira[1]).toFixed(4)});` + m.material.fragmentShader; m.onBeforeRender = () => { m.material.uniforms.gn.value.setFromMatrix4(m.matrixWorld); }; return m; };
const nubesL = (r, tinte, k) => { const m = esfera(r, 64, 48, `vec3 d=normalize(vP).zxy,n=normalize(vN);vec4 t=texture(tN,d);float s=dot(n,uL),l=smoothstep(-.12,.5,s);gl_FragColor=vec4(vec3(${tinte})*(l*.80+.03),clamp(t.r+t.g*.25,0.,1.)*${k});`, VELO, { tN }); m.material.fragmentShader = 'uniform samplerCube tN;' + m.material.fragmentShader; return m; };
/* 1 · la segunda web: mares de amatista e islas de cuarzo, con sus nubes y su aire */
const l1 = mundo(1.6, [1.1, .7], `float land=smoothstep(.498,.506,w);vec3 mar=mix(vec3(.016,.006,.070),vec3(.075,.020,.230),smoothstep(.36,.47,w));mar=mix(mar,vec3(.330,.110,.560),pow(smoothstep(.45,.502,w),2.));
   vec3 ti=mix(vec3(.060,.022,.130),vec3(.300,.150,.400),t.g*.5+smoothstep(.56,.76,w)*.6),k=mix(mar,ti,land),M=normalize(n-gw*.11*land);
   c=k*(max(dot(M,uL),0.)*smoothstep(-.06,.10,s)*sol*2.3+.10)+sol*(pow(nh,60.)*.25+pow(nh,300.)*.7)*(1.-land)*term+mix(vec3(.35,.14,.75),vec3(.62,.40,1.),term)*fr*.45*(.25+.75*term)+vec3(.55,.30,1.)*smoothstep(.12,.6,t.a)*(1.-term)*.35;`);
const n1 = nubesL(1.63, '1.,.93,1.', '.85');
/* 2 · la web oficial: roca negra y luz dorada que respira en las grietas */
const l2 = mundo(1.5, [2.4, 1.9], `vec3 k=mix(vec3(.030,.022,.020),vec3(.150,.105,.080),smoothstep(.40,.70,w)*.7+t.g*.3),M=normalize(n-gw*.20);float g2=smoothstep(.10,.60,t.a),re=.65+.35*sin(uTime*.6+t.g*14.);
   c=k*(max(dot(M,uL),0.)*smoothstep(-.06,.10,s)*sol*2.4+.06)+mix(vec3(.80,.16,.02),vec3(1.,.66,.24),g2)*pow(g2,1.4)*re*1.15+vec3(1.,.42,.12)*fr*.22*(.3+.7*term);`);
/* 3 · el libro de visitas: la raíz. Musgo, agua clara y luces pequeñas donde alguien escribió */
const l3 = mundo(1.35, [.5, 2.8], `float land=smoothstep(.470,.480,w);vec3 mar=mix(vec3(.004,.034,.040),vec3(.020,.200,.190),pow(smoothstep(.36,.475,w),2.)),ti=mix(vec3(.080,.115,.035),vec3(.010,.060,.028),smoothstep(.40,.62,t.g));ti=mix(ti,vec3(.420,.170,.260),t.b*.4);
   vec3 k=mix(mar,ti,land),M=normalize(n-gw*.12*land);c=k*(max(dot(M,uL),0.)*smoothstep(-.06,.10,s)*sol*2.4+.09)+sol*(pow(nh,60.)*.25+pow(nh,300.)*.7)*(1.-land)*term+mix(vec3(.10,.45,.42),vec3(.35,.95,.62),term)*fr*.40*(.25+.75*term);
   vec3 q=dg*26.,id=floor(q),f=fract(q)-.5;c+=vec3(.75,1.,.70)*step(.80,h3(id))*exp(-dot(f,f)*30.)*land*(1.-term)*1.1;`);
const n3 = nubesL(1.375, '.96,1.,.97', '.75');
export const RL = [2, 1.6, 1.5, 1.35];
export const SATS = [G(l0, halo([.075, .105, .155], 8)), G(l1, n1, veloL(1.6, 1.9, '.60,.38,1.', '.36,.14,.85'), halo([.085, .040, .165], 6.6)), G(l2, halo([.095, .036, .008], 6.4)), G(l3, n3, veloL(1.35, 1.58, '.36,.95,.66', '.08,.50,.46'), halo([.028, .115, .066], 5.6))];
/* órbitas alrededor del planeta: radio, altura, vaivén, ritmo del vaivén, velocidad y ángulo de partida */
export const ORB = [[24.1, 3.6, 1.8, .7, .045, .25], [20.4, 1.8, 1.5, 1.1, .058, 3.05], [34, 6.4, 1.2, .9, .031, 4.10], [17, .6, 1.8, 1.3, .070, 5.10]];
const ang = ORB.map((o) => o[5]);

/* ═══ fondo: nebulosa horneada en un cubo y estrellas que titilan, con la franja de la galaxia ═══ */
{ ESPA.background = hornear([512, 768, 1024][CAL.q], `vec3 bn=normalize(vec3(.32,1.,.40));float db=dot(d,bn),band=exp(-db*db*7.);
   float n=fn(d*2.1+11.,6),n2=fn(d*4.3+n*1.9,7),n4=fn(d*8.5+n2*1.3+3.,6);
   vec3 col=mix(vec3(.020,.024,.110),vec3(.022,.110,.300),smoothstep(.32,.68,n));col=mix(col,vec3(.170,.045,.300),smoothstep(.44,.72,n2));
   col=mix(col,vec3(.300,.055,.200),smoothstep(.50,.78,fn(d*3.+vec3(7.,1.,4.),6)));col=mix(col,vec3(.016,.260,.290),smoothstep(.62,.84,n4)*.45);
   float dens=smoothstep(.30,.85,n2)*(.22+band*1.05)+smoothstep(.62,.9,n)*.15,dust=smoothstep(.48,.72,fn(d*10.+5.,6))*band;
   vec3 o=col*dens*1.35+vec3(.24,.22,.36)*band*.05;o*=1.-dust*.75;o+=vec3(1.,.45,.75)*pow(smoothstep(.70,.95,n4),3.)*band*.35;gl_FragColor=vec4(o,1.);`).value;
  const N1 = 2400, N = N1 + [2600, 4500, 9000][CAL.q], p = new Float32Array(N * 3), c = new Float32Array(N * 3), z = new Float32Array(N * 2), bn = V(.32, 1, .40).normalize(), bU = V(1, 0, 0).cross(bn).normalize(), bV = bn.clone().cross(bU).normalize(), v = V(), r = Math.random;
  const tint = [[.62, .82, 1], [.80, .90, 1], [1, .84, .94], [1, 1, 1], [.82, .74, 1], [1, .90, .80]];
  for (let i = 0; i < N; i++) { const d = 900 + r() * 1500; if (i < N1) v.randomDirection(); else { const a = r() * 2 * PI, h = (r() + r() + r() - 1.5) * .13; v.copy(bU).multiplyScalar(cos(a)).addScaledVector(bV, sin(a)).addScaledVector(bn, h).normalize(); }
    p.set([v.x * d, v.y * d, v.z * d], i * 3); const t = tint[Math.floor(Math.pow(r(), .8) * tint.length)], k = i < N1 ? .55 + r() * .45 : .35 + r() * .5; c.set([t[0] * k, t[1] * k, t[2] * k], i * 3); z.set([(i < N1 ? .8 : .5) + Math.pow(r(), 4) * 4, r()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('co', new THREE.BufferAttribute(c, 3)); g.setAttribute('aZ', new THREE.BufferAttribute(z, 2));
  const st = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uTime: Te }, ...SUMA,
    vertexShader: 'attribute vec2 aZ;attribute vec3 co;uniform float uTime;varying vec3 vC;varying float vT;void main(){vC=co;vT=.7+.3*sin(uTime*(.5+aZ.y*2.5)+aZ.y*40.);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.5,aZ.x*(1150./length(mv.xyz)));gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec3 vC;varying float vT;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(vC,(exp(-d*d*9.)*.95+exp(-d*3.5)*.18)*vT);}' }));
  st.frustumCulled = false; st.renderOrder = -2; ESPA.add(st); }

/* ═══ el título: la animación original de la intro de 2004, sacada del SWF (media/titulo.mp4).
   Si el video no llega, queda el título en tinta dibujado en vivo ═══ */
export const VID = { v: document.createElement('video'), ok: 0, no: 0 }; { const v = VID.v; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.addEventListener('playing', () => { VID.ok = 1; }); v.addEventListener('error', () => { VID.no = 1; }); setTimeout(() => { VID.no = 1; }, 5000); v.src = new URL('../media/titulo.mp4', import.meta.url).href; const da = () => { if (VID.va && !document.hidden) v.play().catch(() => { }); }; VID.mueve = (s) => { VID.va = s; s ? da() : v.pause(); }; VID.mueve(true); addEventListener('pointerdown', da); document.addEventListener('visibilitychange', da); }
const RU = 'precision highp float;' + PN.replace('float fb(vec3 p){', 'float fb(vec3 p,int o){').replace('i<5', 'i<o');
const m = (v, f, u = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { T: Te, ...u }, vertexShader: 'uniform float T;' + v, fragmentShader: RU + 'uniform float T;out vec4 o;' + f, ...o });
const TIT = { vd: { value: null }, hay: { value: 0 }, t: { value: null }, c: { value: new THREE.Vector4() }, a: { value: 1 } };
const tit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m('out vec2 u;uniform vec4 c;void main(){u=uv;gl_Position=vec4(c.xy+position.xy*c.zw,0.,1.);}', `in vec2 u;uniform sampler2D t,vd;uniform float a,hay;
 void main(){if(hay>.5){vec3 k=pow(texture(vd,u).rgb,vec3(2.1)),b=textureLod(vd,u,3.5).rgb;float f=smoothstep(.02,.32,u.y)*smoothstep(1.,.86,u.y)*smoothstep(0.,.10,u.x)*smoothstep(1.,.90,u.x);o=vec4(k*1.1*f*a,clamp(max(b.r,max(b.g,b.b))*1.5,0.,.94)*f*a);return;}
vec2 q=(u-.5)*vec2(5.2,1.45);float tt=T*.10;vec3 w=vec3(q*1.5,tt*.5);vec3 k=vec3(fb(w,4),fb(w+5.,4),0.)-.5;float s=fb(vec3(q*vec2(1.9,2.5)+k.xy*2.2,tt*.7),6);float en=smoothstep(1.,.20,length(vec2(q.x/2.55,q.y/.60)+k.xy*.36));
  vec3 L3=vec3(0.);for(int i=0;i<3;i++){float f=float(i);vec2 c=vec2(mix(-1.85,1.85,f*.5)+.30*sin(tt*1.3+f*2.1),.05*sin(tt*1.7+f*1.4));vec2 d=(q-c)*vec2(.92,1.9);vec3 C=i==0?vec3(.92,.10,.46):i==1?vec3(.10,.46,1.):vec3(.10,.84,.46);L3+=C*exp(-dot(d,d)*.95);}
  vec3 lu=L3*(.24+1.45*pow(smoothstep(.28,.74,s),1.5))+vec3(.5,.55,.62)*.10*s;lu*=en*.86*smoothstep(0.,.10,u.y)*smoothstep(1.,.90,u.y)*smoothstep(0.,.06,u.x)*smoothstep(1.,.94,u.x);
  vec2 z=(u-.5)/vec2(.80,.46/1.45)+.5;float ti=0.,bl=0.;if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.){ti=texture(t,z).r;bl=textureLod(t,z,3.6).r;}float bor=clamp(bl*1.5-ti*1.5,0.,1.);
  vec3 r=lu*(1.-ti*.985)*(1.+bl*.8)+(L3*.55+.10)*bor*.85*en;o=vec4(r*a,clamp((dot(lu,vec3(.5))+ti)*a,0.,.92));}`, TIT, { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); tit.frustumCulled = false; tit.renderOrder = 9; ESPA.add(tit);
{ const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const x = c.getContext('2d'), T = new THREE.CanvasTexture(c); T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; TIT.t.value = T;
  const escribe = () => { x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 256); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = '500 178px "Shippori Mincho","Hiragino Mincho ProN",Georgia,serif'; const P = [...'DURAKINESIS'], an = P.map((k) => x.measureText(k).width), su = an.reduce((a, b) => a + b, 0), es = (1960 - su) / (P.length - 1); let u = 44; P.forEach((k, i) => { x.fillText(k, u, 134); u += an[i] + es; }); T.needsUpdate = true; };
  escribe(); if (document.fonts && document.fonts.load) document.fonts.load('500 178px "Shippori Mincho"', 'DURAKINESIS').then(escribe, () => { }); }

{ const T = new THREE.VideoTexture(VID.v); T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; TIT.vd.value = T; }

/* ═══ la cámara: gira despacio alrededor del planeta. Se puede arrastrar, mirar una luna de cerca, entrar en ella o caer al mundo ═══ */
export const yE = { yaw: 0, pit: .2, dist: 34, vy: 0, suelta: true };
export const CAE = { k: 0, s: 0 };                                                    // caída al mundo: s=1 baja, s=-1 sube
export const LUNA = { i: -1, t: 0, vuelve: false, llego: false, foco: -1, fk: 0 };    // i: la luna abierta · foco: la que se mira
const v = V(), v2 = V(), orb = V(), mira0 = V(), fT = V(), mir = V(), de = V(), deM = V(), dir = V(), q0 = new THREE.Quaternion(), qT = new THREE.Quaternion(), m4 = new THREE.Matrix4();
const suave = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; let titK = 1, fd = 11;
const lejos = (asp) => 10 / (.5 * Math.tan(21 * PI / 180) * (asp > 1.2 ? min(1, asp / 1.5) : min(1, asp))) * yE.dist / 34;   // en pantallas casi cuadradas se aleja un poco: las lunas cercanas caben enteras
function enOrbita(t, asp) { const a = t * .025 + yE.yaw, D = lejos(asp), p = Math.atan(yE.pit); mira0.set(0, asp < 1 ? 1.2 : .4, 0); return orb.set(sin(a) * D * cos(p), D * sin(p) + sin(t * .2) * .6, cos(a) * D * cos(p)); }
/* de cerca, la luna llena la pantalla casi entera y sobre ella se abre el portal */
const cerca = (i) => 3.7 * RL[i] * innerHeight / (2 * Math.tan(21 * PI / 180) * min(1.12 * innerHeight, .98 * innerWidth));
export function lunaAbre(i) { LUNA.i = i; LUNA.t = 0; LUNA.vuelve = false; LUNA.llego = false; LUNA.foco = -1; LUNA.fk = 0; de.copy(camE.position); q0.copy(camE.quaternion); dir.copy(camE.position).sub(SATS[i].position).normalize(); }
export function lunaCierra() { if (LUNA.i < 0) return; LUNA.i = -1; LUNA.t = 0; LUNA.vuelve = true; de.copy(camE.position); camE.getWorldDirection(v); deM.copy(camE.position).addScaledVector(v, 25); }
export function espacioUpdate(dt, t, asp) {
  Te.value = t; camE.aspect = asp; if (camE.fov !== 42) camE.fov = 42; camE.updateProjectionMatrix();
  if (yE.suelta) { yE.yaw += yE.vy * dt; yE.vy *= exp(-dt * 2.2); yE.pit += (.2 - yE.pit) * (1 - exp(-dt * .25)); }
  planeta.rotation.y += dt * .016; nubes.rotation.y += dt * .022; hebras.rotation.y += dt * .01; planeta.updateMatrixWorld(); nubes.updateMatrixWorld(); gn.value.setFromMatrix4(planeta.matrixWorld); nubes.material.uniforms.gn.value.setFromMatrix4(nubes.matrixWorld); gi.value.copy(nubes.material.uniforms.gn.value).transpose();
  const quieta = LUNA.i >= 0 || LUNA.vuelve;
  ORB.forEach(([r, y, a, f, w], i) => { if (!quieta) ang[i] += dt * w * (LUNA.fk > .02 ? .25 : 1); const h = ang[i]; SATS[i].position.set(cos(h) * r, y + sin(h * f) * a, sin(h) * r); });
  l0.rotation.y += dt * .03; l1.rotation.y += dt * .05; n1.rotation.y += dt * .02; l2.rotation.y += dt * .05; l3.rotation.y += dt * .05; n3.rotation.y += dt * .02;
  enOrbita(t, asp); let tit_ = 1;
  if (CAE.s) { CAE.k = min(1, max(0, CAE.k + CAE.s * dt / 2.6)); const e = suave(CAE.k); v.copy(orb).normalize().multiplyScalar(10.35); camE.position.lerpVectors(orb, v, e); camE.lookAt(mir.copy(mira0).multiplyScalar(1 - e)); tit_ = 1 - min(1, CAE.k * 3); if (CAE.s < 0 && CAE.k <= 0) CAE.s = 0; }
  else if (LUNA.i >= 0) { const c = SATS[LUNA.i].position; LUNA.t = min(1, LUNA.t + dt / 1.8); const e = suave(LUNA.t); v2.copy(c).addScaledVector(dir, cerca(LUNA.i)); tit_ = 0;
    if (!LUNA.llego) { camE.position.lerpVectors(de, v2, e); m4.lookAt(camE.position, c, camE.up); qT.setFromRotationMatrix(m4); camE.quaternion.copy(q0).slerp(qT, min(1, e * 1.4)); if (LUNA.t >= 1) LUNA.llego = true; }
    else { camE.position.lerp(v2, 1 - exp(-dt * 7.7)); camE.lookAt(c); } }
  else if (LUNA.vuelve) { LUNA.t = min(1, LUNA.t + dt / 1.8); const e = suave(LUNA.t); camE.position.lerpVectors(de, orb, e); camE.lookAt(mir.lerpVectors(deM, mira0, e)); if (LUNA.t >= 1) LUNA.vuelve = false; }
  else { const f = LUNA.foco; LUNA.fk = damp(LUNA.fk, f >= 0 ? 1 : 0, 2.4, dt); camE.position.copy(orb);
    if (f >= 0) { const c = SATS[f].position; if (LUNA.fk < .06) fT.copy(c); else fT.lerp(c, 1 - exp(-dt * 4)); fd = damp(fd, RL[f] * 6.4, 3, dt); }
    if (LUNA.fk > .001) { const d = fd * max(1, .8 / asp); v2.copy(orb).sub(fT).normalize().multiplyScalar(d).add(fT); v2.y += d * .18; camE.position.lerp(v2, LUNA.fk); camE.lookAt(mir.lerpVectors(mira0, fT, LUNA.fk)); tit_ = 1 - LUNA.fk; } else camE.lookAt(mira0); }
  camE.updateMatrixWorld();
  const al = asp < 1; titK = damp(titK, tit_, 5, dt); const an = min(al ? .99 : .62, 1.62 / asp); TIT.c.value.set(0, al ? .775 : .795, an * 1.18, an * 1.18 * asp / 5.2 * 1.52);
  if (VID.ok) { const W = al ? 1.3 : min(.60, .88 / asp), H = W * asp * 270 / 620; TIT.c.value.set(0, 1 - 2 * ((al ? .125 : .092) - .04 * H), W, H); } /* W y H: partes de la pantalla; las letras van al 54 % del alto del video */
  TIT.hay.value = VID.ok; TIT.a.value = titK; tit.visible = titK > .01 && !!(VID.ok || VID.no);
}
/* dónde está cada luna en la pantalla: x, y, radio, y si el planeta la tapa */
export function pantalla(i, w, h) { v.copy(SATS[i].position); const d = v.distanceTo(camE.position), det = v2.copy(v).sub(camE.position).normalize(), b = camE.position.dot(det), q = b * b - camE.position.lengthSq() + 100, tapa = q > 0 && b < 0 && -b - Math.sqrt(q) < d; v.project(camE); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, r: RL[i] / d / .384 * h / 2, ve: !tapa && v.z < 1 }; }
/* qué luna hay bajo el dedo */
export function luna(x, y) { let m = -1, l = 1e9; SATS.forEach((s, i) => { const p = pantalla(i, innerWidth, innerHeight), d = Math.hypot(p.x - x, p.y - y); if (p.ve && d < max(p.r * 1.5, 26) && d < l) { l = d; m = i; } }); return m; }
