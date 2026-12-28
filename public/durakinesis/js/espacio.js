/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// espacio.js: el planeta desde lejos. Atmósfera con dispersión de la luz, mitad día y mitad noche,
// un ensō de una sola pincelada trenzado por las dos hebras, cuatro lunas con la historia y el título en tinta.
import { THREE, sin, cos, PI, TAU, min, max, V, CAL, semilla } from './base.js';
import { R } from './render.js';
export const ESPA = new THREE.Scene(); export const camE = new THREE.PerspectiveCamera(42, 1, .1, 900);
const Te = { value: 0 }, LZ = { value: V(.86, .40, .10).normalize() }, ALT = { value: 800 };
const RU = `precision highp float;precision highp samplerCube;
/* azar entero: da lo mismo en toda tarjeta gráfica, sin costuras */
float h(vec3 p){uvec3 q=uvec3(ivec3(floor(p+.5))+20011);q=q*1664525u+1013904223u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;q^=q>>16u;q.x+=q.y*q.z;return float(q.x>>8u)/16777216.;}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 GI=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fb(vec3 p,int o){float a=.5,r=0.,s=0.;for(int i=0;i<o;i++){r+=a*n3(p);s+=a;p=GI*p*2.03+3.1;a*=.5;}return r/s;}
float cresta(vec3 p,int o){float a=.5,r=0.,s=0.,w=1.;for(int i=0;i<o;i++){float n=1.-abs(n3(p)*2.-1.);n*=n;r+=a*n*w;s+=a;w=clamp(n*1.6,0.,1.);p=GI*p*2.1+1.7;a*=.55;}return r/s;}
`;
const m = (v, f, u = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { T: Te, L: LZ, ALT, ...u }, vertexShader: 'uniform float T,ALT;' + v, fragmentShader: RU + 'uniform float T;uniform vec3 L;out vec4 o;' + f, ...o });
const SUMA = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
const VB = 'out vec3 p,n,w;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';

