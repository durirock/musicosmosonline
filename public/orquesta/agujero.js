/* ORQUESTA DEL SURGENTE · el agujero negro
   El trazador de rayos de «Sinfonía Gravitacional», de Andrés Daniel Prado Ceroni · Chamalnquimyst Labs: cada rayo de luz
   se curva de verdad y el disco gira a velocidad de Kepler. Aquí el disco obedece a la orquesta. */
(function () {
'use strict';
const X = {}; window.Agujero = X; const MOV = /Android|iPhone|iPad/.test(navigator.userAgent), FS = `precision highp float;
uniform vec3 uCam; uniform mat3 uRot; uniform vec2 uFov; uniform float uTime; uniform float uOla;
uniform float uBass; uniform float uHigh; uniform float uDoppler; uniform float uSteps; uniform float uStepK;
uniform float uGira, uLuz; uniform float uRin; uniform float uRout; uniform float uSpinDir; uniform float uOctaves; uniform float uSpinMul;
varying vec2 vP;
float h3(vec3 p){ p = fract(p*0.3183099 + vec3(0.71,0.113,0.419)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
return mix(mix(mix(h3(i+vec3(0,0,0)),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ if (float(i) >= uOctaves) break; s += a*n3(p); p *= 2.03; a *= 0.5; } return s; }
// Turbulencia del disco: filamentos finos (alta frecuencia radial, baja tangencial) que giran
// a velocidad kepleriana. Ruido de flujo: dos capas desfasadas que se funden (no se "enrolla" ni repite)
float diskTurb(float r, float phi){
float om = 3.4 * uSpinMul * pow(r, -1.5) * uSpinDir;   // gira más rápido, y más aún con el remolino
float T = 9.0;
float t1 = fract(uTime / T), t2 = fract(uTime / T + 0.5);
float w = abs(2.0 * t1 - 1.0);
float a1 = phi - om * t1 * T, a2 = phi - om * t2 * T;
float n1 = fbm(vec3(cos(a1)*1.7, sin(a1)*1.7, r*2.6 + 3.1));
float n2 = fbm(vec3(cos(a2)*1.7, sin(a2)*1.7, r*2.6 + 7.7));
return mix(n1, n2, w);
}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
void main(){
vec3 ro = uCam;
vec3 rd = uRot * normalize(vec3(vP * uFov, -1.0));
float RM = 14.0;
vec3 p = ro;
float b = dot(ro, rd), c = dot(ro, ro) - RM*RM;
if (c > 0.0) { float disc = b*b - c; if (disc < 0.0 || b > 0.0) discard; p = ro + rd * (-b - sqrt(disc)); }
vec3 v = rd;
vec3 hv = cross(p, v); float h2 = dot(hv, hv);
vec3 col = vec3(0.0); float alpha = 0.0; float minR = 1e9; bool absorbed = false;
for (int i = 0; i < 200; i++) {
if (float(i) >= uSteps) break;
float r = length(p);
minR = min(minR, r);
if (r < 1.0) { absorbed = true; break; }
float dt = clamp(uStepK * r, 0.015, 0.9);
vec3 acc = -1.5 * h2 * p / pow(r, 5.0);
vec3 vn = v + acc * dt;
vec3 pn = p + vn * dt;
if (p.y * pn.y < 0.0) {
vec3 q = mix(p, pn, p.y / (p.y - pn.y));
float rq = length(q.xz);
if (rq > uRin && rq < uRout) {
float phi = atan(q.z, q.x);
float turb = diskTurb(rq, phi);
float x = rq / uRin;
// Perfil térmico: más caliente (blanco) adentro, naranja afuera; borde interno nítido
float edgeIn = smoothstep(uRin, uRin * 1.12, rq), edgeOut = 1.0 - smoothstep(uRout * 0.55, uRout, rq);
// Como el disco de chamalnquimyst: blanco crema y muy luminoso junto al agujero,
// naranja al medio y rojo tenue hacia afuera (la luz cae rápido con el radio)
float I = pow(x, -2.7) * (1.0 - 0.55 * sqrt(1.0 / x)) * edgeIn * edgeOut;
float tR = clamp((rq - uRin) / (uRout - uRin), 0.0, 1.0);
vec3 base = mix(vec3(1.0, 0.95, 0.86), vec3(1.0, 0.55, 0.2), smoothstep(0.05, 0.5, tR));
base = mix(base, vec3(0.55, 0.12, 0.06), smoothstep(0.5, 0.95, tR));
float fil = 0.3 + 1.5 * turb * turb; { float w = 3.4 * uSpinMul * pow(rq, -1.5) * uSpinDir * uTime; float br = pow(0.5 + 0.5 * cos(2.0 * (phi - uGira) + 5.0 * log(rq)), 5.0), gr = pow(0.5 + 0.5 * cos(phi - uGira * 1.7 + 2.0), 22.0) * exp(-pow((rq - 4.6) / 0.9, 2.0)); fil *= 0.38 + 1.5 * br; fil += gr * 2.2; } fil *= 1.0 + 1.3 * exp(-pow((rq - uOla) / 0.55, 2.0));   // el golpe de la orquesta corre hacia afuera como una onda
// Doppler: el lado que viene hacia ti brilla más y azulea (0 = cine, 1 = física)
vec3 tang = normalize(vec3(-q.z, 0.0, q.x)) * uSpinDir;
float beta = sqrt(0.5 / rq);
float cosT = dot(tang, -normalize(vn));
float delta = 1.0 / (inversesqrt(max(1e-4, 1.0 - beta*beta)) * (1.0 - beta * cosT));
float dI = mix(1.0, pow(delta, 3.0), uDoppler);
vec3 shift = delta > 1.0 ? vec3(0.85, 0.95, 1.25) : vec3(1.2, 0.85, 0.65);
base = mix(base, base * shift, clamp(uDoppler * abs(delta - 1.0) * 2.0, 0.0, 0.8));
float gz = mix(1.0, sqrt(max(0.0, 1.0 - 1.0 / rq)), 0.5);   // corrimiento gravitacional
vec3 emit = base * I * fil * dI * gz * uLuz * (5.2 + uBass * 3.2);
float a = clamp(0.98 * edgeIn * edgeOut * (0.78 + 0.35 * turb), 0.0, 0.985);
// El disco es gas que brilla, no una lámina: emite con toda su luz pero tapa poco,
// y menos aún entre filamentos → los haces 3D de detrás se siguen viendo a través
float aCov = a * (0.26 + 0.5 * turb * turb);
col += (1.0 - alpha) * emit * a;
alpha += (1.0 - alpha) * aCov;
if (alpha > 0.985) break;
}
}
p = pn; v = vn;
if (length(p) > RM && dot(p, v) > 0.0) break;
}
if (absorbed) { alpha = 1.0; }
else {
// Anillo de fotones: rayos que rozaron la órbita de la luz (1,5 Rs) brillan finamente
// + un halo de fotones amplio y suave alrededor (el resplandor crema de chamalnquimyst)
float ring = exp(-pow((minR - 1.52) / 0.05, 2.0));
float halo = exp(-pow((minR - 1.9) / 0.8, 2.0));
vec3 rc = vec3(1.0, 0.86, 0.72) * (ring * (1.25 + uHigh * 0.6) + halo * 0.42);
col += (1.0 - alpha) * rc * mix(0.25, 1.0, uLuz);
alpha += (1.0 - alpha) * clamp(ring * 0.8 + halo * 0.18, 0.0, 1.0);
}
col = aces(col * 1.55);
gl_FragColor = vec4(col, alpha);   // premultiplicado
}`;
let gl = null, pr = null, u = {}, roto = false, ancho = 0, lento = 0, giro = 0, ola = 99; const c = document.createElement('canvas'); X.c = c;
function arma() {
  try { gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) throw 0; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }; pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 vP; void main(){ vP = a; gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(pr, i).name; u[q] = gl.getUniformLocation(pr, q); } } catch (e) { console.warn('Agujero negro sin WebGL', e); gl = null; roto = true; }
}
c.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; roto = true; }); c.addEventListener('webglcontextrestored', () => { roto = false; });
/* e: { t segundos, bajo 0..1, agudo 0..1, golpe bool, w ancho en pantalla } → canvas o null */
X.pinta = (dt, e) => {
  if (roto) return null; if (!gl) { arma(); if (!gl) return null; ancho = MOV ? 300 : 460; }
  const w = Math.round(Math.min(ancho, e.w)), h = Math.round(w * .62); if (Math.abs(c.width - w) > 8) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
  giro += dt * (.55 + 1.5 * e.bajo); if (e.golpe) ola = 2.6; ola += dt * 7; const el = .24 + .03 * Math.sin(giro * .07), D = 34, ce = Math.cos(el), se = Math.sin(el), fx = 14.4 / D, f = (n, v) => gl.uniform1f(u[n], v); gl.uniform3f(u.uCam, 0, D * se, D * ce); gl.uniformMatrix3fv(u.uRot, false, [1, 0, 0, 0, ce, -se, 0, se, ce]); gl.uniform2f(u.uFov, fx, fx * .62);
  f('uTime', giro); f('uGira', giro * .62); f('uLuz', 1); f('uBass', e.bajo); f('uHigh', e.agudo); f('uDoppler', .3); f('uSteps', MOV ? 80 : 140); f('uStepK', MOV ? .085 : .055); f('uOctaves', MOV ? 3 : 4); f('uRin', 3); f('uRout', 9.6); f('uSpinDir', 1); f('uSpinMul', 1.15); f('uOla', ola);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  /* si el equipo sufre, se dibuja más pequeño: la música va primero */ lento = lento * .96 + (dt > .055 && e.son ? .04 : 0); if (lento > .6 && ancho > 170) { ancho = Math.round(ancho * .72); lento = 0; } return c;
};
X.giro = () => giro;
/* ── La lente ── Todo lo que hay detrás (el fénix, las estrellas, los instrumentos) pasa por el campo del agujero. La luz de un
   punto a distancia angular β llega por dos caminos, θ = (β ± √(β² + 4θE²)) / 2: por eso las formas se desdoblan y aparecen
   también del otro lado. Al borde, el anillo de Einstein. */
