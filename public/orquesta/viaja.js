/* ORQUESTA DEL SURGENTE · viaja
   La orquesta entera sin internet. Dos caminos:
   · Un solo archivo .html con el programa, las grabaciones y tus obras: se abre con doble clic, en cualquier equipo.
   · En tu propio sitio, además, todo queda guardado en este navegador y la página abre sin señal. */
(function () {
'use strict';
const JS = ['motor', 'biblio', 'en', 'idioma', 'piano', 'corrige', 'orquesta', 'fenix', 'toma', 'fondo', 'sonido', 'partitura', 'obra', 'escuela', 'mipiano', 'agujero', 'ave', 'concierto', 'anatomia', 'leer', 'director', 'auroras', 'harmonia', 'viaja', 'app', 'esferas/esferas', 'consola'], LIB = ['vexflow-bravura.js', 'jspdf.umd.min.js', 'svg2pdf.umd.min.js', 'lame.min.js', 'three.min.js'], X = {}; window.Viaja = X;
const trae = async u => { const r = await fetch(u); if (!r.ok) throw new Error('No pude traer ' + u); return r; }, b64 = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = no; f.readAsDataURL(b); });
const ESC = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
/* qué grabaciones existen: los índices llevan el nombre de cada una */
X.lista = async dos => { const a = Object.keys(await (await trae('snd/index.json')).json()).map(k => 'snd/' + k + '.mp3'), b = dos ? Object.keys(await (await trae('snd2/index.json')).json()).map(k => 'snd2/' + k + '.mp3') : []; return [...a, ...b]; };
X.archivo = async (dos, obras, pr) => {
  const h = await (await trae('index.html')).text(), i = h.indexOf('<header>'), j = h.indexOf('<script src="motor.js">'); if (i < 0 || j < i) throw new Error('Este visor no deja copiar la página. Ábrela en un navegador.');
  const css = await (await trae('estilo.css')).text(), P = [`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Orquesta del Surgente</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" href="data:,"><style>${css}</style></head><body>`, h.slice(i, j)], pon = (n, t) => P.push(`<script type="text/plain" data-sin="${n}">`, t, '</script>\n');
  const son = await X.lista(dos), L = [...LIB.map(l => 'lib/' + l), 'surgente.webp', 'obras/para-mi-nino.mid', 'snd/index.json', ...(dos ? ['snd2/index.json'] : []), ...son]; let k = 0; const cola = L.slice(), res = {};
  await Promise.all([0, 1, 2, 3].map(async () => { while (cola.length) { const u = cola.shift(); res[u] = await b64(await (await trae(u)).blob()); pr('Guardando la orquesta…', ++k / L.length); } })); L.forEach(u => pon(u, res[u]));
  P.push(`<script>(${SIN.toString()})(${JSON.stringify(!!dos)},${ESC(JSON.stringify(obras || [])).replace(/</g, '\\u003c')})</script>\n`);
  for (const f of JS) P.push(f === 'esferas/esferas' ? '<script data-mundo="consola" data-boton="no" data-auto="no" data-cede="no">' : '<script>', ESC(await (await trae(f + '.js')).text()), '</script>\n'); P.push('</body></html>'); return new Blob(P, { type: 'text/html' });
};
/* esto corre dentro del archivo: lo que la app pide por la red, sale de aquí mismo */
function SIN(dos, obras) {
  const bytes = u => { const e = document.querySelector('script[data-sin="' + u + '"]'); if (!e) return null; const s = atob(e.textContent.trim()), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a; }, red = window.fetch;
  window.SIN = { dos, url: u => { const a = bytes(u); return a ? URL.createObjectURL(new Blob([a], { type: /\.js$/.test(u) ? 'text/javascript' : 'image/webp' })) : u; } };
  window.fetch = async (u, o) => { if (typeof u === 'string' && !/^\w+:/.test(u)) { const a = bytes(u); if (a) return new Response(a); if (u === 'snd2/index.json') return new Response('{}'); } return red.call(window, u, o); };
  try { if (!dos) localStorage.setItem('surgente-col', 'original'); if (!localStorage.getItem('surgente-obras') && obras.length) localStorage.setItem('surgente-obras', JSON.stringify(obras)); } catch (e) { }
}
/* en tu sitio: deja todo guardado en este navegador */
X.guarda = async (dos, pr) => { const L = [...JS.map(f => f + '.js'), ...LIB.map(l => 'lib/' + l), 'index.html', 'estilo.css', 'surgente.webp', 'obras/para-mi-nino.mid', 'snd/index.json', 'snd2/index.json', ...await X.lista(dos)]; try { await navigator.storage?.persist?.(); } catch (e) { } const cola = L.slice(); let k = 0; await Promise.all([0, 1, 2].map(async () => { while (cola.length) { const u = cola.shift(); if (/\.mp3$/.test(u)) await (await window.Sonido.pide(u)).blob(); else await (await trae(u)).blob(); pr('Guardando la orquesta…', ++k / L.length); } })); };
})();
