/* ══════════════════════════════════════════════════════════════════════════
   salto.js · La Clara — el túnel entre yemas (universos)   v3
   ──────────────────────────────────────────────────────────────────────────
   Un solo túnel, el mismo en la salida y en la llegada: un fluido espectral
   como el de Kalpa, oscuro, con estrellas que se estiran con la velocidad.
   El estado del túnel (profundidad Z, tiempo T, velocidad) viaja de una
   página a la otra, así que el mundo de llegada continúa el mismo cuadro.

   En el <head>, antes que todo (se dibuja en el primer cuadro):
       script src = /clara/salto.js

   Salto.precargar(url, {desde})        prepara el destino en segundo plano
   Salto.partir(url, {color, color2, desde, preparar(p), dur})
   Salto.local(op, alCentro)            salto dentro del mismo universo
   Llegada (?salto=1): el túnel sigue en crucero hasta que el mundo esté
   listo; Salto.retener() lo sostiene y Salto.listo() lo abre.
   Salto.alFrenar(fn(p))                se llama mientras el túnel se abre
   Salto.GLSL                           la función tunel() para otros shaders
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.Salto && window.Salto.version >= 3) return;
  const Z_INDEX = 2147483600, CLAVE = 'clara_salto';

  // ── el túnel, compartido con cualquier shader que lo quiera (el agujero de gusano lo usa) ──
  const GLSL = `
float sh3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float sn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(sh3(i),sh3(i+vec3(1,0,0)),f.x),mix(sh3(i+vec3(0,1,0)),sh3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(sh3(i+vec3(0,0,1)),sh3(i+vec3(1,0,1)),f.x),mix(sh3(i+vec3(0,1,1)),sh3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sfb(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*sn3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float sh2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 kalpa(float t){return .5+.5*cos(6.28318*(t+vec3(0.,.33,.67)));}
// p: coordenadas centradas (radio 1 ≈ media altura de pantalla). Devuelve color (rgb) y cuánto tapa (a).
vec4 tunel(vec2 p,float Z,float T,float V,vec3 C1,vec3 C2){
  float r=length(p)+1e-4,a=atan(p.y,p.x),d=.32/r,u=a/6.28318;
  vec3 q=vec3(cos(a)*1.4,sin(a)*1.4,d*.9+Z);                    // la pared del tubo, que corre hacia el viajero
  float tw=d*.35+T*.05;                                          // el tubo gira despacio, como el de Kalpa
  vec3 qt=vec3(cos(a+tw)*1.4,sin(a+tw)*1.4,q.z);
  float n=sfb(qt+vec3(0.,0.,T*.05)),m=sfb(qt*vec3(1.6,1.6,.8)+vec3(5.,2.,Z*.25));
  float fil=pow(1.-abs(n*2.-1.),9.),fil2=pow(1.-abs(m*2.-1.),14.); // membranas: filamentos de luz entre el oscuro
  vec3 esp=kalpa(n*.9+d*.06+Z*.02+.5);                             // paleta espectral de Kalpa, teñida del mundo
  vec3 col=mix(esp,mix(C1,C2,smoothstep(.35,.7,m)),.74)*1.15;
  float cerca=smoothstep(.04,.6,r)*(1.-smoothstep(1.,2.4,r)*.35);
  vec3 c=col*(fil*.6+fil2*.5)*cerca*(.5+.5*V);
  c+=col*smoothstep(.5,.95,n)*.04*cerca;                          // velo translúcido
  float lu=sh2(vec2(floor(u*44.),floor((d+Z*1.3)*1.6)));            // pocas estrellas, que se estiran con la velocidad
  float du=fract(u*44.)-.5,dz=fract((d+Z*1.3)*1.6)-.5,lg=.03+V*V*.35;
  c+=vec3(.8,.93,1.)*exp(-du*du*500.)*exp(-dz*dz/(lg*lg))*step(.9,lu)*smoothstep(.08,.5,r)*.8;
  c*=smoothstep(.0,.22,r);                                         // al fondo: el negro del espacio
  c+=mix(C2,vec3(1.),.25)*exp(-r*r*70.)*.16*(1.-V*.5);             // una luz lejana: el destino
  return vec4(max(c,vec3(0.)),1.);
}`;

  // ── capa de pantalla completa ──
  function capa() {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:' + Z_INDEX + ';pointer-events:none;display:block;background:transparent';
    (document.body || document.documentElement).appendChild(c);
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const gl = c.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false });
    const ajustar = () => { c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr); if (gl) gl.viewport(0, 0, c.width, c.height); };
    ajustar(); addEventListener('resize', ajustar);
    const L = { c, gl, quitar: () => { removeEventListener('resize', ajustar); c.remove(); } };
    if (!gl) return L;
    const vs = 'attribute vec2 P;void main(){gl_Position=vec4(P,0.,1.);}';
    const fs = 'precision highp float;uniform vec2 R;uniform float Z,T,V,AP,AL;uniform vec3 C1,C2;' + GLSL +
      'void main(){vec2 p=(gl_FragCoord.xy-.5*R)/(.5*R.y);vec4 t=tunel(p,Z,T,V,C1,C2);float r=length(p);' +
      'float hueco=AP>0.?smoothstep(AP,AP+.22,r):1.;float a=AL*hueco;' +
      'vec3 c=t.rgb+vec3(.004,.006,.014)*(1.-smoothstep(0.,1.6,r));' +       // casi negro, con un respiro índigo
      'gl_FragColor=vec4(c*a,a);}';
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('salto: sin túnel GL'); L.gl = null; return L; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const ap = gl.getAttribLocation(pr, 'P'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const U = {}; ['R', 'Z', 'T', 'V', 'AP', 'AL', 'C1', 'C2'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
    L.dibujar = (s) => {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.R, c.width, c.height); gl.uniform1f(U.Z, s.Z); gl.uniform1f(U.T, s.T); gl.uniform1f(U.V, s.V);
      gl.uniform1f(U.AP, s.AP); gl.uniform1f(U.AL, s.AL); gl.uniform3fv(U.C1, s.c1); gl.uniform3fv(U.C2, s.c2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return L;
  }
  const rgb = (h) => { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const hex = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  // ── sonido: un viento de luz que sube (salida) o se posa (llegada) ──
  let ctx = null;
  function sonido(subir, dur) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      if (ctx.state !== 'running' && !subir) return;
      const t = ctx.currentTime, out = ctx.createGain(); out.gain.value = .0001; out.connect(ctx.destination);
      if (subir) { out.gain.exponentialRampToValueAtTime(.28, t + dur * .9); out.gain.setTargetAtTime(.18, t + dur, .4); out.gain.setTargetAtTime(.0001, t + dur + 1.2, .4); }
      else { out.gain.setValueAtTime(.2, t); out.gain.exponentialRampToValueAtTime(.0001, t + dur + 1.2); }
      const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const n = ctx.createBufferSource(); n.buffer = b; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(subir ? 140 : 1800, t); bp.frequency.exponentialRampToValueAtTime(subir ? 1900 : 120, t + dur);
      const ng = ctx.createGain(); ng.gain.value = .45; n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t); n.stop(t + dur + 3);
      [1, 1.5, 2, 3].forEach((r, i) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = i % 2 ? 'triangle' : 'sine';
        const f0 = 87.3 * r * (subir ? 1 : 2), f1 = 87.3 * r * (subir ? 2 : 1); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        og.gain.value = .1 / (i + 1); o.connect(og); og.connect(out); o.start(t); o.stop(t + dur + 3); });
    } catch (_) {}
  }

  // ── precargar: el destino se prepara mientras la cámara se dispone ──
  const precargados = new Set();
  function urlDestino(url, op) {
    try { const u = new URL(url, location.href); u.searchParams.set('salto', '1'); if (op && op.desde) u.searchParams.set('desde', op.desde); return u.href; } catch (_) { return url; }
  }
  function precargar(url, op) {
    const dest = urlDestino(url, op); if (precargados.has(dest)) return dest; precargados.add(dest);
    try {
      const mismo = new URL(dest).origin === location.origin;
      if (mismo && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
        const s = document.createElement('script'); s.type = 'speculationrules';
        s.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: [dest] }] }); document.head.appendChild(s);
      } else {
        const l = document.createElement('link'); l.rel = 'prefetch'; l.href = dest; document.head.appendChild(l);
      }
    } catch (_) {}
    return dest;
  }

  // ── partir: la cámara se dispone, el túnel se cierra desde el borde y se acelera hasta la luz ──
  let yendo = false;
  function partir(url, op) {
    if (yendo) return; yendo = true; op = op || {};
    const dest = precargar(url, op), mismo = (() => { try { return new URL(dest).origin === location.origin; } catch (_) { return false; } })();
    const s = { Z: op.Z || 0, T: op.T || 0, V: .05, AP: 2.4, AL: 0, c1: rgb(op.color || '#3FE0D0'), c2: rgb(op.color2 || '#B48CFF') };
    const dur = op.dur || 2100, L = capa(); if (L.gl) L.c.style.pointerEvents = 'auto';
    sonido(true, dur / 1000);
    const t0 = performance.now(); let ultimo = t0, fuera = false;
    function guardar() {
      const st = { Z: s.Z, T: s.T, V: 1, c1: hex(s.c1), c2: hex(s.c2), ts: Date.now() };
      try { localStorage.setItem(CLAVE, JSON.stringify(st)); } catch (_) {}
      return st;
    }
    (function paso(ahora) {
      const dt = Math.min(.05, (ahora - ultimo) / 1000); ultimo = ahora;
      const p = Math.max(0, Math.min(1, (ahora - t0) / dur)), e = ease(p);
      s.V = .05 + .95 * Math.pow(p, 1.7); s.Z += s.V * dt * 1.1; s.T += dt;
      s.AL = Math.min(1, p * 2.2); s.AP = 2.4 * Math.pow(1 - e, 1.6);   // la escena se encoge al fondo del túnel
      if (op.preparar) try { op.preparar(e); } catch (_) {}
      if (L.dibujar) L.dibujar(s);
      if (p < 1 || !fuera) {
        if (p >= 1 && !fuera) {
          fuera = true; const st = guardar();
          let destino = dest;
          if (!mismo) { try { const u = new URL(dest); u.searchParams.set('ss', [st.Z.toFixed(3), st.T.toFixed(2), st.ts, st.c1.slice(1), st.c2.slice(1)].join('_')); destino = u.href; } catch (_) {} }
          let enMarco = false; try { enMarco = window.top !== window.self; } catch (_) { enMarco = true; }
          if (enMarco && !op.mismoMarco) { const w = window.open(destino, '_blank', 'noopener'); if (w) { setTimeout(() => { L.quitar(); yendo = false; }, 600); return; } }
          location.href = destino;
        }
        requestAnimationFrame(paso);                                  // el túnel sigue corriendo hasta que la página se va
      }
    })(t0);
  }

  // ── salto dentro del mismo universo ──
  function local(op, alCentro) {
    if (yendo) return; yendo = true; op = op || {};
    const s = { Z: 0, T: 0, V: .05, AP: 2.4, AL: 0, c1: rgb(op.color || '#3FE0D0'), c2: rgb(op.color2 || '#B48CFF') };
    const L = capa(), dur = op.dur || 1300; sonido(true, dur / 1000);
    let t0 = performance.now(), ultimo = t0, fase = 0;
    (function paso(ahora) {
      const dt = Math.min(.05, (ahora - ultimo) / 1000); ultimo = ahora; s.T += dt;
      if (fase === 0) { const p = Math.min(1, (ahora - t0) / dur), e = ease(p); s.V = .05 + .95 * Math.pow(p, 1.7); s.AL = Math.min(1, p * 2.2); s.AP = 2.4 * Math.pow(1 - e, 1.6);
        if (p >= 1) { fase = 1; t0 = ahora; try { alCentro && alCentro(); } catch (e) { console.warn(e); } } }
      else { const p = Math.min(1, (ahora - t0) / 2200), e = ease(p); s.V = Math.max(.08, 1 - e); s.AP = 2.4 * Math.pow(e, 1.3); s.AL = 1 - Math.max(0, (p - .7) / .3);
        if (p >= 1) { L.quitar(); yendo = false; return; } }
      s.Z += s.V * dt * 1.1; if (L.dibujar) L.dibujar(s); requestAnimationFrame(paso);
    })(t0);
  }

  // ── llegada: el túnel continúa el mismo cuadro, cruza hasta que el mundo está listo y se abre ──
  const llegada = { activa: false, retenida: false, lista: false, frenar: [], estado: null };
  function leerEstado() {
    const q = new URLSearchParams(location.search); let st = null;
    const ss = q.get('ss');
    if (ss) { const a = ss.split('_'); if (a.length >= 5) st = { Z: +a[0], T: +a[1], ts: +a[2], c1: '#' + a[3], c2: '#' + a[4], V: 1 }; }
    if (!st) { try { st = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (_) {} }
    if (!st || !(Date.now() - st.ts < 20000)) st = { Z: 3, T: 0, ts: Date.now(), c1: document.documentElement.dataset.saltoColor || '#3FE0D0', c2: document.documentElement.dataset.saltoColor2 || '#B48CFF', V: 1 };
    try { localStorage.removeItem(CLAVE); } catch (_) {}
    return st;
  }
  function llegar() {
    const q = new URLSearchParams(location.search); if (!q.has('salto')) return;
    llegada.activa = true; llegada.q = location.search;               // la dirección original, para quien la necesite después
    const L = capa(); if (L.gl) L.c.style.pointerEvents = 'auto';
    let s = { Z: 0, T: 0, V: 1, AP: 0, AL: 1, c1: rgb('#3FE0D0'), c2: rgb('#B48CFF') };
    let corriendo = false, t0 = 0, ultimo = 0, abriendo = false, tAbre = 0;
    if (L.dibujar) L.dibujar(s);
    function empezar() {
      if (corriendo) return; corriendo = true;
      const st = leerEstado(); llegada.estado = st;
      const lejos = Math.min(4, Math.max(0, (Date.now() - st.ts) / 1000));   // el viaje siguió mientras cargaba
      s = { Z: st.Z + lejos * 1.1, T: st.T + lejos, V: 1, AP: 0, AL: 1, c1: rgb(st.c1), c2: rgb(st.c2) };
      try { const u = new URL(location.href); ['salto', 'ss', 'desde'].forEach((k) => u.searchParams.delete(k)); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (_) {}
      t0 = ultimo = performance.now();
      const auto = () => setTimeout(() => { if (!llegada.retenida) listo(); }, 500);
      if (document.readyState === 'complete') auto(); else addEventListener('load', auto, { once: true });
      setTimeout(listo, 7000);                                        // respaldo: nunca quedar en el túnel
      requestAnimationFrame(paso);
    }
    function paso(ahora) {
      const dt = Math.min(.05, (ahora - ultimo) / 1000); ultimo = ahora; s.T += dt;
      if (llegada.lista && !abriendo && ahora - t0 > 420) { abriendo = true; tAbre = ahora; sonido(false, 2.2); }
      if (abriendo) {
        const p = Math.min(1, (ahora - tAbre) / 2600), e = ease(p);
        s.V = Math.max(.06, 1 - Math.pow(e, .8)); s.AP = 2.6 * Math.pow(e, 1.25); s.AL = 1 - Math.max(0, (p - .72) / .28);
        llegada.frenar.forEach((f) => { try { f(e, s); } catch (_) {} });
        if (p >= 1) { L.quitar(); llegada.activa = false; return; }
        if (p > .35) L.c.style.pointerEvents = 'none';
      }
      s.Z += s.V * dt * 1.1; if (L.dibujar) L.dibujar(s);
      requestAnimationFrame(paso);
    }
    if (document.prerendering) document.addEventListener('prerenderingchange', empezar, { once: true });
    else empezar();
  }
  function listo() { llegada.lista = true; }
  function retener() { llegada.retenida = true; }
  function alFrenar(fn) { llegada.frenar.push(fn); }

  window.Salto = { partir, local, precargar, llegar, listo, retener, alFrenar, llegada, GLSL, version: 3 };
  llegar();                                                          // ya en el <head>: el túnel está en el primer cuadro
})();
