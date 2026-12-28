/* ORQUESTA DEL SURGENTE · anatomía
   Dos cosas: qué está pasando en la obra que suena (leído de sus notas, no de un texto fijo) y el cuerpo de las formas clásicas. */
(function () {
'use strict';
const M = Motor, N = Partitura, S = Sonido, A = () => window.Surgente, $ = s => document.querySelector(s), X = {}; window.Anatomia = X;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, y = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1], me = a => a.length ? a.reduce((p, c) => p + c, 0) / a.length : 0;
/* ── Los mundos ── */
const MUN = {
  jinete: ['Un viajero solo. La voz va en un instrumento grave, con tambores de tierra debajo, y al final todos tocan la misma línea.', 'Una melodía casi desnuda deja mucho espacio alrededor, y ese vacío se oye como distancia. Cuando la orquesta se une al final, el solitario deja de estar solo.'],
  epopeya: ['Marcha heroica. Los metales van al frente y la armonía salta a acordes que están a una tercera, fuera de la escala.', 'Un salto amplio hacia arriba, fuerte y con ataque claro, se parece a una voz humana que llama. El acorde de fuera de la escala sorprende sin doler: por eso se siente como si se abriera el cielo.'],
  lunas: ['Adagio de anhelo. Un solista pregunta y toda la cuerda responde, muy lento.', 'Lento, ligado y suave son los mismos rasgos de una voz triste o tierna. El cuerpo los reconoce antes que la cabeza.'],
  umbral: ['La sombra antes del salto. Trémolos, trombones graves y acordes que no comparten escala.', 'El trémolo no deja descansar al oído y la armonía no permite adivinar lo que viene. Sin pronóstico, el cuerpo se pone alerta.'],
  bosque: ['Nocturno en doce octavos. El piano hace arpegios y las maderas respiran encima.', 'Cada pulso se parte en tres y mece, como quien arrulla. Los acordes con séptima no chocan ni cierran: puedes quedarte ahí.'],
  eneagrama: ['Para Ralok. La armonía recorre 1, 4, 2, 8, 5, 7, y los puntos 3, 6 y 9 entran como choques que cambian el rumbo.', 'Hay un orden, pero no el que tu oído aprendió. Se siente como un rito: algo tiene sentido aunque no sepas cuál.'],
  esferas: ['Cada cuerpo repite su nota al completar una vuelta de 5, 8, 13, 21 pulsos.', 'Las vueltas se cruzan y casi nunca coinciden. Cada parte es sencilla y el conjunto no se deja predecir, como la lluvia o el mar.']
};
/* ── Qué función cumple cada parte ── */
const ROLES = {
  intro: ['Abre la puerta', 'Todavía no hay tema: solo un lugar. Con poca información, el oído se afina y empieza a esperar.'],
  solo: ['Una voz se atreve', 'Una sola línea se oye como una persona. Es más fácil acompañar a alguien que a una multitud.'],
  tema: ['La idea se dice entera', 'Aquí se planta el recuerdo. Todo lo que venga después te importará porque reconoces esto.'],
  puente: ['Cambio de paisaje', 'El oído se acostumbra pronto a lo que se repite. El contraste lo despierta y deja ganas de volver.'],
  desarrollo: ['La idea se rompe', 'El tema aparece en trozos. Lo reconoces a medias, y ese casi sostiene la tensión.'],
  climax: ['Todo junto', 'Lo que venías esperando llega, y llega más grande. Aquí es donde más gente siente escalofríos.'],
  coda: ['La despedida', 'Baja la fuerza y el pulso se afloja. El cuerpo entiende que ya puede soltar.']
};
const nac = {};
function mide(C, i) {
  const s = C.secs[i], z = s.t + s.len, B = C.bars.filter(b => b.t >= s.t && b.t < z), P = {}; let n = 0, v = 0, w = 0; M.INST.forEach(x => { const a = C.parts[x.id].filter(q => q.t >= s.t && q.t < z); if (!a.length) return; const l = a.reduce((c, q) => c + q.v * q.l, 0); P[x.id] = { n: a.length, mel: a.filter(q => q.r === 'melodia').reduce((c, q) => c + q.l, 0), l, lo: Math.min(...a.map(q => q.p)), hi: Math.max(...a.map(q => q.p)), t: a.filter(q => q.a === 't').length }; if (!x.bat) { n += a.length; v += l; w += a.reduce((c, q) => c + q.l, 0); } });
  const f = { T: 0, S: 0, D: 0, P: 0 }; B.forEach(b => { if (isNaN(b.ac.s)) f[M.FUNCION(b.ac.s)]++; }); const t = B.length ? B[B.length - 1].e - B[0].s : 0;
  return { s, B, P, ids: Object.keys(P), f, t, den: n / Math.max(1, t), v: v / Math.max(1, w), bpm: me(B.map(b => b.bpm)), e0: B[0]?.i ?? 0, e1: B[B.length - 1]?.i ?? 0, mel: Object.entries(P).filter(([k, q]) => q.mel && k !== 'pc').sort((a, b) => b[1].mel - a[1].mel).map(q => q[0]), per: (P.pc?.n || 0) + (P.ti?.n || 0) };
}
X.seccion = (C, i) => {
  const m = mide(C, i), a = i ? mide(C, i - 1) : null, s = m.s, R = ROLES[s.tipo] || (s.cima ? ROLES.climax : m.e1 > .75 ? ['La orquesta entera', 'Muchas voces dicen lo mismo a la vez. Cuando tanta gente coincide, el oído lo toma como algo importante.'] : m.e1 - m.e0 > .15 ? ['Crece', 'Un aumento parejo es una promesa. El cuerpo se prepara antes de que ocurra.'] : m.e0 - m.e1 > .15 ? ['Se recoge', 'Después de la fuerza, la calma se siente más honda que si hubiera estado desde el principio.'] : ['Camina', 'Nada grande cambia. Este terreno firme hace que el próximo cambio se note.']), que = [], por = [], nm = k => M.I[k].n.toLowerCase();
  if (!m.B.length) return null; if (m.mel.length) que.push(`Canta${m.mel.length > 1 ? 'n' : ''}: ${y(m.mel.slice(0, 3).map(nm))}.`); const nue = a ? m.ids.filter(k => !a.ids.includes(k)) : [], sale = a ? a.ids.filter(k => !m.ids.includes(k)) : [];
  if (nue.length) que.push(`Entra${nue.length > 1 ? 'n' : ''}: ${y(nue.slice(0, 5).map(nm))}${nue.length > 5 ? ` y ${nue.length - 5} más` : ''}.`); else if (sale.length > 2) que.push(`Callan ${sale.length} instrumentos.`);
  que.push(`Suenan ${m.ids.length} instrumentos, cerca de ${Math.round(m.den)} notas por segundo, a ${Math.round(m.bpm)} pulsos por minuto.`);
  const b0 = m.B[0], bz = m.B[m.B.length - 1], tn = b => `${N.tonica(b.ton, b.modo)} ${M.MODOS[b.modo].n.toLowerCase()}`; const pr = a && a.B.length && a.B[a.B.length - 1]; if (pr && pr.ton !== b0.ton) { que.push(`Cambia la casa: de ${tn(pr)} a ${tn(b0)}.`); por.push('Al mover la tónica, todas las notas cambian de peso. Se siente como cruzar una puerta.'); }
  const tt = m.f.T + m.f.S + m.f.D + m.f.P; if (tt) { if (m.f.P / tt > .3) { que.push(`${m.f.P} de ${tt} compases usan acordes de otra escala.`); por.push('Un acorde de otra escala rompe el pronóstico del oído por un instante. Si suena bonito, la sorpresa se vuelve asombro.'); } else if (m.f.T / tt > .6) { que.push('La armonía casi no se mueve de casa.'); por.push('Sin viaje armónico, la atención se va al color y al ritmo.'); } else if (m.f.D / tt > .28) { que.push('Hay varios acordes que piden volver a casa.'); por.push('Una tensión que tarda en resolver produce deseo. Wagner construyó óperas enteras sobre eso.'); } }
  if (a && m.v - a.v > .1) por.push('Suena claramente más fuerte que antes. Un crecimiento de volumen es una de las causas más comunes de escalofríos.'); if (a && a.v - m.v > .1) por.push('Baja el volumen de golpe y te obliga a acercarte.');
  if (m.per > m.B.length * 3) por.push('La percusión marca un pulso claro, y el cuerpo tiende a sincronizarse con él.'); if (a && a.per > 4 && !m.per) por.push('Se va la percusión: sin reloj, el tiempo parece flotar.'); const tr = Object.values(m.P).reduce((c, q) => c + q.t, 0); if (tr > 3) por.push('El trémolo de la cuerda nunca reposa y deja el aire inquieto.'); const alt = m.mel.length && m.P[m.mel[0]]; if (alt && alt.hi - alt.lo > 17) por.push('La melodía recorre un rango amplio, como una voz que se quiebra o se eleva.');
  if (bz.bpm < b0.bpm * .93) { que.push('El tempo se ensancha al final.'); }
  return { n: s.n, r: R[0], por0: R[1], que, por: por.slice(0, 3), t: m.t, ini: m.B[0].s, i, vuelo: s.vuelo, obra: s.obra, estilo: s.estilo };
};
/* grupos: cada vuelo o cada movimiento, con sus partes */
X.obra = C => { const g = []; C.secs.forEach((s, i) => { const x = X.seccion(C, i); if (!x) return; const b = C.bars.find(q => q.t >= s.t), k = s.vuelo ? 'v' + s.vuelo : b && b.mov && i ? 'm' + i : null; const u = g[g.length - 1]; if (!u || k && u.k !== k) g.push({ k, n: s.obra ? `Vuelo ${s.vuelo}. ${s.obra}` : b && b.mov ? b.mov : C.titulo, est: s.estilo || C.p.estilo && !C.p.movs && C.p.estilo || null, l: [x] }); else u.l.push(x); }); return g; };
X.textos = C => C.secs.map((_, i) => { const x = X.seccion(C, i); return x ? [`${x.obra ? x.obra + ' · ' : ''}${x.n}`, `${x.r}. ${x.por0} ${x.que.slice(0, 2).join(' ')}`] : null; });
const mm = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
let viva = -1, para = null; const dg = $('#dg-que');
X.abrir = () => { para = null; viva = -1; pintar(); dg.showModal(); };
function pintar() {
  const C = A().C; para = C.secs.length + '|' + C.titulo; const c = $('#que-c'); c.innerHTML = ''; X.obra(C).forEach(g => { const h = el('section'); h.append(el('h3', '', g.n)); const w = MUN[g.est]; if (w) { h.append(el('p', '', w[0]), el('p', 'porq', w[1])); } g.l.forEach(x => { const d = el('details', 'parte'); d.dataset.i = x.i; const s = el('summary'); s.append(el('b', '', x.n), el('span', '', x.r), el('i', '', mm(x.ini))); d.append(s, el('p', '', x.que.join(' ')), el('p', 'porq', [x.por0, ...x.por].join(' '))); const b = el('button', 'lk', 'Escuchar desde aquí'); b.onclick = () => { A().S.suena() ? A().saltar(x.ini) : A().tocar(x.ini); }; d.append(b); h.append(d); }); c.append(h); });
  sigue(true);
}
function sigue(f) { if (!dg.open && !f) return; const C = A().C; if (para !== C.secs.length + '|' + C.titulo) return pintar(); const s = S.seg(), b = C.bars.find(q => s < q.e), i = b ? b.sec : 0; if (i === viva) return; viva = i; dg.querySelectorAll('.parte').forEach(d => { const on = +d.dataset.i === i; d.classList.toggle('aqui', on); if (on) { d.open = true; const r = d.closest('dialog'); requestAnimationFrame(() => r.scrollTo({ top: Math.max(0, d.offsetTop - 120), behavior: 'smooth' })); } else if (S.suena()) d.open = false; }); }
setInterval(sigue, 400);

/* ═══ El cuerpo de las formas ═══ b: [tipo, material, energía, transporte] arma la sección con la melodía propia */
const F = [
  { id: 'sonata', n: 'Allegro de sonata', d: 'El primer movimiento de casi toda sinfonía clásica. Dos ideas opuestas chocan y se reconcilian.', oye: 'Mozart, Sinfonía 40, primer movimiento. Beethoven, Quinta sinfonía, primer movimiento.', p: [
    ['Introducción', 6, .25, 'Que alguien pregunte: ¿qué va a pasar?', 'Lenta y con pocos instrumentos. Quédate en la dominante para dejar la puerta entreabierta.', ['intro', 'A', .25]],
    ['Primer tema', 14, .6, 'Carácter. Es el protagonista.', 'Corto y con un ritmo reconocible, en la tonalidad de casa. Dilo dos veces.', ['tema', 'A', .6]],
    ['Transición', 8, .7, 'Perder pie.', 'Toma un trozo del tema, repítelo subiendo y empuja hacia otra tonalidad.', ['desarrollo', 'A', .65]],
    ['Segundo tema', 14, .4, 'Contraste. El otro personaje.', 'Más cantado y suave, en otra tonalidad: la quinta si estás en mayor, la relativa mayor si estás en menor.', ['puente', 'B', .4, 'dom']],
    ['Desarrollo', 22, .85, 'Conflicto. Nada está seguro.', 'Parte los temas, mézclalos, pasa por tonalidades lejanas. Termina con una dominante larga que pida volver.', ['desarrollo', 'B', .85]],
    ['Reexposición', 24, .75, 'Alivio: volviste, pero cambiado.', 'Los dos temas otra vez, ahora ambos en casa. Ese acuerdo es el final del conflicto.', ['tema', 'A', .75]],
    ['Coda', 12, 1, 'Certeza.', 'Insiste en la tónica. Beethoven la hacía tan grande como otro desarrollo.', ['climax', 'A', 1], ['coda', 'A', .35]]] },
  { id: 'adagio', n: 'Adagio', d: 'El segundo movimiento: el corazón lento. Canción, contraste, canción.', oye: 'Mahler, Quinta sinfonía, Adagietto. Beethoven, sonata Patética, segundo movimiento.', p: [
    ['Canto', 32, .3, 'Intimidad.', 'Una sola voz sobre acordes sostenidos. Notas largas y respiraciones de verdad entre frases.', ['solo', 'A', .3]],
    ['Canto acompañado', 16, .45, 'Confianza.', 'La misma melodía con otro color y una segunda voz por debajo.', ['tema', 'A', .45]],
    ['Centro', 24, .75, 'Lo que dolía aparece.', 'Cambia de modo o de tonalidad. Más movimiento por dentro y la nota más alta de todo el adagio.', ['puente', 'B', .55], ['climax', 'B', .8]],
    ['Regreso', 20, .4, 'Ternura con memoria.', 'Vuelve el canto, apenas adornado. Menos es más.', ['tema', 'A', .4]],
    ['Apagarse', 8, .15, 'Soltar.', 'Alarga las últimas notas. Deja un silencio que también sea música.', ['coda', 'A', .15]]] },
  { id: 'scherzo', n: 'Scherzo', d: 'El tercer movimiento baila. Viene del minueto de palacio, y Beethoven lo volvió juego y susto.', oye: 'Beethoven, Novena sinfonía, segundo movimiento. Dvořák, Sinfonía del Nuevo Mundo, tercer movimiento.', p: [
    ['Baile', 24, .6, 'Energía y juego.', 'Tres pulsos rápidos. Motivos cortos que se persiguen y silencios que hacen tropezar.', ['tema', 'A', .6]],
    ['Persecución', 16, .75, 'Risa nerviosa.', 'Repite el motivo cada vez más arriba y corta de golpe.', ['desarrollo', 'A', .75]],
    ['Trío', 28, .3, 'Descanso en el campo.', 'Pocos instrumentos, casi siempre maderas o cornos. Melodía simple.', ['puente', 'B', .3]],
    ['Baile otra vez', 24, .85, 'Reconocer y reír de nuevo.', 'Repite el comienzo. Puedes volver con más fuerza.', ['climax', 'A', .85]],
    ['Portazo', 8, .5, 'Sorpresa.', 'Termina antes de que lo esperen.', ['coda', 'A', .5]]] },
  { id: 'final', n: 'Final en rondó', d: 'El cuarto movimiento llega. Un estribillo vuelve una y otra vez entre aventuras.', oye: 'Mozart, Rondó a la turca. Beethoven, sonata Patética, tercer movimiento.', p: [
    ['Estribillo', 16, .6, 'Alegría que se puede tararear.', 'Melodía clara y redonda, que cierre siempre en casa.', ['tema', 'A', .6]],
    ['Aventura uno', 16, .5, 'Salir a mirar.', 'Material nuevo en una tonalidad vecina.', ['puente', 'B', .5, 'dom']],
    ['Estribillo', 12, .65, 'Volver.', 'Igual, o con otro instrumento.', ['tema', 'A', .65]],
    ['Aventura dos', 24, .85, 'Peligro.', 'En modo menor o con contrapunto. Aquí va la tensión más grande.', ['desarrollo', 'B', .85]],
    ['Estribillo final', 20, 1, 'Triunfo.', 'Toda la orquesta. Es la última vez y tiene que notarse.', ['climax', 'A', 1]],
    ['Coda', 12, .5, 'Celebrar.', 'Acorta los motivos y acelera la armonía hacia el final.', ['coda', 'A', .5]]] },
  { id: 'wagner', n: 'Arco wagneriano', d: 'Una sola ola. El deseo crece sin resolver hasta que ya no cabe más.', oye: 'Wagner, Tristán e Isolda, preludio. Y su muerte de amor.', p: [
    ['Pregunta', 12, .15, 'Deseo.', 'Un acorde que pide resolver y resuelve en otro que también pide. Luego, silencio.', ['intro', 'A', .15]],
    ['Leitmotiv', 18, .35, 'Reconocer a alguien.', 'Una idea corta que representa a una persona o a una fuerza. Preséntala en un solo instrumento.', ['solo', 'A', .35]],
    ['Tejido', 26, .6, 'Dejarse llevar.', 'Las frases no cierran: una empieza antes de que termine la otra. El leitmotiv pasa de mano en mano.', ['tema', 'A', .5], ['desarrollo', 'A', .7]],
    ['Ola', 24, .9, 'No poder parar.', 'Sube por pasos, repite más arriba y suma metales. Promete la llegada y niégala dos veces.', ['desarrollo', 'B', .9]],
    ['Cumplimiento', 12, 1, 'Entrega.', 'El acorde que faltaba desde el primer compás, con toda la orquesta.', ['climax', 'A', 1]],
    ['Transfiguración', 8, .25, 'Paz.', 'El mismo motivo, lento, alto y en mayor.', ['coda', 'A', .25]]] },
  { id: 'variaciones', n: 'Tema y variaciones', d: 'Una sola idea con muchos trajes. La mejor escuela para aprender a transformar.', oye: 'Bach, Variaciones Goldberg. Elgar, Variaciones Enigma.', p: [
    ['Tema', 16, .35, 'Conocer.', 'Simple. Si el tema ya es complicado, no queda nada que variar.', ['tema', 'A', .35]],
    ['Adorno', 16, .45, 'Curiosidad.', 'Rellena los saltos con notas de paso. El esqueleto se mantiene.', ['solo', 'A', .45]],
    ['Otro ritmo', 16, .6, 'Juego.', 'La misma armonía con otro pulso: hazla marchar o mecer.', ['desarrollo', 'A', .6]],
    ['En sombra', 18, .3, 'Verla de noche.', 'Cambia de mayor a menor, o al revés, y baja la velocidad.', ['puente', 'B', .3]],
    ['Apoteosis', 22, 1, 'Orgullo.', 'El tema entero en los metales y todo lo aprendido alrededor.', ['climax', 'A', 1]],
    ['Tema solo', 12, .2, 'Nostalgia.', 'Vuelve como al principio. Ahora suena distinto, y no cambió ni una nota.', ['coda', 'A', .2]]] }
];
X.F = F; let fi = 0, pi = 0; const COL = ['#6d5658', '#e8925a', '#c9a7f0', '#a9dcf5', '#e2532f', '#f2c14e', '#7fc8a0'];
X.html = () => { const f = F[fi], q = f.p[pi]; let x = 0; const pts = f.p.map(p => { const a = x; x += p[1]; return [a, x, p[2]]; }), al = e => 118 - e * 104; const cur = pts.map(([a, z, e], i) => `${i ? 'L' : 'M'}${(a + z) / 2} ${al(e)}`).join(' ');
  return `<h2 class="gran">Anatomía de la música clásica</h2><p class="tip">Cada forma es un cuerpo: tiene partes, y cada parte busca algo en quien escucha. Toca una.</p><div class="fila an-f">${F.map((g, i) => `<button data-f="${i}" class="${i === fi ? 'act' : ''}">${g.n}</button>`).join('')}</div><p class="ded" style="margin:16px 0 4px">${f.d}</p>
  <div class="an-c" role="group" aria-label="Partes de ${f.n}">${f.p.map((p, i) => `<button data-p="${i}" class="${i === pi ? 'on' : ''}" style="flex-grow:${p[1]};--c:${COL[i % 7]}" aria-label="${p[0]}"><i style="height:${Math.round(14 + p[2] * 86)}%"></i></button>`).join('')}</div>
  <div class="juego" style="margin-top:12px;border-top:4px solid ${COL[pi % 7]}"><h3>${q[0]}</h3><p class="nota">Cerca del ${q[1]} % de la obra. Fuerza ${q[2] < .3 ? 'mínima' : q[2] < .55 ? 'contenida' : q[2] < .8 ? 'alta' : 'total'}.</p><p><b>Qué busca.</b> ${q[3]}</p><p><b>Cómo se arma.</b> ${q[4]}</p><div class="fila"><button data-o="1">▸ Oír esta parte con mi melodía</button><button data-n="1">${pi < f.p.length - 1 ? 'Siguiente parte' : 'Desde el comienzo'}</button></div></div>
  <button data-a="1" class="pri ancho" style="margin-top:14px">Armar mi obra con esta forma</button><p class="nota" style="margin-top:8px">Usa tu semilla y tu frase. Después puedes mover, quitar o repintar cada bloque.</p><p class="nota"><b>Para oírla en los maestros:</b> ${f.oye}</p>
  <details><summary>La sinfonía completa, en cuatro movimientos</summary><p>Uno que lucha, uno que canta, uno que baila y uno que llega: allegro de sonata, adagio, scherzo y final. Es el orden más común desde Haydn, y muchos lo rompieron. Lo que casi nadie rompe es el viaje: tensión, intimidad, juego y resolución.</p></details>
  <details><summary>Por qué nos mueve</summary><p>El cerebro adivina lo que viene. Cuando acierta, descansa; cuando falla de forma hermosa, se asombra (Leonard Meyer, David Huron). Los rasgos de una voz emocionada, como la lentitud, el volumen o los saltos, también se reconocen en un instrumento (Juslin y Laukka, 2003). Y al esperar y al llegar a un momento muy querido se libera dopamina (Salimpoor y colegas, 2011).</p><p>Son tendencias, no leyes. La misma frase puede dar calma a una persona y pena a otra: la cultura y los recuerdos también tocan.</p></details>`; };
const bloques = (f, men) => f.p.flatMap(p => p.slice(5)).map(([t, m, e, d]) => ({ id: Math.random().toString(36).slice(2, 8), tipo: t, mat: m, e, dk: d === 'dom' ? (men ? 3 : 7) : 0 }));
let demo = 0;
X.clic = async e => { const b = e.target.closest('button'); if (!b) return false; const d = b.dataset; if (d.f) { fi = +d.f; pi = 0; } else if (d.p) pi = +d.p; else if (d.n) pi = (pi + 1) % F[fi].p.length; else if (d.a) { calla(); return window.Obra.armar(F[fi].n, m => bloques(F[fi], m)), true; } else if (d.o) return oir(), true; else return false; calla(); X.repinta(); return true; };
const calla = () => { if (demo) { clearTimeout(demo); demo = 0; S.parar(); S.pos = 0; } }; X.calla = calla;
/* un ejemplo con la semilla de la persona; la obra abierta no se toca */
async function oir() { const f = F[fi], base = window.Obra.semillaDe(), men = M.MODOS[base.modo].s[2] === 3, bl = bloques(f, men); calla(); A().parar(); const n = f.p.slice(0, pi).reduce((a, p) => a + p.length - 5, 0), C = M.componer({ movs: [{ ...base, forma: bl, din: {}, tmp: {}, bat: {} }], mi: 0, vista: 3, mat: 'A', titulo: f.n, estilo: base.pal, orn: base.orn, grav: 0, ener: .8, so: base.so }); M.mapaTiempo(C); const s = C.secs[n], u = C.secs[n + f.p[pi].length - 6], a = C.bars.find(q => q.t === s.t).s, z = C.bars.filter(q => q.t < u.t + u.len).pop().e; A().aviso('Preparando el ejemplo'); S.contexto(); try { await S.cargar(S.claves(C)); } catch (er) { return A().aviso('No pude traer el sonido. Revisa la conexión.'); } S.play(C, a, null); A().refresca(); demo = setTimeout(() => { calla(); A().refresca(); }, (z - a) * 1000 + 400); }
X.repinta = () => { const d = $('#esc>div'); if (d) d.innerHTML = X.html(); };
})();
