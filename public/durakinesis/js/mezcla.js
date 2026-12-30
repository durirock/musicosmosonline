/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// mezcla.js: qué música suena. Nunca dos a la vez: la que está se apaga del todo y recién entonces entra la otra.
import * as S from './sonido.js'; import { tx } from './textos.js';
const K = 'dk_son', ID = 'durakinesis', lee = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
export const MZ = { modo: 'turnos', mus: .8, nat: .8, on: true, ...lee() };
export const MODOS = [
  ['turnos', { es: 'Por turnos', en: 'Taking turns' }, { es: 'La orquesta en el espacio y al volar alto. La música del mundo al caminar y en zazen.', en: 'The orchestra in space and when flying high. The music of the world when walking and in zazen.' }],
  ['mundo', { es: 'La música del mundo', en: 'The music of the world' }, { es: 'Cuerdas y voces zen, siempre.', en: 'Zen strings and voices, always.' }],
  ['orquesta', { es: 'La Música de las Esferas', en: 'The Music of the Spheres' }, { es: 'La orquesta infinita. En zazen calla y quedan las voces del mundo.', en: 'The infinite orchestra. In zazen it falls silent and the voices of the world remain.' }],
  ['nada', { es: 'Solo la naturaleza', en: 'Nature only' }, { es: 'Ráfagas de viento, pájaros, grillos y agua, sin música.', en: 'Gusts of wind, birds, crickets and water, without music.' }]
];
if (!MODOS.some((m) => m[0] === MZ.modo)) MZ.modo = 'turnos';
const E = () => window.Esferas, guarda = () => { try { localStorage.setItem(K, JSON.stringify({ modo: MZ.modo, mus: MZ.mus, nat: MZ.nat, on: MZ.on })); } catch (e) { } };
let est = 'quieta', ahora = '', aire = false, tA = 0; const fin = { orq: 0, mun: 0 }; if (E()) E().en('estado', (s) => { est = s; });
const conOrquesta = () => MZ.modo === 'turnos' || MZ.modo === 'orquesta';
/* a quién le toca: 'orq', 'mun' o nadie */
function turno(x) {
  if (!MZ.on || MZ.modo === 'nada' || S.callado()) return ''; if (MZ.modo === 'mundo' || x.sen) return 'mun'; const hay = !!E() && E().suena();
  if (MZ.modo === 'orquesta') return hay ? 'orq' : ''; return hay && (x.espacio || aire) ? 'orq' : 'mun';
}
/* x: {espacio, sen, vuela, alto} */
export function mezclar(x) {
  const h = performance.now();   // reloj real: en un equipo lento los cuadros van despacio, la música no
  const alto = !x.espacio && !!x.vuela && x.alto > (aire ? 10 : 30); if (alto === aire) tA = h; else if (h - tA > 2500) { aire = alto; tA = h; }   // un salto corto no cambia la música
  const q = turno(x); if (q !== ahora) { if (ahora) fin[ahora] = h + 2600; ahora = q; } const v = h < fin[ahora === 'orq' ? 'mun' : 'orq'] ? 0 : MZ.mus / .8;   // espera a que la otra termine de irse
  S.musica(ahora === 'mun' ? v : 0); S.natural(MZ.nat / .8); if (E()) E().lugar(ahora === 'orq' ? v * .8 * S.CED.mus : 0);
}
export const suenaAhora = () => ahora;
export function elegir(m) { MZ.modo = m; MZ.on = true; S.pon(true); guarda(); if (!E()) return; if (conOrquesta()) { E().mundo(ID, true); E().iniciar(); } else { E().mundo(ID, false); if (est === 'suena' || est === 'carga') E().pausar(true); } }
export function callar(on) { MZ.on = on; S.pon(on); guarda(); }
S.pon(MZ.on);
/* ── el panel ── */
export function panelSonido(C, alCambiar) {
  const d = (es, en) => tx({ es, en }), pinta = () => { C.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-checked', MZ.on && b.dataset.m === MZ.modo)); $('#soM').textContent = MZ.on ? d('Silenciar todo', 'Mute everything') : d('Volver a oír', 'Unmute'); $('#soO').hidden = !E() || !conOrquesta(); alCambiar && alCambiar(); }, $ = (s) => C.querySelector(s);
  C.innerHTML = `<h2>${d('Qué suena', 'What plays')}</h2><p id="soA" role="status"></p><div class="so" role="radiogroup" aria-label="${d('Qué suena', 'What plays')}">${MODOS.map(([k, n, t]) => `<button role="radio" data-m="${k}"><i></i><span><b>${tx(n)}</b>${tx(t)}</span></button>`).join('')}</div>
  <label class="sv2">${d('Música', 'Music')}<input id="soV" type="range" min="0" max="1" step=".01" value="${MZ.mus}"></label><label class="sv2">${d('Naturaleza y ki', 'Nature and ki')}<input id="soN" type="range" min="0" max="1" step=".01" value="${MZ.nat}"></label>
  <div class="fra"><button id="soM"></button></div><div id="soO"><h3>${d('La orquesta', 'The orchestra')}</h3><label class="sv2">${d('Qué obra toca', 'Which piece it plays')}<select id="soP"></select></label><label class="sa"><input id="soU" type="checkbox">${d('Ver las auroras', 'Show the auroras')}</label><p><a class="so-a" href="${E() ? E().base : '../orquesta/esferas/'}index.html">${d('Abrir las esferas', 'Open the spheres')}</a></p></div>`;
  C.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { S.encender(); elegir(b.dataset.m); pinta(); }; });
  $('#soV').oninput = (e) => { MZ.mus = +e.target.value; guarda(); }; $('#soN').oninput = (e) => { MZ.nat = +e.target.value; guarda(); }; $('#soM').onclick = () => { S.encender(); callar(!MZ.on); pinta(); };
  if (E()) { const s = $('#soP'), g = E().config(); E().obras().forEach(([v, n]) => s.append(new Option(n, v))); s.append(new Option(d('Que nazca otro Fénix', 'Let another Phoenix be born'), 'otra')); s.value = String(g.pieza); s.onchange = () => { const v = s.value; v === 'otra' ? E().otra() : E().cambia(/^\d+$/.test(v) ? +v : v); s.blur(); }; $('#soU').checked = g.auroras; $('#soU').onchange = (e) => E().verAuroras(e.target.checked); }
  const di = () => { const a = $('#soA'); if (!a) return; const w = E() && E().donde(); a.textContent = !MZ.on ? d('Todo en silencio.', 'Everything is silent.') : conOrquesta() && est === 'carga' ? d('Afinando la orquesta…', 'Tuning the orchestra…') : conOrquesta() && est === 'error' ? d('No pude traer la orquesta. Revisa la conexión y elígela otra vez.', 'The orchestra could not be fetched. Check the connection and choose it again.') : ahora === 'orq' ? d('Ahora: ', 'Now: ') + ((w && w.obra) || d('la orquesta', 'the orchestra')) : ahora === 'mun' ? d('Ahora: la música del mundo', 'Now: the music of the world') : d('Ahora: la naturaleza', 'Now: nature'); setTimeout(di, 700); }; pinta(); di();
}
