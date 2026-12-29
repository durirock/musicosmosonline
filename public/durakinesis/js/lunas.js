/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// lunas.js: tocar una luna, acercarse y abrir en ella la web original que guarda, como el portal de Yemanyá y Lobos.
import { SATS, RL, LUNA, CAE, lunaAbre, lunaCierra, luna, pantalla } from './espacio.js';
import { SAT, tx } from './textos.js'; import * as S from './sonido.js'; import { damp, min, max } from './base.js';
const $ = (i) => document.getElementById(i), d = (es, en) => tx({ es, en });
/* las páginas tal como quedaron en el archivo público de Geocities */
export const WEB = [
  { u: 'https://www.oocities.org/durakinesis/articulos.htm', an: 760, fondo: '#000' },
  { u: 'https://www.oocities.org/durakinesis2/indexastral.html', an: 730, fondo: '#8fa9b8' },
  { u: 'https://www.oocities.org/durakinesis/', flash: 1, fondo: '#000' },
  { u: 'https://durakinesis.foroactivo.com/t74-que-es-durakinesis-su-historia-y-que-hacemos-aqui', libro: 1, fondo: '#07150f' },
];
const IC = ['<circle cx="12" cy="12" r="8.2"/><circle cx="9.3" cy="9.8" r="1.7"/><circle cx="14.8" cy="13.6" r="2.3"/><circle cx="9.6" cy="15.6" r=".9"/>',
  '<path d="M12 4.2c2.9 3.4 2.9 6.300 0 9.300c-2.900-3-2.900-5.900 0-9.300z"/><path d="M4.200 9.800c4 .1 6.500 1.700 7.800 4.700c-3.900.9-6.700-.7-7.800-4.700zM19.800 9.800c-4 .1-6.500 1.700-7.800 4.700c3.900.9 6.700-.7 7.800-4.700z"/><path d="M6.500 18.800h11"/>',
  '<path d="M12 3.600l2.300 5.700 6.100.4-4.700 3.900 1.500 5.900-5.200-3.300-5.200 3.300 1.500-5.900-4.700-3.900 6.100-.4z"/>',
  '<path d="M4 5.500C6.500 4.300 9.500 4.300 12 6c2.500-1.700 5.500-1.700 8-.5V19c-2.500-1.200-5.500-1.200-8 .5-2.500-1.700-5.500-1.700-8-.5z"/><path d="M12 6v13.500"/>'];
const ico = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
let F = {}, abierto = false, k = 0, activo = false, grande = false, tEco = 0, tCarga = 0, dt0 = 0, nC = 0; export let eco = false;
const enEspacio = () => document.body.classList.contains('esp') && !CAE.s;

/* f: { flash(caja), historia(i) } */
export function iniciar(f) {
  F = f; SAT.forEach((s, i) => { const b = document.createElement('button'); b.className = 'ib'; b.innerHTML = ico(IC[i]); b.style.setProperty('--c', s.c); b.onclick = () => abrir(i);
    b.onpointerenter = (e) => { if (e.pointerType === 'mouse' && LUNA.i < 0) LUNA.foco = i; }; b.onpointerleave = () => { if (LUNA.foco === i) LUNA.foco = -1; }; b.onfocus = () => { if (LUNA.i < 0 && b.matches(':focus-visible')) LUNA.foco = i; }; b.onblur = () => { if (LUNA.foco === i) LUNA.foco = -1; }; $('sats').append(b); });
  $('pX').onclick = cerrar; $('pG').onclick = () => { grande = !grande; activar(true); pinta(); }; $('pA').onclick = () => window.open(WEB[LUNA.i].u, '_blank', 'noopener'); $('pH').onclick = () => F.historia(LUNA.i); $('pV').onclick = () => activar(true);
  addEventListener('keydown', (e) => { if (!enEspacio() || !$('panel').hidden) return; if (e.key === 'Escape' && LUNA.i >= 0) { e.preventDefault(); cerrar(); return; } if (LUNA.i >= 0 || !/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); const B = $('sats').children, a = [...B].indexOf(document.activeElement); B[(a + (e.key === 'ArrowRight' ? 1 : a < 0 ? 4 : 3)) % 4].focus(); LUNA.foco = [...B].indexOf(document.activeElement); });
}
export function textos() { [...$('sats').children].forEach((b, i) => { b.title = tx(SAT[i].n); b.setAttribute('aria-label', tx(SAT[i].n)); }); [['pX', d('Volver al planeta', 'Back to the planet')], ['pG', d('Ampliar', 'Enlarge')], ['pA', d('Abrir en otra pestaña', 'Open in a new tab')], ['pH', d('Su historia', 'Its story')], ['pV', d('Tocar para recorrerla', 'Touch to explore it')]].forEach(([i, t]) => { $(i).title = t; $(i).setAttribute('aria-label', t); }); }
/* el mouse sobre una luna; devuelve cuál */
let sobre = -1; export function pasa(x, y) { sobre = enEspacio() && LUNA.i < 0 && !LUNA.vuelve ? luna(x, y) : -1; return sobre; }
export function toca(x, y) { if (!enEspacio() || LUNA.i >= 0 || LUNA.vuelve) return; const i = luna(x, y); if (i >= 0) abrir(i); }