let L = null, mal = 0; const VQ = 'attribute vec2 a; varying vec2 vP; void main(){ vP = a; gl_Position = vec4(a, 0., 1.); }', FL = `precision highp float; varying vec2 vP; uniform sampler2D uF, uD; uniform vec2 uT, uC; uniform float uRs, uE, uRo, uCaja, uPt; vec4 dd(vec2 u) { vec2 k = vec2(uPt, uPt * 1.6) * .45; return (texture2D(uD, u) * 2. + texture2D(uD, u + k) + texture2D(uD, u - k) + texture2D(uD, u + vec2(k.x, -k.y)) + texture2D(uD, u + vec2(-k.x, k.y))) / 6.; }
void main(){ vec2 px = (vP * .5 + .5) * uT, d = px - uC; float r = length(d) / uRs, f = 1. - smoothstep(uE * 2.2, uE * 5.2, r); vec2 n = d / max(length(d), .001); float b = r - uE * uE / max(r, .35) * f; vec2 q = (uC + n * b * uRs) / uT; vec3 c = texture2D(uF, clamp(vec2(q.x, 1. - q.y), 0.002, .998)).rgb; float mu = abs(1. - pow(uE / max(r, .6), 4.)); c *= mix(1., clamp(1. / max(mu, .2), .55, 2.3), f * .75); c += vec3(1., .80, .55) * .16 * exp(-pow((r - uE) / .30, 2.)) * f; c *= smoothstep(2.45, 2.75, r);
vec2 g = mat2(cos(uRo), -sin(uRo), sin(uRo), cos(uRo)) * d / uCaja; g.y /= .62; vec4 a = abs(g.x) < 1. && abs(g.y) < 1. ? dd(g * .5 + .5) : vec4(0.); a *= smoothstep(1., .9, abs(g.x)) * smoothstep(1., .9, abs(g.y)); gl_FragColor = vec4(c * (1. - a.a) + a.rgb, 1.); }`;
function armaL(cv) {
  const g = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false }) ; if (!g) throw new Error('sin WebGL'); const prog = (v, f) => { const sh = (t, q) => { const x = g.createShader(t); g.shaderSource(x, q); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = g.getActiveUniform(p, i).name; u[q] = g.getUniformLocation(p, q); } return { p, u }; };
  const o = { g, cv, disco: prog(VQ, FS), lente: prog(VQ, FL) }; g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); const tx = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; }; o.tF = tx(); o.tD = tx(); o.fb = g.createFramebuffer(); o.w = 0; o.an = MOV ? 340 : 620; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); L = null; mal++; }); return o;
}
/* fuente: el lienzo ya dibujado. e: { x, y, w en puntos de pantalla, ro inclinación, bajo, agudo, golpe, son } → true si pudo */
X.compone = (cv, fuente, dt, e) => {
  if (mal > 2) return false; try { if (!L) L = armaL(cv); } catch (x) { console.warn('Lente', x); mal = 9; return false; } const { g, disco: D, lente: K } = L, W = fuente.width, H = fuente.height, esc = W / (fuente.clientWidth || W); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  giro += dt * (.9 + 2.2 * e.bajo); if (e.golpe) ola = 2.6; ola += dt * 7; const w = Math.round(Math.min(L.an, e.w * esc)), h = Math.round(w * .62); if (Math.abs(L.w - w) > 10) { L.w = w; L.h = h; g.bindTexture(g.TEXTURE_2D, L.tD); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, L.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, L.tD, 0); }
  /* el disco, trazado rayo a rayo; la mirada se inclina despacio, como en Sinfonía Gravitacional */ const el = .23 + .13 * Math.sin(giro * .11), Di = 34, ce = Math.cos(el), se = Math.sin(el), fx = 14.4 / Di, u = D.u, f = (n, v) => g.uniform1f(u[n], v); g.bindFramebuffer(g.FRAMEBUFFER, L.fb); g.viewport(0, 0, L.w, L.h); g.useProgram(D.p); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform3f(u.uCam, 0, Di * se, Di * ce); g.uniformMatrix3fv(u.uRot, false, [1, 0, 0, 0, ce, -se, 0, se, ce]); g.uniform2f(u.uFov, fx, fx * .62); f('uTime', giro); f('uGira', giro * .62); f('uLuz', .40); f('uBass', e.bajo); f('uHigh', e.agudo); f('uDoppler', .42); f('uSteps', MOV ? 80 : 140); f('uStepK', MOV ? .085 : .055); f('uOctaves', MOV ? 3 : 4); f('uRin', 3); f('uRout', 9.6); f('uSpinDir', 1); f('uSpinMul', 1.5); f('uOla', ola); g.drawArrays(g.TRIANGLES, 0, 3);
  g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.useProgram(K.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, L.tF); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, fuente); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, L.tD); g.uniform1i(K.u.uF, 0); g.uniform1i(K.u.uD, 1); g.uniform2f(K.u.uT, W, H); g.uniform2f(K.u.uC, e.x * esc, H - e.y * esc); const caja = e.w * esc / 2; g.uniform1f(K.u.uCaja, caja); g.uniform1f(K.u.uPt, 1 / L.w); g.uniform1f(K.u.uRs, caja / 14.4); g.uniform1f(K.u.uE, e.e || 6.4); g.uniform1f(K.u.uRo, e.ro + .10 * Math.sin(giro * .07)); g.drawArrays(g.TRIANGLES, 0, 3); g.activeTexture(g.TEXTURE0);
  lento = lento * .96 + (dt > .055 && e.son ? .04 : 0); if (lento > .6 && L.an > 300) { L.an = Math.round(L.an * .74); lento = 0; } return true;
};
})();