/* ═══ cada mapa se hornea una sola vez en un cubo: mucho detalle y casi nada de gasto por cuadro ═══ */
function hornear(tam, f, mip = true) {
  const rt = new THREE.WebGLCubeRenderTarget(tam, { type: THREE.HalfFloatType, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 48, 32), mt = m('out vec3 d_;void main(){d_=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', 'in vec3 d_;void main(){vec3 d=normalize(d_);' + f + '}', {}, { side: THREE.BackSide, depthWrite: false, depthTest: false });
  s.add(new THREE.Mesh(g, mt)); new THREE.CubeCamera(1, 100, rt).update(R, s); g.dispose(); mt.dispose(); return rt.texture;
}
const TA = [384, 768, 1024][CAL.q];
/* tierra: r altura · g humedad · b red de ki · a relieve */
const tTie = hornear(TA, `vec3 p=d*1.35+vec3(1.3,6.2,2.7),k=vec3(fb(p+1.7,5),fb(p+9.2,5),fb(p+5.1,5))-.5,q=p+k*1.25;float c=fb(q,9),r=cresta(q*2.7+k,7),t=smoothstep(.485,.60,c);
 c-=.004;t=smoothstep(.485,.60,c);float a=c+r*.11*t-.02*(1.-t);float ki=pow(cresta(d*6.2+k*1.5+2.,4),3.4);o=vec4(a,fb(p*2.1+k*2.+8.,6),ki,r);`);
/* nubes con remolinos: r densidad · g velo alto */
const tNub = hornear(TA, `vec3 s=d;for(int i=0;i<7;i++){float f=float(i);vec3 c=normalize(vec3(sin(f*2.4+.6),(mod(f,2.)*2.-1.)*(.35+.07*f),cos(f*2.4+.6)));float e=1.-dot(d,c),g=(mod(f,2.)*2.-1.)*4.6*exp(-e*(26.+f*5.));s=s*cos(g)+cross(c,s)*sin(g)+c*dot(c,s)*(1.-cos(g));}
 vec3 q=s*vec3(1.9,3.0,1.9)+3.3,k=vec3(fb(q,5),fb(q+4.1,5),fb(q+8.3,5))-.5;float a=fb(q+k*1.5,8),b=fb(s*9.+k*3.,6),z=.05*sin(s.y*9.+k.x*3.);float n=smoothstep(.565,.80,a*.76+b*.26+z);
 float v=pow(fb(s*vec3(3.,11.,3.)+k*4.,6),2.2)*smoothstep(.4,.62,fb(s*1.7+5.,4));o=vec4(n,v,0.,1.);`);
/* cielo profundo: polvo oscuro y las tres luces de la intro de 2004, muy bajas */
const tNeb = hornear([384, 512, 1024][CAL.q], `vec3 k=vec3(fb(d*1.6+2.,5),fb(d*1.6+7.,5),fb(d*1.6+13.,5))-.5;float ba=dot(d,normalize(vec3(-.42,1.,.30)))+k.x*.45;float vi=exp(-ba*ba*7.);
 float a=fb(d*2.3+k*2.6,7),b=fb(d*3.4+k*2.2+9.,7),c=fb(d*2.8-k*2.4+21.,7),po=smoothstep(.44,.66,fb(d*5.2+k*4.,7));
 float f=pow(smoothstep(.40,.78,a),1.7)*(.22+vi),g=pow(smoothstep(.42,.80,b),1.7)*(.20+vi*.9),j=pow(smoothstep(.46,.80,c),1.8)*(.14+vi*.8);
 vec3 r=vec3(.0016,.0026,.0062)+vec3(.016,.070,.155)*f*1.05+vec3(.105,.022,.082)*g*.72+vec3(.012,.088,.070)*j*.80;r+=vec3(.20,.17,.15)*pow(vi,3.)*pow(smoothstep(.45,.8,a),2.)*.55;
 r*=1.-po*(.30+.62*vi);o=vec4(r,1.);`, false);
const TX = { tT: { value: tTie }, tN: { value: tNub }, tB: { value: tNeb } };

/* ═══ el aire: dispersión de Rayleigh y Mie integrada a lo largo de la mirada ═══ */
const AIRE = `const float RP=10.,RA=10.72,H1=.125;const vec3 BR=vec3(.36,.86,2.05);const float BM=.16;
 vec2 esf(vec3 a,vec3 b,float r){float k=dot(a,b),c=dot(a,a)-r*r,q=k*k-c;if(q<0.)return vec2(1e5,-1e5);q=sqrt(q);return vec2(-k-q,-k+q);}
 float chap(float X,float mu){float c=sqrt(1.5708*X);if(mu>=0.)return c/((c-1.)*mu+1.);float s=sqrt(max(1.-mu*mu,1e-4));return clamp(2.*c*exp(min(X-X*s,20.))*sqrt(s)-c/((c-1.)*(-mu)+1.),0.,1e4);}
 vec3 alSol(vec3 x,vec3 l){float r=length(x);return exp(-(BR+BM)*H1*exp(-max(r-RP,0.)/H1)*min(chap(r/H1,dot(x,l)/r),400.));}
 vec3 aire(vec3 a,vec3 b,float t0,float t1,vec3 l,out vec3 tr){const int N=${[8, 11, 14][CAL.q]};float ds=(t1-t0)/float(N);vec3 s=vec3(0.),od=vec3(0.),sm=vec3(0.);for(int i=0;i<N;i++){vec3 x=a+b*(t0+(float(i)+.5)*ds);float e=exp(-max(length(x)-RP,0.)/H1)*ds;od+=(BR+BM)*e*.5;vec3 k=alSol(x,l)*exp(-od)*e;s+=k;sm+=k;od+=(BR+BM)*e*.5;}
  tr=exp(-min(od,vec3(60.)));if(!(s.x+s.y+s.z+sm.x+sm.y+sm.z<1e3)){s=vec3(0.);sm=vec3(0.);}float mu=dot(b,l),g=.76;return s*BR*.0597*(1.+mu*mu)+sm*BM*.0597*2.*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));}`;
export const planeta = new THREE.Mesh(new THREE.SphereGeometry(10, 128, 96), m(VB, `in vec3 p,n,w;uniform samplerCube tT,tN;${AIRE}
 uniform mat3 gi;vec3 alb(vec4 t,vec3 q,float pe,out float ti,out float ni){float hh=t.r,la=abs(q.y);ti=smoothstep(.502,.508,hh);vec3 mar=mix(vec3(.0035,.012,.030),vec3(.006,.034,.060),smoothstep(.40,.50,hh));mar=mix(mar,vec3(.022,.125,.135),pow(smoothstep(.474,.504,hh),2.));
  float se=smoothstep(.29,.47,t.g+la*.08);vec3 bo=mix(vec3(.012,.050,.016),vec3(.058,.118,.026),t.a),es=mix(vec3(.105,.112,.042),vec3(.165,.140,.075),t.a),k=mix(es,bo,se);k=mix(k,vec3(.085,.074,.066)*(.6+t.a),smoothstep(.655,.76,hh+pe*.02)*.85);
  ni=max(smoothstep(.760,.835,hh+la*.07),smoothstep(.80,.90,la+(t.a-.5)*.14+(hh-.5)*.3));k=mix(k,vec3(.62,.66,.71),ni);vec3 hi=mix(mar,vec3(.55,.61,.67),smoothstep(.87,.93,la+(t.a-.5)*.12));return mix(hi,k,ti);}
 void main(){vec3 rd=normalize(w-cameraPosition),N=normalize(w),q=normalize(p);float ti,ni;vec4 t=texture(tT,q);
  vec3 a=normalize(cross(q,vec3(.02,1.,.01))),b=cross(q,a);float e=${(3.2 / TA).toFixed(5)};float dx=texture(tT,q+a*e).r-texture(tT,q-a*e).r,dy=texture(tT,q+b*e).r-texture(tT,q-b*e).r;float pe=length(vec2(dx,dy))/e;
  vec3 c=alb(t,q,pe,ti,ni);vec3 M=normalize(N-gi*(a*dx+b*dy)/e*.31*ti);float mu=dot(N,L);vec3 so=alSol(N*10.02,L)*3.6;
  /* nubes: flotan un poco sobre la tierra, dejan sombra y tienen cuerpo */
  vec2 hc=esf(cameraPosition,rd,10.075);vec3 qc=transpose(gi)*normalize(cameraPosition+rd*hc.x);float gr=T*.0022;mat3 G=mat3(cos(gr),0.,sin(gr),0.,1.,0.,-sin(gr),0.,cos(gr));vec3 Lo=transpose(gi)*L;vec3 qs=G*normalize(q+Lo*.016);
  float som=texture(tN,qs).r;vec3 g1=G*qc;vec4 nb=texture(tN,g1);float n1=texture(tN,normalize(g1+G*Lo*.012)).r,n2=texture(tN,normalize(g1+G*Lo*.030)).r;float de=clamp(nb.r*1.05+nb.g*.34,0.,1.);
  float l=max(dot(M,L),0.)*smoothstep(-.05,.08,mu);vec3 r=c*(so*l*(1.-som*.72)+vec3(.05,.10,.20)*smoothstep(-.12,.5,mu)*.55);
  /* el mar: brillo ancho y suave, no una mancha */
  vec3 hv=normalize(L-rd);float nh=max(dot(N,hv),0.),fz=.02+.98*pow(1.-max(dot(-rd,N),0.),5.);r+=so*(pow(nh,46.)*.16+pow(nh,420.)*.55)*(1.-ti)*(1.-som*.9)*(.35+fz*2.)*smoothstep(0.,.15,mu);
  /* la noche: el ki de quienes practican, una red que respira */
  float no=smoothstep(.10,-.22,mu);float ola=.55+.45*sin(T*.52-length(q-vec3(.3,.5,.8))*5.);float red=smoothstep(.10,.62,t.b);vec3 gq=q*64.,gi_=floor(gq);float ch=0.;for(int i=0;i<8;i++){vec3 c_=gi_+vec3(i&1,(i>>1)&1,(i>>2)&1);vec3 z=c_+.2+.6*vec3(h(c_+3.),h(c_+17.),h(c_+41.));float d=length(gq-z);ch+=exp(-d*d*26.)*step(.45,h(c_+77.))*(.35+1.3*h(c_+5.));}ch*=smoothstep(.36,.62,n3(q*5.+3.))*ti;
  vec3 kc=mix(vec3(.16,.62,.95),vec3(.95,.34,.62),smoothstep(.56,.72,n3(q*2.3+4.)));kc=mix(kc,vec3(.30,.95,.62),smoothstep(.62,.8,n3(q*3.1+11.)));
  r+=(kc*red*(.25+.75*red)*.85*(ti*.7+.3)*ola+mix(kc,vec3(1.,.86,.62),.62)*ch*1.5*(.65+.35*ola))*no*(1.-ni*.6)*(1.-de*.70);
  float cu=clamp(1.-(n1*.55+n2*.5)*.62,0.,1.);vec3 cn=so*(smoothstep(-.10,.55,dot(N,L))*(.20+.42*cu))+vec3(.05,.09,.17)*smoothstep(-.12,.5,mu)*.5;cn+=kc*(red*.05+ch*.10)*no;r=mix(r,cn,de*.94);
  vec2 at=esf(cameraPosition,rd,RA);vec3 tr;vec3 s=aire(cameraPosition,rd,max(at.x,0.),length(w-cameraPosition),L,tr);r=r*sqrt(tr)*1.12+s*mix(5.2,11.,pow(1.-max(dot(-rd,N),0.),2.));
  /* aurora baja en los polos */
  float la=abs(q.y),lo=atan(q.z,q.x),au=smoothstep(.030,.0,abs(la-.895-.018*sin(lo*3.+T*.05)-.03*(n3(vec3(q.xz*3.,T*.03))-.5)))*smoothstep(.3,.75,n3(vec3(cos(lo)*2.4,sin(lo)*2.4,T*.05)));r+=mix(vec3(.06,.85,.45),vec3(.75,.10,.60),n3(q*7.))*au*no*.42;
  o=vec4(max(r,0.),1.);}`, { ...TX, gi: { value: new THREE.Matrix3() } })); ESPA.add(planeta);
ESPA.add(new THREE.Mesh(new THREE.SphereGeometry(10.72, 128, 96), m(VB, `in vec3 p,n,w;${AIRE}void main(){vec3 rd=normalize(w-cameraPosition);vec2 a=esf(cameraPosition,rd,RA);if(a.y<=0.)discard;vec3 tr;vec3 s=aire(cameraPosition,rd,max(a.x,0.),a.y,L,tr);o=vec4(s*11.,1.);}`, {}, { ...SUMA, side: THREE.BackSide })));

/* cielo y estrellas */
{ const c = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), m('out vec3 p;void main(){p=position;gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww;}', 'in vec3 p;uniform samplerCube tB;void main(){o=vec4(texture(tB,normalize(p)).rgb,1.);}', TX, { side: THREE.BackSide, depthWrite: false })); c.renderOrder = -2; ESPA.add(c);
  const N = [1500, 2600, 4200][CAL.q], r = semilla(77), P = new Float32Array(N * 3), A = new Float32Array(N * 4), ej = V(-.42, 1, .30).normalize(), u = V(1, 0, 0).cross(ej).normalize(), w = ej.clone().cross(u), v = V();
  for (let i = 0; i < N; i++) { const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); if (i % 5 < 2) v.set(s * cos(a), z, s * sin(a)); else v.copy(u).multiplyScalar(cos(a)).addScaledVector(w, sin(a)).addScaledVector(ej, (r() + r() + r() - 1.5) * .30).normalize(); P.set([v.x * 400, v.y * 400, v.z * 400], i * 3); const k = r(), t = k < .55 ? [.74, .84, 1] : k < .8 ? [1, .96, .90] : k < .93 ? [1, .80, .60] : [1, .66, .52], b = .16 + Math.pow(r(), 5) * 1.9; A.set([t[0] * b, t[1] * b, t[2] * b, r()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('co', new THREE.BufferAttribute(A, 4));
  const e = new THREE.Points(g, m('in vec4 co;out vec3 k;void main(){float b=max(co.r,co.b);k=co.rgb*(.82+.18*sin(T*(.4+co.a*1.6)+co.a*90.));gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww;gl_PointSize=max(1.6,(1.2+b*2.2)*ALT/800.);}', 'in vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(k*(exp(-d*d*6.)*1.5+exp(-d*3.2)*.12)*step(d,1.),1.);}', {}, SUMA)); e.frustumCulled = false; e.renderOrder = -1; ESPA.add(e); }

/* ═══ el ensō: una sola pincelada, abierta, hecha con las dos hebras y sus puentes ═══ */
const enso = new THREE.Group(); enso.rotation.set(-.30, .20, .10); ESPA.add(enso);
{ const N = [15000, 34000, 64000][CAL.q], r = semilla(1911), P = new Float32Array(N * 3), S = new Float32Array(N * 3), ga = () => Math.sqrt(-2 * Math.log(r() + 1e-6)) * cos(TAU * r());
  for (let i = 0; i < N; i++) { P.set([r(), r(), r()], i * 3); S.set([ga(), ga(), r()], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('ga', new THREE.BufferAttribute(S, 3));
  const e = new THREE.Points(g, m(`in vec3 ga;out vec4 k;const float TAU=6.2831853;
   void main(){float l=fract(position.x+T*.0016),an=1.95-l*TAU*.945;float cu=position.y<.45?0.:position.y<.90?1.:2.;
    /* la carga de tinta: entra gruesa, se seca hacia el final */
    float gr=mix(1.25,.42,smoothstep(0.,1.,l))*smoothstep(0.,.018,l)*(1.+.25*sin(l*17.));float seco=smoothstep(.52,1.,l);float hilo=floor(position.z*23.);float falta=fract(sin(hilo*91.7+cu*13.)*431.7);float vis=step(seco*1.05,falta+.22*(1.-l)+.02)*smoothstep(1.,.975,l);
    float f=l*TAU*7.+T*.10,ra=.82*gr+.12;vec2 c0=vec2(cos(f),sin(f))*ra;vec2 q=cu<.5?c0:cu<1.5?-c0:mix(c0,-c0,ga.z);if(cu>1.5){float pa=floor(l*84.)/84.;f=pa*TAU*7.+T*.10;l=pa+(l-pa)*.12;an=1.95-l*TAU*.945;c0=vec2(cos(f),sin(f))*ra;q=mix(c0,-c0,ga.z);}
    vec2 j=ga.xy*(cu>1.5?.025:(position.z<.66?.085:.42)*gr);q+=j;float R0=14.5+(fract(hilo*.618)-.5)*.10+q.x;vec3 x=vec3(cos(an)*R0,sin(an)*R0,q.y);
    vec4 mv=modelViewMatrix*vec4(x,1.);gl_Position=projectionMatrix*mv;float so=pow(.5+.5*cos((l-fract(T*.045))*TAU),10.);float nu=position.z<.66?1.:.40;
    vec3 c=cu<.5?vec3(.10,.60,1.):cu<1.5?vec3(1.,.17,.50):vec3(.22,.92,.56)*.55;k=vec4(mix(c,vec3(1.,.97,.93),.10+so*.34)*nu*(.34+.9*so+.22*sin(T*.9+position.y*300.))*mix(1.,.6,seco),vis);
    gl_PointSize=vis<.5?0.:max(1.,(cu>1.5?1.6:1.5+1.6*ga.z*ga.z)*ALT/800.*52./-mv.z);}`, 'in vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.||k.a<.5)discard;o=vec4(k.rgb*exp(-d*d*2.6)*.62,1.);}', {}, SUMA)); e.frustumCulled = false; enso.add(e);
  /* el aliento de luz que deja el trazo */
  const b = new THREE.Mesh(new THREE.TorusGeometry(14.5, 1.75, 20, 220, TAU * .945), m('out vec2 u;out vec3 n,w;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', 'in vec2 u;in vec3 n,w;void main(){float l=clamp(1.-u.x,0.,1.),f=pow(abs(dot(normalize(n),normalize(cameraPosition-w))),4.);float s=.45+.75*n3(vec3(u.x*46.,u.y*5.,T*.05));float e=smoothstep(0.,.05,l)*pow(1.-l,.6)*smoothstep(0.,.10,1.-l);vec3 c=mix(vec3(.04,.16,.36),vec3(.34,.05,.19),.5+.5*sin(l*44.+T*.10));o=vec4(c*f*s*e*.30,1.);}', {}, SUMA)); b.rotation.z = 1.95 - TAU * .945; enso.add(b); }

/* ═══ cuatro lunas: cada una de una materia distinta ═══ */
const halo = (c, s, k = 1) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m('out vec2 u;uniform float s;void main(){u=uv*2.-1.;vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);q.xy+=position.xy*s;gl_Position=projectionMatrix*q;}', 'in vec2 u;uniform vec3 C;void main(){float d=length(u);o=vec4(C*(exp(-d*4.2)-.015)*step(d,1.),1.);}', { C: { value: V(...c).multiplyScalar(k) }, s: { value: s } }, SUMA)); q.renderOrder = -1; return q; };
const NOR = 'vec3 gra(vec3 x,float e){float a=REL(x);return vec3(REL(x+vec3(e,0,0))-a,REL(x+vec3(0,e,0))-a,REL(x+vec3(0,0,e))-a)/e;}';
const luna = (r, rel, f, o = {}) => new THREE.Mesh(new THREE.IcosahedronGeometry(r, 28), m(VB, `in vec3 p,n,w;float crat(vec3 x){vec3 i=floor(x),f=fract(x);float a=0.;for(int k=0;k<27;k++){vec3 g=vec3(k%3-1,(k/3)%3-1,k/9-1),c=g+.15+.7*vec3(h(i+g),h(i+g+31.),h(i+g+67.))-f;float r=.16+.30*h(i+g+91.),d=length(c)/r;a+=smoothstep(1.15,.95,d)*smoothstep(.6,1.,d)*.5-smoothstep(.95,.45,d)*.7;}return a;}${rel}${NOR}
 void main(){vec3 q=normalize(p),N=normalize(n),V=normalize(cameraPosition-w);float nv=max(dot(N,V),0.);vec3 r;${f}o=vec4(max(r,0.),1.);}`, {}, o));
const RL = [2.0, 1.95, 1.7, 1.85];
export const SATS = [0, 1, 2, 3].map((i) => {
  const g = new THREE.Group(), r = semilla(i * 7 + 3); ESPA.add(g);
  if (i === 0) { /* la primera: una luna clara que se deshace en polvo, como los videos que ya no están */
    g.add(luna(2, 'float REL(vec3 x){return crat(x*2.1)*.055+crat(x*5.)*.020+fb(x*3.,4)*.12;}', 'vec3 ej=normalize(vec3(-.75,.55,.35));float b=dot(q,ej)+(n3(q*3.2)-.5)*.62+(n3(q*8.)-.5)*.34+(n3(q*21.)-.5)*.16;if(b>.50)discard;vec3 g_=gra(q,.015);vec3 M=normalize(N-(g_-N*dot(g_,N))*1.1);if(!gl_FrontFacing)M=-M;float a=fb(q*2.+3.,5);vec3 k=mix(vec3(.15,.155,.17),vec3(.33,.325,.32),smoothstep(.35,.65,a));r=k*(max(dot(M,L),0.)*2.7+.022);r+=vec3(.45,.72,1.)*smoothstep(.42,.50,b)*.55;', { side: THREE.DoubleSide }));
    const N = [700, 1500, 2600][CAL.q], P = new Float32Array(N * 3); for (let k = 0; k < N * 3; k++) P[k] = r(); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const e = new THREE.Points(G, m('out float k;void main(){float t=fract(position.x+T*.006),a=position.y*6.2832,z=.45+.55*position.z;vec3 e=normalize(vec3(-.75,.55,.35)),u=normalize(cross(e,vec3(0,0,1))),v=cross(e,u);float s=sqrt(1.-z*z);vec3 q=(e*z+(u*cos(a)+v*sin(a))*s)*2.;q+=e*pow(t,1.4)*4.2+vec3(sin(a*3.+t*5.),cos(a*2.+t*4.),sin(a*5.))*t*.5;vec4 mv=modelViewMatrix*vec4(q,1.);k=(1.-t)*(.3+position.z);gl_Position=projectionMatrix*mv;gl_PointSize=max(1.,(1.+2.2*fract(position.y*37.)*(1.-t))*ALT/800.*52./-mv.z);}', 'in float k;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(vec3(.62,.80,1.)*k*exp(-d*d*2.5)*step(d,1.)*.7,1.);}', {}, SUMA)); e.frustumCulled = false; g.add(e); g.add(halo([.10, .16, .26], 9)); }
  if (i === 1) { /* la segunda: amatista con un cielo adentro, la puerta de los viajes */
    g.add(luna(1.95, 'float REL(vec3 x){return fb(x*2.4,3)*.10;}', 'vec3 I=refract(-V,N,.72);vec3 a=vec3(0.);float fa=1.;for(int k=1;k<6;k++){vec3 x=(q*1.95+I*float(k)*.42)*1.15;float z=pow(cresta(x+vec3(0.,T*.012,0.),4),2.6);a+=mix(vec3(.16,.05,.52),vec3(.72,.16,.80),n3(x*1.5+7.))*z*fa;fa*=.74;}float e=smoothstep(.72,.93,n3(q*30.+I*9.))*.6;r=vec3(.012,.004,.035)+a*(.24+.62*smoothstep(-.35,.8,dot(N,L)))+vec3(.8,.7,1.)*e*a;float fr=pow(1.-nv,3.);r+=mix(vec3(.30,.16,.75),vec3(.75,.55,1.),max(dot(N,L),0.))*fr*(.35+.9*max(dot(N,L)+.3,0.));vec3 hv=normalize(L+V);r+=vec3(1.,.92,1.)*(pow(max(dot(N,hv),0.),160.)*1.3+pow(max(dot(N,hv),0.),14.)*.05);'));
    g.add(halo([.17, .07, .34], 9.5)); }
  if (i === 2) { /* la oficial: tinta negra sobre fuego */
    g.add(luna(1.7, 'float REL(vec3 x){return cresta(x*2.2+1.,5)*.22;}', 'vec3 g_=gra(q,.02);vec3 M=normalize(N+(g_-N*dot(g_,N))*.9);float c=cresta(q*2.2+1.+vec3(0.,T*.004,0.),6),g2=smoothstep(.50,.86,c);float ca=.62+.38*sin(T*.5+n3(q*3.)*7.);vec3 k=mix(vec3(.020,.017,.016),vec3(.07,.055,.045),fb(q*5.,4));r=k*(max(dot(M,L),0.)*2.6+.05);r+=mix(vec3(.75,.12,.015),vec3(1.,.62,.20),g2)*pow(g2,1.5)*ca*1.75;r+=vec3(1.,.42,.10)*pow(1.-nv,3.)*.26;'));
    g.add(halo([.40, .16, .035], 11.5)); }
  if (i === 3) { /* el libro de visitas: la raíz. Musgo, agua y un anillo de hojas que giran */
    g.add(luna(1.85, 'float REL(vec3 x){return fb(x*3.+2.,5)*.34;}', 'vec3 g_=gra(q,.015);float a=fb(q*3.+2.,6),t=smoothstep(.47,.50,a);vec3 M=normalize(N-(g_-N*dot(g_,N))*.8*t);vec3 k=mix(vec3(.006,.045,.050),mix(vec3(.018,.070,.026),vec3(.075,.115,.030),fb(q*9.,4)),t);k=mix(k,vec3(.42,.16,.24),smoothstep(.60,.72,fb(q*6.+9.,5))*t*.75);float l=max(dot(M,L),0.);r=k*(l*3.+.05);vec3 hv=normalize(L+V);r+=vec3(1.)*pow(max(dot(N,hv),0.),60.)*.22*(1.-t);float no=smoothstep(.15,-.2,dot(N,L));r+=vec3(.30,1.,.58)*smoothstep(.80,.95,n3(q*34.))*no*t*.8;float fr=pow(1.-nv,2.6);r+=vec3(.16,.62,.42)*fr*(.12+.9*max(dot(N,L)+.15,0.));'));
    const N = [420, 900, 1600][CAL.q], A = new Float32Array(N * 4), Q = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); Q.index = pl.index; Q.setAttribute('position', pl.attributes.position); Q.instanceCount = N; for (let k = 0; k < N * 4; k++) A[k] = r(); Q.setAttribute('a', new THREE.InstancedBufferAttribute(A, 4));
    const h = new THREE.Mesh(Q, m('in vec4 a;out vec2 u;out vec3 k;void main(){u=position.xy*2.;float t=a.x*6.2832+T*(.05+.03*a.y),R=2.55+1.15*a.y*a.y+.12*sin(a.x*19.);vec3 c=vec3(cos(t)*R,(a.z-.5)*.20*R*.4+.05*sin(T*.5+a.w*9.),sin(t)*R);float g=T*(.3+a.z*.7)+a.w*40.;vec3 e=normalize(vec3(cos(g),sin(g*.7),sin(g))),f=normalize(cross(e,vec3(.3,1.,.2)));vec3 q=c+(e*position.x*.62+f*position.y)*(.085+.085*a.w);vec3 N=cross(e,f);vec4 w=modelMatrix*vec4(q,1.);vec3 l=normalize(vec3(.86,.40,.10));k=mix(vec3(.60,.58,.50),mix(vec3(.62,.22,.34),vec3(.22,.42,.18),step(.5,a.z)),step(.42,a.w))*(abs(dot(N,l))*1.5+.12);gl_Position=projectionMatrix*viewMatrix*w;}', 'in vec2 u;in vec3 k;void main(){if(abs(u.x)>1.-u.y*u.y)discard;o=vec4(k*(.8+.3*smoothstep(.12,.0,abs(u.x))),1.);}', {}, { side: THREE.DoubleSide })); h.frustumCulled = false; h.rotation.set(.34, 0, .22); g.add(h); g.add(halo([.05, .24, .13], 9.5)); }
  return g;
});

