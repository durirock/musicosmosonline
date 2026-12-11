// pip-organismo.js — la ventana flotante del organismo dentro de un universo.
// La carga pulso-vivo.js solo cuando llegaste a este universo desde Alsinea o el felino.
//   · muestra al organismo en pequeño, con el órgano de este universo encendido y latiendo
//   · lo que pasa aquí (actividad, acciones) se ve en el cuerpo: los otros órganos se encienden
//   · un toque la agranda y se puede entrar a otro órgano; el glifo vuelve al organismo; la × la cierra
(function () {
  'use strict';
  const pv = window.PulsoVivo;
  if (!pv || !pv.MUNDO || !pv.pip || document.getElementById('pip-organismo')) return;
  const cfg = pv.pip, mundo = pv.MUNDO;
  const U = pv.UNIVERSOS.find(u => u.id === mundo);
  const hex = '#' + ((U ? U.color : 0x4fb8c8) >>> 0).toString(16).padStart(6, '0');
  const POS = 'pv-pip-pos';

  const css = document.createElement('style');
  css.textContent =
    '#pip-organismo{--t:clamp(112px,25vmin,210px);--c:' + hex + '88;position:fixed;z-index:2147483000;right:14px;bottom:14px;width:var(--t);height:var(--t);' +
    'border-radius:50%;background:#02040a;overflow:hidden;opacity:0;transform:scale(.25);touch-action:none;' +
    'box-shadow:0 0 0 1px #bfe6ff33,0 0 22px var(--c),0 0 58px var(--c);' +
    'transition:opacity 1s,transform 1s cubic-bezier(.2,.8,.2,1),width .6s cubic-bezier(.6,0,.2,1),height .6s cubic-bezier(.6,0,.2,1);animation:pip-resp 5.5s ease-in-out infinite}' +
    '#pip-organismo.lista{opacity:1;transform:none}' +
    '#pip-organismo.grande{--t:min(80vmin,540px);animation-duration:3.6s}' +
    '#pip-organismo iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#02040a}' +
    '#pip-organismo .capa{position:absolute;inset:0;cursor:grab}' +
    '#pip-organismo.grande .capa{display:none}' +
    '#pip-organismo button{position:absolute;width:20px;height:20px;padding:0;border-radius:50%;border:1px solid #ffffff2a;background:#0a0e18cc;color:#8ff7e8;cursor:pointer;opacity:.6;transition:opacity .3s}' +
    '#pip-organismo button:hover{opacity:1}' +
    '#pip-organismo .vuelve{left:15%;top:15%}#pip-organismo .cierra{right:15%;top:15%}#pip-organismo .achica{left:50%;bottom:6%;margin-left:-13px;display:none}' +
    '#pip-organismo.grande .achica{display:block}#pip-organismo.grande button{width:26px;height:26px}' +
    '@keyframes pip-resp{0%,100%{scale:.975}50%{scale:1.025}}';
  document.head.appendChild(css);

  const caja = document.createElement('div');
  caja.id = 'pip-organismo';
  caja.setAttribute('role', 'complementary');
  caja.setAttribute('aria-label', 'el organismo');
  const cuerpo = pv.BASE + cfg.o + '.html?pip=1&organo=' + encodeURIComponent(mundo);

  const marco = document.createElement('iframe');
  marco.setAttribute('allow', 'midi; autoplay');
  marco.setAttribute('title', 'organismo');
  marco.src = cuerpo;
  const capa = document.createElement('div'); capa.className = 'capa';
  const glifo = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="8.5" cy="10" r="3"/><circle cx="15.8" cy="9.5" r="2.4"/><circle cx="12.5" cy="16.3" r="2.6"/></svg>';
  const mk = (cl, tit, html) => { const b = document.createElement('button'); b.className = cl; b.title = tit; b.setAttribute('aria-label', tit); b.innerHTML = html; return b; };
  const vuelve = mk('vuelve', 'volver al organismo', glifo);
  const cierra = mk('cierra', 'cerrar', '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>');
  const achica = mk('achica', 'achicar', '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>');
  caja.append(marco, capa, vuelve, cierra, achica);

  // el universo no debe tomar como suyos los gestos hechos sobre la ventana
  ['pointerdown', 'pointerup', 'pointermove', 'click', 'dblclick', 'wheel', 'touchstart', 'touchmove', 'keydown'].forEach(t => caja.addEventListener(t, e => e.stopPropagation()));

  // arrastrar mueve la ventana; un toque la agranda
  let ox = null, oy = 0, r0 = 0, b0 = 0, mov = false;
  const limita = (v, a, b) => Math.max(a, Math.min(b, v));
  try { const g = JSON.parse(sessionStorage.getItem(POS) || 'null'); if (g) { caja.style.right = g.r + 'px'; caja.style.bottom = g.b + 'px'; } } catch (e) { }
  capa.addEventListener('pointerdown', e => { capa.setPointerCapture(e.pointerId); ox = e.clientX; oy = e.clientY; r0 = parseFloat(caja.style.right) || 14; b0 = parseFloat(caja.style.bottom) || 14; mov = false; });
  capa.addEventListener('pointermove', e => {
    if (ox === null) return; const dx = e.clientX - ox, dy = e.clientY - oy;
    if (!mov && Math.hypot(dx, dy) > 6) { mov = true; capa.style.cursor = 'grabbing'; }
    if (mov) { caja.style.right = limita(r0 - dx, 6, innerWidth - caja.offsetWidth - 6) + 'px'; caja.style.bottom = limita(b0 - dy, 6, innerHeight - caja.offsetHeight - 6) + 'px'; }
  });
  capa.addEventListener('pointerup', () => {
    capa.style.cursor = '';
    if (ox === null) return; ox = null;
    if (mov) { try { sessionStorage.setItem(POS, JSON.stringify({ r: parseFloat(caja.style.right), b: parseFloat(caja.style.bottom) })); } catch (e) { } }
    else grande(true);
  });
  function grande(si) {
    caja.classList.toggle('grande', si);
    if (si) { caja.style.right = limita(parseFloat(caja.style.right) || 14, 6, Math.max(6, innerWidth - Math.min(innerHeight, innerWidth) * .8 - 6)) + 'px'; }
  }
  achica.onclick = () => grande(false);
  vuelve.onclick = () => { location.href = cfg.volver; };
  cierra.onclick = () => { try { sessionStorage.removeItem(pv.CLAVE_PIP); } catch (e) { } clearInterval(vivo); removeEventListener('message', recibe); caja.remove(); css.remove(); };

  // desde dentro del organismo, entrar a otro órgano cambia de universo y la ventana sigue
  function recibe(e) {
    if (e.origin !== location.origin || e.source !== marco.contentWindow || !e.data) return;
    if (e.data.pv === 'listo') caja.classList.add('lista');
    else if (e.data.pv === 'ir' && typeof e.data.url === 'string') {
      try { const c = JSON.parse(sessionStorage.getItem(pv.CLAVE_PIP)); c.t = Date.now(); sessionStorage.setItem(pv.CLAVE_PIP, JSON.stringify(c)); } catch (x) { }
      location.href = e.data.url;
    }
  }
  addEventListener('message', recibe);
  // mientras esta ventana viva, el recuerdo del viaje no caduca
  const vivo = setInterval(() => { try { const c = JSON.parse(sessionStorage.getItem(pv.CLAVE_PIP)); if (c) { c.t = Date.now(); sessionStorage.setItem(pv.CLAVE_PIP, JSON.stringify(c)); } } catch (e) { } }, 60000);

  // sin ahorro de datos, y después de que el universo termine de cargar, para no quitarle el aliento
  const montar = () => { document.body.appendChild(caja); setTimeout(() => caja.classList.add('lista'), 6000); };
  if (navigator.connection && navigator.connection.saveData) return;
  if (document.readyState === 'complete') setTimeout(montar, 500);
  else addEventListener('load', () => setTimeout(montar, 1200), { once: true });
})();
