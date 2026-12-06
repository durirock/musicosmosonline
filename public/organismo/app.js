/* Organismo del Ser — app (Chamalanquimyst Labs) */
{
const $ = id => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), num = x => typeof x === 'number' && isFinite(x);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const A = window.OrganismoArbol, COL = A.COL;
const FREQ = ['Nunca', 'Pocas veces', 'La mitad del tiempo', 'Casi siempre', 'Siempre'];
const AGREE = ['Muy en desacuerdo', 'En desacuerdo', 'Neutral', 'De acuerdo', 'Muy de acuerdo'];

/* ---------- dimensiones ---------- */
const D = [
 { id: 'sueno', n: 'Descanso', g: 'raiz', f: 80, it: [
  ['Me duermo en menos de media hora después de acostarme.'], ['Despierto sintiéndome recuperado.'],
  ['Durante el día me cuesta mantenerme alerta por sueño.', 1], ['Me acuesto y despierto a horas parecidas, también el fin de semana.']],
  tip: 'Las raíces se nutren de noche: hora fija para despertar, luz de mañana y un umbral sin pantallas de 45 minutos antes de dormir.' },
 { id: 'alimentacion', n: 'Alimentación', g: 'raiz', f: 75, it: [
  ['Como verduras o ensaladas al menos dos veces al día.'], ['Hay legumbres en mi semana al menos tres veces.'],
  ['Uso aceite de oliva como grasa principal y como frutos secos o semillas.'], ['Como ultraprocesados (bebidas azucaradas, snacks, comida rápida, embutidos).', 1]],
  tip: 'Agrega antes de quitar: legumbres, un puñado de frutos secos y una ensalada al día desplazan solos a los ultraprocesados.' },
 { id: 'microbiota', n: 'Microbiota', g: 'raiz', f: 70, it: [
  ['Como alimentos fermentados vivos (kéfir, yogur natural, chucrut, kombucha, kimchi).'], ['Como una gran variedad de plantas distintas en la semana (frutas, verduras, granos, semillas, hierbas).'],
  ['Como granos integrales y fibra (avena, quínoa, pan integral, legumbres).'], ['Tengo molestias digestivas (hinchazón, dolor, tránsito irregular).', 1]],
  tip: 'Un fermentado vivo al día y 30 plantas distintas por semana. En Nutrientes están las recetas para fermentar en casa.' },
 { id: 'movimiento', n: 'Movimiento', g: 'raiz', f: 75, it: [
  ['Me muevo con intensidad moderada al menos 30 minutos la mayoría de los días.'], ['Hago ejercicios de fuerza o una práctica corporal exigente al menos dos veces por semana.'],
  ['Paso la mayor parte del día sentado.', 1], ['Escucho las señales de mi cuerpo (cansancio, tensión, hambre) y respondo a ellas.']],
  tip: '150 minutos semanales de movimiento moderado, más dos sesiones de fuerza o práctica. Tu práctica cuenta.' },
 { id: 'trabajo', n: 'Sostén y trabajo', g: 'tronco', f: 0, it: [
  ['Mi trabajo me da una base estable (ingresos, horario, continuidad).'], ['Siento que lo que hago en mi trabajo tiene sentido.'],
  ['Termino la jornada emocionalmente agotado.', 1], ['Tengo cierto control sobre cómo organizo mi trabajo.']],
  tip: 'El tronco pide un marco que sostenga sin que tú generes toda la inercia: límites de horario, acuerdos claros, una tarea a la vez.' },
 { id: 'creacion', n: 'Creación', g: 'copa', f: 0, it: [
  ['Dedico tiempo a crear algo propio (arte, música, código, escritura, cocina, oficio).'], ['Entro en estados de concentración absorbente haciendo algo que me importa.'],
  ['Puedo expresar quién soy en lo que hago.'], ['Termino o comparto lo que empiezo a crear.']],
  tip: 'Un ritual creativo breve y diario, sin meta de producto, engrosa esta rama sin robarle savia a las raíces.' },
 { id: 'estudio', n: 'Aprendizaje', g: 'copa', f: 0, it: [
  ['Estoy aprendiendo algo que me hace crecer.'], ['Me siento capaz de lograr lo que me propongo.'],
  ['Avanzo en mis metas de estudio o formación a un ritmo que me deja tranquilo.'], ['Me siento estancado.', 1]],
  tip: 'Aprender pide bloques protegidos y cortos. Cerrar lo que está a medio terminar libera más energía que empezar algo nuevo.' },
 { id: 'vinculos', n: 'Vínculos', g: 'copa', f: 75, it: [
  ['Paso tiempo de calidad, sin pantallas, con personas que quiero.'], ['Tengo a alguien a quien recurrir si lo necesito.'],
  ['Siento que las personas cercanas me conocen de verdad.'], ['Me siento solo aunque esté acompañado.', 1]],
  tip: 'Los vínculos se riegan con presencia: un encuentro fijo a la semana, sin pantallas, con alguien que importa.' },
 { id: 'espiritu', n: 'Sentido y contemplación', g: 'copa', f: 0, it: [
  ['Siento que mi vida tiene una dirección que me importa.'], ['Tengo momentos de quietud o práctica contemplativa (meditación, oración, naturaleza, silencio).'],
  ['Me doy cuenta de lo que siento mientras lo siento.'], ['Vivo en piloto automático.', 1]],
  tip: 'Unos minutos de quietud al día, sin buscar nada, devuelven la dirección a la savia.' },
 { id: 'economia', n: 'Seguridad material', g: 'copa', f: 0, it: [
  ['Mis ingresos cubren mis gastos básicos sin angustia.'], ['Podría enfrentar un gasto imprevisto importante.'],
  ['Lo que hago genera frutos concretos (ingresos, intercambio, reconocimiento).'], ['Me preocupa el dinero al punto de afectar mi descanso o mi ánimo.', 1]],
  tip: 'Los frutos aparecen cuando una rama se abre al mundo: un canal concreto para que lo que haces vuelva como sustento.' },
 { id: 'juego', n: 'Pausa y juego', g: 'copa', f: 65, it: [
  ['Tengo ratos de ocio que no tienen que producir nada.'], ['Al terminar el día logro desconectarme mentalmente de las obligaciones.'],
  ['Me río o juego (con otros, con niños, con animales, solo).'], ['Sacrifico horas de sueño para seguir trabajando o creando.', 1]],
  tip: 'Descanso que no se convierte en proyecto. Desconectar al final del día es lo que más protege del agotamiento.' }];
const BY = Object.fromEntries(D.map(d => [d.id, d]));
const ROOTS = A.ROOTS, CANOPY = A.BR;

/* prácticas: [id, nombre, pesos por dimensión] */
const PRAC = [
 ['aikido', 'Aikido / artes marciales', { movimiento: 1, espiritu: .4 }], ['caminar', 'Caminar', { movimiento: 1 }], ['correr', 'Correr', { movimiento: 1 }],
 ['bici', 'Bicicleta', { movimiento: 1 }], ['nadar', 'Natación', { movimiento: 1 }], ['fuerza', 'Gimnasio / fuerza', { movimiento: 1 }],
 ['yoga', 'Yoga', { movimiento: .7, espiritu: .6 }], ['taichi', 'Tai chi / qigong', { movimiento: .6, espiritu: .7 }], ['danza', 'Danza', { movimiento: 1, juego: .4 }],
 ['montana', 'Montaña / escalada', { movimiento: 1, juego: .4 }], ['equipo', 'Deporte en equipo', { movimiento: 1, vinculos: .4, juego: .5 }],
 ['meditacion', 'Meditación / zazen', { espiritu: 1 }], ['oracion', 'Oración', { espiritu: 1 }], ['respiracion', 'Respiración consciente', { espiritu: .8 }],
 ['naturaleza', 'Tiempo en la naturaleza', { espiritu: .5, juego: .5, movimiento: .3 }], ['musica', 'Música / instrumento', { creacion: 1 }],
 ['arte', 'Dibujo / pintura', { creacion: 1 }], ['escritura', 'Escritura', { creacion: 1 }], ['oficio', 'Oficio manual / madera', { creacion: 1 }],
 ['codigo', 'Programación creativa', { creacion: 1 }], ['huerta', 'Huerta / jardinería', { movimiento: .5, juego: .5 }],
 ['cocina', 'Cocinar / fermentar', { creacion: .3, alimentacion: .6, microbiota: .5 }], ['juegos', 'Juego con hijos o amigos', { juego: 1, vinculos: .6 }],
 ['circulo', 'Círculo / grupo de pares', { vinculos: 1, espiritu: .4 }]];
const PBY = Object.fromEntries(PRAC.map(p => [p[0], p]));
const PTARGET = { movimiento: 150, espiritu: 70, creacion: 300, juego: 120, vinculos: 180, alimentacion: 120, microbiota: 120 };
const PW = { movimiento: .4, espiritu: .25, creacion: .2, juego: .2, vinculos: .15, alimentacion: .15, microbiota: .15 };

