/* ORQUESTA DEL SURGENTE · motor de composición
   Puro cálculo, sin audio ni pantalla. Unidad de tiempo: la semicorchea.
   Hereda de Sinfonía Gravitacional: la palabra de Fibonacci y los mundos de la serie armónica.
   Hereda del agujero negro: ω = giro / r^1.5 (si r crece por φ^(2/3), los períodos son 5, 8, 13, 21… semicorcheas). */
(function (G) {
'use strict';
const PHI = 1.6180339887498949;
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function azar(semilla) {
  let s = (semilla * 2654435761) >>> 0 || 1;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.de = a => a[Math.floor(f() * a.length)];
  f.si = p => f() < p;
  f.ent = (a, b) => a + Math.floor(f() * (b - a + 1));
  for (let i = 0; i < 5; i++) f();
  return f;
}
const palabraFib = n => Math.floor((n + 2) / PHI) - Math.floor((n + 1) / PHI);

/* ── Orquesta, en orden de partitura. r = registro cómodo ── */
const INST = [
  { id: 'pic', esc: -12, n: 'Flautín', c: 'Flt.', f: 'madera', clave: 'treble', r: [74, 103], gm: 72, sus: 'pic', g: .5, pan: -.15 },
  { id: 'fl', n: 'Flauta', c: 'Fl.', f: 'madera', clave: 'treble', r: [60, 93], gm: 73, sus: 'fl', g: .85, pan: -.2 },
  { id: 'rec', n: 'Flauta dulce baja', c: 'Fl. d.', f: 'madera', clave: 'treble', r: [53, 77], gm: 74, sus: 'rec', stac: 'rec_s', g: 1.15, pan: .05, eco: .4 },
  { id: 'ob', n: 'Oboe', c: 'Ob.', f: 'madera', clave: 'treble', r: [58, 88], gm: 68, sus: 'ob', g: .8, pan: .12 },
  { id: 'cl', n: 'Clarinete', c: 'Cl.', f: 'madera', clave: 'treble', r: [50, 89], gm: 71, sus: 'cl', g: .85, pan: -.1 },
  { id: 'bn', n: 'Fagot', c: 'Fg.', f: 'madera', clave: 'bass', r: [34, 70], gm: 70, sus: 'bn', g: .85, pan: .18 },
  { id: 'hn', n: 'Cornos', c: 'Cor.', f: 'metal', clave: 'treble', r: [43, 77], gm: 60, sus: 'hn', p: 'hn_p', stac: 'hn_s', g: 1.05, pan: -.35 },
  { id: 'tp', n: 'Trompetas', c: 'Tpt.', f: 'metal', clave: 'treble', r: [55, 84], gm: 56, sus: 'tp', p: 'tp_p', stac: 'tp_s', g: .85, pan: .22 },
  { id: 'tb', n: 'Trombones', c: 'Tbn.', f: 'metal', clave: 'bass', r: [36, 67], gm: 57, sus: 'tb', p: 'tb_p', stac: 'tb_s', g: .85, pan: .35 },
  { id: 'tu', n: 'Tuba', c: 'Tba.', f: 'metal', clave: 'bass', r: [29, 53], gm: 58, sus: 'tu', g: .85, pan: .4 },
  { id: 'ti', n: 'Timbales', c: 'Timb.', f: 'percusion', clave: 'bass', r: [40, 57], gm: 47, sus: 'ti', trem: 'ti_r', g: 1.1, pan: 0, suena: 1 },
  { id: 'pc', n: 'Percusión', c: 'Perc.', f: 'percusion', clave: 'percussion', r: [35, 81], gm: 0, sus: 'pc', g: 1, pan: 0, suena: 1, bat: 1 },
  { id: 'gk', esc: -24, n: 'Glockenspiel', c: 'Glock.', f: 'cristal', clave: 'treble', r: [79, 103], gm: 9, sus: 'gk', g: .4, pan: -.3, suena: 1, eco: .15 },
  { id: 'cm', n: 'Campanas tubulares', c: 'Camp.', f: 'cristal', clave: 'treble', r: [60, 77], gm: 14, sus: 'tbells', g: .6, pan: .3, suena: 1 },
  { id: 'gl', n: 'Copas de cristal', c: 'Copas', f: 'cristal', clave: 'treble', r: [60, 84], gm: 92, sus: 'gl', g: .45, pan: .1, eco: .2 },
  { id: 'hp', n: 'Arpa', c: 'Arpa', f: 'cristal', clave: 'treble', doble: 1, r: [30, 96], gm: 46, sus: 'hp', g: .8, pan: -.3, suena: 1 },
  { id: 'pn', n: 'Piano', c: 'Pno.', f: 'cristal', clave: 'treble', doble: 1, r: [24, 100], gm: 0, sus: 'pn', g: .95, pan: -.08 },
  { id: 'og', n: 'Órgano', c: 'Órg.', f: 'cristal', clave: 'treble', doble: 1, r: [24, 96], gm: 19, sus: 'or', p: 'or_p', ped: 'orp', g: .62, pan: 0, lento: .1 },
  { id: 'ch', n: 'Coro', c: 'Coro', f: 'voz', clave: 'treble', r: [48, 81], gm: 52, sus: 'ch', g: .8, pan: 0, lento: 1 },
  { id: 'xe', esc: 12, n: 'Xeno sintetizador', c: 'Xeno', f: 'voz', clave: 'bass', r: [24, 60], gm: 38, sus: null, g: .55, pan: 0 },
  { id: 'vs', n: 'Violín solista', c: 'Vl. solo', f: 'cuerda', clave: 'treble', r: [55, 96], gm: 40, sus: 'vs', g: .8, pan: -.12, eco: .12 },
  { id: 'v1', n: 'Violines I', c: 'Vl. I', f: 'cuerda', clave: 'treble', r: [55, 91], gm: 48, sus: 'vn', stac: 'vn_s', trem: 'vn_t', pizz: 'vn_z', g: 1, pan: -.45 },
  { id: 'v2', n: 'Violines II', c: 'Vl. II', f: 'cuerda', clave: 'treble', r: [55, 86], gm: 48, sus: 'vn', stac: 'vn_s', trem: 'vn_t', pizz: 'vn_z', g: .85, pan: -.22 },
  { id: 'va', n: 'Violas', c: 'Vla.', f: 'cuerda', clave: 'alto', r: [48, 79], gm: 48, sus: 'va', stac: 'va_s', trem: 'va_t', g: .9, pan: .15 },
  { id: 'vc', n: 'Chelos', c: 'Vc.', f: 'cuerda', clave: 'bass', r: [36, 72], gm: 48, sus: 'vc', stac: 'vc_s', trem: 'vc_t', pizz: 'vc_z', g: 1, pan: .35 },
  { id: 'cb', esc: 12, n: 'Contrabajos', c: 'Cb.', f: 'cuerda', clave: 'bass', r: [28, 55], gm: 48, sus: 'cb', stac: 'cb_s', g: 1, pan: .5 }
];
const I = {}; INST.forEach((x, i) => { x.i = i; I[x.id] = x; });
const FAMILIA = { madera: '#7fc8a0', metal: '#f2c14e', percusion: '#e2673a', cristal: '#a9dcf5', voz: '#c9a7f0', cuerda: '#e8925a' };

/* ── Armonía ── */
const MODOS = {
  ion: { n: 'Mayor (jónico)', s: [0, 2, 4, 5, 7, 9, 11], q: 0 }, lid: { n: 'Lidio', s: [0, 2, 4, 6, 7, 9, 11], q: 1 },
  mix: { n: 'Mixolidio', s: [0, 2, 4, 5, 7, 9, 10], q: -1 }, dor: { n: 'Dórico', s: [0, 2, 3, 5, 7, 9, 10], q: -2 },
  eol: { n: 'Menor (eólico)', s: [0, 2, 3, 5, 7, 8, 10], q: -3 }, fri: { n: 'Frigio', s: [0, 1, 3, 5, 7, 8, 10], q: -4 }
};
const CAL = { M: [0, 4, 7], m: [0, 3, 7], o: [0, 3, 6], o7: [0, 3, 6, 9], ho: [0, 3, 6, 10], aug: [0, 4, 8], sus: [0, 5, 7], 5: [0, 7, 12], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], add: [0, 4, 7, 14], madd: [0, 3, 7, 14] };
const ROM = { i: 0, ii: 2, iii: 4, iv: 5, v: 7, vi: 9, vii: 11 };
function acorde(s) {
  const m = /^([b#]?)(iv|i{1,3}|vi{0,2}|IV|I{1,3}|VI{0,2})(7|\^|\+|s|o|5)?$/.exec(s); if (!m) throw new Error('acorde desconocido: ' + s);
  const men = m[2] === m[2].toLowerCase(), r = ROM[m[2].toLowerCase()] + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0);
  const x = m[3] || '', q = x === 'o' ? 'o' : x === 's' ? 'sus' : x === '5' ? '5' : x === '7' ? (men ? 'm7' : '7') : x === '^' ? 'M7' : x === '+' ? (men ? 'madd' : 'add') : men ? 'm' : 'M';
  return { r: mod(r, 12), q, s };
}
const quinto = pc => { let f = mod(pc * 7, 12); if (f > 6) f -= 12; return f; };           // armadura mayor de la tónica
function armadura(ton, modo) { let f = quinto(ton) + MODOS[modo].q; if (f > 6) f -= 12; if (f < -6) f += 12; return f; }

/* ── Estilos: cada uno es un mundo con su armonía, su pulso y su orquestación ── */
const R44H = [[6, 2, 8], [4, 4, 6, 2], [8, 6, 2], [6, 2, 4, 4], [12, 2, 2], [3, 1, 4, 8], [4, 2, 2, 8]];
const R44L = [[8, 4, 4], [12, 4], [2, 2, 4, 8], [4, 2, 2, 8], [6, 2, 8], [2, 2, 12]];
const R34 = [[8, 4], [6, 2, 4], [4, 4, 4], [4, 2, 2, 4], [2, 2, 8], [12]];
const R128 = [[6, 6, 12], [4, 2, 6, 12], [4, 2, 4, 2, 12], [12, 4, 2, 6], [6, 4, 2, 12], [18, 4, 2]];
const ESTILOS = {
  jinete: { n: 'Jinete del vacío', d: 'Western espacial: una flauta dulce baja sola, tambores de tierra y un unísono que crece hasta el horizonte.', modos: ['dor', 'eol'], bpm: [86, 98], met: [4, 4], rit: R44L, salto: [4, 3, 7], ton: [2, 0, 4, 9],
    A: ['i i bVII i', 'i bVII IV i', 'i bIII bVII IV', 'i i bVI bVII'], B: ['bVI bVII i i', 'bVI bIII bVII i', 'iv bVI bVII i', 'bIII bVII IV i'], C: ['i bVI bIII bVII', 'i IV bVI bVII', 'i bIII IV bVI'], D: ['i bvi i bvi', 'i bVI bii bVI', 'iv iv bVI bVII'],
    ost: ['x.xxx.x.x.xxx.x.', 'x..x..x.x..x..x.', 'x.x.x.xxx.x.x.x.'], idx: [[0, 0, 0, 1, 0, 0, 2, 1], [0, 0, 1, 0, 2, 0]], solo: ['rec', 'rec', 'ob', 'hn'], xeno: 1, coro: .75, pno: 'grave',
    pc: { 41: 'x.....x...x.....', 45: '....x........xx.', 36: 'x.........x.....', 43: '..x...x...x...x.', 53: '............x...' } },
  epopeya: { n: 'Epopeya estelar', d: 'Marcha heroica a la manera romántica: metales al frente, cuerdas en vuelo, terceras cromáticas que abren el cielo.', modos: ['ion', 'lid', 'mix'], bpm: [108, 124], met: [4, 4], rit: R44H, salto: [4, 7, 3], ton: [10, 0, 5, 3, 7],
    A: ['I II I V', 'I bVII IV I', 'I IV V I', 'I V bVI IV'], B: ['vi IV bVI V', 'I bVI I bVI', 'ii V bVI bVII', 'iii vi IV V'], C: ['I bVI bIII bVII', 'I II IV I', 'I V bVI bVII'], D: ['i bVI bIV V', 'I bIII bV V', 'vi bVI bii V'],
    ost: ['x.xxx.xxx.xxx.xx', 'x.x.xxx.x.x.xxx.', 'xxx.xxx.xxx.xxx.'], idx: [[0, 0, 0, 1, 1, 1, 2, 1], [0, 1, 2, 1]], solo: ['hn', 'tp', 'hn'], coro: .85,
    pc: { 38: 'x..xx.x.x..xx.xx', 36: 'x.......x.......', 41: 'x.......x...x...' } },
  lunas: { n: 'Dos lunas', d: 'Adagio de anhelo: un corno mira el horizonte y toda la cuerda responde. Lento, ancho, sin pudor.', modos: ['eol', 'dor'], bpm: [58, 68], met: [4, 4], rit: [[8, 4, 4], [12, 4], [6, 2, 8], [8, 6, 2], [4, 4, 8]], salto: [4, 5, 3], ton: [7, 0, 2, 5],
    A: ['i iv i V', 'i bVI iv V', 'i bVII bVI V', 'i IV i bVI'], B: ['bVI bIII iv V', 'bIII bVII iv bVI', 'bVI^ bVII bIII V'], C: ['i bVI bIII bVII', 'iv bVII bIII bVI', 'i V bVI bIII'], D: ['iv bII V V', 'bVI bvi bIII V'],
    ost: ['x.x.x.x.x.x.x.x.'], idx: [[0, 1, 2, 1]], solo: ['hn', 'ob', 'vs', 'cl'], coro: .7, arpa: 1, suave: 1, pc: { 36: 'x...............' } },
  umbral: { n: 'El umbral', d: 'La sombra antes del salto: trémolos, trombones graves, coro sin palabras y acordes que no deberían tocarse.', modos: ['fri', 'eol'], bpm: [66, 80], met: [4, 4], rit: [[12, 4], [16], [6, 2, 8], [8, 8], [3, 1, 12]], salto: [1, 3, 5], ton: [0, 1, 11, 4],
    A: ['i i bII i', 'i bvi i bII', 'i #ivo i bvii'], B: ['bvi i bvi bII', 'i bIII bII bvii', 'iv bvi i bII'], C: ['i bvi bII V', 'i bVI bII bvii', 'i #iv bvi V'], D: ['i bii iio biii', 'i #iv i #iv'],
    ost: ['x...x...x...x...', 'x.xx..x.x.xx..x.'], idx: [[0, 0, 1, 0], [0, 0, 0, 1, 0]], solo: ['bn', 'cl', 'vs'], coro: .3, trem: 1, xeno: 1, pc: { 36: 'x..x............', 41: 'x.....x.......xx', 52: 'x...............' } },
  bosque: { n: 'Nocturno del bosque', d: 'Piano de madrugada entre coihues: arpa, flauta y chelo respiran en doce octavos. Nada tiene apuro.', modos: ['dor', 'lid', 'eol'], bpm: [58, 70], met: [12, 8], rit: R128, salto: [4, 2, 5], ton: [2, 9, 4, 7, 5],
    A: ['i7 IV+ i7 IV+', 'i+ bVII bIII^ IV', 'i7 v7 bVI^ bVII'], B: ['bVI^ bVII i7 bIII^', 'iv7 bVII bIII^ bVI^', 'bIII^ IV i7 v7'], C: ['i+ bVI^ bIII bVII', 'bVI^ bIII bVII i+'], D: ['iv7 bVI^ iv7 v7', 'bVI^ iv7 bII^ Vs'],
    ost: ['x.x.x.x.x.x.x.x.x.x.x.x.'], idx: [[0, 1, 2, 3, 2, 1]], solo: ['pn', 'fl', 'vs', 'cl'], arpa: 1, suave: 1, pno: 'arpegio', coro: .8, pc: { 43: 'x.....................x.' } },
  eneagrama: { n: 'Las nueve puertas', d: 'Para Ralok: la armonía camina 1‑4‑2‑8‑5‑7 sobre el eneagrama, y el triángulo 3‑6‑9 trae los choques que cambian el destino.', modos: ['eol', 'dor', 'fri'], bpm: [72, 84], met: [3, 4], rit: R34, salto: [4, 3, 6], ton: [2, 0, 9, 4],
    ost: ['x.x.x.x.x.x.', 'x..x..x..x..', 'x.xxx.x.xx.x'], idx: [[0, 1, 2], [0, 2, 1, 0]], solo: ['vs', 'rec', 'hn', 'ob', 'cl'], coro: .5, arpa: 1, camp: 1, pc: { 36: 'x...........', 41: 'x.....x...x.', 43: '..x...x.x...' } },
  gesta: { n: 'Gesta de los reinos', d: 'Épica antigua: un corno llama desde la montaña, el coro grave responde y los tambores ponen a caminar a un pueblo entero.', modos: ['eol', 'dor'], bpm: [78, 92], met: [4, 4], rit: [[8, 4, 4], [6, 2, 4, 4], [8, 6, 2], [4, 4, 8], [12, 4]], salto: [4, 2, 7], ton: [2, 9, 0, 4],
    A: ['i bVII bVI bVII', 'i bIII bVII i', 'i v bVI bVII'], B: ['bVI bVII i v', 'bIII bVII iv i', 'bVI bIII iv bVII'], C: ['i bVI bIII bVII', 'bVI bVII i bIII', 'i bIII bVI bVII'], D: ['i bvi iv V', 'iv bVI bii V', 'i bIII bvi bVII'],
    ost: ['x..xx.x.x..xx.x.', 'x.xxx...x.xxx...', 'x..x..x.x..x..x.'], idx: [[0, 0, 1, 0, 2, 1], [0, 1, 0, 2]], solo: ['hn', 'rec', 'vs', 'hn'], coro: .5, camp: 0, pc: { 36: 'x.......x.......', 41: 'x..x..x.x..x....', 45: '....x.......x.xx', 38: '........x.xx.xxx', 52: 'x...............' } },
  oriente: { n: 'Viento del Oriente', d: 'Cinco notas y mucho cielo: flauta de madera, cuerda pulsada como un koto y toda la orquesta que se eleva sin apuro.', modos: ['ion', 'lid'], bpm: [72, 84], met: [4, 4], rit: [[6, 2, 8], [4, 4, 8], [8, 4, 4], [6, 2, 4, 4], [2, 2, 12]], salto: [3, 2, 5], ton: [2, 7, 0, 5, 9], penta: 1, koto: ['intro', 'solo', 'tema', 'puente', 'coda'],
    A: ['IV^ V7 iii7 vi7', 'I+ vi7 IV^ Vs', 'I+ iii7 IV^ V'], B: ['vi7 iii7 IV^ I', 'ii7 iii7 IV^ V', 'IV^ iii7 ii7 Vs'], C: ['IV V iii7 vi', 'I V vi IV', 'IV I ii V'], D: ['vi7 bVII IV^ V', 'ii7 bIII bVI V'],
    ost: ['x...x.x.x...x.x.', 'x.x.x.x.x.x.x.x.'], idx: [[0, 1, 2, 1], [0, 2, 1, 2]], solo: ['rec', 'vs', 'fl', 'rec'], cinco: [[0, 2, 4, 7, 9], [0, 2, 5, 7, 9]], coro: .7, pc: { 41: 'x.....x.....x...', 36: 'x...............', 43: '..........x.x.xx', 52: 'x...............' } },
  bambu: { n: 'Lluvia sobre bambú', d: 'La escala del koto en penumbra: una flauta, gotas de arpa y mucho silencio entre nota y nota.', modos: ['eol', 'fri'], bpm: [54, 64], met: [4, 4], rit: [[12, 4], [8, 6, 2], [6, 2, 8], [2, 6, 8], [16]], salto: [1, 4, 3], ton: [2, 9, 4, 7, 0], penta: 1, cinco: [[0, 2, 3, 7, 8], [0, 1, 5, 7, 8]], koto: ['intro', 'solo', 'tema', 'puente', 'desarrollo', 'coda'], suave: 1,
    A: ['i i bVI i', 'i iv i bVI', 'i bVI iv i'], B: ['bVI iv i i', 'iv bVI bIII i', 'bVI^ iv7 i i'], C: ['i bVI iv i', 'bVI bIII iv i', 'i iv bVI v'], D: ['iv bVI i v', 'bVI bIII bVI v'],
    ost: ['x...x...x...x...'], idx: [[0, 1, 2, 1]], solo: ['rec', 'fl', 'vs', 'vc'], coro: .72, pc: { 41: 'x.........x.....', 52: 'x...............' } },
  dragon: { n: 'La dragona blanca', d: 'Tambores de templo, cinco notas de fuerza y toda la orquesta volando en círculos: la épica del otro lado del océano.', modos: ['dor', 'eol'], bpm: [96, 112], met: [4, 4], rit: [[6, 2, 4, 4], [4, 4, 8], [3, 1, 4, 8], [6, 2, 8], [2, 2, 4, 8]], salto: [3, 5, 2], ton: [2, 9, 4, 7], penta: 1, cinco: [[0, 3, 5, 7, 10], [0, 2, 5, 7, 9], [0, 2, 3, 7, 9]], koto: ['intro', 'solo', 'tema'],
    A: ['i bVII i bVII', 'i IV bVII i', 'i v bVII i'], B: ['bIII bVII IV i', 'IV i bVII i', 'bIII IV v i'], C: ['i bIII bVII IV', 'i bVII IV bVII', 'bIII bVII i i'], D: ['iv v bVI bVII', 'i bIII IV v'],
    ost: ['x.xxx.x.x.xxx.xx', 'x..xx..xx..xx.x.', 'x.x.xxx.x.x.xxxx'], idx: [[0, 0, 1, 0, 2, 0], [0, 1, 0, 2]], solo: ['rec', 'vs', 'hn', 'fl'], coro: .75, pc: { 41: 'x..x..x.x..x..x.', 36: 'x.......x.......', 43: '....x.......x.xx', 52: 'x...............' } },
  kaitreng: { n: 'Kai Kai y Treng Treng', d: 'El agua y el fuego se trenzan: comienza en cinco notas, a la manera de Oriente, y sube hasta que toda la orquesta de Occidente las canta.', modos: ['dor', 'eol'], bpm: [80, 94], met: [4, 4], rit: [[6, 2, 4, 4], [4, 4, 8], [6, 2, 8], [3, 1, 4, 8], [8, 4, 4]], salto: [4, 3, 5], ton: [2, 9, 4, 7], penta: ['intro', 'solo', 'tema', 'climax', 'coda'], hira: 1, koto: ['intro', 'solo', 'tema', 'coda'],
    A: ['i bVII bVI bVII', 'i iv bVII i', 'i bIII iv v'], B: ['bVI bVII i v', 'bIII bVII bVI V'], C: ['i bVI bIII bVII', 'bVI bVII i i', 'i bIII bVII iv'], D: ['i bvi iv V', 'bVI bII iv V'],
    ost: ['x..x..x.x..x..x.', 'x.xx..x.x.xx..x.'], idx: [[0, 0, 1, 0, 2, 1], [0, 1, 2, 1]], solo: ['rec', 'vs', 'hn', 'fl'], coro: .6, pc: { 41: 'x..x..x...x.x...', 36: 'x.......x.......', 43: '......x.x.x.xxxx', 45: '....x.......x...', 52: 'x...............' } },
  esferas: { n: 'Música de las esferas', d: 'Órbitas de Kepler con radios áureos: cada cuerpo da su nota al cumplir una vuelta de 5, 8, 13, 21, 34… pulsos. Razones puras.', modos: ['lid', 'dor', 'mix', 'eol'], bpm: [66, 84], met: [4, 4], rit: R44L, salto: [4], ton: [9, 2, 4, 7] }
};
const PC34 = p => p.slice(0, 12);

/* Mundos de la serie armónica (de Sinfonía Gravitacional), como grados sobre la tónica */
const MUNDOS = [
  { n: 'Quintas puras · Pitágoras', ac: 'Is', e: [0, 2, 5, 7], m: 'mix' }, { n: 'Naturaleza · 5‑límite', ac: 'I+', e: [0, 2, 4, 7, 9], m: 'ion' },
  { n: 'Séptimo armónico', ac: 'I7', e: [0, 2, 4, 7, 10], m: 'mix' }, { n: 'Espiral áurea', ac: 'I^', e: [0, 4, 6, 7, 11], m: 'lid' },
  { n: 'Espejo · menor justo', ac: 'i+', e: [0, 2, 3, 7, 8, 10], m: 'eol' }, { n: 'Yo · Japón', ac: 'Is', e: [0, 2, 5, 7, 9], m: 'mix' },
  { n: 'Yu · China', ac: 'i7', e: [0, 3, 5, 7, 10], m: 'dor' }, { n: 'In · miyako‑bushi', ac: 'i5', e: [0, 1, 5, 7, 8], m: 'fri' }
];

/* ── Semilla melódica: dos compases, en grados de la escala ── */
function largoCompas(met) { return met[0] * 16 / met[1]; }
function pulso(met) { return met[1] === 8 ? 6 : 4; }
function crearMotivo(est, r) {
  const E = ESTILOS[est], BL = largoCompas(E.met), a = r.de(E.rit); let b = r.de(E.rit);
  if (r.si(.45)) b = a;
  const rit = a.concat(b), out = []; let t = 0, d = r.de([0, 0, 0, 4, -3]), dir = 1, deuda = 0;
  rit.forEach((l, i) => {
    if (i) {
      if (i === 1) { const s = r.de(E.salto); dir = d >= 4 ? -1 : 1; d += dir * s; deuda = s > 2 ? 2 : 0; }
      else if (deuda > 0 && r.si(.8)) { d -= dir; deuda--; }
      else { const k = r(); const paso = k < .62 ? 1 : k < .82 ? 2 : k < .92 ? 0 : 3; dir = d > 6 ? -1 : d < -1 ? 1 : r.si(.5) ? 1 : -1; d += dir * paso; if (paso > 2) deuda = 1; }
      d = clamp(d, -4, 9);
    }
    out.push({ d, t, l }); t += l;
  });
  return { met: E.met.slice(), n: out };
}
function adaptarMotivo(m, met) {
  const a = largoCompas(m.met), b = largoCompas(met); if (a === b) return m.n.map(x => ({ ...x }));
  const out = []; m.n.forEach(x => { const t = Math.round(x.t * b / a / 2) * 2, f = Math.round((x.t + x.l) * b / a / 2) * 2; if (t < 2 * b) out.push({ d: x.d, t, l: Math.max(2, Math.min(f, 2 * b) - t) }); });
  return out.filter((x, i) => !i || x.t > out[i - 1].t);
}
/* El tema: a – a' – b – cadencia. b fragmenta y sube; el punto más alto cae después de la mitad (sección áurea) */
function tema(m, BL, compases, r, variante) {
  const two = 2 * BL, a = m, top = Math.max(...a.map(x => x.d));
  const mv = (c, k, inv) => c.map(x => ({ d: inv ? 2 * c[0].d - x.d + k : x.d + k, t: x.t, l: x.l }));
  const cab = a.filter(x => x.t < BL), sube = r.de([1, 2, 2, 3]), a2 = mv(a, r.de([1, -1, 2, 1]));
  const b = variante === 'inv' ? mv(a, 4, true) : mv(cab, sube).concat(mv(cab, sube + r.de([1, 2])).map(x => ({ ...x, t: x.t + BL })));
  const fin = []; { let d = Math.max(3, b[b.length - 1].d - 1), p = Math.max(2, BL / (BL === 12 ? 3 : 4)), t = 0; while (t < BL) { fin.push({ d, t, l: p }); t += p; d -= d > 2 ? 1 : r.de([0, 1, -1]); d = clamp(d, 1, 9); } fin.push({ d: variante === 'abierta' ? 4 : 0, t: BL, l: BL }); }
  const celdas = [a, a2, b, fin], out = [];
  for (let k = 0; k * 2 < compases; k++) { const q = compases - k * 2 <= 2 ? fin : celdas[k % 4]; q.forEach(x => { if (x.t + k * two < compases * BL) out.push({ d: x.d, t: x.t + k * two, l: Math.min(x.l, compases * BL - x.t - k * two) }); }); }
  return out;
}

/* Escala viva del compás: el modo, con las notas del acorde mandando */
function escala(b) {
  const s = MODOS[b.modo].s.slice(), ac = CAL[b.ac.q].map(x => mod(b.ac.r + x, 12));
  ac.forEach(pc => { if (s.includes(pc)) return; let j = -1, m = 9; s.forEach((v, i) => { if (ac.includes(mod(v, 12))) return; const d = Math.abs(v - pc); if (d < m) { m = d; j = i; } }); if (j >= 0) s[j] = pc; });
  return s.sort((x, y) => x - y);
}
const pcs = b => CAL[b.ac.q].map(x => mod(b.ton + b.ac.r + x, 12));
function grado(b, d, esc) { const o = Math.floor(d / 7); return 60 + b.ton + 12 * o + esc[mod(d, 7)]; }

/* ═══ COMPOSITOR ═══ */
const FORMAS = {
  breve: [['intro', 4], ['solo', 8], ['tema', 8], ['climax', 8], ['coda', 4]],
  media: [['intro', 4], ['solo', 8], ['tema', 8], ['puente', 8], ['desarrollo', 8], ['climax', 8], ['coda', 6]],
  larga: [['intro', 8], ['solo', 8], ['tema', 8], ['puente', 8], ['solo', 8], ['desarrollo', 12], ['climax', 16], ['coda', 8]]
};
const NOMSEC = { intro: 'Introducción', solo: 'Solo', tema: 'Tema', puente: 'Puente', desarrollo: 'Desarrollo', climax: 'Clímax', coda: 'Coda' };
const TITULOS = { jinete: ['El que camina solo', 'Hierro y ceniza de volcán', 'Rastro en la arena fría', 'Sin casco ante la aurora', 'La última frontera del sur'], epopeya: ['Alas sobre Andrómeda', 'La flota despierta', 'Estandarte de luz', 'Volver a casa entre estrellas', 'Los que cruzan el horizonte'], lunas: ['Dos lunas sobre el Reloncaví', 'Carta que tardó mil años', 'Lo que el mar recuerda', 'Horizonte de sucesos', 'La promesa'], umbral: ['Antes del salto', 'La sombra tiene mi voz', 'Cámara sin estrellas', 'Lo que aguarda adentro', 'Marea negra'], bosque: ['Un búho salió volando', 'Coihue bajo la lluvia', 'Piano de las tres de la mañana', 'Respira el musgo', 'Luciérnagas de invierno'], eneagrama: ['Ralok ante la primera puerta', 'Ley de siete, ley de tres', 'El choque consciente', 'Quince mil años de camino', 'La esencia recuerda'], esferas: ['Armonía del Surgente', 'Ocho cuerpos y un silencio', 'Órbitas de Fibonacci', 'La estela que sostiene', 'Lo que gira, canta'], gesta: ['El paso de los reinos', 'Fuego en la atalaya', 'Los que volvieron de la niebla', 'Canto del monte más antiguo', 'Nadie queda atrás'], oriente: ['Viento entre los bambúes', 'La casa sobre las nubes', 'Mil grullas al amanecer', 'El tren que cruza el agua', 'Té bajo la lluvia'], kaitreng: ['Kai Kai y Treng Treng', 'Las dos hebras', 'Agua que sube, fuego que canta', 'El cerro que salvó a la gente', 'Donde se abrazan los océanos'], bambu: ['Lluvia sobre bambú', 'Musgo de templo', 'La luna en el cuenco', 'Pasos sin zapatos'], dragon: ['Isa, la dragona blanca', 'Tambores del templo de nubes', 'La perla y la tormenta', 'Escamas de nácar'] };
/* Cinco notas: mayor (yo), menor, y la escala de koto (hirajoshi) */
function cinco(X, b, q, fuerte) { const men = MODOS[b.modo].s[2] === 3, S = X.s5 ? X.s5 : !men ? [0, 2, 4, 7, 9] : X.hi ? [0, 2, 3, 7, 8] : [0, 3, 5, 7, 10], ac = pcs(b); let mj = q, c = 99; for (let d = -3; d <= 3; d++) { if (!S.includes(mod(q + d - b.ton, 12))) continue; const e = Math.abs(d) + (d > 0 ? .1 : 0) + (fuerte && !ac.includes(mod(q + d, 12)) ? 2.2 : 0); if (e < c) { c = e; mj = q + d; } } return mj; }

function componer(p) {
  if (p.toma) return G.Toma.componer(p); if (p.pianos) return G.Orquesta.componer(p); if (p.fenix) return G.Fenix.componer(p); if (p.movs) return componerObra(p);
  const C = { v: 1, p: JSON.parse(JSON.stringify(p)), bars: [], secs: [], parts: {} };
  INST.forEach(x => C.parts[x.id] = []);
  const rT = azar(p.st * 13 + 7), rTit = azar(p.st + p.sh * 3 + 11);
  const m = p.motivo || crearMotivo(p.estilo, rT); C.motivo = m;
  C.titulo = p.titulo || rTit.de(TITULOS[p.estilo]);
  if (p.ext === 'sinfonia') {
    const mayor = p.estilo === 'epopeya', E = p.estilo, t0 = p.ton ?? ESTILOS[E].ton[p.st % ESTILOS[E].ton.length];
    movimiento(C, { ...p, ton: t0, ext: 'media', rot: 'I. ' + ESTILOS[E].n }, m, 0);
    movimiento(C, { ...p, estilo: E === 'lunas' ? 'bosque' : 'lunas', modo: null, bpm: null, ton: mod(t0 + (mayor ? 9 : 5), 12), ext: 'breve', ener: p.ener * .85, rot: 'II. Adagio' }, m, 1);
    movimiento(C, { ...p, estilo: 'eneagrama', modo: null, bpm: 138, ton: mod(t0 + (mayor ? 9 : 0), 12), ext: 'scherzo', rot: 'III. Scherzo de las puertas' }, m, 2);
    movimiento(C, { ...p, estilo: E === 'lunas' || E === 'bosque' || E === 'esferas' ? 'epopeya' : E, modo: mayor ? null : (E === 'jinete' ? 'dor' : null), bpm: null, ton: t0, ext: 'final', ener: Math.min(1, p.ener + .15), rot: 'IV. Finale' }, m, 3);
  } else movimiento(C, p, m, 0);
  C.dur = C.bars[C.bars.length - 1].t + C.bars[C.bars.length - 1].len;
  for (const k in C.parts) C.parts[k] = limpiar(C.parts[k].filter(n => n.t < C.dur), I[k]).map(n => { if (n.t + n.l > C.dur) n.l = C.dur - n.t; return n; });
  return C;
}
function limpiar(a, ins) {
  a.sort((x, y) => x.t - y.t || x.p - y.p); const out = [], ult = {};
  a.forEach(n => { n.t = Math.round(n.t); n.l = Math.max(1, Math.round(n.l)); n.v = clamp(+n.v.toFixed(3), .05, 1); if (!ins.bat) { while (n.p < ins.r[0]) n.p += 12; while (n.p > ins.r[1]) n.p -= 12; } const u = ult[n.p]; if (u && n.d && u.d) { out.push(n); ult[n.p] = n; return; } if (u && u.t === n.t) { u.v = Math.max(u.v, n.v); u.l = Math.max(u.l, n.l); return; } if (u && u.t + u.l > n.t) u.l = n.t - u.t; out.push(n); ult[n.p] = n; });
  return out;
}

function movimiento(C, p, motivo, nm) {
  const E = ESTILOS[p.estilo], rH = azar(p.sh * 31 + nm * 977 + 3), rO = azar(p.so * 17 + nm * 563 + 5), rT = azar(p.st * 7 + nm * 71 + 9);
  const ton = p.ton ?? E.ton[p.st % E.ton.length], modo = p.modo || E.modos[p.sh % E.modos.length];
  const bpm = p.bpm || Math.round(E.bpm[0] + (E.bpm[1] - E.bpm[0]) * rH()), met = E.met, BL = largoCompas(met), PU = pulso(met);
  const X = { C, p, E, rH, rO, rT, BL, PU, met, bpm, ener: p.ener, orn: p.orn, t0: C.bars.length ? C.bars[C.bars.length - 1].t + C.bars[C.bars.length - 1].len : 0 };
  X.m = adaptarMotivo(motivo, met);
  if (p.estilo === 'esferas') return esferas(X, ton, p);
  /* Forma */
  let forma;
  if (p.estilo === 'eneagrama' && p.ext !== 'scherzo') {
    const orden = [['intro'], ['solo'], ['tema'], ['puente'], ['solo'], ['desarrollo'], ['tema'], ['climax'], ['coda']], n = { breve: 5, media: 9, larga: 9, final: 5 }[p.ext] || 9;
    const sel = n === 5 ? [0, 1, 2, 7, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8]; forma = sel.map(i => [orden[i][0], 9, 'Puerta ' + (i + 1)]); if (p.ext === 'larga') forma.splice(7, 0, ['desarrollo', 9, 'Choque consciente']);
  } else if (p.ext === 'scherzo') forma = [['intro', 9], ['tema', 9], ['puente', 9], ['climax', 9], ['coda', 9]];
  else if (p.ext === 'final') forma = [['desarrollo', 8], ['tema', 8], ['climax', 16], ['coda', 6]];
  else forma = FORMAS[p.ext].map(x => x.slice());
  const NIV = { intro: [.12, .28], solo: [.25, .38], tema: [.5, .65], puente: [.42, .6], desarrollo: [.55, .92], climax: [.92, 1], coda: [.5, .12] };
  let soloN = 0, tonAct = ton;
  const secs = forma.map(([tipo, n, nom], k) => {
    let iv = NIV[tipo].map(v => clamp(v * (.55 + .6 * p.ener), .06, 1)); if (E.suave) iv = iv.map(v => v * .86);
    if (tipo === 'solo' && soloN++) iv = iv.map(v => v + .08);
    let dk = 0; if (tipo === 'puente') dk = rH.de(MODOS[modo].s[2] === 3 ? [3, 0, 8, 5] : [0, 9, 4, 8]); if (tipo === 'climax' && k > 2) dk = rH.de([0, 0, 2, 1, 3]); if (p.ext === 'final') dk = tipo === 'climax' ? 2 : 0;
    if (tipo === 'coda' && k) dk = X.ultDk || 0; if (tipo === 'climax') X.ultDk = dk;
    return { tipo, n, nom: nom || NOMSEC[tipo], iv, dk };
  });
  secs.forEach((s, k) => {
    s.i0 = C.bars.length; s.t = C.bars.length ? C.bars[C.bars.length - 1].t + BL0(C) : 0; const ac = progresion(X, s, k, secs, modo);
    for (let i = 0; i < s.n; i++) {
      const prev = C.bars[C.bars.length - 1], t = prev ? prev.t + prev.len : 0, u = s.n > 1 ? i / (s.n - 1) : 0, tn = mod(ton + s.dk, 12);
      let bp = bpm; if (s.tipo === 'climax' && !E.suave && k === secs.length - 2 && p.ext !== 'scherzo') bp = Math.round(bpm * .96); if (s.tipo === 'coda') { if (i >= s.n - 2) bp = Math.round(bpm * (i === s.n - 1 ? .68 : .84)); } if (s.tipo === 'desarrollo') bp = Math.round(bpm * (1 + .05 * u)); if (s.tipo === 'intro' && E.pno !== undefined) bp = Math.round(bpm * .97);
      C.bars.push({ t, len: BL, met, bpm: bp, ton: tn, modo, fif: armadura(tn, modo), ac: ac[i], sec: C.secs.length, i: s.iv[0] + (s.iv[1] - s.iv[0]) * u, rm: i ? null : s.nom, mov: (i || k) ? null : (p.rot || null) });
    }
    s.bars = C.bars.slice(s.i0); s.t = s.bars[0].t; s.len = s.n * BL; C.secs.push({ id: nm + '-' + k, n: s.nom, tipo: s.tipo, t: s.t, len: s.len, iv: s.iv });
  });
  X.th = tema(X.m, BL, 8, rT); X.th2 = tema(X.m, BL, 8, rT, 'inv');
  if (p.estilo === 'eneagrama') { X.th = tema(X.m, BL, 9, rT); X.th2 = tema(X.m, BL, 9, rT, 'inv'); }
  X.ost = rO.de(E.ost); X.idx = rO.de(E.idx);
  secs.forEach((s, k) => escribir(X, s, k, secs));
  if (p.grav > .03) gravedad(X, secs, p.grav);
}
const BL0 = C => C.bars[C.bars.length - 1].len;

function progresion(X, s, k, secs, modo) {
  const { E, rH, p } = X; let a = [];
  if (p.estilo === 'eneagrama') {
    /* 1‑4‑2‑8‑5‑7 (ley de siete) y 3‑6‑9 (ley de tres) sobre los grados del modo */
    const esc = MODOS[modo].s, tri = d => { const i = mod(d - 1, 7), r = esc[i], t = mod(esc[(i + 2) % 7] - r, 12), q = mod(esc[(i + 4) % 7] - r, 12); return { r, q: q === 6 ? 'o' : t === 4 ? 'M' : 'm', s: String(d) }; };
    const giro = [1, 4, 2, 8, 5, 7], ini = s.tipo === 'climax' || s.tipo === 'coda' || s.tipo === 'intro' ? 0 : rH.de([0, 0, 1, 3]);
    for (let i = 0; i < 6; i++) a.push(tri(giro[(i + ini) % 6])); [3, 6, 9].forEach(d => a.push(tri(d)));
    if (a[8].q === 'o') a[8] = { r: 7, q: 'M', s: '9' };
    if (s.tipo === 'coda') { a[7] = acorde('bVII'); a[8] = acorde(MODOS[modo].s[2] === 3 && rH.si(.4) ? 'I' : MODOS[modo].s[2] === 3 ? 'i' : 'I'); }
    return a.slice(0, s.n);
  }
  const men = MODOS[modo].s[2] === 3, L = { intro: E.A, solo: E.A, tema: E.A, puente: E.B, desarrollo: E.D, climax: E.C, coda: E.A }[s.tipo];
  X.pg = X.pg || {}; const clave = { solo: 'A', tema: 'A', intro: 'I' }[s.tipo] || s.tipo; const uno = X.pg[clave] = X.pg[clave] || rH.de(L), dos = X.pg[clave + 2] = X.pg[clave + 2] || rH.de(s.tipo === 'climax' || s.tipo === 'solo' ? L : L.concat(E.B));
  const cad = X.cad = X.cad || (men ? rH.de(['bVI bVII i i', 'iv bVII i i', 'bVI iv V i']) : rH.de(['IV V I I', 'bVI bVII I I', 'ii V I I'])).split(' ');
  const ped = men ? 'i' : 'I'; let str = s.tipo === 'intro' ? [ped, ped, ...uno.split(' ').slice(2)] : uno.split(' ');
  while (a.length < s.n) { const falta = s.n - a.length, par = (a.length / 4) % 2; a.push(...(falta <= 4 && (s.tipo === 'climax' || s.tipo === 'coda') ? cad.slice(0, 4) : par ? dos.split(' ') : str)); }
  a = a.slice(0, s.n);
  if (s.tipo === 'coda') { a[s.n - 1] = men && rH.si(.35) ? 'I' : ped; a[s.n - 2] = a[s.n - 2] === ped ? (men ? 'iv' : 'IV') : a[s.n - 2]; }
  if (s.tipo === 'desarrollo') a[s.n - 1] = 'V';
  return a.map(acorde);
}

/* Realiza una melodía de grados sobre los compases reales: tiempos fuertes caen en el acorde */
function realizar(X, mel, bars, off) {
  const out = []; mel.forEach((n, i) => {
    const bi = Math.min(bars.length - 1, Math.floor(n.t / X.BL)), b = bars[bi], esc = escala(b), ac = pcs(b); let d = n.d + (off || 0), q = grado(b, d, esc);
    const fuerte = n.t % X.PU === 0 && (n.l >= X.PU || n.t % X.BL === 0);
    if (n.x) q += n.x; if (!X.fiel && fuerte && !ac.includes(mod(q, 12))) { const sig = mel[i + 1], apoya = sig && sig.d === n.d - 1 && n.l <= X.PU * 1.5 && X.rT.si(.3); if (!apoya) for (const k of [-1, 1, -2, 2]) { const z = grado(b, d + k, esc); if (ac.includes(mod(z, 12))) { q = z; break; } } }
    if (X.penta) q = cinco(X, b, q, fuerte);
    let l = n.l; if (n.t + l > bars.length * X.BL) l = bars.length * X.BL - n.t;
    if (l > 0 && n.t < bars.length * X.BL) { const bf = bars[Math.min(bars.length - 1, Math.floor((n.t + l - 1) / X.BL))]; if (!X.fiel && bf !== b && !pcs(bf).includes(mod(q, 12))) l = (Math.floor(n.t / X.BL) + 1) * X.BL - n.t; out.push({ t: bars[0].t + n.t, l, p: q, b }); }
  }); return out;
}
function encajar(ns, ins, centro) { if (!ns.length) return 0; const md = ns.reduce((s, n) => s + n.p, 0) / ns.length, hi = Math.max(...ns.map(n => n.p)), lo = Math.min(...ns.map(n => n.p)); let k = 12 * Math.round((centro - md) / 12); while (hi + k > ins.r[1]) k -= 12; while (lo + k < ins.r[0]) k += 12; return k; }
const CENTRO = { pic: 90, fl: 80, rec: 65, ob: 74, cl: 70, bn: 52, hn: 62, tp: 72, tb: 53, tu: 40, vs: 79, v1: 79, v2: 69, va: 62, vc: 55, cb: 38, pn: 74, hp: 72, gk: 91, ch: 68, gl: 76, cm: 68 };
function cantar(X, id, ns, v, o = {}) {
  /* los vientos respiran al final de cada idea */
  if (['madera', 'metal'].includes(I[id].f)) ns = ns.map(n => (n.t + n.l - ns[0].b.t) % (2 * X.BL) === 0 && n.l >= 4 ? { ...n, l: n.l - 2 } : n);
  const ins = I[id], k = encajar(ns, ins, (o.centro || CENTRO[id])); ns.forEach((n, i) => { let q = n.p + k; while (q > ins.r[1]) q -= 12; while (q < ins.r[0]) q += 12; const ac = (n.t - n.b.t) % X.BL === 0 ? .06 : 0, arco = .07 * Math.sin(Math.PI * i / Math.max(1, ns.length - 1)); X.C.parts[id].push({ t: n.t, l: Math.max(1, n.l * (o.corto || 1)), p: q, v: clamp(v + ac + arco, .1, 1), a: o.a || '' }); });
}
/* Conducción de voces: busca la disposición de menor movimiento */
function disponer(ac, regs, prev, bajo) {
  const cand = regs.map(([a, b]) => { const o = []; for (let q = a; q <= b; q++) if (ac.includes(mod(q, 12))) o.push(q); return o; }); let best = null, bc = 1e9; const n = regs.length;
  (function rec(i, v, c) { if (c >= bc) return; if (i === n) { const s = new Set(v.map(q => mod(q, 12))); let e = c; if (!s.has(ac[1])) e += 14; if (!s.has(ac[0])) e += 5; e += (n - s.size) * 2; if (prev && bajo !== undefined) { for (let j = 0; j < n; j++) { const d = mod(v[j] - bajo[1], 12), d0 = mod(prev[j] - bajo[0], 12); if ((d === 7 || d === 0) && d === d0 && v[j] !== prev[j]) e += 3; } } if (e < bc) { bc = e; best = v.slice(); } return; }
    for (const q of cand[i]) { if (i && q >= v[i - 1]) continue; let k = prev ? Math.abs(q - prev[i]) * (Math.abs(q - prev[i]) > 4 ? 1.6 : 1) : Math.abs(q - (regs[i][0] + regs[i][1]) / 2) * .5; if (i && v[i - 1] - q > 12) k += 6; v.push(q); rec(i + 1, v, c + k); v.pop(); } })(0, [], 0);
  return best || prev || regs.map(r => Math.round((r[0] + r[1]) / 2));
}
function cerrado(ac, centro, n) { const o = []; for (let q = centro - 14; q <= centro + 16; q++) if (ac.slice(0, 4).includes(mod(q, 12))) o.push(q); let b = o.slice(0, n), m = 99; for (let i = 0; i + n <= o.length; i++) { const w = o.slice(i, i + n), e = Math.abs(w.reduce((a, c) => a + c, 0) / n - centro); if (e < m) { m = e; b = w; } } return b; }
function sostener(X, id, seq, a) { /* seq: [{t,l,p,v}] — une notas iguales consecutivas hasta dos compases */ let u = null; seq.forEach(n => { if (u && u.p === n.p && u.t + u.l === n.t && u.l < X.BL * 2 && !n.corta) { u.l += n.l; return; } u = { t: n.t, l: n.l, p: n.p, v: n.v, a: a || '' }; X.C.parts[id].push(u); }); }
const amolda = (s, BL, PU) => { const de = s.length % 12 === 0 && s.length !== 12 ? 6 : 4; if (s.length === BL && de === PU) return s; const o = Array(BL).fill('.'), n = s.length / de; for (let k = 0; k * PU < BL; k++) for (let j = 0; j < de; j++) if (s[(k % n) * de + j] === 'x') o[k * PU + Math.min(PU - 1, PU === 6 && de === 4 ? [0, 2, 4, 4][j] : PU === 4 && de === 6 ? [0, 0, 1, 2, 2, 3][j] : j)] = 'x'; return o.join(''); };
const patron = (s, BL) => { const o = []; for (let i = 0; i < BL; i++) if (s[i % s.length] === 'x') o.push(i); return o; };

function escribir(X, s, k, secs) {
  const { C, E, rO, rT, BL, PU, p } = X, B = s.bars, P = C.parts, T = s.tipo, M = (s.iv[0] + s.iv[1]) / 2, sig = secs[k + 1], orn = p.orn;
  const vel = b => .3 + .62 * b.i, fam = {}; X.penta = E.penta && (E.penta === 1 || E.penta.includes(T)); if (E.cinco && !X.s5) X.s5 = E.cinco[(p.sh + p.st) % E.cinco.length]; if (E.hira && X.hi === undefined) X.hi = p.sh % 2 === 1; const koto = E.koto && E.koto.includes(T); const ultimo = !sig, ocupa = id => fam[id] = 1;
  const reparto = B.length > 9 && B.length !== 12 || B.length === 16 ? [B.slice(0, 8), B.slice(8)] : [B];

  /* 1 · Melodía */
  const lead = [];
  reparto.forEach((bb, q) => {
    if (T === 'intro') {
      const fr = X.m.filter(n => n.t < BL * 2), ini = bb.length > 4 ? 2 : 2; if (bb.length < 4) return;
      const quien = rO.de(E.solo); ocupa(quien); for (let i = ini; i + 2 <= bb.length; i += 4) cantar(X, quien, realizar(X, fr, bb.slice(i, i + 2)), .46);
      if (E.pno === 'grave' && bb.length) bb.forEach((b, i) => { if (i % 2 === 0) { const r = 24 + mod(b.ton + b.ac.r, 12); [r, r + 12].forEach(z => P.pn.push({ t: b.t, l: BL, p: z < 26 ? z + 12 : z, v: .5, a: '' })); } }); return;
    }
    const base = (s.mat ? s.mat === 'B' : T === 'puente') ? X.th2 : X.th, mel = realizar(X, base, bb); lead.push(...mel); const v0 = vel(bb[bb.length >> 1]);
    if (T === 'solo') { s.quien = E.solo[(X.ns = (X.ns || 0) + 1) - 1 < 1 ? 0 : 1 + rO.ent(0, E.solo.length - 2)] || E.solo[0]; ocupa(s.quien); cantar(X, s.quien, X.penta ? mel.flatMap(n => n.l >= 6 && rO.si(.45) ? [{ ...n, l: 1, p: cinco(X, n.b, n.p - 3) }, { ...n, t: n.t + 1, l: n.l - 1 }] : [n]) : mel, v0 + .12); }
    else if (T === 'tema') { const op = E.suave ? [['v1', 'fl'], ['vc', 'cl'], ['vs', 'v1']] : [['v1', 'cl'], ['hn', 'v1'], ['v1', 'ob', 'v2'], ['hn', 'va']]; const g = rO.de(op); g.forEach((id, j) => { ocupa(id); cantar(X, id, mel, v0 + (j ? -.06 : .06)); }); }
    else if (T === 'puente') { const g = rO.de(E.suave ? [['vc'], ['ob'], ['vs', 'fl']] : [['vc', 'bn'], ['ob', 'fl'], ['v1', 'vc'], ['cl', 'va']]); g.forEach((id, j) => { ocupa(id); cantar(X, id, mel, v0 + (j ? -.05 : .08)); }); }
    else if (T === 'climax') {
      ['v1', 'v2'].forEach((id, j) => { ocupa(id); cantar(X, id, mel, v0 + .04, { centro: j ? 72 : 82 }); }); ocupa('fl'); cantar(X, 'fl', mel, v0 - .02, { centro: 86 }); ocupa('hn'); cantar(X, 'hn', mel, v0 + .05);
      if (!E.suave && X.ener > .4) { ocupa('tp'); cantar(X, 'tp', mel, v0); } if (orn > .5) { ocupa('pic'); cantar(X, 'pic', mel, v0 - .1); } if (q && !E.suave) { ocupa('tb'); cantar(X, 'tb', mel, v0 - .05); }
    } else if (T === 'coda') { const m4 = X.m.filter(n => n.t < BL).map(n => ({ d: n.d, t: n.t * 2, l: n.l * 2 })), quien = E.solo[0]; ocupa(quien); if (bb.length >= 4) cantar(X, quien, realizar(X, m4, bb.slice(0, 2)), .52); const u = bb[bb.length - 1], f = 60 + u.ton + (rO.si(.5) ? 7 : 0); cantar(X, quien, [{ t: u.t - BL, l: BL * 2, p: pcs(bb[bb.length - 2]).includes(mod(f, 12)) ? f : f, b: u }], .4); }
    else if (T === 'desarrollo') {
      /* Fragmentos en imitación: cada entrada sube y se acorta */
      const cab = X.m.filter(n => n.t < BL), voces = E.suave ? ['cl', 'fl', 'vc', 'ob', 'v1', 'hn'] : ['vc', 'va', 'cl', 'hn', 'v1', 'tp', 'ob', 'bn']; let j = rO.ent(0, 3);
      bb.forEach((b, i) => { const inv = i % 4 === 3, c = inv ? cab.map(n => ({ ...n, d: 2 * cab[0].d - n.d })) : cab, id = voces[j++ % voces.length]; ocupa(id); const r = realizar(X, c, [b], Math.floor(i / 2)); cantar(X, id, r, vel(b) + .05); lead.push(...r); if (i > bb.length / 2) { const id2 = voces[(j + 3) % voces.length]; ocupa(id2); cantar(X, id2, realizar(X, c, [b], Math.floor(i / 2) + 2), vel(b) - .05); } });
    }
  });

  const marca = r => { for (const k in P) for (const n of P[k]) if (!n.r) n.r = typeof r === 'function' ? r(k) : r; }; marca('melodia');
  /* 2 · Bajo y colchón armónico */
  let prev = null, pb; const libre = ['v2', 'va', 'vc'].filter(id => !fam[id]), regs = { v2: [60, 76], va: [53, 69], vc: [45, 60] }, seqs = {}; libre.forEach(id => seqs[id] = []); const sb = [], stu = [], scb = [];
  B.forEach((b, i) => {
    const ac = pcs(b), raiz = mod(b.ton + b.ac.r, 12), v = vel(b) * .78, inversion = i % 4 === 2 && T !== 'climax' && T !== 'coda' && ac.length > 2 && X.rH.si(.25) ? ac[1] : raiz; let bz = 28 + mod(inversion - 28, 12); if (bz > 38) bz -= 0; if (bz < 28) bz += 12;
    b.bajo = bz; if (!(T === 'intro' && i < 1 && !E.xeno)) scb.push({ t: b.t, l: BL, p: bz, v: v + .05 });
    if (T !== 'intro' || i > 1) if (libre.length) { const d = disponer(ac, libre.map(id => regs[id]), prev, pb === undefined ? undefined : [pb, bz]); libre.forEach((id, j) => seqs[id].push({ t: b.t, l: BL, p: d[j], v })); prev = d; pb = bz; }
    if (b.i > .72 && !E.suave || b.i > .85) stu.push({ t: b.t, l: BL, p: bz + (bz < 29 ? 12 : 0), v: v + .05 });
  });
  const conOst = !E.suave && M > .34 && T !== 'coda' && T !== 'solo' || (p.estilo === 'jinete' && T === 'solo' && M > .3), usoTrem = (E.trem || T === 'desarrollo') && T !== 'climax';
  const ostIds = conOst ? (T === 'climax' ? ['va', 'vc'] : T === 'tema' ? ['vc', 'va'] : ['vc']).filter(id => !fam[id]) : []; ostIds.forEach(ocupa);
  libre.forEach(id => { if (!ostIds.includes(id)) sostener(X, id, seqs[id], usoTrem && id !== 'vc' ? 't' : ''); }); sostener(X, 'cb', scb); if (stu.length) sostener(X, 'tu', stu);
  if (E.xeno && (T !== 'coda')) { const sq = []; B.forEach(b => sq.push({ t: b.t, l: BL, p: 24 + mod(b.ton + b.ac.r, 12) + (mod(b.ton + b.ac.r, 12) < 4 ? 12 : 0), v: .35 + .4 * b.i })); sostener(X, 'xe', sq); }

  marca(k => ['cb', 'tu', 'xe'].includes(k) ? 'bajo' : 'acordes');
  /* 3 · Ostinato de cuerdas en spiccato */
  ostIds.forEach((id, j) => { const pt = patron(amolda(X.ost, BL, PU), BL), base = { va: 55, vc: 43, v2: 64 }[id]; let c = 0; B.forEach(b => { const ac = pcs(b), nt = [0, 7, 12, 12 + (ac.length > 2 ? mod(ac[1] - ac[0], 12) : 7)].map((x, z) => z === 1 && b.ac.q === 'o' ? 6 : x), r0 = base + mod(ac[0] - base, 12) - (mod(ac[0] - base, 12) > 8 ? 12 : 0); pt.forEach(o => { P[id].push({ t: b.t + o, l: 1, p: clamp(r0 + nt[X.idx[c++ % X.idx.length]], I[id].r[0], 76), v: vel(b) * (o % PU === 0 ? .92 : .7), a: 's' }); }); c = 0; }); });

  marca('ritmo');
  /* 4 · Metales, coro y maderas de apoyo */
  let ch = 55, tb = 50, hn = 58;
  B.forEach((b, i) => {
    const ac = pcs(b), v = vel(b) * .8; if (T === 'intro') return;
    if (b.i > .5 && !fam.hn) { const w = cerrado(ac, hn, 2); w.forEach(q => P.hn.push({ t: b.t, l: BL, p: q, v: v * .95, a: '' })); }
    if (b.i > .72 && !fam.tb) { const w = cerrado(ac, tb, 3); if (T === 'climax' && !E.suave) { [0, BL / 2].forEach(o => w.forEach(q => P.tb.push({ t: b.t + o, l: BL / 2, p: q, v, a: '' }))); } else w.forEach(q => P.tb.push({ t: b.t, l: BL, p: q, v: v * .9, a: '' })); }
    if (b.i > (E.coro ?? 2) && T !== 'solo' || (T === 'coda' && E.coro < .6)) cerrado(ac, 64, 3).forEach(q => P.ch.push({ t: b.t, l: BL, p: q, v: v * .9, a: '' }));
    if (b.i > .6 && T !== 'solo') { if (!fam.cl) P.cl.push({ t: b.t, l: BL, p: cerrado(ac, 67, 1)[0], v: v * .8, a: '' }); if (!fam.ob && b.i > .75) P.ob.push({ t: b.t, l: BL, p: cerrado(ac, 72, 1)[0], v: v * .75, a: '' }); if (!fam.bn) P.bn.push({ t: b.t, l: BL, p: b.bajo + 12, v: v * .9, a: '' }); }
    if (!fam.tp && T === 'climax' && i % 2 === 1 && !E.suave) { const q = cerrado(ac, 69, 2); [[BL - PU, 1], [BL - PU + 2, 1], [BL - 1, 1]].forEach(([o]) => q.forEach(z => P.tp.push({ t: b.t + o, l: 1, p: z, v: v, a: 's' }))); }
  });

  marca(k => k === 'bn' ? 'bajo' : 'acordes');
  /* 5 · Contracanto: notas guía en blancas, por movimiento contrario */
  if ((T === 'tema' || T === 'puente' || T === 'climax') && orn > .2) {
    const id = ['vc', 'hn', 'cl', 'bn'].find(z => !fam[z] && !ostIds.includes(z)); const h = BL === 12 ? 12 : BL / 2; if (id) { P[id] = P[id].filter(n => n.t < s.t || n.t >= s.t + s.len); let q = CENTRO[id]; B.forEach((b, i) => { const ac = pcs(b), esc = escala(b); for (let o = 0; o < BL; o += h) { const op = []; for (let z = CENTRO[id] - 8; z <= CENTRO[id] + 9; z++) if (ac.includes(mod(z, 12)) && z !== q) op.push(z); const mm = lead.filter(n => n.t <= b.t + o).pop(), mp = mm ? mod(mm.p, 12) : -1; op.sort((a, c) => (Math.abs(a - q) + (mod(a, 12) === mp ? 4 : 0) - (mod(a, 12) === ac[1] ? 1.5 : 0)) - (Math.abs(c - q) + (mod(c, 12) === mp ? 4 : 0) - (mod(c, 12) === ac[1] ? 1.5 : 0))); const n = op[0] ?? q; if (orn > .55 && h >= 8 && Math.abs(n - q) >= 3 && Math.abs(n - q) <= 4 && P[id].length && i + o) { const u = P[id][P[id].length - 1]; const paso = [...Array(4)].map((_, z) => Math.min(n, q) + 1 + z).find(z => z < Math.max(n, q) && esc.includes(mod(z - b.ton, 12))); if (paso && u.l > 3) { u.l -= 2; P[id].push({ t: u.t + u.l, l: 2, p: paso, v: u.v, a: '' }); } } P[id].push({ t: b.t + o, l: h, p: n, v: vel(b) * .88, a: '' }); q = n; } }); ocupa(id); }
  }

  /* 6 · Respuestas de la madera mientras la melodía sostiene */
  if (orn > .25 && (T === 'solo' || T === 'tema' || T === 'puente')) {
    const quien = ['fl', 'ob', 'cl', 'fl'].filter(z => !fam[z]), cab = X.m.slice(0, Math.min(4, X.m.length)); if (quien.length) lead.forEach(n => { if (n.l < BL * .5 || !rO.si(.3 + orn * .4)) return; const id = rO.de(quien), esc = escala(n.b), ac = pcs(n.b), t0 = n.t + PU, fin = n.t + n.l, q0 = Math.round(CENTRO[id] - 2); let q = q0; while (!ac.includes(mod(q, 12))) q++; const sube = rO.si(.5) ? 1 : -1, l = 2; for (let t = t0, i = 0; t + l <= fin && i < 6; t += l, i++) { P[id] = P[id].filter(z => !(z.t < t + l && z.t + z.l > t && z.t >= n.b.t && z.l >= BL)); P[id].push({ t, l, p: q, v: vel(n.b) * .72, a: '' }); let g = q + sube; while (!esc.includes(mod(g - n.b.ton, 12))) g += sube; q = g; if (i % 3 === 2) q += sube > 0 ? -3 : 3; while (!esc.includes(mod(q - n.b.ton, 12))) q++; } });
  }

  marca('contra');
  /* 7 · Arpa, piano, glockenspiel, campanas */
  const arp = (id, b, lo, hi, paso, v, sube) => { const ac = pcs(b), o = []; for (let q = lo; q <= hi; q++) if (ac.includes(mod(q, 12))) o.push(q); const n = Math.floor(BL / paso), cic = o.length * 2 - 2; for (let i = 0; i < n; i++) { const z = i % cic, q = o[z < o.length ? z : cic - z]; P[id].push({ t: b.t + i * paso, l: paso, p: q, v: v * (i ? 1 : 1.15), a: '' }); } };
  if (E.arpa && T !== 'intro' || (T === 'climax' && orn > .4)) B.forEach((b, i) => { if (T === 'coda' && i === B.length - 1) { cerrado(pcs(b), 60, 4).forEach((q, j) => P.hp.push({ t: b.t + j, l: BL - j, p: q + (j > 2 ? 12 : 0), v: .45, a: '' })); return; } if (b.i > .3 || i % 2 === 0) arp('hp', b, 48, T === 'climax' ? 88 : 79, 2, vel(b) * .62); });
  /* la cuerda pulsada, como un koto: cinco notas que gotean y a veces corren */
  if (koto) { const pt = rO.de(['x..x..x.x...x.x.', 'x...x.x.x..x..x.', 'x.x...x...x.x...']); let q = 74; B.forEach((b, i) => { if (T === 'coda' && i > B.length - 2) return; const v = .3 + .3 * b.i, corre = i % 4 === 3 && rO.si(.6); (corre ? [0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15] : patron(pt, BL)).forEach((o, j) => { q = o === 0 ? cinco(X, b, 62 + mod(b.ton + b.ac.r - 62, 12), 1) : corre && j > 4 ? cinco(X, b, q + 3) : cinco(X, b, q + rO.de([-5, -3, 3, 5, 7])); while (q > 91) q -= 12; while (q < 60) q += 12; P.hp.push({ t: b.t + o, l: corre && j > 4 ? 1 : 4, p: q, v: v * (o ? .85 : 1.1), a: '' }); }); }); }
  if (E.pno === 'arpegio') B.forEach((b, i) => { if (ultimo && i === B.length - 1) { const r = b.bajo + 12; [r, r + 7, r + 12].concat(cerrado(pcs(b), 68, 3)).forEach(q => P.pn.push({ t: b.t, l: BL, p: q, v: .36, a: '' })); return; } const r = 36 + mod(b.ton + b.ac.r, 12) - (mod(b.ton + b.ac.r, 12) > 7 ? 12 : 0), ac = CAL[b.ac.q], f = [0, ac[2], 12, 12 + ac[1], 12 + ac[2], 12 + ac[1]], g = [0, ac[2], 12, 12 + ac[1], 12 + (ac[3] ? (ac[3] > 12 ? 14 : ac[3]) : ac[2]), 12 + ac[2]]; for (let o = 0; o * 2 < BL; o++) P.pn.push({ t: b.t + o * 2, l: 2, p: r + (Math.floor(o / 6) % 2 ? g : f)[o % 6], v: vel(b) * (o % 6 ? .5 : .66), a: '' }); });
  if (E.pno === 'grave' && b1(B) > .4 && T !== 'coda') B.forEach(b => { const r = 24 + mod(b.ton + b.ac.r, 12), z = r < 27 ? r + 12 : r; [0, BL / 2 + 2].forEach(o => { P.pn.push({ t: b.t + o, l: 4, p: z, v: vel(b) * .8, a: '' }); P.pn.push({ t: b.t + o, l: 4, p: z + 12, v: vel(b) * .7, a: '' }); }); });
  if ((T === 'climax' || (T === 'tema' && orn > .7)) && lead.length) lead.forEach(n => { if (n.t % PU === 0 && n.l >= PU) { let q = n.p; while (q < 80) q += 12; while (q > 98) q -= 12; P.gk.push({ t: n.t, l: Math.min(n.l, PU), p: q, v: .42 + .2 * n.b.i, a: '' }); } });
  if (E.camp || (T === 'climax' && X.ener > .55)) B.forEach((b, i) => { if (i === 0 || (E.camp && i === 6)) P.cm.push({ t: b.t, l: BL, p: 60 + mod(b.ton + b.ac.r, 12) + (mod(b.ton + b.ac.r, 12) > 14 ? -12 : 0), v: .35 + .35 * b.i, a: '' }); });

  marca('color');
  /* 8 · Percusión: capas que entran con la intensidad */
  const caps = Object.entries(E.pc), pat = z => amolda(z, BL, PU);
  B.forEach((b, i) => {
    const v = vel(b), n = b.i < .24 ? 0 : b.i < .45 ? 1 : b.i < .62 ? 2 : b.i < .8 ? 3 : 9; if (T === 'coda' && i > 1) return; if (E.suave && b.i < .55) return;
    caps.slice(0, n).forEach(([d, z]) => { if (+d === 52 && i % 4) return; patron(pat(z), BL).forEach(o => P.pc.push({ t: b.t + o, l: 1, p: +d, v: clamp(v * (o === 0 ? .95 : .72) * (+d === 38 ? .62 : +d === 53 ? .6 : 1), .1, 1), a: '' })); });
    if (b.i > .5 && T !== 'solo') { const r = 40 + mod(b.ton + b.ac.r - 40, 12), q5 = 40 + mod(b.ton + b.ac.r + 7 - 40, 12); P.ti.push({ t: b.t, l: 4, p: r, v: v * .85, a: '' }); if (T === 'climax') { P.ti.push({ t: b.t + BL / 2, l: 2, p: q5, v: v * .7, a: '' }); if (i % 2) [4, 2].forEach(o => P.ti.push({ t: b.t + BL - o, l: 2, p: o === 4 ? q5 : r, v: v * .72, a: '' })); } }
  });
  const salto = sig ? sig.iv[0] - s.iv[1] : 0, ub = B[B.length - 1];
  if (T === 'climax' || (T === 'tema' && M > .5)) P.pc.push({ t: s.t, l: 8, p: 49, v: .5 + .4 * M, a: '' }); if (T === 'climax' && s.n > 8) P.pc.push({ t: s.t + 8 * BL, l: 8, p: 49, v: .8, a: '' });
  if (sig && (salto > .12 || sig.tipo === 'climax' || T === 'desarrollo')) {
    P.pc.push({ t: Math.max(s.t, ub.t + BL - Math.round(3.25 * ub.bpm / 60 * PU)), l: 8, p: 51, v: .4 + .4 * sig.iv[0], a: '' }); const r = 40 + mod(ub.ton + ub.ac.r - 40, 12); P.ti = P.ti.filter(n => n.t < ub.t || n.t >= ub.t + BL); P.ti.push({ t: ub.t, l: BL, p: r, v: .35 + .4 * sig.iv[0], a: 't' });
    /* Carrera de maderas hacia el tiempo fuerte */
    if (orn > .3) { const sb0 = C.bars[s.i0 + s.n] || ub, esc = escala(ub), n = E.suave ? 6 : 8; ['fl', 'cl'].concat(sig.iv[0] > .8 ? ['pic', 'v1'] : []).forEach((id, j) => { if (id === 'v1' && fam.v1) return; P[id] = P[id].filter(z => { if (z.t < ub.t + BL - n && z.t + z.l > ub.t + BL - n && z.t >= ub.t) z.l = ub.t + BL - n - z.t; return z.t < ub.t + BL - n || z.t >= ub.t + BL; }); let q = CENTRO[id] + 6; while (!esc.includes(mod(q - ub.ton, 12))) q++; const out = []; for (let i = 0; i < n; i++) { out.unshift(q); do q--; while (!esc.includes(mod(q - ub.ton, 12))); } out.forEach((z, i) => P[id].push({ t: ub.t + BL - n + i, l: 1, p: z, v: .35 + .4 * i / n + .1 * sig.iv[0], a: '' })); }); }
  }
  if (T === 'coda' && s.iv[0] > .35) P.pc.push({ t: s.t, l: 16, p: 52, v: .45, a: '' });
  marca(k => k === 'pc' || k === 'ti' ? 'percu' : 'color');
}
const b1 = B => B[0].i;

/* Capa «gravedad»: cuerpos interiores que orbitan sobre cualquier estilo con períodos de Fibonacci */
function gravedad(X, secs, g) {
  const cuerpos = [['gk', 13, 91], ['hp', 8, 79], ['gl', 34, 72], ['pn', 21, 79], ['cm', 89, 67]].slice(0, 1 + Math.round(g * 4)), P = X.C.parts, bars = secs.flatMap(s => s.bars), t0 = bars[0].t, fin = bars[bars.length - 1].t; let n = X.p.st * 7919 % 1009;
  cuerpos.forEach(([id, T, c], k) => { let i = 0; for (let t = t0 + (T * 3 * k) % 21; t < fin; t += T, n++, i++) { const b = bars.find(z => t < z.t + z.len), ac = pcs(b), w = cerrado(ac, c + 5 * Math.round(Math.sin(i / PHI)), 3); P[id].push({ t, l: Math.min(T, id === 'gl' ? 34 : 8), p: w[(palabraFib(n) + i) % 3], v: .22 + .22 * g + .08 * palabraFib(n), a: '', r: 'esferas' }); } });
}

/* ═══ Música de las esferas: Kepler + φ ═══ */
function esferas(X, ton, p) {
  const { C, rH, rO, E, BL } = X, P = C.parts, NS = { breve: 3, media: 5, larga: 8, final: 4 }[p.ext] || 5, bpm = p.bpm || Math.round(66 + 18 * rH());
  const nm = ['Alba de las órbitas', 'Primera conjunción', 'Resonancia', 'La marea', 'Perihelio', 'Ascenso', 'Tránsito', 'Regreso al centro']; let w = p.sh % MUNDOS.length, tn = ton; const secs = [];
  for (let k = 0; k < NS; k++) {
    const M = MUNDOS[w], n = 8, u = k / Math.max(1, NS - 1), arco = Math.sin(Math.PI * Math.min(1, (k + .5) / NS)), a = clamp((.2 + .75 * arco) * (.55 + .55 * p.ener), .1, .95), b = clamp((.2 + .75 * Math.sin(Math.PI * Math.min(1, (k + 1.3) / NS))) * (.55 + .55 * p.ener), .1, .95), s = { bars: [], iv: [a, k === NS - 1 ? .12 : b], M };
    for (let i = 0; i < n; i++) { const pr = C.bars[C.bars.length - 1], t = pr ? pr.t + pr.len : 0; const bb = { t, len: BL, met: E.met, bpm: k === NS - 1 && i > n - 3 ? Math.round(bpm * (i === n - 1 ? .7 : .85)) : bpm, ton: tn, modo: M.m, fif: armadura(tn, M.m), ac: { ...acorde(M.ac), s: M.n.split(' ')[0] }, sec: C.secs.length, i: s.iv[0] + (s.iv[1] - s.iv[0]) * i / (n - 1), rm: i ? null : M.n, mov: (i || k) ? null : p.rot || null, M }; C.bars.push(bb); s.bars.push(bb); }
    s.t = s.bars[0].t; s.len = n * BL; C.secs.push({ id: 'e' + k, n: nm[NS === 3 ? [0, 4, 7][k] : NS === 5 ? [0, 1, 4, 5, 7][k] : k] || M.n, tipo: 'esfera', t: s.t, len: s.len, iv: s.iv }); secs.push(s);
    tn = mod(tn + rH.de([7, 5, 9, 8, 4]), 12); w = (w + 1 + Math.floor(((k + 1) * PHI % 1) * (MUNDOS.length - 1))) % MUNDOS.length;
  }
  const bars = secs.flatMap(s => s.bars), t0 = bars[0].t, fin = bars[bars.length - 1].t + BL, en = t => bars[clamp(Math.floor((t - t0) / BL), 0, bars.length - 1)];
  const cerca = (b, q) => { for (let d = 0; d < 7; d++) for (const s of [q - d, q + d]) if (b.M.e.includes(mod(s - b.ton, 12))) return s; return q; };
  const raiz = b => mod(b.ton, 12), nOff = p.st * 7919 % 100003;
  /* r_k = φ^(2k/3) ⇒ T_k = T_0 · φ^k : 5, 8, 13, 21, 34, 55, 89 */
  const CUERPOS = [['gk', 5, 91, .42, 5], ['hp', 8, 79, .22, 9], ['pn', 13, 76, .1, 9], ['fl', 21, 81, .38, 7], ['gl', 34, 74, 0, 5], ['va', 21, 64, .3, 6], ['vc', 34, 53, .16, 6], ['ch', 55, 66, .5, 4], ['cm', 89, 67, .35, 3], ['cb', 89, 34, 0, 0]];
  const cant = 3 + Math.round(7 * clamp(.35 + p.grav * .75, 0, 1)), us = CUERPOS.filter((_, i) => [4, 9, 1, 6, 0, 2, 3, 5, 7, 8].indexOf(i) < cant);
  us.forEach(([id, T, c, um, amp], k) => { let i = 0; const largo = ['gl', 'va', 'vc', 'ch', 'cb', 'fl'].includes(id); for (let t = t0 + Math.floor((k * PHI % 1) * T / 2); t < fin - 4; t += T, i++) { const b = en(t); if (b.i < um) continue; const n = nOff + i + k * 13; let q = id === 'cb' ? 28 + mod(raiz(b) - 28, 12) : cerca(b, Math.round(c + amp * Math.sin(2 * Math.PI * i / (5 * PHI) + k) + (palabraFib(n) ? 2 : -1))); let l = largo ? Math.min(T, fin - t) : Math.min(T, 8); const bf = en(t + l - 1); if (largo && bf !== b && !bf.M.e.includes(mod(q - bf.ton, 12))) { const lim = bars.find(z => z.t > t && !z.M.e.includes(mod(q - z.ton, 12))); if (lim) l = Math.max(2, lim.t - t); } P[id].push({ t, l, p: q, v: .26 + .4 * b.i + .1 * (i * PHI % 1), a: '' }); /* perihelio: segundo toque en la sección áurea de la órbita */ if (!largo && b.i > .45 && palabraFib(n)) P[id].push({ t: t + Math.round(T / PHI), l: 2, p: cerca(en(t + Math.round(T / PHI)), q + 5), v: .2 + .3 * b.i, a: '' }); } });
  /* Melodía áurea: larga = 8, corta = 5 semicorcheas; lo que perdura cae en el acorde */
  const cantores = ['rec', 'vs', 'ob', 'fl', 'hn', 'cl']; let n = nOff, q = 72;
  secs.forEach((s, k) => { if (k === 0 && NS > 3 || !s) return; const id = cantores[(k + p.so) % 6]; let t = s.t + BL, g = 0, f = X.m.length; while (t < s.t + s.len - BL) { const L = palabraFib(n), l = L ? 8 : 5, b = en(t), dir = X.m[g % f].d - (g ? X.m[(g - 1) % f].d : 0); let z = q + (dir || (palabraFib(n + 1) ? 2 : -2)) * 1.7; const c = CENTRO[id]; if (z > c + 9) z -= 7; if (z < c - 9) z += 7; z = Math.round(z); if (L) { const ac = pcs(b); let d = 0; while (!ac.includes(mod(z + d, 12))) d = d > 0 ? -d : -d + 1; z += d; } else z = cerca(b, z); if (g % 13 < 11) P[id].push({ t, l: Math.min(l, s.t + s.len - t), p: clamp(z, I[id].r[0], I[id].r[1]), v: .36 + .38 * b.i, a: '' }); q = z; t += l; n++; g++; } });
  /* La ola: toda la cuerda y el metal cuando el arco llega a su cima */
  let prev = null; const seq = { v1: [], v2: [], va: [], vc: [] }; bars.forEach((b, i) => { const ac = pcs(b); if (b.i > .5) { const d = disponer(ac, [[67, 84], [60, 74], [53, 67]], prev); prev = d;['v1', 'v2', 'va'].forEach((id, j) => { if (id === 'va' && us.some(c => c[0] === 'va')) return; seq[id].push({ t: b.t, l: BL, p: d[j], v: .22 + .42 * b.i }); }); } if (b.i > .72) { cerrado(ac, 57, 2).forEach(z => P.hn.push({ t: b.t, l: BL, p: z, v: .2 + .4 * b.i, a: '' })); if (b.i > .82) cerrado(ac, 50, 2).forEach(z => P.tb.push({ t: b.t, l: BL, p: z, v: .2 + .35 * b.i, a: '' })); if (i % 4 === 0) P.ti.push({ t: b.t, l: 8, p: 40 + mod(raiz(b) - 40, 12), v: .3 + .3 * b.i, a: 't' }); } if (i % 8 === 0 && b.i > .55) P.pc.push({ t: b.t, l: 8, p: 52, v: .3 * b.i + .15, a: '' }); });
  ['v1', 'v2', 'va'].forEach(id => sostener(X, id, seq[id]));
}


/* ═══════════════════════════════════════════════════════════════════════
   LA OBRA: aquí manda quien compone. Su motivo no se corrige; la orquesta lo sirve.
   nigredo (motivo) → albedo (frase y armonía) → citrinitas (capas) → rubedo (forma y dirección)
   ═══════════════════════════════════════════════════════════════════════ */
const ROLES = [
  { id: 'melodia', n: 'Melodía', q: 'La voz que se recuerda.' }, { id: 'bajo', n: 'Bajo', q: 'El suelo. Decide qué significa cada nota de arriba.' },
  { id: 'acordes', n: 'Acordes', q: 'El aire de la habitación: notas largas que sostienen.' }, { id: 'ritmo', n: 'Ritmo', q: 'El motor. Una figura corta que insiste.' },
  { id: 'contra', n: 'Contracanto', q: 'La segunda voz: habla cuando la melodía calla.' }, { id: 'color', n: 'Color', q: 'Arpa, piano, campanas: la luz sobre las cosas.' },
  { id: 'percu', n: 'Percusión', q: 'Marca los umbrales. Cuanto menos suena, más pesa.' }, { id: 'esferas', n: 'Esferas', q: 'Cuerpos que dan su nota cada 8, 13, 21 o 34 pulsos.' }
];
const CARACTER = {
  anhelo: { n: 'Anhelo', d: 'Algo lejano que llama', modo: 'eol', bpm: 66, met: [4, 4], pal: 'lunas' }, camino: { n: 'Camino', d: 'Alguien avanza sin prisa', modo: 'dor', bpm: 92, met: [4, 4], pal: 'jinete' },
  valentia: { n: 'Valentía', d: 'Ponerse de pie', modo: 'mix', bpm: 112, met: [4, 4], pal: 'epopeya' }, ternura: { n: 'Ternura', d: 'Mecer, cuidar', modo: 'ion', bpm: 60, met: [12, 8], pal: 'bosque' },
  asombro: { n: 'Asombro', d: 'Ver el cielo por primera vez', modo: 'lid', bpm: 80, met: [3, 4], pal: 'eneagrama' }, misterio: { n: 'Misterio', d: 'Lo que aún no tiene nombre', modo: 'fri', bpm: 72, met: [4, 4], pal: 'umbral' }
};
/* Qué puede pasarle a un motivo de dos compases */
const CELDAS = {
  rep: { n: 'Repetir', q: 'Lo que vuelve se recuerda.' }, sube: { n: 'Subir', q: 'Lo mismo un peldaño más arriba: crece la urgencia. Se llama secuencia.' }, baja: { n: 'Bajar', q: 'Secuencia descendente: se aquieta, se despide.' },
  inv: { n: 'Espejo', q: 'Donde subía, baja. Se llama inversión.' }, retro: { n: 'Al revés', q: 'De la última nota a la primera. Se llama retrogradación.' }, frag: { n: 'Fragmentar', q: 'Solo el comienzo, dos veces y subiendo. Acelera hacia el final.' },
  aum: { n: 'Ensanchar', q: 'El comienzo, al doble de largo. Se vuelve solemne.' }, sil: { n: 'Respirar', q: 'Dice la mitad y calla. El silencio también es música.' },
  pre: { n: 'Dejar en pregunta', q: 'Termina fuera de casa. Pide que alguien conteste.' }, cie: { n: 'Cerrar en casa', q: 'Llega a la nota principal y descansa.' }
};
function celda(op, m, BL) {
  const T = 2 * BL, c = f => m.map(f), cab = m.filter(n => n.t < BL).map(n => ({ ...n, l: Math.min(n.l, BL - n.t) })), eje = m[0].d, tr = k => c(n => ({ ...n, d: n.d + k }));
  switch (op) {
    case 'sube': return tr(1); case 'baja': return tr(-1); case 'inv': return c(n => ({ ...n, d: 2 * eje - n.d + (eje < 2 ? 4 : 0), x: n.x ? -n.x : undefined }));
    case 'retro': return c(n => ({ ...n, t: T - n.t - n.l })).filter(n => n.t >= 0).sort((a, b) => a.t - b.t);
    case 'frag': return cab.map(n => ({ ...n, d: n.d + 1 })).concat(cab.map(n => ({ ...n, d: n.d + 2, t: n.t + BL })));
    case 'aum': return cab.map(n => ({ ...n, t: n.t * 2, l: n.l * 2 })); case 'sil': return cab;
    case 'pre': case 'cie': { const fin = op === 'cie' ? 0 : 1, dest = cab.length ? cab[cab.length - 1].d : 2, o = cab.map(n => ({ ...n })), meta = op === 'cie' ? 7 * Math.round(dest / 7) : (Math.abs(dest - 4) < Math.abs(dest - 1) ? 4 : 1); const u = o[o.length - 1]; if (u && Math.abs(u.d - meta) > 2 && u.l >= 4) { const h = Math.max(2, Math.floor(u.l / 4) * 2); u.l -= h; o.push({ d: u.d + Math.sign(meta - u.d) * Math.max(1, Math.abs(meta - u.d) - 1), t: u.t + u.l, l: h }); } o.push({ d: meta, t: BL, l: BL }); return o; }
    default: return c(n => ({ ...n }));
  }
}
const frase = (cel, m, BL) => cel.flatMap((op, k) => celda(op, m, BL).map(n => ({ ...n, t: n.t + k * 2 * BL })));

/* ── Armonía: función de cada acorde y cuánto abraza a la melodía ── */
const FUNCION = r => { const b = r.replace(/[7^+so5]+$/, ''); return ['I', 'i', 'vi', 'iii'].includes(b) ? 'T' : ['V', 'v', 'vii', 'bVII', 'bvii'].includes(b) ? 'D' : ['IV', 'iv', 'ii'].includes(b) ? 'S' : b === 'bIII' ? 'T' : b === 'bVI' ? 'S' : 'P'; };
const ACORDES = modo => MODOS[modo].s[2] === 4 ? (modo === 'mix' ? ['I', 'ii', 'IV', 'v', 'vi', 'bVII', 'V', 'iv', 'bVI', 'bIII'] : ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'iv', 'bVI', 'bVII', 'bIII'].concat(modo === 'lid' ? ['II'] : [])) : ['i', 'bIII', 'iv', 'v', 'bVI', 'bVII', 'V', 'iio'].concat(modo === 'dor' ? ['IV'] : modo === 'fri' ? ['bII'] : ['IV', 'bII']);
function ajuste(o, mel, i, rom, BL) { const b = { ton: 0, modo: o.modo, ac: acorde(rom) }, ac = pcs(b), PU = pulso(o.met); let s = 0, w = 0; mel.forEach(n => { const a = Math.max(n.t, i * BL), z = Math.min(n.t + n.l, (i + 1) * BL); if (z <= a) return; const pc = mod(MODOS[o.modo].s[mod(n.d, 7)] + (n.x || 0), 12), p = (z - a) * (a % BL === 0 ? 1.7 : a % PU === 0 ? 1.3 : .8); w += p; if (ac.includes(pc)) s += p; else if (ac.some(q => mod(pc - q, 12) === 1)) s -= p * .7; }); return w ? s / w : .5; }
/* Viterbi: el mejor camino entre abrazar la melodía y contar una historia (reposo → viaje → tensión → reposo) */
function sugerir(o, mat, giro) {
  const BL = largoCompas(o.met), F = o.frases[mat], mel = frase(F.cel, adaptarMotivo(F.motivo || o.motivo, o.met), BL), cs = ACORDES(o.modo), r = azar((giro || 0) * 37 + 5), men = MODOS[o.modo].s[2] === 3, casa = men ? 'i' : 'I', FL = { TT: -.12, TS: .3, TD: .12, TP: .05, SS: -.05, SD: .35, ST: .08, SP: .05, DT: .42, DS: -.12, DD: -.4, DP: 0, PT: .15, PS: .1, PD: .25, PP: -.2 }, prest = new Set(['bVI', 'bVII', 'bIII', 'iv', 'II', 'bII', 'IV'].filter(c => !ACORDES(o.modo).slice(0, 6).includes(c)));
  const abierta = F.cel[1] === 'pre', cerrada = F.cel[3] !== 'pre'; let col = cs.map(() => ({ s: -9, v: [] })); const jit = cs.map(() => Array.from({ length: 8 }, () => giro ? r() * .55 : 0));
  for (let i = 0; i < 8; i++) { const nue = cs.map((c, k) => { let e = 1.5 * ajuste(o, mel, i, c, BL) + jit[k][i] - (prest.has(c) ? .22 : 0) - (c === 'iio' ? .5 : c === 'v' ? .15 : 0) + (men && ['bVI', 'bVII', 'bIII'].includes(c) ? .1 : 0); if (i === 0) e += c === casa ? .7 : mat === 'B' && c !== casa ? .75 : 0; if (i === 3) e += FUNCION(c) === 'D' ? (abierta ? .8 : .4) : 0; if (i === 6) e += FUNCION(c) === 'D' ? .6 : 0; if (i === 7) e += cerrada ? (c === casa ? 1.6 : 0) : (FUNCION(c) === 'D' ? 1.2 : 0); if (!i) return { s: e, v: [c] }; let b = null, m = -99; col.forEach((p, j) => { const a = cs[j], u = p.s + (a === c ? -.35 : 0) + (FL[FUNCION(a) + FUNCION(c)] || 0) + (p.v.filter(z => z === c).length > 1 ? -.3 : p.v[p.v.length - 2] === c ? -.1 : 0); if (u > m) { m = u; b = p; } }); return { s: m + e, v: b.v.concat(c) }; }); col = nue; }
  return col.reduce((a, b) => b.s > a.s ? b : a).v;
}

/* ── Plano de una obra nueva ── */
const sid = () => Math.random().toString(36).slice(2, 8);
const PLANTILLAS = {
  arco: [['intro', 'A', .2], ['solo', 'A', .3], ['tema', 'A', .55], ['puente', 'B', .5], ['desarrollo', 'A', .7], ['climax', 'A', 1], ['coda', 'A', .25]],
  cancion: [['intro', 'A', .2], ['solo', 'A', .35], ['tema', 'A', .5], ['puente', 'B', .6], ['climax', 'A', .9], ['coda', 'A', .2]],
  rondo: [['tema', 'A', .5], ['puente', 'B', .4], ['tema', 'A', .6], ['desarrollo', 'A', .7], ['climax', 'A', .95], ['coda', 'A', .3]],
  sonata: [['intro', 'A', .25], ['tema', 'A', .6], ['puente', 'B', .4, 'dom'], ['desarrollo', 'A', .7], ['desarrollo', 'B', .85], ['tema', 'A', .7], ['climax', 'B', 1], ['coda', 'A', .35]]
};
const bloque = (tipo, mat, e, dk) => ({ id: sid(), tipo, mat, e, dk: dk || 0 });
function planForma(k, modo) { const men = MODOS[modo].s[2] === 3; return PLANTILLAS[k].map(([t, m, e, d]) => bloque(t, m, e, d === 'dom' ? (men ? 3 : 7) : 0)); }
function nuevaObra(car, sem) {
  const K = CARACTER[car] || CARACTER.anhelo, r = azar(sem || 1), o = { id: sid(), nom: '', car: car || 'anhelo', modo: K.modo, ton: r.de([0, 2, 5, 7, 9]), bpm: K.bpm, met: K.met.slice(), pal: K.pal, orn: .5, grav: 0, so: 1 + Math.floor(r() * 999), motivo: null, tuyo: 0, frases: { A: { cel: ['rep', 'pre', 'sube', 'cie'], ac: null }, B: { cel: ['inv', 'sube', 'frag', 'pre'], ac: null } }, capas: {}, tomas: [], forma: planForma('arco', K.modo), plan: 'arco', din: {}, tmp: {}, bat: {} };
  ROLES.forEach(x => o.capas[x.id] = { q: x.id === 'esferas' ? 'no' : 'or', i: 'auto' }); return o;
}
/* Otro movimiento a partir del mismo motivo: así una sinfonía es una sola criatura */
function movimientoNuevo(o, tipo) {
  const men = MODOS[o.modo].s[2] === 3, K = { adagio: ['anhelo', mod(o.ton + (men ? 8 : 9), 12), { modo: men ? 'ion' : 'eol', bpm: 58 }], scherzo: ['asombro', mod(o.ton + (men ? 0 : 9), 12), { modo: men ? 'dor' : 'lid', bpm: 144, met: [3, 4] }], finale: ['valentia', o.ton, { modo: men ? 'mix' : o.modo, bpm: 116 }], libre: [o.car, o.ton, {}] }[tipo], n = Object.assign(nuevaObra(K[0], o.so + 7), K[2]); n.ton = K[1]; n.tuyo = o.tuyo;
  let m = adaptarMotivo(o.motivo, n.met); if (tipo === 'adagio') m = celda('inv', m, largoCompas(n.met)); n.motivo = { met: n.met.slice(), n: m }; n.nom = { adagio: 'Adagio', scherzo: 'Scherzo', finale: 'Finale', libre: 'Movimiento' }[tipo]; n.forma = planForma(tipo === 'scherzo' ? 'rondo' : tipo === 'finale' ? 'sonata' : 'cancion', n.modo); n.frases.A.ac = sugerir(n, 'A'); n.frases.B.ac = sugerir(n, 'B'); return n;
}

function componerObra(p) {
  const C = { v: 2, p: JSON.parse(JSON.stringify(p)), bars: [], secs: [], parts: {}, obra: true }; INST.forEach(x => C.parts[x.id] = []); C.titulo = p.titulo || 'Obra sin nombre'; const v = p.vista ?? 3;
  const ROM_ = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], ms = v === 3 && p.todos ? p.movs : [p.movs[p.mi || 0]]; ms.forEach((o, k) => movObra(C, p, o, v, p.mat || 'A', v === 3 && p.movs.length > 1 ? ROM_[p.todos ? k : p.mi || 0] + '. ' + (o.nom || CARACTER[o.car].n) : null)); C.motivo = p.movs[p.mi || 0].motivo;
  C.dur = C.bars[C.bars.length - 1].t + C.bars[C.bars.length - 1].len;
  for (const k in C.parts) C.parts[k] = limpiar(C.parts[k].filter(n => n.t < C.dur), I[k]).map(n => { if (n.t + n.l > C.dur) n.l = C.dur - n.t; return n; }); return C;
}
function movObra(C, p, o, v, mat, rot) {
  const E = ESTILOS[o.pal], BL = largoCompas(o.met), PU = pulso(o.met), m = adaptarMotivo(o.motivo, o.met), men = MODOS[o.modo].s[2] === 3, casa = men ? 'i' : 'I', P = C.parts, A = o.frases.A, B = o.frases.B, mB = B.motivo ? adaptarMotivo(B.motivo, o.met) : m, acA = A.ac || Array(8).fill(casa), acB = B.ac || acA;
  const X = { C, p: { ...p, estilo: o.pal, orn: o.orn }, E, rH: azar(o.so * 3 + 1), rO: azar(o.so * 17 + 5), rT: azar(o.so * 7 + 9), BL, PU, met: o.met, bpm: o.bpm, ener: .8, orn: o.orn, m, fiel: 1, th: frase(A.cel, m, BL), th2: frase(B.cel, mB, BL) };
  const forma = v === 0 ? [{ id: 'sem', tipo: 'semilla', mat, e: .5, n: 2 }] : v === 1 ? [{ id: 'fr' + mat, tipo: 'frase', mat, e: .5, n: 8 }] : v === 2 ? [{ id: 'es' + mat, tipo: o.esc > .82 ? 'climax' : (o.esc ?? .6) < .4 ? 'solo' : 'tema', mat, e: o.esc ?? .6, n: 8, plano: 1 }] : o.forma.length ? o.forma : [bloque('tema', 'A', .5)];
  const NB = { intro: 4, solo: 8, tema: 8, puente: 8, desarrollo: 8, climax: 8, coda: 4 }, dif = { intro: [.6, 1.3], solo: [.85, 1.1], tema: [.95, 1.1], puente: [.9, 1.15], desarrollo: [.7, 1.2], climax: [.97, 1], coda: [1.1, .4] };
  const secs = forma.map((f, k) => {
    const n = f.n || NB[f.tipo], q = f.mat === 'B' ? acB : acA; let ac; if (f.tipo === 'intro') ac = [casa, casa, q[2], q[3]]; else if (f.tipo === 'coda') ac = [men ? 'bVI' : 'IV', 'iv', casa, casa]; else if (f.tipo === 'desarrollo') { const D = E.D ? E.D[(o.so + k) % E.D.length].split(' ') : [q[0], q[3], q[4], q[5]]; ac = D.concat([q[4], q[5], men ? 'iv' : 'IV', 'V']); } else ac = q;
    const dn = o.din[f.id], tp = o.tmp[f.id], d = f.plano || !dif[f.tipo] ? [1, 1] : dif[f.tipo], iv = [clamp(f.e * d[0], .06, 1), clamp(f.e * d[1], .06, 1)], s = { id: f.id, tipo: f.tipo, mat: f.mat, nom: f.nom || { semilla: 'Tu semilla', frase: 'Frase ' + f.mat }[f.tipo] || (NOMSEC[f.tipo] + (['tema', 'puente', 'climax', 'solo'].includes(f.tipo) ? ' ' + f.mat : '')), iv, n, dk: f.dk || 0 }; s.i0 = C.bars.length;
    for (let i = 0; i < n; i++) { const pr = C.bars[C.bars.length - 1], t = pr ? pr.t + pr.len : 0, u = n > 1 ? i / (n - 1) : 0, tn = mod(o.ton + s.dk, 12); let bp = o.bpm * (tp && tp[i] || (v === 3 && f.tipo === 'coda' && i > n - 3 ? (i === n - 1 ? .7 : .85) : 1)); C.bars.push({ t, len: BL, met: o.met, bpm: Math.round(bp), ton: tn, modo: o.modo, fif: armadura(tn, o.modo), ac: acorde(ac[i % ac.length]), sec: C.secs.length, i: dn && dn[i] != null ? dn[i] : iv[0] + (iv[1] - iv[0]) * u, rm: i ? null : s.nom, mov: i || k ? null : rot, x: o.bat[f.id] ? o.bat[f.id][i] : null }); }
    s.bars = C.bars.slice(s.i0); s.t = s.bars[0].t; s.len = n * BL; if (dn) s.iv = [s.bars[0].i, s.bars[n - 1].i]; C.secs.push({ id: f.id, n: s.nom, tipo: s.tipo, mat: s.mat, t: s.t, len: s.len, iv: s.iv, dk: s.dk }); return s;
  });
  if (v < 2) { const s = secs[0], mel = realizar(X, v ? (mat === 'B' ? X.th2 : X.th) : (mat === 'B' ? mB : m), s.bars); cantar(X, 'pn', mel, .62); P.pn.forEach(n => { if (!n.r) n.r = 'melodia'; if (n.p < 60) n.p += 12; }); if (v) { let c = 53; s.bars.forEach(b => { const w = cerrado(pcs(b), c, 3), r = 36 + mod(b.ton + b.ac.r, 12); w.filter(q => q < 60).concat(r > 43 ? r - 12 : r).forEach(q => P.pn.push({ t: b.t, l: BL, p: q, v: .36, a: '', r: 'acordes' })); }); } }
  else {
    X.ost = X.rO.de(E.ost || ['x.x.x.x.x.x.x.x.']); X.idx = X.rO.de(E.idx || [[0, 1, 2, 1]]); const antes = {}; for (const k in P) { antes[k] = P[k]; P[k] = []; }
    secs.forEach((s, k) => escribir(X, s, k, v === 2 ? [s] : secs)); if (o.capas.esferas.q === 'or') gravedad({ ...X, p: { ...X.p, st: o.so } }, secs, Math.max(.35, o.grav || .5));
    /* Cada función: la orquesta, tus manos o silencio */
    const mov = {}; for (const k in P) P[k] = P[k].filter(n => { const c = o.capas[n.r]; if (!c || c.q === 'or' && (c.i === 'auto' || c.i === k)) return true; if (c.q !== 'or') return false; if (I[c.i].bat !== I[k].bat) return true; (mov[c.i] = mov[c.i] || []).push(n); return false; });
    for (const k in mov) { const un = {}; mov[k].forEach(n => { let q = n.p; while (q < I[k].r[0]) q += 12; while (q > I[k].r[1]) q -= 12; const c = n.t + '/' + q; if (un[c]) return; un[c] = 1; P[k].push({ ...n, p: q, a: n.a && !(n.a === 's' ? I[k].stac : I[k].trem) ? '' : n.a }); }); }
    secs.forEach(s => o.tomas.forEach(T => { if (T.off || T.mat !== s.mat || ['intro', 'desarrollo', 'coda'].includes(s.tipo) || v === 3 && (T.cu === 'medio' && s.iv[1] < .5 || T.cu === 'cima' && s.tipo !== 'climax')) return; T.ns.forEach(n => { if (n.t < s.len) P[T.i].push({ t: s.t + n.t, l: Math.min(n.l, s.len - n.t), p: I[T.i].bat ? n.p : n.p + (s.dk > 6 ? s.dk - 12 : s.dk), v: clamp(n.v * (.75 + .4 * s.bars[0].i), .1, 1), a: '', r: T.r, u: 2 }); }); }));
    for (const k in P) P[k] = antes[k].concat(P[k]);
  }
  C.bars.slice(secs[0].i0).forEach(b => { if (b.x == null) return; for (const k in P) P[k].forEach(n => { if (n.t >= b.t && n.t < b.t + b.len) n.v = clamp(n.v * b.x, .05, 1); }); });
}

