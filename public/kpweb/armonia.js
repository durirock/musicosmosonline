/* Killer Pendiente · web — ARMONÍA
   El color del aspecto deja de ser una calcomanía sobre un fondo verde:
   pasa a ser la luz de la sala. Todo se calcula en OKLCH (luz percibida),
   así un azul, un rojo o un amarillo quedan igual de legibles e igual de vivos.

   Reglas (las de un tipógrafo con un solo color):
   1. Los neutros llevan una gota del matiz del aspecto (croma 0.01–0.03).
      El gris deja de ser "verde KP" y se vuelve "tu gris".
   2. El acento es tu color, llevado a la franja de luz donde se lee sobre
      oscuro (L 0.72–0.86) sin quemarse (croma ≤ 0.19). El matiz no se toca.
   3. El logro (lo cumplido) sigue siendo la familia KP: verde → turquesa.
      Se elige el punto de esa familia que mejor conversa con tu matiz:
      análogo si estás cerca (azul → turquesa, amarillo → verde),
      complemento suave si estás lejos (rojo/naranjo → menta-turquesa apagada).
   4. Texto sobre tu color: oscuro teñido o claro, según el contraste real.
   Temas con identidad propia (amanecer, washi, morado, beskar, ámbar) conservan
   sus neutros; solo afinan tu acento para su fondo. "Sol · fósforo" se vuelve
   un monitor de fósforo de TU color, como los había verdes, ámbar y azules. */