/* Big Five: Mini-IPIP (Donnellan et al., 2006; ítems IPIP de dominio público), traducción propia */
const B5 = [
 ['E', 'Soy el alma de la fiesta.'], ['A', 'Me conmueven los sentimientos de los demás.'], ['C', 'Hago mis tareas de inmediato.'], ['N', 'Tengo cambios de ánimo frecuentes.'], ['O', 'Tengo una imaginación vívida.'],
 ['E', 'No hablo mucho.', 1], ['A', 'No me interesan los problemas de otras personas.', 1], ['C', 'A menudo olvido dejar las cosas en su lugar.', 1], ['N', 'Estoy relajado la mayor parte del tiempo.', 1], ['O', 'No me interesan las ideas abstractas.', 1],
 ['E', 'Converso con mucha gente distinta en las reuniones.'], ['A', 'Siento las emociones de los demás.'], ['C', 'Me gusta el orden.'], ['N', 'Me altero con facilidad.'], ['O', 'Me cuesta entender ideas abstractas.', 1],
 ['E', 'Me mantengo en segundo plano.', 1], ['A', 'En realidad no me interesan los demás.', 1], ['C', 'Desordeno las cosas.', 1], ['N', 'Rara vez me siento triste.', 1], ['O', 'No tengo buena imaginación.', 1]];
const TRAIT = { O: 'Apertura', C: 'Responsabilidad', E: 'Extraversión', A: 'Amabilidad', N: 'Sensibilidad emocional' };
const CRQ = [
 ['Si fueras totalmente libre de organizar tu día, ¿cuándo harías tu trabajo mental más exigente?', ['Temprano en la mañana', 'A media mañana', 'Después de almuerzo', 'Al atardecer', 'En la noche']],
 ['Durante la primera media hora después de despertar, te sientes…', ['Muy despierto', 'Bastante despierto', 'Algo dormido', 'Muy dormido']],
 ['Un día sin compromisos, ¿a qué hora te llega el sueño de forma natural?', ['Antes de las 22', '22 a 23 h', '23 a 00:30 h', '00:30 a 2 h', 'Después de las 2']]];
const SPECIES = {
 'O+': ['Arrayán', 'Corteza canela que muda y se reinventa; ramas que exploran. Tu riesgo: abrir más caminos de los que cierras.'],
 'O-': ['Lenga', 'Arraiga en lo conocido y resiste en altura. Tu fuerza es la constancia en lo esencial.'],
 'C+': ['Alerce', 'Crecimiento lento, constante, milenario. Tu riesgo: que la disciplina se vuelva exigencia sin descanso.'],
 'C-': ['Chilco', 'Florece donde cae, espontáneo. Tu raíz agradece estructuras externas simples.'],
 'E+': ['Ulmo', 'Florece abundante y atrae a muchos. Tu riesgo: dispersarte en la floración.'],
 'E-': ['Coigüe', 'Crece alto y en silencio en el bosque profundo. Tu riesgo: que los vínculos se sequen por falta de riego.'],
 'A+': ['Maqui', 'Da fruto para todos. Tu riesgo: quedarte sin savia por nutrir a otros.'],
 'A-': ['Ciprés de la cordillera', 'Independiente, crece en la roca. Tus vínculos se riegan con pequeños gestos regulares.'],
 'S+': ['Araucaria', 'Raíz profunda que resiste viento y nieve. Tu riesgo: no registrar tu propio cansancio.'],
 'S-': ['Notro', 'Color intenso, siente cada cambio del clima. Tu sistema nervioso es fino: el descanso es tu medicina.']};
const ANIMAL = { alondra: ['Alondra', 'matutino: tu mente se enciende temprano'], colibri: ['Colibrí', 'intermedio: flexible, con energía cerca del mediodía'], buho: ['Búho', 'vespertino: tu reloj interno corre tarde y la noche te llama a crear'] };

/* ---------- estado ---------- */
let S = store.get('organismo.v3') || {};
S.ans = S.ans || {}; S.imp = S.imp || {}; S.prac = S.prac || {}; S.custom = S.custom || []; S.b5 = S.b5 || {}; S.cr = S.cr || {};
S.rit = Object.assign({ dormir: '23:30', desp: '07:00', dormirLibre: '00:30', libre: '08:30', eDesde: '10:00', eHasta: '13:00' }, S.rit || {});
D.forEach(d => { if (!num(S.imp[d.id])) S.imp[d.id] = 6; });
let LOG = store.get('organismo.log') || {};
const save = () => store.set('organismo.v3', S), saveLog = () => store.set('organismo.log', LOG);

/* ---------- tiempo ---------- */
const toM = s => { const [a, b] = String(s).split(':').map(Number); return a * 60 + b; };
const span = (a, b) => (toM(b) - toM(a) + 1440) % 1440;
const fmt = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const hoy = () => ymd(new Date());
const dec = x => x.toFixed(1).replace('.', ',');
const sleepScore = h => { let v = Math.pow(clamp(h / 7.5, 0, 1), 1.5) * 100; if (h > 9.5) v *= .9; return v; };

/* ---------- cálculo ---------- */
function practiceWeek() {
 const wk = {}; const add = (w, min) => { for (const k in w) wk[k] = (wk[k] || 0) + w[k] * min; };
 for (const id in S.prac) { const p = PBY[id], x = S.prac[id]; if (p && x) add(p[2], (+x.ses || 0) * (+x.min || 0)); }
 S.custom.forEach(c => { if (c && BY[c.cat]) add({ [c.cat]: 1 }, (+c.ses || 0) * (+c.min || 0)); });
 return wk;
}
function chrono() {
 const r = S.rit, sdw = span(r.dormir, r.desp) / 60, sdf = span(r.dormirLibre, r.libre) / 60;
 let msf = (toM(r.dormirLibre) + sdf * 30) % 1440 / 60; if (msf > 12) msf -= 24;
 let msw = (toM(r.dormir) + sdw * 30) % 1440 / 60; if (msw > 12) msw -= 24;
 const sdweek = (5 * sdw + 2 * sdf) / 7, msfsc = sdf > sdw ? msf - (sdf - sdweek) / 2 : msf;
 const it = [0, 1, 2].map(i => num(S.cr[i]) ? S.cr[i] / (CRQ[i][1].length - 1) : .5);
 const e = clamp(.5 * clamp((msfsc - 2) / 5, 0, 1) + .5 * it.reduce((a, b) => a + b, 0) / 3, 0, 1);
 return { e, tipo: e < .38 ? 'alondra' : e > .62 ? 'buho' : 'colibri', msfsc, sj: Math.abs(msf - msw), sdw, sdf };
}
function bigFive() {
 const t = { O: 0, C: 0, E: 0, A: 0, N: 0 };
 B5.forEach((q, i) => { const x = num(S.b5[i]) ? S.b5[i] : 2; t[q[0]] += q[2] ? 4 - x : x; });
 for (const k in t) t[k] = Math.round(t[k] / 16 * 100);
 return t;
}
function archetype(b) {
 const dev = [['O', b.O - 50], ['C', b.C - 50], ['E', b.E - 50], ['A', b.A - 50], ['S', 50 - b.N]].sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
 const key = i => dev[i][0] + (dev[i][1] >= 0 ? '+' : '-');
 return { main: SPECIES[key(0)], second: SPECIES[key(1)] };
}
function compute() {
 const base = {};
 D.forEach(d => { const v = d.it.map((q, i) => { const x = S.ans[d.id + '-' + i]; return num(x) ? (q[1] ? 4 - x : x) : 2; }); base[d.id] = v.reduce((a, b) => a + b, 0) / v.length / 4 * 100; });
 base.sueno = .6 * base.sueno + .4 * sleepScore(span(S.rit.dormir, S.rit.desp) / 60);
 const wk = practiceWeek();
 for (const k in PW) { const ps = Math.pow(clamp((wk[k] || 0) / PTARGET[k], 0, 1), .8) * 100; if (k === 'movimiento' || wk[k] > 0) base[k] = (1 - PW[k]) * base[k] + PW[k] * ps; }
 const ideal = {}; D.forEach(d => ideal[d.id] = Math.round(Math.max(d.f, 45 + 4.5 * S.imp[d.id])));
 D.forEach(d => base[d.id] = Math.round(base[d.id]));
 const b5 = bigFive(), cr = chrono();
 S.res = { base, ideal, b5, cr, fecha: hoy(), snaps: (S.res && S.res.snaps || []) };
 const now = current(hoy());
 S.res.snaps.push({ fecha: hoy(), i: index(now.val, ideal) }); S.res.snaps = S.res.snaps.slice(-40);
 save();
}
function logWindow(until, days) {
 const end = new Date(until + 'T12:00:00'), out = [];
 for (let i = 0; i < days; i++) { const d = new Date(end); d.setDate(end.getDate() - i); const e = LOG[ymd(d)]; if (e) out.push(e); }
 return out;
}
function hoursOf(e) { if (num(e.horas)) return e.horas; if (e.dormir && e.despertar) return span(e.dormir, e.despertar) / 60; return null; }
function logScores(es) {
 const m = (f, fn) => { const v = es.map(fn || (e => e[f])).filter(num); return v.length ? { a: v.reduce((x, y) => x + y, 0) / v.length, n: v.length } : null; };
 const o = {};
 const h = m(0, hoursOf), q = m('calidad');
 if (h) o.sueno = { v: sleepScore(h.a) * (q ? .7 : 1) + (q ? (q.a - 1) / 4 * 30 : 0), n: h.n };
 const mv = m('mov'), ps = m('pasos');
 if (mv || ps) o.movimiento = { v: Math.max(mv ? Math.pow(clamp(mv.a * 7 / 150, 0, 1), .8) * 100 : 0, ps ? clamp(ps.a / 8000, 0, 1) * 100 : 0), n: Math.max(mv ? mv.n : 0, ps ? ps.n : 0) };
 const pl = m('plantas'), fe = m('ferment'), up = m('ultra');
 if (pl || up) o.alimentacion = { v: (pl ? clamp(pl.a / 8, 0, 1) * 50 : 25) + (up ? (1 - clamp(up.a / 3, 0, 1)) * 50 : 25), n: Math.max(pl ? pl.n : 0, up ? up.n : 0) };
 if (fe || pl) o.microbiota = { v: (fe ? clamp(fe.a / 2, 0, 1) * 60 : 30) + (pl ? clamp(pl.a / 8, 0, 1) * 40 : 20), n: Math.max(fe ? fe.n : 0, pl ? pl.n : 0) };
 [['creacion', 60], ['estudio', 45], ['espiritu', 20], ['vinculos', 60], ['juego', 40]].forEach(([k, t]) => { const x = m(k); if (x) o[k] = { v: Math.pow(clamp(x.a / t, 0, 1), .8) * 100, n: x.n }; });
 const tr = m('trabajo'); if (tr) o.trabajoMin = tr.a;
 const en = m('energia'); if (en) o.energia = (en.a - 1) / 4;
 return o;
}
/* Killer Pendiente registra pomodoros, no la jornada completa: sus minutos cuentan como evidencia de actividad,
   y solo empujan el árbol hacia arriba cuando no hay registro manual de ese campo. */