/* ── Oído crítico: lo que diría un maestro con la partitura en la mano ── */
function analizar(C) {
  const o = [], N_ = (k, t, tec, bar) => o.push({ k, t, tec, bar }), mel = [], baj = [], u = {}; for (const k in C.parts) C.parts[k].forEach(n => { if (n.r === 'melodia' && !(u[n.t] >= n.p)) { u[n.t] = n.p; } if (n.r === 'bajo') baj.push(n); }); for (const k in C.parts) C.parts[k].forEach(n => { if (n.r === 'melodia' && u[n.t] === n.p && !mel.some(z => z.t === n.t)) mel.push({ ...n, k }); }); mel.sort((a, b) => a.t - b.t); baj.sort((a, b) => a.t - b.t); const enB = t => C.bars.findIndex(b => t < b.t + b.len);
  if (mel.length > 3) {
    let sal = 0, pas = 0, sin = []; for (let i = 1; i < mel.length; i++) { if (mel[i].t - mel[i - 1].t > 32) continue; const d = mel[i].p - mel[i - 1].p, a = Math.abs(d); if (a > 0 && a <= 2) pas++; else if (a > 4 && a < 12) { sal++; const s = mel[i + 1]; if (s && a >= 7 && Math.sign(s.p - mel[i].p) === Math.sign(d) && Math.abs(s.p - mel[i].p) > 2) sin.push(enB(mel[i].t)); } }
    const c = pas / Math.max(1, pas + sal); if (c > .45 && c < .93) N_('si', 'Tu melodía se puede cantar: camina casi siempre y salta cuando importa.', `${Math.round(c * 100)} % de movimiento por grado conjunto.`); else if (c >= .93) N_('idea', 'La melodía camina sin saltar nunca. Un solo salto grande, una vez, la haría inolvidable.', 'Prueba una 5ª, 6ª u 8ª ascendente hacia el punto culminante.'); else N_('ojo', 'La melodía salta mucho y cuesta cantarla. Llena algunos saltos con notas vecinas.', `Solo ${Math.round(c * 100)} % de grado conjunto.`);
    if (sin.length) N_('idea', 'Después de un salto grande, el oído agradece volver un poco hacia atrás.', 'Salto de 5ª o más seguido en la misma dirección.', sin[0]);
    const fu = mel.filter(n => { const b = C.bars[enB(n.t)]; return (n.t - b.t) % pulso(b.met) === 0 && n.l >= 4; }), ch = fu.filter(n => { const b = C.bars[enB(n.t)], pc = mod(n.p, 12), ac = pcs(b); if (ac.includes(pc)) return false; const s = mel[mel.findIndex(z => z.t === n.t) + 1]; return !(s && Math.abs(s.p - n.p) <= 2) && ac.some(q => [1, 11].includes(mod(pc - q, 12))); }); if (ch.length > fu.length * .12) N_('ojo', 'Hay notas largas que rozan con el acorde y no se resuelven. Si no es a propósito, cambia el acorde de ese compás.', `${ch.length} tiempos fuertes a distancia de semitono de una nota del acorde, sin resolver.`, enB(ch[0].t)); else N_('si', 'Melodía y armonía se abrazan bien.', `${fu.length ? Math.round(100 * (1 - ch.length / fu.length)) : 100} % de los tiempos fuertes sin choque pendiente.`);
    let pq = []; for (let i = 1; i < baj.length; i++) { const a = baj[i - 1], b = baj[i]; if (a.p === b.p || a.t === b.t) continue; const x = mel.filter(n => n.t <= a.t + 1).pop(), y = mel.find(n => n.t >= b.t); if (!x || !y || y.t > b.t + 1 || x.p === y.p) continue; const d0 = mod(x.p - a.p, 12), d1 = mod(y.p - b.p, 12); if (d0 === d1 && (d0 === 7 || d0 === 0) && Math.sign(y.p - x.p) === Math.sign(b.p - a.p)) pq.push(enB(b.t)); } pq = [...new Set(pq)]; if (pq.length > 2) N_('idea', 'A veces la melodía y el bajo se mueven pegados, como si fueran una sola voz. Haz que uno suba cuando el otro baja.', `Quintas u octavas paralelas entre voces extremas en ${pq.length} compases. En estilo cinematográfico pueden ser intencionales.`, pq[0]);
    const vient = ['fl', 'rec', 'ob', 'cl', 'bn', 'hn', 'tp'], ag = []; C.secs.forEach(s => { vient.forEach(k => { const a = C.parts[k].filter(n => n.t >= s.t && n.t < s.t + s.len && n.u); let ini = null, fin = 0; a.forEach(n => { if (ini === null || n.t > fin) ini = n.t; fin = Math.max(fin, n.t + n.l); const b = C.bars[enB(ini)]; if ((fin - ini) / (b.len) > 6 && !ag.length) ag.push([k, enB(ini)]); }); }); }); if (ag.length) N_('ojo', `Quien toca ${I[ag[0][0]].n.toLowerCase()} necesita respirar: lleva más de seis compases sin un silencio.`, 'Deja un silencio al final de cada idea, o reparte la línea con otro viento.', ag[0][1]);
  }
  if (C.p.vista >= 3 || !C.obra) {
    const e = C.bars.map(b => 0); for (const k in C.parts) C.parts[k].forEach(n => { e[enB(n.t)] += n.v * Math.min(n.l, 8); }); const s3 = e.map((_, i) => (e[i - 1] || e[i]) + e[i] + (e[i + 1] || e[i])), mx = Math.max(...s3), pos = (s3.indexOf(mx) + .5) / e.length, mn = s3.slice().sort((a, b) => a - b)[Math.floor(e.length * .15)];
    const hi = C.p.todos ? .98 : .92; if (pos > .55 && pos < hi) N_('si', 'La cima llega en buen momento: después de la mitad y con tiempo para despedirse.', `Punto de máxima energía al ${Math.round(pos * 100)} %. La sección áurea está en el 62 %.`, s3.indexOf(mx)); else N_('ojo', pos <= .55 ? 'La cima llega muy temprano y lo que sigue parece sobrar. Guarda fuerza para después.' : 'La obra se corta en lo más alto. Regálale unos compases para volver a tierra.', `Máxima energía al ${Math.round(pos * 100)} % de la obra.`, s3.indexOf(mx));
    if (mx / Math.max(1, mn) < 2.4) N_('idea', 'Todo suena con una fuerza parecida. Para que algo sea grande, algo tiene que ser pequeño: calla capas en una sección.', `Relación de densidad ${(mx / Math.max(1, mn)).toFixed(1)} a 1.`); else N_('si', 'Hay luz y sombra: los momentos pequeños hacen grandes a los grandes.', `Relación de densidad ${(mx / Math.max(1, mn)).toFixed(1)} a 1.`);
    if (C.obra) { const f = C.secs; if (!f.some(s => s.mat === 'B' && s.tipo !== 'desarrollo')) N_('idea', 'Todo nace de la frase A. Una frase B distinta haría que A se extrañe, y su regreso emocione.', 'Falta contraste temático.'); const li = f.findIndex((s, i) => i > 1 && s.tipo === f[i - 1].tipo && s.mat === f[i - 1].mat && s.tipo === f[i - 2].tipo && s.mat === f[i - 2].mat); if (li > 0) N_('ojo', 'Tres veces lo mismo seguido. A la tercera, sorprende.', 'Regla de tres: afirma, confirma, transforma.', C.bars.findIndex(b => b.t === f[li].t)); }
    const ub = C.bars[C.bars.length - 1]; if (ub.ac.r === 0) N_('si', 'La obra termina en casa. Se siente completa.', 'Reposo final sobre la tónica.'); else N_('idea', 'La obra termina fuera de casa. Si quieres dejar una pregunta, perfecto; si no, cierra con el acorde de reposo.', `Último acorde: ${ub.ac.s}.`, C.bars.length - 1);
  }
  let bar_ = -1, cu = 0; C.bars.forEach((b, i) => { const g = new Set(); for (const k in C.parts) if (!I[k].bat && k !== 'ti') C.parts[k].forEach(n => { if (n.t <= b.t && n.t + n.l > b.t && n.p < 48 && n.l >= 4) g.add(n.p); }); const a = [...g].sort((x, y) => x - y); if (a.some((q, j) => j && q - a[j - 1] < 5)) { cu++; if (bar_ < 0) bar_ = i; } }); if (cu > C.bars.length * .15) N_('ojo', 'Abajo hay barro: varias notas graves muy juntas. En lo profundo, deja espacio; arriba, júntalas.', `Intervalos menores de 4ª por debajo de Do3 en ${cu} compases.`, bar_);
  return o.sort((a, b) => ({ ojo: 0, idea: 1, si: 2 }[a.k] - { ojo: 0, idea: 1, si: 2 }[b.k]));
}