export function abrir(i) {
  if (!enEspacio() || LUNA.i === i) return; if (abierto) apagar(); S.encender(); S.cuerda(i + 2, 1); sobre = -1; $('sats').children[i].blur(); lunaAbre(i); document.body.classList.add('luna');
}
export function cerrar() { if (LUNA.i < 0) return; apagar(); lunaCierra(); S.cuerda(1, 1); setTimeout(() => { if (LUNA.i < 0) document.body.classList.remove('luna'); }, 700); }
/* al bajar al mundo: todo cerrado y sin animación */
export function fuera() { if (abierto) apagar(); LUNA.i = -1; LUNA.vuelve = false; LUNA.foco = -1; sobre = -1; document.body.classList.remove('luna', 'cerca'); $('moonTip').classList.remove('show'); }
function activar(s) { activo = s; $('portal').classList.toggle('activo', s); }
function pinta() { $('portal').classList.toggle('grande', grande); $('pG').setAttribute('aria-pressed', grande); }
function apagar() { abierto = false; const n = ++nC; clearTimeout(tEco); clearTimeout(tCarga); eco = false; $('portal').classList.remove('open'); $('pBar').classList.remove('open'); setTimeout(() => { if (n === nC) { $('portal').style.display = 'none'; $('pCon').innerHTML = ''; } }, 700); }
function prende() {
  const i = LUNA.i, w = WEB[i], C = $('pCon'), P = $('portal'); nC++; abierto = true; k = 0; grande = innerWidth < innerHeight || innerHeight < 480; activar(!!(w.flash || w.libro)); pinta(); P.style.display = 'block'; P.style.setProperty('--f', w.fondo); C.className = w.flash ? 'fla' : w.libro ? 'lib' : 'web'; C.innerHTML = ''; $('pN').textContent = tx(SAT[i].n); $('pE').textContent = '';
  if (w.flash) { F.flash(C); const b = C.querySelectorAll('.pes button')[1]; if (b) b.click(); } else if (w.libro) { C.innerHTML = `<div><h2>${tx(SAT[i].n)}</h2>${tx(SAT[i].h)}</div>`; }
  else { const f = document.createElement('iframe'); f.title = tx(SAT[i].n); f.setAttribute('sandbox', 'allow-same-origin allow-popups'); const n = nC; $('pE').textContent = d('Trayendo la página desde el archivo de Geocities…', 'Fetching the page from the Geocities archive…'); tCarga = setTimeout(() => { if (n === nC) $('pE').textContent = d('El archivo está lento hoy. Puedes esperar o abrirla en otra pestaña.', 'The archive is slow today. You can wait or open it in a new tab.'); }, 20000); f.onload = () => { if (n === nC) { clearTimeout(tCarga); $('pE').textContent = ''; f.style.opacity = 1; } }; f.src = w.u; C.append(f); }
  requestAnimationFrame(() => { P.classList.add('open'); $('pBar').classList.add('open'); }); if (!w.flash) tEco = setTimeout(() => { eco = true; }, 4000);
}
/* cada cuadro: el nombre junto a la luna que se mira, y el portal pegado a la luna abierta */
export function cuadro(dt) {
  const w = innerWidth, h = innerHeight, q = LUNA.i >= 0 || LUNA.vuelve ? -1 : LUNA.foco >= 0 ? LUNA.foco : sobre, T = $('moonTip'); let ve = false;
  if (q >= 0) { const p = pantalla(q, w, h); if (p.ve) { ve = true; const s = tx(SAT[q].n); if (T.textContent !== s) T.textContent = s; const an = T.offsetWidth / 2 + 8; T.style.left = min(w - an, max(an, p.x)) + 'px'; T.style.top = min(h - 40, p.y + p.r + 12) + 'px'; } } T.classList.toggle('show', ve); document.body.classList.toggle('cerca', LUNA.foco >= 0);
  if (LUNA.i >= 0 && LUNA.llego && !abierto) prende(); if (!abierto) return;
  k = damp(k, 1, 2.6, dt); const p = pantalla(LUNA.i, w, h), P = $('portal'), t = grande ? 0 : p.r * 3.8 * k, C = $('pCon');
  if (grande) { const m = max(10, (w - 1080) / 2), y = max(10, h * .03); P.style.cssText = `display:block;--f:${WEB[LUNA.i].fondo};left:${m}px;top:${y}px;width:${w - 2 * m}px;height:${h - y - 86}px`; }
  else P.style.cssText = `display:block;--f:${WEB[LUNA.i].fondo};left:${p.x - t / 2}px;top:${p.y - t / 2}px;width:${t}px;height:${t}px`;
  const f = C.firstElementChild; if (f && f.tagName === 'IFRAME') { const cw = C.clientWidth, ch = C.clientHeight, a = max(WEB[LUNA.i].an, cw), e = cw / a; f.style.width = a + (grande ? 0 : 18) + 'px';   // en la luna redonda la barra de desplazamiento queda fuera
     f.style.height = ch / e + 'px'; f.style.transform = `scale(${e})`; }
}