function kpScores(es) {
 const o = {};
 [['creacion', 'creacion', 60], ['estudio', 'estudio', 45], ['espiritu', 'espiritu', 20], ['vinculos', 'vinculos', 60], ['mov', 'movimiento', 21]].forEach(([f, k, t]) => {
  const v = es.map(e => e.kp && e.kp[f]).filter(num); if (v.length) { const a = v.reduce((x, y) => x + y, 0) / v.length; o[k] = { v: Math.pow(clamp(a / t, 0, 1), .8) * 100, n: v.length }; } });
 return o;
}
function current(date) {
 if (!S.res) return null;
 const es = logWindow(date, 14), sc = logScores(es), val = {};
 const kp = kpScores(es);
 D.forEach(d => { const b = S.res.base[d.id]; let s = sc[d.id]; if (!s && kp[d.id] && kp[d.id].v > b) s = kp[d.id]; val[d.id] = s ? b * (1 - Math.min(.65, s.n / 14 * .65)) + s.v * Math.min(.65, s.n / 14 * .65) : b; });
 if (num(sc.trabajoMin) && sc.trabajoMin > 540) val.trabajo = Math.max(0, val.trabajo - Math.min(25, (sc.trabajoMin - 540) / 6));
 D.forEach(d => val[d.id] = Math.round(clamp(val[d.id], 0, 100)));
 const days = Object.keys(LOG).filter(k => k <= date).length;
 return { val, energia: num(sc.energia) ? sc.energia : null, edad: .6 + .4 * Math.min(1, days / 60), dias: days };
}
const mean = (v, ks) => ks.reduce((a, k) => a + v[k], 0) / ks.length;
function index(v, id) {
 let def = 0, exc = 0; D.forEach(d => { const x = v[d.id] - id[d.id]; if (x < 0) def -= x; else exc += x; });
 def /= D.length; exc /= D.length;
 return Math.round(clamp(100 - def * 1.4 - exc * .3 - Math.max(0, 60 - mean(v, ROOTS)) * .5, 0, 100));
}