/* ═══ el título: la animación original de la intro de 2004, sacada del SWF (media/titulo.mp4).
   Si el video no llega, queda el título en tinta dibujado en vivo ═══ */
export const VID = { v: document.createElement('video'), ok: 0, no: 0 }; { const v = VID.v; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.addEventListener('playing', () => { VID.ok = 1; }); v.addEventListener('error', () => { VID.no = 1; }); setTimeout(() => { VID.no = 1; }, 5000); v.src = new URL('../media/titulo.mp4', import.meta.url).href; const da = () => { if (VID.va && !document.hidden) v.play().catch(() => { }); }; VID.mueve = (s) => { VID.va = s; s ? da() : v.pause(); }; VID.mueve(true); addEventListener('pointerdown', da); document.addEventListener('visibilitychange', da); }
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

/* ═══ composición: la misma obra en pantalla ancha y en teléfono ═══ */
const ANCHO = [[-24.5, 7.6, 3], [25.5, 7.0, -1], [-25.5, -8.2, 4], [24.5, -8.4, 3]], ALTO = [[-11.9, -19.0, 3], [-4.1, -20.2, 3], [4.1, -20.2, 3], [11.9, -19.0, 3]];
export const yE = { yaw: 0, pit: .10, dist: 34, vy: 0 }; const v = V();
export function espacioUpdate(dt, t, asp) {
  const al = asp < 1, k = yE.dist / 34, dv = max(0, min(1, (1 - k) * 1.6)); Te.value = t; ALT.value = innerHeight * min(devicePixelRatio || 1, 2);
  planeta.rotation.y = 2.1 + t * .0065; planeta.rotation.z = .28; planeta.updateMatrixWorld(); planeta.material.uniforms.gi.value.setFromMatrix4(planeta.matrixWorld);
  (al ? ALTO : ANCHO).forEach(([x, y, z], i) => { const s = sin(t * .05 + i * 1.7), g = SATS[i]; g.position.set(x + s * .5, y + .35 * sin(t * .21 + i * 2.2), z + cos(t * .05 + i) * .8); g.rotation.y += dt * [.03, .05, .04, .035][i]; });
  yE.yaw += yE.vy * dt; yE.vy *= Math.exp(-dt * 2.2); const D = max(al ? 15.9 / (.384 * asp) : 54, 54) * k; camE.aspect = asp; camE.fov = 42; const yw = yE.yaw + .05 * sin(t * .06); camE.position.set(sin(yw) * cos(yE.pit) * D, sin(yE.pit) * D, cos(yw) * cos(yE.pit) * D); camE.lookAt(0, 0, 0); camE.updateProjectionMatrix(); camE.projectionMatrix.elements[9] = (al ? -.04 : .10) * (1 - dv); camE.projectionMatrixInverse.copy(camE.projectionMatrix).invert(); camE.updateMatrixWorld();
  enso.rotation.y = .20 + yw - .35 * sin(yw); const an = min(al ? .99 : .62, 1.62 / asp); TIT.c.value.set(0, al ? .775 : .795, an * 1.18, an * 1.18 * asp / 5.2 * 1.52); if (VID.ok) { const W = al ? 1.3 : min(.66, .88 / asp), H = W * asp * 270 / 620; TIT.c.value.set(0, 1 - 2 * ((al ? .112 : .095) - .04 * H), W, H); } /* W y H: partes de la pantalla; las letras van al 54 % del alto del video */
  TIT.hay.value = VID.ok; TIT.a.value = 1 - dv; tit.visible = TIT.a.value > .01 && !!(VID.ok || VID.no);
}
export function pantalla(i, w, h) { v.copy(SATS[i].position); const d = v.distanceTo(camE.position), det = v.clone().sub(camE.position).normalize(), b = camE.position.dot(det), c = camE.position.lengthSq() - 100, q = b * b - c, tapa = q > 0 && -b - Math.sqrt(q) < d && -b > 0; v.project(camE); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, r: RL[i] / d / .384 * h / 2, ve: !tapa && v.z < 1 }; }
