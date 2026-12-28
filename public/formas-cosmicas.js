/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
/* Formas cósmicas para los órganos: geometría sagrada y fractales de radio ~1.
   Cada función recibe u (0..1, reparte puntos entre partes) y devuelve un Vector3.
     sol          corona solar fractal: núcleo de Fibonacci y doce rayos que se ramifican
     cimatica     onda estacionaria sobre dos esferas concéntricas: las líneas nodales de la música
     platonicos   icosaedro con su dual, el dodecaedro, uno dentro del otro
     merkaba      dos tetraedros entrelazados: la estrella que guarda el umbral
     sierpinski   tetraedro de Sierpinski: lo mismo en cada escala */
import { Vector3 } from 'three';

const PHI = (1 + Math.sqrt(5)) / 2, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const norm = (a) => a.map((p) => p.clone().normalize());
const azar = () => V().randomDirection();
const fib = (i, n) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), th = i * 2.399963; return V(Math.cos(th) * r, y, Math.sin(th) * r); };

/* aristas de un sólido: une los vértices más cercanos entre sí */
function aristas(vs) {
  let m = 1e9; for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) m = Math.min(m, vs[i].distanceTo(vs[j]));
  const e = []; for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (vs[i].distanceTo(vs[j]) < m * 1.02) e.push([vs[i], vs[j]]);
  return e;
}
const sobre = (es, u) => { const [a, b] = es[Math.floor(u * es.length) % es.length]; return a.clone().lerp(b, Math.random()); };

const ICO = norm([[0, 1, PHI], [0, 1, -PHI], [0, -1, PHI], [0, -1, -PHI], [1, PHI, 0], [1, -PHI, 0], [-1, PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, 1], [-PHI, 0, -1]].map((p) => V(...p)));
const DOD = norm([...[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => V(x, y, z)))),
  ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [V(0, a / PHI, b * PHI), V(a / PHI, b * PHI, 0), V(a * PHI, 0, b / PHI)]))]);
const A_ICO = aristas(ICO), A_DOD = aristas(DOD);
const TET = norm([V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)]);
const A_TA = aristas(TET), A_TB = aristas(TET.map((p) => p.clone().negate()));
const TETV = norm([V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)]);

export const FORMAS_COSMICAS = {
  sol(u) {
    if (u < .42) return fib(Math.floor(u / .42 * 400) % 400, 400).multiplyScalar(.36 + Math.random() * .1);      // núcleo
    const d = ICO[Math.floor(Math.random() * 12)];
    let p = d.clone().multiplyScalar(.46), dir = d.clone(), len = .55;
    const niveles = Math.random() < .45 ? 0 : Math.random() < .6 ? 1 : 2;
    for (let l = 0; ; l++) {
      const q = p.clone().addScaledVector(dir, len * Math.random());
      if (l >= niveles) return q.addScaledVector(azar(), .02);
      p.addScaledVector(dir, len * .7); dir = dir.clone().addScaledVector(azar(), .85).normalize(); len *= .55;   // el rayo se bifurca
    }
  },
  cimatica(u) {
    const exterior = u < .66, [a, b, r0] = exterior ? [4, 3, .95] : [3, 2, .52];
    for (let k = 0; k < 24; k++) {
      const d = azar(), th = Math.acos(d.y), ph = Math.atan2(d.z, d.x);
      const f = Math.cos(a * th) * Math.cos(b * ph + (exterior ? 0 : 1));
      if (Math.abs(f) < .14 || Math.random() < .05) return d.multiplyScalar(r0 + f * .09);                      // las líneas donde la onda descansa
    }
    return azar().multiplyScalar(r0);
  },
  platonicos(u) {
    if (u > .92) return (Math.random() < .5 ? ICO : DOD.map((p) => p.clone().multiplyScalar(.62)))[Math.floor(Math.random() * 12)].clone().addScaledVector(azar(), .03);
    return u < .6 ? sobre(A_ICO, u / .6) : sobre(A_DOD, (u - .6) / .32).multiplyScalar(.62);
  },
  merkaba(u) {
    const s = 1.05;
    return u < .5 ? sobre(A_TA, u * 2).multiplyScalar(s) : sobre(A_TB, (u - .5) * 2).multiplyScalar(s);
  },
  sierpinski() {
    const p = V(Math.random() - .5, Math.random() - .5, Math.random() - .5);
    for (let i = 0; i < 6; i++) p.add(TETV[Math.floor(Math.random() * 4)]).multiplyScalar(.5);
    return p.multiplyScalar(1.05);
  }
};