/* ---------- rutas ---------- */
const VIEWS = ['arbol', 'registro', 'propuesta', 'nutrientes', 'ritmos', 'conectar', 'cuestionario'];
let view = '';
function route() {
 let v = location.hash.slice(1); if (!VIEWS.includes(v)) v = 'arbol';
 view = v;
 document.querySelectorAll('[data-view]').forEach(s => s.hidden = s.dataset.view !== v);
 document.querySelectorAll('nav a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + v ? 'page' : 'false'));
 const cur = document.querySelector('nav a[aria-current=page]'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
 if (v === 'arbol') renderTree();
 if (v === 'registro') renderLog();
 if (v === 'propuesta') renderProp();
 if (v === 'ritmos') renderRhythm();
 if (v === 'conectar') renderConnect();
 if (v === 'cuestionario') { if (step < 0) step = 0; renderStep(); }
 window.scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- árbol ---------- */
let tw = null, raf = 0, NOW = null;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
function drawTrees() {
 if (!tw || view !== 'arbol') return;
 A.draw($('cvIdeal'), tw.i, { titulo: 'Tu forma ideal', etiquetas: true, edad: 1, energia: .8 });
 A.draw($('cvHoy'), tw.h, { titulo: 'Hoy', etiquetas: true, edad: NOW.edad, energia: NOW.energia });
}
function tick() {
 raf = 0; let mv = false;
 for (const d of D) for (const [c, t] of [[tw.h, NOW.val], [tw.i, S.res.ideal]]) { const dv = t[d.id] - c[d.id]; if (!RM && Math.abs(dv) > .25) { c[d.id] += dv * .12; mv = true; } else c[d.id] = t[d.id]; }
 drawTrees(); if (mv) raf = requestAnimationFrame(tick);
}
function renderTree() {
 const has = !!S.res;
 document.querySelector('.sky').hidden = !has; $('res').hidden = !has; $('empty').hidden = has;
 if (!has) return;
 NOW = current(hoy()); const v = NOW.val, id = S.res.ideal;
 const seed = Object.fromEntries(D.map(d => [d.id, 20]));
 tw = { h: { ...seed }, i: { ...seed } }; if (!raf) raf = requestAnimationFrame(tick);
 const ix = index(v, id), L = A.lean(v), deg = Math.round(Math.abs(L) * 57.3);
 $('idx').textContent = ix;
 $('idxl').textContent = ix >= 80 ? 'Desarrollo armónico' : ix >= 60 ? 'Equilibrio dinámico' : ix >= 40 ? 'Crecimiento desbalanceado' : 'Organismo en tensión';
 $('lean').textContent = deg < 4 ? 'El árbol está erguido: la raíz sostiene la copa.' : `El árbol se inclina ${deg}°: la copa pesa más de lo que la raíz alcanza a sostener.`;
 const ra = Math.round(mean(v, ROOTS)), ca = Math.round(mean(v, CANOPY));
 let h = '';
 if (ra < ca - 8) h += `<p>Tus raíces (${ra}) son más pequeñas que tu copa (${ca}). Un árbol sano tiene raíces tan grandes como su copa: antes de crecer hacia arriba, toca nutrir hacia abajo.</p>`;
 const ds = D.map(d => ({ d, x: v[d.id] - id[d.id], w: (v[d.id] - id[d.id]) * (d.g === 'raiz' ? 1.3 : 1) })).sort((a, b) => a.w - b.w);
 ds.filter(o => o.x < -8).slice(0, 2).forEach(o => h += `<p><b>${o.d.n}</b> está ${-Math.round(o.x)} puntos bajo tu forma ideal. ${o.d.tip}</p>`);
 const hi = ds.slice().sort((a, b) => b.x - a.x)[0];
 if (hi.x > 10) h += `<p><b>${hi.d.n}</b> crece ${Math.round(hi.x)} puntos por sobre lo que tu forma ideal pide. Lo que crece de más no se poda: se le da raíz.</p>`;
 if (!h) h = '<p>Tus ramas y raíces crecen cerca de tu forma ideal. Cuida el ritmo más que la cantidad.</p>';
 if (mean(v, D.map(d => d.id)) < 35 || (v.espiritu < 30 && v.vinculos < 35)) h += '<p class="safe">Varias partes del árbol tienen poca savia a la vez. Si llevas semanas sintiéndote así, conversarlo con un profesional de salud mental puede ser la raíz más importante ahora.</p>';
 $('read').innerHTML = h;
 store.set('organismo.reporte', report());
 const grp = [['Raíces · nutrientes', 'raiz'], ['Tronco', 'tronco'], ['Copa', 'copa']];
 $('bars').innerHTML = grp.map(([t, g]) => `<div class="grp">${t}</div>` + D.filter(d => d.g === g).map(d => `<div class="bar" style="--c:${COL[d.id]}"><span class="nm"><span class="dot"></span>${d.n}</span><span class="v">${v[d.id]} / ${id[d.id]}</span><div class="track"><i style="width:${v[d.id]}%"></i><b style="left:calc(${id[d.id]}% - 1.5px)"></b></div></div>`).join('')).join('');
 $('edadTxt').textContent = NOW.dias ? `${NOW.dias} días registrados: el árbol está al ${Math.round(NOW.edad * 100)}% de su altura posible` : 'registra tus días para que el árbol crezca';
 const ar = archetype(S.res.b5), an = ANIMAL[S.res.cr.tipo], b = S.res.b5;
 $('arq').innerHTML = `<div><div class="mute small">Tu árbol nativo</div><div class="sp">${ar.main[0]}</div><div class="mute small">con matices de ${ar.second[0].toLowerCase()}</div></div>
  <div><p style="margin:0 0 6px">${ar.main[1]}</p><p class="mute" style="margin:0"><b style="color:var(--ink)">${an[0]}</b>: ${an[1]}.</p></div>
  <div style="grid-column:1/-1">${Object.keys(TRAIT).map(k => `<div class="bar" style="--c:var(--gold)"><span class="nm">${TRAIT[k]}</span><span class="v">${b[k]}</span><div class="track"><i style="width:${b[k]}%"></i></div></div>`).join('')}
  <p class="mute small" style="margin-top:8px">Personalidad medida con el Mini‑IPIP (20 ítems de los Cinco Grandes, dominio público). Es descriptiva, no diagnóstica. El árbol nativo es una metáfora de tu rasgo más marcado.</p></div>`;
}
const ro = new ResizeObserver(() => drawTrees());
document.querySelectorAll('.tree').forEach(t => ro.observe(t));
const mo = new MutationObserver(() => { drawTrees(); if (view === 'registro') drawEvo(); if (view === 'ritmos') drawPhys(); });
mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ---------- cuestionario ---------- */
let step = -1;
const STEPS = [{ t: 'prac' }, ...D.map(d => ({ t: 'dim', d })), { t: 'b5', p: 0 }, { t: 'b5', p: 1 }, { t: 'crono' }, { t: 'imp' }];
function head(t, sub) { return `<div class="kick"><span>Paso ${step + 1} de ${STEPS.length}</span><span>${sub}</span></div><div class="prog"><i style="width:${(step + 1) / STEPS.length * 100}%"></i></div><h2>${t}</h2>`; }
const opts = (k, labels, sel) => `<div class="opts" style="--n:${labels.length}">${labels.map((s, v) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${sel === v}">${s}</button>`).join('')}</div>`;
function renderStep() {
 const st = STEPS[step], qc = $('qcard'); let h = '';
 if (st.t === 'prac') {
  h = head('Tus prácticas', 'Lo que ya cultivas') + `<p class="mute">Marca lo que haces de forma regular y cuántas veces por semana. Por ejemplo: Aikido, 2 veces, 90 minutos. Si no practicas nada, sigue sin marcar.</p>
   <div class="pr">${PRAC.map(p => `<button type="button" data-p="${p[0]}" aria-pressed="${!!S.prac[p[0]]}">${p[1]}</button>`).join('')}</div>
   <div id="prRows">${Object.keys(S.prac).filter(id => PBY[id]).map(id => `<div class="prrow"><b>${PBY[id][1]}</b><label>Veces/sem<input type="number" min="0" max="21" data-ps="${id}" value="${S.prac[id].ses}"></label><label>Min/sesión<input type="number" min="0" max="600" data-pm="${id}" value="${S.prac[id].min}"></label></div>`).join('')}
   ${S.custom.map((c, i) => `<div class="prrow"><label>Otra práctica<input data-cn="${i}" value="${esc(c.name || '')}" style="width:100%"></label><label>Veces/sem<input type="number" min="0" max="21" data-cs="${i}" value="${c.ses}"></label><label>Min<input type="number" min="0" max="600" data-cm="${i}" value="${c.min}"></label>
    <label style="grid-column:1/-1">Nutre principalmente<select data-cc="${i}">${D.map(d => `<option value="${d.id}" ${c.cat === d.id ? 'selected' : ''}>${d.n}</option>`).join('')}</select></label></div>`).join('')}</div>
   <div class="btns"><button type="button" id="addCustom">Agregar otra práctica</button></div>`;
 } else if (st.t === 'dim') {
  const d = st.d;
  h = head(d.n, d.g === 'raiz' ? 'Raíz · nutriente' : d.g === 'tronco' ? 'Tronco' : 'Copa') + '<p class="mute">En las últimas dos semanas…</p>' +
   d.it.map((q, i) => { const k = d.id + '-' + i; return `<fieldset class="q"><legend>${q[0]}</legend>${opts('a:' + k, FREQ, S.ans[k])}</fieldset>`; }).join('');
 } else if (st.t === 'b5') {
  h = head('Tu forma de ser', `Personalidad · ${st.p + 1} de 2`) + '<p class="mute">Cómo eres en general, no cómo te gustaría ser. No hay respuestas buenas ni malas.</p>' +
   B5.slice(st.p * 10, st.p * 10 + 10).map((q, j) => { const i = st.p * 10 + j; return `<fieldset class="q"><legend>${q[1]}</legend>${opts('b:' + i, AGREE, S.b5[i])}</fieldset>`; }).join('');
 } else if (st.t === 'crono') {
  const r = S.rit;
  h = head('Tu reloj interno', 'Cronotipo') + `<p class="mute">Piensa en una semana típica reciente.</p><div class="fgrid">
   <label>Me acuesto (días de trabajo)<input type="time" data-r="dormir" value="${r.dormir}"></label><label>Despierto (días de trabajo)<input type="time" data-r="desp" value="${r.desp}"></label>
   <label>Me acuesto (días libres)<input type="time" data-r="dormirLibre" value="${r.dormirLibre}"></label><label>Despierto sin alarma (días libres)<input type="time" data-r="libre" value="${r.libre}"></label>
   <label>Mi mayor energía empieza<input type="time" data-r="eDesde" value="${r.eDesde}"></label><label>…y termina<input type="time" data-r="eHasta" value="${r.eHasta}"></label></div>` +
   CRQ.map((q, i) => `<fieldset class="q"><legend>${q[0]}</legend>${opts('c:' + i, q[1], S.cr[i])}</fieldset>`).join('');
 } else {
  h = head('¿Cuánto te importa cada área?', 'Tu forma ideal') + '<p class="mute">En esta etapa de tu vida, de 0 (nada) a 10 (es central). Tu árbol ideal no es el máximo en todo: se forma con lo que valoras, sobre un piso de nutrientes que todo organismo necesita.</p>' +
   D.map(d => `<label class="imp" style="--c:${COL[d.id]}"><span><span class="dot" style="margin-right:8px"></span>${d.n}</span><output id="io-${d.id}">${S.imp[d.id]}</output><input type="range" min="0" max="10" value="${S.imp[d.id]}" data-imp="${d.id}"></label>`).join('');
 }
 h += `<div class="nav2"><button type="button" id="qBack">${step === 0 ? 'Salir' : 'Atrás'}</button><button type="button" class="pri" id="qNext">${step === STEPS.length - 1 ? 'Ver mis árboles' : 'Siguiente'}</button></div>`;
 qc.innerHTML = h; navState();
}
function navState() {
 const st = STEPS[step], n = $('qNext'); if (!n) return; let ok = true;
 if (st.t === 'dim') ok = st.d.it.every((q, i) => num(S.ans[st.d.id + '-' + i]));
 if (st.t === 'b5') for (let i = st.p * 10; i < st.p * 10 + 10; i++) if (!num(S.b5[i])) ok = false;
 if (st.t === 'crono') ok = [0, 1, 2].every(i => num(S.cr[i]));
 n.disabled = !ok;
}
$('qcard').addEventListener('click', e => {
 const b = e.target.closest('button'); if (!b) return;
 if (b.id === 'qBack') { if (step === 0) { location.hash = '#arbol'; } else { step--; renderStep(); scrollTo(0, 0); } return; }
 if (b.id === 'qNext') { if (step === STEPS.length - 1) { compute(); step = -1; location.hash = '#arbol'; } else { step++; save(); renderStep(); scrollTo(0, 0); } return; }
 if (b.id === 'addCustom') { S.custom.push({ name: '', ses: 1, min: 30, cat: 'movimiento' }); save(); renderStep(); return; }
 if (b.dataset.p) { const id = b.dataset.p; if (S.prac[id]) delete S.prac[id]; else S.prac[id] = { ses: 2, min: 60 }; save(); renderStep(); return; }
 if (b.dataset.k) {
  const [t, k] = b.dataset.k.split(':'), v = +b.dataset.v;
  if (t === 'a') S.ans[k] = v; if (t === 'b') S.b5[k] = v; if (t === 'c') S.cr[k] = v;
  b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); navState(); save();
 }
});
$('qcard').addEventListener('input', e => {
 const t = e.target, d = t.dataset;
 if (d.imp) { S.imp[d.imp] = +t.value; $('io-' + d.imp).textContent = t.value; }
 if (d.r && t.value) S.rit[d.r] = t.value;
 if (d.ps) S.prac[d.ps].ses = +t.value || 0; if (d.pm) S.prac[d.pm].min = +t.value || 0;
 if (d.cn) S.custom[d.cn].name = t.value.slice(0, 60); if (d.cs) S.custom[d.cs].ses = +t.value || 0; if (d.cm) S.custom[d.cm].min = +t.value || 0; if (d.cc) S.custom[d.cc].cat = t.value;
 save();
});

/* ---------- registro ---------- */
const FIELDS = ['dormir', 'despertar', 'calidad', 'mov', 'practica', 'pasos', 'plantas', 'ferment', 'ultra', 'trabajo', 'creacion', 'estudio', 'espiritu', 'vinculos', 'juego', 'energia', 'animo', 'fc', 'vfc'];
function fillForm(date) {
 const f = $('logForm'), e = LOG[date] || {};
 f.fecha.value = date;
 FIELDS.forEach(k => { if (f[k]) f[k].value = e[k] != null ? e[k] : ''; });
}
function renderLog() {
 const sel = $('practicaSel'), names = [...Object.keys(S.prac).filter(id => PBY[id]).map(id => PBY[id][1]), ...S.custom.map(c => c.name).filter(Boolean)];
 sel.innerHTML = '<option value="">—</option>' + names.map(n => `<option>${esc(n)}</option>`).join('');
 fillForm($('logForm').fecha.value || hoy());
 const ks = Object.keys(LOG).sort().reverse().slice(0, 14);
 $('logTable').innerHTML = ks.length ? `<thead><tr><th>Fecha</th><th class="n">Sueño</th><th class="n">Mov.</th><th class="n">Plantas</th><th class="n">Ferm.</th><th class="n">Creación</th><th class="n">Trabajo</th><th class="n">Energía</th><th class="n">VFC</th><th class="n">KP</th></tr></thead><tbody>` +
  ks.map(k => { const e = LOG[k], h = hoursOf(e), c = x => x == null || x === '' ? '–' : esc(x); return `<tr><td>${k}</td><td class="n">${h != null ? dec(h) + ' h' : '–'}</td><td class="n">${c(e.mov)}</td><td class="n">${c(e.plantas)}</td><td class="n">${c(e.ferment)}</td><td class="n">${c(e.creacion)}</td><td class="n">${c(e.trabajo)}</td><td class="n">${c(e.energia)}</td><td class="n">${c(e.vfc)}</td><td class="n">${e.kp ? Object.entries(e.kp).filter(([k]) => k !== 'tareas').reduce((a, [, v]) => a + v, 0) + ' min' : '–'}</td></tr>`; }).join('') + '</tbody>'
  : '<tbody><tr><td class="mute">Aún no hay días registrados.</td></tr></tbody>';
 drawEvo();
}
$('logForm').fecha.addEventListener('change', e => fillForm(e.target.value));
$('logForm').addEventListener('submit', e => {
 e.preventDefault(); const f = e.target, date = f.fecha.value || hoy(), ent = Object.assign({}, LOG[date] || {});
 FIELDS.forEach(k => { const v = f[k].value; if (v === '') delete ent[k]; else ent[k] = f[k].type === 'number' ? +v : v; });
 if (ent.dormir && ent.despertar) ent.horas = +(span(ent.dormir, ent.despertar) / 60).toFixed(2);
 LOG[date] = ent; saveLog();
 $('logMsg').textContent = S.res ? 'Guardado. El árbol bebió este día.' : 'Guardado. Haz el cuestionario para ver crecer tu árbol.';
 renderLog();
});
function series() {
 if (!S.res) return [];
 const ds = [...new Set([...Object.keys(LOG), ...(S.res.snaps || []).map(s => s.fecha)])].sort();
 return ds.map(d => { const c = current(d); return { d, i: index(c.val, S.res.ideal), r: Math.round(mean(c.val, ROOTS)), c: Math.round(mean(c.val, CANOPY)) }; });
}
function lineChart(svg, rows, keys, opt) {
 const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
 const css = getComputedStyle(document.body), ink = css.color, padL = 34, padR = W < 520 ? 70 : 96, padT = 14, padB = 26;
 const x = i => padL + (rows.length < 2 ? 0 : i / (rows.length - 1)) * (W - padL - padR), y = v => padT + (1 - v / 100) * (H - padT - padB);
 let s = '';
 [0, 50, 100].forEach(t => s += `<line x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}" stroke="currentColor" opacity=".12"/><text x="${padL - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${t}</text>`);
 const lab = [];
 keys.forEach(([k, name, col]) => {
  const pts = rows.map((r, i) => [x(i), y(r[k])]);
  s += `<polyline fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}"/>`;
  pts.forEach(p => s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="${col}"/>`);
  lab.push({ y: pts[pts.length - 1][1], t: `${name} ${rows[rows.length - 1][k]}`, col });
 });
 lab.sort((a, b) => a.y - b.y); for (let i = 1; i < lab.length; i++) if (lab[i].y - lab[i - 1].y < 15) lab[i].y = lab[i - 1].y + 15;
 lab.forEach(l => s += `<text x="${W - padR + 8}" y="${l.y + 4}" font-size="12" fill="${l.col}" font-weight="650">${esc(l.t)}</text>`);
 if (rows.length) { s += `<text x="${padL}" y="${H - 6}" font-size="11" fill="currentColor" opacity=".6">${esc(rows[0][opt])}</text><text x="${W - padR}" y="${H - 6}" font-size="11" text-anchor="end" fill="currentColor" opacity=".6">${esc(rows[rows.length - 1][opt])}</text>`; }
 svg.innerHTML = s; svg.style.color = ink;
}
function drawEvo() {
 if (view !== 'registro') return;
 const rows = series();
 if (rows.length < 2) { $('evo').innerHTML = ''; $('evoNote').textContent = 'Con dos o más días (o dos cuestionarios) aparece aquí la curva de tu árbol: índice, raíces y copa.'; return; }
 $('evoNote').textContent = 'Cada punto mezcla tu cuestionario con los registros de los 14 días anteriores.';
 lineChart($('evo'), rows, [['i', 'Índice', '#e8b23d'], ['r', 'Raíces', COL.alimentacion], ['c', 'Copa', COL.espiritu]], 'd');
}
const ro2 = new ResizeObserver(() => { drawEvo(); drawPhys(); }); ro2.observe($('evoFig')); ro2.observe($('physFig'));

/* ---------- propuesta ---------- */
function renderProp() {
 if (!S.res) { $('propIntro').innerHTML = 'Primero <a href="#cuestionario">responde el cuestionario</a>: la propuesta nace de tu cronotipo, tu personalidad y tus raíces.'; ['sched', 'prio', 'semana', 'tips'].forEach(i => $(i).innerHTML = ''); return; }
 const cr = S.res.cr, b = S.res.b5, an = ANIMAL[cr.tipo], ar = archetype(b), v = current(hoy()).val, id = S.res.ideal;
 const wake = toM(S.rit.desp), bed = (wake - 480 + 1440) % 1440, natBed = toM(S.rit.dormirLibre);
 const late = ((natBed - bed + 1440) % 1440); const lateBy = late < 720 ? late : 0;
 $('propIntro').innerHTML = `Eres <b>${an[0].toLowerCase()}</b> con alma de <b>${ar.main[0].toLowerCase()}</b>. El esquema parte de tu hora real de despertar (${S.rit.desp}) y protege las raíces antes de agrandar la copa.` +
  (lateBy > 60 ? ` Tu reloj natural te pide acostarte cerca de las ${S.rit.dormirLibre}: acerca la hora 15 minutos cada tres días, con luz de mañana, hasta llegar a las ${fmt(bed)}.` : '');
 const it = [];
 const add = (m, t, d) => it.push({ m: (m + 1440) % 1440, t, d });
 const practs = Object.keys(S.prac).filter(k => PBY[k] && PBY[k][2].movimiento).map(k => PBY[k][1]);
 add(wake, 'Despertar', 'A la misma hora todos los días; el fin de semana, máximo una hora más tarde.');
 add(wake + 5, 'Luz natural', '10 a 30 minutos al aire libre, sin lentes de sol. Es el ancla de tu reloj.');
 add(wake + 40, 'Desayuno', 'Con un fermentado vivo (kéfir, yogur natural) y fibra (avena, fruta, semillas).');
 if (cr.tipo !== 'buho') add(wake + 20, 'Quietud', '10 a 20 minutos de meditación, respiración o silencio antes de las pantallas.');
 if (cr.tipo === 'alondra') add(wake + 70, 'Movimiento', practs.length ? `${practs.join(', ')} o una caminata rápida de 30 minutos.` : '30 minutos de movimiento moderado.');
 let fs = toM(S.rit.eDesde), fe = toM(S.rit.eHasta);
 if (span(fmt(fe), fmt(bed)) < 90) fe = bed - 90;
 add(fs, `Bloque de mayor energía (${fmt(fs)}–${fmt(fe)})`, 'Protégelo para lo más importante: creación o trabajo profundo. Una sola cosa, sin notificaciones.');
 add(wake + 330, 'Comida principal', 'Plato mediterráneo: mitad verduras, legumbres o pescado, aceite de oliva. Después, caminar 10 minutos.');
 add(wake + 480, 'Pausa', '20 minutos sin pantalla ni tarea: juego, aire libre, música.');
 add(bed - 480, 'Última cafeína', 'Después de esta hora, solo infusiones sin cafeína.');
 if (cr.tipo !== 'alondra') add(wake + (cr.tipo === 'buho' ? 630 : 600), 'Movimiento', practs.length ? `${practs.join(', ')} en sus días, o 30 minutos de caminata o fuerza.` : '30 minutos de movimiento; tu cuerpo rinde mejor a esta hora.');
 add(bed - 180, 'Última comida, ojalá compartida', 'Cena liviana y sin pantallas con los tuyos. Desde aquí, ayuno hasta el desayuno.');
 if (cr.tipo === 'buho') add(bed - 75, 'Quietud', '15 minutos de contemplación como puente entre crear y dormir.');
 add(bed - 45, 'Umbral', 'Luz cálida y baja, sin pantallas: lectura, piano lento, respiración a 6 por minuto.');
 add(bed, 'Dormir', `Ventana de 8 horas hasta las ${S.rit.desp}.`);
 it.sort((a, c) => ((a.m - wake + 1440) % 1440) - ((c.m - wake + 1440) % 1440));
 $('sched').innerHTML = it.map(x => `<li><time>${fmt(x.m)}</time><div><b>${esc(x.t)}</b><span class="mute">${esc(x.d)}</span></div></li>`).join('');
 const pr = D.map(d => ({ d, w: (v[d.id] - id[d.id]) * (d.g === 'raiz' ? 1.3 : 1) })).sort((a, c) => a.w - c.w).filter(o => o.w < -5).slice(0, 3);
 $('prio').innerHTML = pr.length ? pr.map(o => `<li><b>${o.d.n}</b> (${v[o.d.id]} de ${id[o.d.id]}). ${o.d.tip}</li>`).join('') : '<li>Tus raíces están en su forma. Mantén el ritmo y registra para verlo crecer.</li>';
 const wk = practiceWeek(), rows = [];
 Object.keys(S.prac).filter(k => PBY[k]).forEach(k => rows.push(`<li><b>${PBY[k][1]}</b>: ${S.prac[k].ses} × ${S.prac[k].min} min = ${S.prac[k].ses * S.prac[k].min} min por semana.</li>`));
 S.custom.filter(c => c.name).forEach(c => rows.push(`<li><b>${esc(c.name)}</b>: ${c.ses} × ${c.min} min, nutre ${BY[c.cat] ? BY[c.cat].n.toLowerCase() : ''}.</li>`));
 const mv = Math.round(wk.movimiento || 0);
 rows.push(mv >= 150 ? `<li>Movimiento semanal: ${mv} min. Cumples la meta de 150; suma dos sesiones de fuerza si aún no las tienes.</li>` : `<li>Movimiento semanal: ${mv} min. Te faltan ${150 - mv} para la meta de 150: caminatas de 20 minutos después de comer lo resuelven.</li>`);
 if (!(wk.espiritu > 0)) rows.push('<li>No registras práctica contemplativa: 10 minutos diarios bastan para empezar.</li>');
 rows.push('<li>Naturaleza: apunta a dos horas a la semana, en una o varias salidas.</li>');
 $('semana').innerHTML = rows.join('');
 const t = [];
 if (b.C < 40) t.push('Tu estructura funciona mejor si la sostiene el entorno: alarmas, un compañero de práctica, compromisos con otros. Pocas reglas y fijas.');
 if (b.C > 65) t.push('Tienes disciplina natural. Cuida que no se vuelva exigencia: agenda el descanso como una tarea cumplida.');
 if (b.O > 65) t.push('Necesitas novedad: rota recetas, rutas y fermentos. Tu riesgo es abrir más de lo que cierras; un proyecto en flor a la vez.');
 if (b.N > 60) t.push('Tu sistema nervioso es fino. Protege el sueño, reduce la cafeína y usa la respiración lenta antes de las transiciones.');
 if (b.N < 35) t.push('Tu estabilidad es raíz. Úsala, pero registra tus señales de cansancio: no sentir el estrés no significa no tenerlo.');
 if (b.E < 40) t.push('Riega los vínculos en formato pequeño y profundo: un encuentro uno a uno vale más que un grupo.');
 if (b.E > 65) t.push('Usa lo social a tu favor: practica, cocina y fermenta en compañía.');
 if (b.A > 70) t.push('Das mucho. Un "no" a la semana también nutre tus raíces.');
 if (cr.sj >= 1) t.push(`Tienes ${dec(cr.sj)} horas de jet lag social: acercar la hora de despertar entre semana y fin de semana ayuda más que dormir de más el sábado.`);
 if (cr.tipo === 'buho') t.push('Como búho, tu creación nocturna es real. Que termine 90 minutos antes de dormir, y con luz cálida, para no robarle raíz al día siguiente.');
 $('tips').innerHTML = (t.length ? t : ['Tus rasgos están en zona media: el esquema general te calza bien.']).map(x => `<li>${esc(x)}</li>`).join('');
}

/* ---------- ritmos ---------- */
function arc(a, b, r) {
 const a0 = toM(a) / 1440 * 2 * Math.PI - Math.PI / 2, sp = span(a, b), a1 = a0 + sp / 1440 * 2 * Math.PI; if (!sp) return '';
 const P = x => [110 + Math.cos(x) * r, 110 + Math.sin(x) * r].map(v => v.toFixed(1)).join(' ');
 return `M${P(a0)} A${r} ${r} 0 ${sp > 720 ? 1 : 0} 1 ${P(a1)}`;
}
function renderRhythm() {
 const r = S.rit, h = span(r.dormir, r.desp) / 60;
 let s = `<circle cx="110" cy="110" r="92" fill="none" stroke="var(--line)" stroke-width="16"/><path d="${arc(r.dormir, r.desp, 92)}" fill="none" stroke="${COL.sueno}" stroke-width="16"/><path d="${arc(r.eDesde, r.eHasta, 72)}" fill="none" stroke="${COL.creacion}" stroke-width="10" stroke-linecap="round"/>`;
 [['0', 110, 10], ['6', 212, 114], ['12', 110, 216], ['18', 8, 114]].forEach(([t, x, y]) => s += `<text x="${x}" y="${y}" text-anchor="middle" font-size="11" fill="var(--mute)">${t}</text>`);
 s += `<text x="110" y="108" text-anchor="middle" font-family="Fraunces,serif" font-size="30" font-weight="650" fill="currentColor">${dec(h)} h</text><text x="110" y="128" text-anchor="middle" font-size="12" fill="var(--mute)">sueño laboral</text>`;
 $('clock').innerHTML = s;
 const cr = chrono(), an = ANIMAL[cr.tipo], ms = [];
 ms.push(`Cronotipo: ${an[0].toLowerCase()} (${an[1]}). El punto medio de tu sueño en días libres, corregido por deuda de sueño, cae a las ${fmt((cr.msfsc + 24) * 60)}.`);
 if (h < 7) ms.push(`Duermes ${dec(h)} horas en días de trabajo; un adulto suele necesitar entre 7 y 9.`);
 if (cr.sj >= 1) ms.push(`Jet lag social de ${dec(cr.sj)} horas: tu reloj interno vive en otro huso los días de trabajo.`);
 const gap = (toM(r.dormir) - toM(r.eHasta) + 1440) % 1440; if (gap < 45) ms.push(`Pasas de tu mayor energía a dormir en ${gap} minutos: sin transición, la mente llega encendida a la cama.`);
 const ks = Object.keys(LOG).sort(), vf = ks.map(k => LOG[k].vfc).filter(num), fc = ks.map(k => LOG[k].fc).filter(num);
 if (vf.length >= 4) { const last = vf[vf.length - 1], base = vf.slice(0, -1).reduce((a, b) => a + b, 0) / (vf.length - 1), p = Math.round((last / base - 1) * 100);
  ms.push(p <= -15 ? `Tu VFC de la última medición está ${-p}% bajo tu promedio: día para nutrir raíces más que copa (sueño, movimiento suave, menos exigencia).` : `Tu VFC de la última medición está a ${p >= 0 ? '+' : ''}${p}% de tu promedio personal.`); }
 if (fc.length >= 4) { const last = fc[fc.length - 1], base = fc.slice(0, -1).reduce((a, b) => a + b, 0) / (fc.length - 1); if (last - base >= 5) ms.push(`Tu frecuencia en reposo subió ${Math.round(last - base)} lpm sobre tu promedio: puede ser cansancio, estrés o el inicio de una infección.`); }
 if (S.kp && S.kp.horas) {
  const hs = S.kp.horas, tot = hs.reduce((a, b) => a + b, 0) || 1, night = [21, 22, 23, 0, 1, 2, 3, 4].reduce((a, h) => a + hs[h], 0), late = [0, 1, 2, 3, 4].reduce((a, h) => a + hs[h], 0);
  const peak = hs.indexOf(Math.max(...hs));
  ms.push(`Según Killer Pendiente, completas más tareas cerca de las ${String(peak).padStart(2, '0')}:00. El ${Math.round(night / tot * 100)}% ocurre entre las 21 y las 5, y el ${Math.round(late / tot * 100)}% después de medianoche.`);
  if (late / tot > .15) ms.push('Una parte importante de tu acción ocurre de madrugada: es tu creación, y a la vez son horas que le restas a la raíz del descanso.');
 }
 $('msgs').innerHTML = ms.map(x => `<li>${esc(x)}</li>`).join('');
 drawKpHours(); drawPhys();
}
function drawKpHours() {
 const box = $('kpCard'); if (!box) return;
 if (!S.kp || !S.kp.horas) { box.hidden = true; return; } box.hidden = false;
 const hs = S.kp.horas, mx = Math.max(...hs) || 1;
 $('kpBars').innerHTML = hs.map((v, h) => `<div class="kpb" title="${h}:00 · ${v} tareas"><i style="height:${Math.max(2, v / mx * 100)}%;background:${h >= 21 || h < 5 ? COL.espiritu : h < 12 ? COL.sueno : COL.creacion}"></i><span>${h % 3 ? '' : h}</span></div>`).join('');
 const pf = Object.entries(S.kp.perfiles || {}).sort((a, b) => b[1].minutos - a[1].minutos).slice(0, 8);
 $('kpPerf').innerHTML = pf.map(([n, p]) => `<span class="chip"><span class="dot" style="--c:${/^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#888'}"></span>${esc(n)} · ${p.minutos} min</span>`).join('');
}
function drawPhys() {
 if (view !== 'ritmos') return;
 const ks = Object.keys(LOG).sort().slice(-30), svg = $('phys'), W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
 const rows = [['Sueño (h)', k => hoursOf(LOG[k]), COL.sueno], ['FC reposo (lpm)', k => LOG[k].fc, COL.movimiento], ['VFC (ms)', k => LOG[k].vfc, COL.microbiota]];
 const any = rows.some(r => ks.filter(k => num(r[1](k))).length >= 2);
 if (!any) { svg.innerHTML = ''; $('physNote').textContent = 'Con dos o más días de sueño, frecuencia en reposo o VFC (registrados, medidos o importados) aparecen aquí tus tendencias.'; return; }
 $('physNote').textContent = `Últimos ${ks.length} días registrados.`;
 const bandH = H / 3, padL = W < 520 ? 92 : 120, padR = 54; let s = '';
 rows.forEach(([name, fn, col], ri) => {
  const pts = ks.map((k, i) => [i, fn(k)]).filter(p => num(p[1])), y0 = ri * bandH;
  s += `<text x="0" y="${y0 + bandH / 2 + 4}" font-size="12" fill="currentColor">${name}</text>`;
  if (pts.length < 2) { s += `<text x="${padL}" y="${y0 + bandH / 2 + 4}" font-size="12" fill="currentColor" opacity=".5">sin datos</text>`; return; }
  const vs = pts.map(p => p[1]), mn = Math.min(...vs), mx = Math.max(...vs), rg = mx - mn || 1;
  const X = i => padL + (ks.length < 2 ? 0 : i / (ks.length - 1)) * (W - padL - padR), Y = v => y0 + 10 + (1 - (v - mn) / rg) * (bandH - 24);
  s += `<polyline fill="none" stroke="${col}" stroke-width="2.5" points="${pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}"/>`;
  const lp = pts[pts.length - 1]; s += `<circle cx="${X(lp[0])}" cy="${Y(lp[1])}" r="3.5" fill="${col}"/><text x="${W - padR + 8}" y="${Y(lp[1]) + 4}" font-size="12" font-weight="650" fill="${col}">${Math.round(lp[1] * 10) / 10}</text>`;
 });
 svg.innerHTML = s; svg.style.color = getComputedStyle(document.body).color;
}
/* Bluetooth: Heart Rate Service estándar (0x180D) con intervalos RR */
let bt = null;
$('btBtn').addEventListener('click', async () => {
 const msg = $('btMsg');
 if (bt) { bt.stop(); return; }
 if (!navigator.bluetooth) { msg.textContent = 'Este navegador o visor no permite Bluetooth. Abre la app en Chrome o Edge desde tu dominio, o importa un archivo.'; return; }
 try {
  const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] });
  const srv = await dev.gatt.connect(), ch = await (await srv.getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement');
  const hrs = [], rr = []; const t0 = Date.now();
  const on = ev => { const dv = ev.target.value, fl = dv.getUint8(0); let i = 1, hr;
   if (fl & 1) { hr = dv.getUint16(i, true); i += 2; } else { hr = dv.getUint8(i); i += 1; }
   if (fl & 8) i += 2;
   if (fl & 16) for (; i + 1 < dv.byteLength; i += 2) rr.push(dv.getUint16(i, true) / 1024 * 1000);
   hrs.push(hr); $('btHr').textContent = hr; $('btRr').textContent = rr.length;
   const left = 120 - Math.round((Date.now() - t0) / 1000); msg.textContent = left > 0 ? `Midiendo en reposo… ${left} s` : 'Listo.'; if (left <= 0) bt.stop(); };
  ch.addEventListener('characteristicvaluechanged', on); await ch.startNotifications();
  $('btBtn').textContent = 'Detener';
  bt = { stop() { try { ch.removeEventListener('characteristicvaluechanged', on); ch.stopNotifications(); dev.gatt.disconnect(); } catch (e) { }
   bt = null; $('btBtn').textContent = 'Conectar banda de pulso';
   if (hrs.length < 20) { msg.textContent = 'Medición muy corta; no se guardó.'; return; }
   const fc = Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length), clean = rr.filter(x => x > 300 && x < 2000);
   let vfc = null; if (clean.length > 20) { let s2 = 0; for (let i = 1; i < clean.length; i++) s2 += (clean[i] - clean[i - 1]) ** 2; vfc = Math.round(Math.sqrt(s2 / (clean.length - 1))); }
   const e = LOG[hoy()] || {}; e.fc = fc; if (vfc) e.vfc = vfc; LOG[hoy()] = e; saveLog();
   msg.textContent = `Guardado hoy: FC ${fc} lpm${vfc ? `, VFC ${vfc} ms` : ' (tu banda no envía intervalos RR)'}.`; renderRhythm(); } };
 } catch (e) { msg.textContent = e && e.name === 'NotFoundError' ? 'No se eligió dispositivo.' : 'No se pudo conectar. El visor puede bloquear Bluetooth: abre la app en tu dominio o importa un archivo.'; }
});
/* importación de dispositivos */
function toDate(v) {
 if (v == null || v === '') return null;
 if (typeof v === 'number') { const d = new Date(v < 1e11 ? v * 1000 : v); return isNaN(d) ? null : ymd(d); }
 const s = String(v).trim(); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
 m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
 const d = new Date(s); return isNaN(d) ? null : ymd(d);
}
const COLMAP = [[/^(fecha|date|day|dia|día|time|timestamp)/i, 'fecha'], [/(sue[ñn]o|sleep).*(min)/i, 'sleepMin'], [/(sue[ñn]o|sleep)/i, 'horas'], [/(rmssd|hrv|vfc)/i, 'vfc'], [/(resting|reposo|rhr|fc_rep|heart.?rate)/i, 'fc'], [/(pasos|steps)/i, 'pasos'], [/(activ|exerc|ejerc|movim)/i, 'mov']];
function parseTable(text) {
 const t = text.trim(); if (!t) return [];
 if (t[0] === '[' || t[0] === '{') { let j = JSON.parse(t); if (!Array.isArray(j)) j = j.data || j.registros || j.days || Object.values(j).find(Array.isArray) || []; return j; }
 const lines = t.split(/\r?\n/).filter(Boolean), sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
 const cells = l => l.split(sep).map(c => c.replace(/^"|"$/g, '').trim()), hd = cells(lines[0]);
 return lines.slice(1).map(l => { const c = cells(l), o = {}; hd.forEach((h, i) => o[h] = c[i]); return o; });
}
function mergeDevice(rows) {
 let n = 0;
 rows.forEach(o => {
  const m = {}; for (const k in o) { const hit = COLMAP.find(([re]) => re.test(k)); if (hit && m[hit[1]] == null) m[hit[1]] = o[k]; }
  const d = toDate(m.fecha); if (!d) return; const e = LOG[d] || {}; let used = false;
  const nv = x => { const v = parseFloat(String(x).replace(',', '.')); return isFinite(v) ? v : null; };
  let h = m.sleepMin != null ? nv(m.sleepMin) / 60 : nv(m.horas); if (h != null) { if (h > 24) h /= 60; e.horas = +h.toFixed(2); used = true; }
  ['vfc', 'fc', 'pasos', 'mov'].forEach(k => { const v = nv(m[k]); if (v != null) { e[k] = Math.round(v); used = true; } });
  if (used) { LOG[d] = e; n++; }
 });
 saveLog(); return n;
}
$('devFile').addEventListener('change', async e => {
 const f = e.target.files[0]; if (!f) return;
 try { const n = mergeDevice(parseTable(await f.text())); $('devMsg').textContent = n ? ` ${n} días incorporados.` : ' No reconocí columnas de fecha y datos.'; renderRhythm(); }
 catch (err) { $('devMsg').textContent = ' No pude leer el archivo.'; }
});

/* ---------- conectar ---------- */
const KW = [[/crea|m[uú]sic|piano|compo|arte|dibuj|pint|escrib|c[oó]dig|program|luthier|guitarr|musicosmos/i, 'creacion'], [/trabaj|cl[ií]nic|pacient|consult|monteverde|admin|correo|ficha/i, 'trabajo'],
 [/estudi|m[aá]ster|tesis|curso|lectur|leer|aprend/i, 'estudio'], [/aikido|ejerc|deport|corr|camin|gym|fuerza|yoga|bici|nata|cuerpo|movim/i, 'mov'],
 [/medit|zazen|contempl|oraci|respir|silencio|esp[ií]rit/i, 'espiritu'], [/famil|hij|pareja|se[ñn]ora|amig|v[ií]ncul/i, 'vinculos'], [/jueg|ocio|pausa|descans/i, 'juego']];
function walk(o, f, depth) { if (depth > 6 || o == null) return; if (Array.isArray(o)) { o.forEach(x => { if (x && typeof x === 'object' && !Array.isArray(x)) f(x); walk(x, f, depth + 1); }); } else if (typeof o === 'object') for (const k in o) walk(o[k], f, depth + 1); }
const KP_REGLAS = [["ignorar", "^\\s*(prueba|probando|probar de nuevo|otra prueba|orueba|asd|bla|test|listp|1)\\b|^(regalo|recompensa)\\s*:|^\\s*\\S{0,2}\\s*$"], ["vinculos", "besito|amorcito|te amo|\\bhij[oa]s?\\b|famil|se[ñn]ora|amig|cumplea|ir a buscar|hermosa|monito"], ["estudio", "tesis|m[aá]ster|seminario|curso|estudi|\\bclase\\b|leer|lectur|pretfm|tfm|adicciones|isep|videos del"], ["espiritu", "medit|zazen|ceremon|rap[eé]|oraci|respir|silencio|templo|temazcal|eneagrama|subenea"], ["mov", "aikido|ejercic|entren|correr|trot|camin|gym|gimnas|bici|nadar|yoga|podadora|desbro|carretilla|pasto|le[ñn]a|huerta|jard[ií]n|compost|prender el fuego|flexion|abdominal|deport|dar una vuelt"], ["creacion", "program|c[oó]dig|implement|integrar|\\bkp\\b|killer|musicosmos|pikitipu|html|joypad|rakuzu|piano|partitur|tocar|compon|m[uú]sic|synth|historia de|escrib|libro|dibuj|pint|cuento|repositorio|bono|ninja|pulsar|\\bent\\b|googletask|bot[oó]n|panel|popup|timer|gong|chat|eneagramator|modo dios|aspectos|orbit|\\bmc\\b|forja|tareas con|claude|gemini|puntos de vida|arreglar|blog|ghost|dise[ñn]o|asignador|ermita|windows|colmena"], ["trabajo", "informe|nforme|receta|licenc|evoluci|compin|examen|\\bexs\\b|deriva|ficha|pacient|medicament|sertralina|neurexan|mentix|indicar|agendar|dar hora|\\bhora\\b|hroa|reagendar|encuadrado|\\bges\\b|\\blm\\b|pega|trabaj|consulta|evaluaci|control|carta|certificad|redgesam|monteverde|atender|mail|formulario|esquema|\\bdr\\.? |rnm|pellegrini|duda|\\b\\d{1,2}:\\d{2}\\b|bloqueados|calendario|computador de"], ["trabajo", "pagar|pago|cobrar|cuenta|isapre|\\bsii\\b|arriendo|sueldo|transferir|banco|factur|boleta|\\bluz\\b|agua a|soap"], ["cuidado", "ducha|dientes|dormir|comer|avena|almorz|cena|desayun|basura|maleta|mochila|perros|tahina|bencina|camioneta|imprimir|vestir|ordenar|mate\\b|santa|duerme|endoscop|poner la mesa"]].map(([c, p]) => [c, new RegExp(p, 'i')]);
const KP_PERSONA = /^\s*[a-záéíóúñü]+(\s+[a-záéíóúñü]+){0,3}\s*$/i;
function kpCampo(n) { n = n || ''; const r = KP_REGLAS.find(([, re]) => re.test(n)); return r ? r[0] : KP_PERSONA.test(n) ? 'trabajo' : 'otro'; }
function kpFecha(s) { const m = String(s || '').match(/^(\d{1,2})-(\d{1,2})-(\d{4})(?:\s+(\d{1,2}))?/); if (m) return { d: `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, h: m[4] != null ? +m[4] : null };
 const m2 = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}))?/); return m2 ? { d: `${m2[1]}-${m2[2]}-${m2[3]}`, h: m2[4] != null ? +m2[4] : null } : null; }
