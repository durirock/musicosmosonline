/* ORQUESTA DEL SURGENTE · la consola de las Esferas
   by Andrés Prado Ceroni · © 2026 Chamalnquimyst Labs
   Desde aquí se elige lo que suena en todos los universos que llevan la Música de las Esferas: qué obra, con qué
   orquesta, en qué sala, quiénes tocan, a qué volumen y en qué mundos. Los universos abiertos cambian al instante;
   los de otro dominio (chamalnquimyst.com) reciben la configuración al entrar por un enlace.
   También muestra los datos del mundo físico (el Arduinator) y deja probarlos sin sensores. */
(function () {
'use strict';
const E = window.Esferas, A = window.Surgente, S = window.Sonido, M = window.Motor; if (!E || !A) return;
const $ = s => document.querySelector(s), el = $('#consola'); if (!el) return;
/* los universos que hoy llevan el núcleo; los de chamalnquimyst.com reciben esto al cruzar */
const MUNDOS = [['sol', 'El Sol de Voluntad'], ['musicosmos', 'Musicosmos'], ['sagitario', 'Sinfonía Gravitacional'], ['durakinesis', 'Durakinesis'], ['kalpa', 'Kalpa'], ['mundointerior', 'Mundo Interior'], ['micelator', 'Micelator'], ['radio', 'Radio Tagua Tagua'], ['funk', 'Planeta Funk procedural'], ['xenosynth', 'Xenosynth'], ['fibo', 'Motor de Evolución Fractal'], ['lemniscata', 'Lemniscata viva'], ['abyssum', 'Abyssum Infinitum'], ['agujero', 'Sagitario A*, el primero'], ['universo', 'Chamalnquimyst Universe']];
const c = () => E.config(), pon = o => { E.ajusta(o); pinta(); };
function opciones() {
  const s = $('#c-que'); s.innerHTML = ''; E.obras().forEach(([v, n]) => s.append(new Option(n, v)));
  const q = $('#c-cuarto'); if (!q.options.length) Object.entries(S.CUARTOS).forEach(([k, x]) => q.append(new Option(x.n, k)));
  const m = $('#c-mundos'); if (!m.children.length) MUNDOS.forEach(([id, n]) => { const l = document.createElement('label'); l.className = 'f'; const i = document.createElement('input'); i.type = 'checkbox'; i.dataset.m = id; i.onchange = () => { pon({ mundos: { ...(c().mundos || {}), [id]: i.checked } }); }; l.append(i, document.createTextNode(n)); m.append(l); });
}
function pinta() {
  const k = c(); $('#c-on').checked = k.on !== false; $('#c-que').value = String(k.pieza ?? 'fenix'); if ($('#c-que').selectedIndex < 0) $('#c-que').value = 'fenix';
  $('#c-vol').value = k.vol ?? .55; $('#c-col').value = k.col === 'concierto' ? 'concierto' : 'original'; $('#c-cuarto').value = S.CUARTOS[k.cuarto] ? k.cuarto : 'concierto'; $('#c-sala').value = k.sala ?? .42; $('#o-c-sala').textContent = Math.round((k.sala ?? .42) * 100) + ' %'; $('#c-cuerpo').value = k.cuerpo || 'todo'; $('#c-aur').checked = k.auroras !== false;
  document.querySelectorAll('#c-mundos input').forEach(i => { i.checked = !(k.mundos && k.mundos[i.dataset.m] === false); });
  datos(); $('#c-cham').href = E.enlace('https://chamalnquimyst.com/');
}
const EN = () => !!(window.Idioma && Idioma.en()), t2 = (a, b) => EN() ? b : a;
function datos() {
  const d = E.datosActuales(), p = $('#c-dat');
  if (!d) { p.textContent = 'Todavía no llegan datos del mundo. Cuando lleguen, el pulso marcará el tempo del vuelo que viene, la energía su fuerza, la luz su ornamento y el agua los cuerpos que orbitan. Lo que ya suena no se interrumpe.'; return; }
  const DN = { energia: t2('energía', 'energy'), luz: t2('luz', 'light'), agua: t2('agua', 'water'), pulso: t2('pulso', 'pulse') }, m = Math.max(0, Math.round((Date.now() - d.t) / 60000)), v = Object.keys(DN).filter(x => typeof d[x] === 'number').map(x => DN[x] + ' ' + (x === 'pulso' ? Math.round(d[x]) + t2(' por minuto', ' per minute') : Math.round(d[x] * 100) + ' %')).join(' · ');
  p.textContent = (d.fuente === 'prueba' ? t2('Datos de prueba', 'Test data') : t2('Llegan datos de ', 'Data arriving from ') + d.fuente) + (m ? t2(', hace ', ', ') + m + t2(' min', ' min ago') : t2(', recién', ', just now')) + ': ' + v + t2('. Se oyen desde el próximo vuelo del Fénix.', '. They are heard from the next flight of the Phoenix.');
}
$('#c-on').onchange = e => pon({ on: e.target.checked });
$('#c-que').onchange = e => { const v = e.target.value; pon({ pieza: /^\d+$/.test(v) ? +v : v }); };
$('#c-otra').onclick = () => { pon({ pieza: 'fenix', seed: 1 + Math.floor(Math.random() * 99999) }); A.aviso('Nació otro Fénix: se oye en los universos abiertos'); };
$('#c-esta').onclick = async () => { try { const o = await A.guardaObra(); opciones(); pon({ pieza: o.id }); A.aviso('«' + o.t + '» suena ahora en los universos'); } catch (e) { A.aviso('No pude guardarla. Prueba con Exportar, Proyecto.'); } };
$('#c-vol').oninput = e => E.volumen(+e.target.value);
$('#c-col').onchange = e => pon({ col: e.target.value });
$('#c-cuarto').onchange = e => pon({ cuarto: e.target.value });
$('#c-sala').oninput = e => { E.ajusta({ sala: +e.target.value }); $('#o-c-sala').textContent = Math.round(+e.target.value * 100) + ' %'; };
$('#c-cuerpo').onchange = e => pon({ cuerpo: e.target.value });
$('#c-aqui').onclick = () => { pon({ col: S.col === 'concierto' ? 'concierto' : 'original', cuarto: S.cuarto, sala: S.sala }); A.aviso('Los universos suenan ahora con esta sala y esta orquesta'); };
$('#c-aur').onchange = e => E.verAuroras(e.target.checked);
/* probar sin sensores: lo mismo que mandará el Arduinator */
const pr = () => { const g = k => +$('#c-p-' + k).value; E.datos({ fuente: 'prueba', energia: g('energia'), luz: g('luz'), agua: g('agua'), pulso: g('pulso') }); $('#o-c-pulso').textContent = g('pulso'); datos(); };
['energia', 'luz', 'agua', 'pulso'].forEach(k => { $('#c-p-' + k).oninput = pr; }); $('#c-sin').onclick = () => { E.datos(null); datos(); };
E.en('consola', pinta).en('datos', datos);
opciones(); pinta(); setInterval(datos, 30000);
const abre = () => { if (location.hash === '#consola') { A.verVista('mezcla'); setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 120); } }; addEventListener('hashchange', abre); setTimeout(abre, 600);
window.Consola = { pinta, opciones };
})();