(function () {
  'use strict';
  const cbrt = Math.cbrt, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  function hexArgb(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    const n = parseInt(h.slice(0, 6), 16); return isNaN(n) ? [125, 255, 176] : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  const aLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const aSrgb = (c) => { const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return v; };

  function oklch(hex) {
    const [r, g, b] = hexArgb(hex).map(aLin);
    const l = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    let H = Math.atan2(B, A) * 180 / Math.PI; if (H < 0) H += 360;
    return { L, C: Math.hypot(A, B), H };
  }
  function lineal(L, C, H) {
    const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  const dentro = (v) => v.every((x) => x >= -1e-4 && x <= 1 + 1e-4);
  // Color OKLCH → #hex, bajando el croma lo justo si se sale del gamut sRGB (nunca cambia luz ni matiz)
  function hex(L, C, H) {
    L = clamp(L, 0, 1); let v = lineal(L, C, H);
    if (!dentro(v)) { let lo = 0, hi = C; for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (dentro(lineal(L, mid, H))) lo = mid; else hi = mid; } v = lineal(L, lo, H); }
    return '#' + v.map((x) => Math.round(clamp(aSrgb(clamp(x, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  }
  // el croma más alto que cabe en sRGB para una luz y un matiz
  function maxC(L, H) { let lo = 0, hi = 0.4; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (dentro(lineal(L, m, H))) lo = m; else hi = m; } return lo; }
  // el punto más vivo de un matiz dentro de una franja de luz (los azules brillan oscuros, los amarillos claros)
  function vivo(H, Lmin, Lmax, Cdeseado) {
    let mejor = { L: Lmax, C: maxC(Lmax, H) };
    for (let L = Lmax; L >= Lmin - 1e-9; L -= 0.01) {
      const c = maxC(L, H);
      if (c >= Cdeseado) return hex(L, Cdeseado, H);
      if (c > mejor.C + 0.004) mejor = { L, C: c };
    }
    return hex(mejor.L, mejor.C, H);
  }
  const rgbTxt = (h) => hexArgb(h).join(' ');
  function luminancia(h) { const [r, g, b] = hexArgb(h).map(aLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  function contraste(a, b) { const x = luminancia(a), y = luminancia(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  const distH = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

  // Matiz del logro dentro de la familia KP (verde 145° → turquesa 200°)
  function matizLogro(h, gris) {
    if (gris) return { H: 158, C: 0.16 };
    if (h >= 135 && h <= 210) return { H: clamp(h + (h < 170 ? 8 : -14), 140, 200), C: 0.15 };  // ya eres verde/turquesa: un vecino
    if (h > 210 && h < 300) return { H: clamp(h - 42, 188, 205), C: 0.13 };                     // azules y añiles → turquesa (análogo)
    if (h >= 300 || h < 20) return { H: 182, C: 0.12 };                                          // violetas, magentas, rojos → menta-turquesa
    if (h < 75) return { H: 178, C: 0.11 };                                                     // naranjos → turquesa apagado (el par clásico)
    return { H: 145, C: 0.15 };                                                                  // amarillos, limas → verde (análogo)
  }

  function paleta(color, tema) {
    const o = oklch(color), gris = o.C < 0.035;
    const H = gris ? 158 : o.H, Ca = gris ? 0.02 : o.C;
    const v = {};
    const oscuro = tema !== 'washi';
    // acento: tu matiz en la franja legible del tema
    const Lmin = oscuro ? 0.72 : 0.42, Lmax = oscuro ? 0.86 : 0.56;
    let asp = gris && o.L < 0.2 ? '#7dffb0' : hex(clamp(o.L, Lmin, Lmax), Math.min(Ca, oscuro ? 0.19 : 0.17), H);

    if (tema === 'noche') {
      const t = gris ? 0.008 : Math.min(0.02, 0.006 + Ca * 0.06);   // cuánto matiz llevan los neutros
      Object.assign(v, {
        '--fondo': hex(0.145, t * 0.8, H), '--fondo2': hex(0.178, t, H), '--capa': hex(0.212, t * 1.15, H),
        '--borde': hex(0.30, t * 1.4, H), '--texto': hex(0.945, t * 0.6, H), '--tenue': hex(0.74, t * 1.7, H),
        '--apagado': hex(0.55, t * 1.7, H), '--foco': hex(0.11, t * 0.8, H),
      });
      const lg = matizLogro(H, gris);
      v['--logro'] = hex(0.88, lg.C, lg.H);
      v['--hC'] = rgbTxt(v['--logro']);
      // segundo tono de los degradados: tu mismo color, girado un poco hacia el logro (nunca a medio camino:
      // entre rojo y turquesa queda un oliva). Misma luz, para que el degradado no "salte".
      const d = ((lg.H - H + 540) % 360) - 180, oa = oklch(asp);
      // Amarillos y naranjos giran al revés (hacia el ámbar): pasar por el amarillo oscuro ensucia el degradado.
      const giro = H >= 30 && H <= 125 ? -22 : Math.sign(d) * Math.min(Math.abs(d) * 0.35, 26);
      v['--asp2'] = hex(oa.L - (giro < 0 && H >= 30 && H <= 125 ? 0.04 : 0), oa.C * 0.95, (H + giro + 360) % 360);
    } else if (tema === 'sol') {
      // monitor de fósforo de tu color: negro puro, todo lo demás en tu matiz
      const Cf = gris ? 0.2 : clamp(Ca * 1.25, 0.12, 0.26);
      asp = vivo(H, 0.72, 0.9, Cf);
      Object.assign(v, {
        '--fondo': '#000000', '--fondo2': '#000000', '--capa': hex(0.17, Cf * 0.22, H), '--borde': hex(0.4, Cf * 0.5, H),
        '--texto': hex(0.95, Cf * 0.3, H), '--tenue': vivo(H, 0.74, 0.84, Cf * 0.62), '--apagado': vivo(H, 0.55, 0.64, Cf * 0.55),
        '--logro': vivo(H, 0.78, 0.94, Cf), '--foco': '#000000',
      });
      v['--hC'] = rgbTxt(v['--logro']);
      v['--asp2'] = v['--logro'];
    }
    // texto sobre el acento: oscuro teñido de tu matiz o casi blanco, el que contraste más
    const tintaOsc = hex(0.18, Math.min(0.05, Ca * 0.4), H), tintaClara = hex(0.985, 0.01, H);
    v['--asp'] = asp;
    v['--asp-tinta'] = contraste(asp, tintaOsc) >= contraste(asp, tintaClara) ? tintaOsc : tintaClara;
    if (!v['--asp2']) v['--asp2'] = asp;
    return v;
  }

  const PROPIAS = ['--fondo', '--fondo2', '--capa', '--borde', '--texto', '--tenue', '--apagado', '--foco', '--logro', '--hC'];
  let ultimo = null;
  function aplicar(color, tema, raiz) {
    raiz = raiz || document.documentElement;
    tema = tema || raiz.dataset.tema || 'noche';
    const v = paleta(color || '#7dffb0', tema);
    PROPIAS.forEach((k) => { if (!(k in v)) raiz.style.removeProperty(k); });   // los temas con identidad usan sus neutros
    Object.entries(v).forEach(([k, x]) => raiz.style.setProperty(k, x));
    const meta = raiz.ownerDocument && raiz.ownerDocument.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = v['--fondo'] || getComputedStyle(raiz).getPropertyValue('--fondo').trim() || '#070b09';
    ultimo = { color, tema, v };
    return v;
  }

  window.KPArmonia = { paleta, aplicar, oklch, hex, contraste, get actual() { return ultimo; } };
})();