function kpMin(t) { for (const k of ['total_time', 'tiempo_medido_min', 'time']) { const v = t[k]; if (num(v) && v > 0 && v <= 1440) return v; } return 0; }
function setKp(d, campos) { const e = LOG[d] || {}; e.kp = campos; LOG[d] = e; }
function importKpNative(j) {
 const dias = {}, horas = Array(24).fill(0), perfiles = {}; let n = 0; const otros = [];
 for (const [nombre, p] of Object.entries(j.perfiles_usuarios || {})) {
  let tot = 0;
  for (const t of ((p.datos_cualitativos || {}).tareas_detalladas || [])) {
   if (!t.completed || t.is_reward) continue; const f = kpFecha(t.date_completed); if (!f) continue;
   const c = kpCampo(t.name); if (c === 'ignorar') continue; if (f.h != null) horas[f.h]++;
   const m = kpMin(t); tot += m; n++; if (c === 'otro') { otros.push(t.name); continue; }
   const dd = dias[f.d] = dias[f.d] || { tareas: 0 }; dd[c] = (dd[c] || 0) + m; dd.tareas++;
  }
  const hc = p.huella_conductual || {}, pa = p.perfil_arquetipo || {};
  perfiles[nombre] = { minutos: Math.round(tot), color: pa.color_hex, cronotipo_kp: hc.cronotipo_detectado };
 }
 Object.entries(dias).forEach(([d, c]) => { const o = {}; for (const k in c) o[k] = Math.round(c[k]); setKp(d, o); });
 S.kp = { horas, perfiles, fecha: hoy() }; save(); saveLog();
 return `Del huevo de Killer Pendiente: ${n} tareas completadas de ${Object.keys(perfiles).length} perfiles, en ${Object.keys(dias).length} días. Sin clasificar: ${otros.length}.`;
}
function importCegg(j) {
 if (j && j.perfiles_usuarios) return importKpNative(j);
 if (j && j.formato === 'organismo-feed-2' && Array.isArray(j.registro)) {
  j.registro.forEach(r => { const d = toDate(r.fecha); if (!d) return; const o = {}; for (const k in r) if (k.startsWith('kp_') && num(r[k])) o[k.slice(3)] = r[k]; setKp(d, o); });
  if (j.horas_pico) S.kp = { horas: Array.from({ length: 24 }, (_, h) => +j.horas_pico[h] || 0), perfiles: j.perfiles || {}, fecha: hoy() };
  save(); saveLog(); return `Feed de KP incorporado: ${j.registro.length} días.`;
 }
 if (Array.isArray(j.registro)) { let n = 0; j.registro.forEach(r => { const d = toDate(r.fecha); if (!d) return; const e = LOG[d] || {}; FIELDS.concat(['horas']).forEach(k => { if (r[k] != null) e[k] = r[k]; }); LOG[d] = e; n++; }); saveLog(); return `Feed incorporado: ${n} días.`; }
 const agg = {}; let n = 0;
 walk(j, o => {
  let d = null, mins = null, txt = '';
  for (const k in o) { const v = o[k], lk = k.toLowerCase();
   if (d == null && /fecha|date|time|^ts$|timestamp|created|completad.*_?en|done_?at|hora/.test(lk)) d = toDate(v);
   if (mins == null && typeof v === 'number') { if (/min/.test(lk)) mins = v; else if (/seg|sec/.test(lk)) mins = v / 60; else if (/horas|hours|hrs/.test(lk)) mins = v * 60; else if (/dur|tiempo|time_spent/.test(lk)) mins = v > 1000 ? v / 60 : v; }
   if (typeof v === 'string' && /aspect|categor|tipo|area|[aá]rea|tag|nombre|name|t[ií]tulo|title|tarea|task|hebra/.test(lk)) txt += ' ' + v; }
  if (/completad|done|completed/i.test(Object.keys(o).join(' ')) && (o.completada === false || o.done === false || o.completed === false)) return;
  if (!d || !txt) return; const hit = KW.find(([re]) => re.test(txt)); if (!hit) return;
  if (mins == null) mins = 25; if (mins <= 0 || mins > 1440) return;
  agg[d] = agg[d] || {}; agg[d][hit[1]] = (agg[d][hit[1]] || 0) + mins; n++;
 }, 0);
 Object.keys(agg).forEach(d => { const e = LOG[d] || {}; for (const k in agg[d]) e[k] = Math.round(agg[d][k]); LOG[d] = e; });
 saveLog(); return n ? `Del .cegg incorporé ${n} actividades en ${Object.keys(agg).length} días.` : 'No encontré actividades con fecha y categoría reconocible.';
}
function parseEgg(t) { const i = t.indexOf('<<<DATA-START>>>'); if (i >= 0) { const j = t.indexOf('<<<DATA-END>>>', i); t = t.slice(i + 16, j > 0 ? j : undefined); } return JSON.parse(t); }
$('ceggFile').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; $('ceggMsg').textContent = 'Leyendo…'; try { $('ceggMsg').textContent = importCegg(parseEgg(await f.text())); renderConnect(); } catch (err) { $('ceggMsg').textContent = 'No pude leer el archivo como huevo ni como JSON.'; } });
function report() {
 if (!S.res) return { organismo: null };
 const c = current(hoy()), ar = archetype(S.res.b5);
 return { organismo: { version: 3, fecha: hoy(), indice: index(c.val, S.res.ideal), inclinacion_grados: Math.round(Math.abs(A.lean(c.val)) * 57.3), raices: Math.round(mean(c.val, ROOTS)), copa: Math.round(mean(c.val, CANOPY)), edad: +c.edad.toFixed(2), dias_registrados: c.dias,
  actual: c.val, ideal: S.res.ideal, cronotipo: S.res.cr.tipo, bigfive: S.res.b5, arquetipo: ar.main[0], practicas: practiceWeek() } };
}
function renderConnect() { $('json').value = JSON.stringify(report(), null, 2); }
$('copy').addEventListener('click', () => { const t = $('json').value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => $('jmsg').textContent = 'Copiado.').catch(() => { $('json').select(); $('jmsg').textContent = 'Seleccionado: copia con el teclado.'; }); });
$('apply').addEventListener('click', () => { try { $('jmsg').textContent = importCegg(parseEgg($('json').value)); } catch (e) { $('jmsg').textContent = 'No es JSON válido.'; } });

route();
}