/* ── Tiempo ── */
/* b.bs: duración real de cada pulso, cuando el tiempo lo puso una mano humana */
function mapaTiempo(C) { let s = 0; const o = []; C.bars.forEach(b => { b.s = s; if (b.bs) { const l = b.len / b.bs.length; b.bs.forEach((d, i) => { o.push({ t: b.t + i * l, s, k: d / l }); s += d; }); } else { const k = 60 / b.bpm / 4 * (b.met[1] === 8 ? 2 / 3 : 1); o.push({ t: b.t, s, k }); s += b.len * k; } b.e = s; }); return o; }
function aSeg(mt, t) { let a = 0, b = mt.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (mt[m].t <= t) a = m; else b = m - 1; } return mt[a].s + (t - mt[a].t) * mt[a].k; }
function aTic(mt, s) { let a = 0, b = mt.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (mt[m].s <= s) a = m; else b = m - 1; } return mt[a].t + (s - mt[a].s) / mt[a].k; }

/* ── Afinación: desvío en cents respecto de la tecla temperada, según la tónica ── */
const JUSTA = [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 9 / 5, 15 / 8].map((r, i) => 1200 * Math.log2(r) - 100 * i);
const PITA = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5].map(q => q * 1.955);
function cents(sis, pc) { return sis === 'justa' ? JUSTA[pc] : sis === 'pitagorica' ? PITA[pc] : 0; }

/* Lo que tú tocas → semilla en grados */
function aGrados(notas, ton, modo) { const s = MODOS[modo].s; return notas.map(n => { let b = 0, m = 99; for (let d = -14; d <= 21; d++) { const q = 60 + ton + 12 * Math.floor(d / 7) + s[mod(d, 7)], e = n.p - q; if (Math.abs(e) < Math.abs(m)) { m = e; b = d; } } const o = { d: b, t: n.t, l: n.l }; if (m) o.x = m; return o; }); }

/* las primeras sinfonías, las que abren la app y suenan en los universos */
const PROTOS = [
  { estilo: 'jinete', st: 21, sh: 4, so: 7, ext: 'media', ener: .75, orn: .6, grav: .1, titulo: 'El que camina solo' },
  { estilo: 'epopeya', st: 8, sh: 13, so: 3, ext: 'media', ener: .9, orn: .75, grav: .1, titulo: 'La flota despierta' },
  { estilo: 'lunas', st: 34, sh: 5, so: 2, ext: 'media', ener: .8, orn: .6, grav: .15, titulo: 'Dos lunas sobre el Reloncaví' },
  { estilo: 'esferas', st: 144, sh: 1, so: 5, ext: 'media', ener: .75, orn: .5, grav: .8, titulo: 'Armonía del Surgente' },
  { estilo: 'bosque', st: 55, sh: 3, so: 8, ext: 'media', ener: .65, orn: .5, grav: .2, titulo: 'Un búho salió volando' },
  { estilo: 'eneagrama', st: 9, sh: 6, so: 3, ext: 'media', ener: .8, orn: .65, grav: .15, titulo: 'Ralok ante la primera puerta' },
  { estilo: 'umbral', st: 13, sh: 2, so: 9, ext: 'media', ener: .7, orn: .5, grav: .1, titulo: 'Antes del salto' },
  { estilo: 'epopeya', st: 89, sh: 21, so: 34, ext: 'sinfonia', ener: .85, orn: .7, grav: .1, titulo: 'Sinfonía de la estela' },
  { estilo: 'gesta', st: 21, sh: 8, so: 13, ext: 'media', ener: .9, orn: .6, grav: .1, titulo: 'El paso de los reinos' },
  { estilo: 'oriente', st: 34, sh: 4, so: 5, ext: 'media', ener: .8, orn: .6, grav: .15, titulo: 'Viento entre los bambúes' },
  { estilo: 'kaitreng', st: 55, sh: 7, so: 3, ext: 'larga', ener: .95, orn: .7, grav: .1, titulo: 'Kai Kai y Treng Treng' },
  { estilo: 'dragon', st: 88, sh: 6, so: 8, ext: 'media', ener: .95, orn: .65, grav: .1, titulo: 'Isa, la dragona blanca' }
];
G.Motor = { PROTOS, PHI, INST, I, FAMILIA, MODOS, CAL, ESTILOS, MUNDOS, NOMSEC, TITULOS, azar, componer, crearMotivo, adaptarMotivo, largoCompas, pulso, escala, pcs, armadura, mapaTiempo, aSeg, aTic, cents, aGrados, palabraFib, mod, clamp, limpiar, acorde, FUNCION, ROLES, CARACTER, CELDAS, celda, frase, movObra, realizar, cantar, disponer, sostener, amolda, patron, limpiar2: limpiar, lof: 0, planForma, PLANTILLAS, ACORDES, sugerir, ajuste, nuevaObra, movimientoNuevo, analizar, grado, encajar, cerrado };
})(typeof window !== 'undefined' ? window : globalThis);
