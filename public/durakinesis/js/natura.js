/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// natura.js: lo que se oye cuando la música calla. Viento con ráfagas, hojas, pájaros de día, grillos y chuncho de noche, ranas, agua y lluvia.
// Nace del ambiente de Lobos y, como en ese bosque, todo está sintetizado: ningún archivo. Con música queda debajo; sin música, sube.
// La misma ráfaga que se oye mueve el pasto (U.VIE), así que el viento también se ve venir.
import { cl, mix, ss, damp, random, sin, cos, hypot, max, min, U, V, QUIETO } from './base.js';
import * as M from './mundo.js'; import * as S from './sonido.js'; import { suenaAhora, MZ } from './mezcla.js'; import { chispa } from './efectos.js';
export const RACHA = { v: .3 };
let N = null, solo = 0, t = 0, tR = 4, meta = .3, tA = 0, tP = 2, tG = 1, tC = 6; const agua = { k: 0, x: 0, z: 0 }, o = V(), v = V(), HOJA = V(.30, .34, .12);
const pan_ = (A, k, sal) => { if (!A.createStereoPanner) return sal; const p = A.createStereoPanner(); p.pan.value = cl(k, -1, 1); p.connect(sal); return p; };
function crear() {
  const q = S.nodos(); if (!q) return null; const { A } = q, sal = A.createGain(); sal.gain.value = 0; sal.connect(q.sec);
  const n = A.sampleRate * 6 | 0, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let g = 0; for (let i = 0; i < n; i++) { const w = random() * 2 - 1; g = .985 * g + .015 * w; d[i] = w * .5 + g * 4; } const c = A.sampleRate * .05 | 0; for (let i = 0; i < c; i++) d[i] = mix(d[n - c + i], d[i], i / c); // el lazo no hace clic
  const lazo = (tipo, f, Q_, r) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), G = A.createGain(), P = A.createStereoPanner ? A.createStereoPanner() : null; s.buffer = b; s.loop = true; s.loopEnd = (n - c) / A.sampleRate; s.playbackRate.value = r; F.type = tipo; F.frequency.value = f; F.Q.value = Q_; G.gain.value = 0; s.connect(F); F.connect(G); if (P) { G.connect(P); P.connect(sal); } else G.connect(sal); s.start(0, random() * 4); return { g: G.gain, f: F.frequency, p: P && P.pan }; };
  return { A, sal, b, hondo: lazo('lowpass', 210, .4, .6), aire: lazo('bandpass', 520, .7, .8), silba: lazo('bandpass', 1150, 7, .9), hojas: lazo('highpass', 2900, .3, 1), orilla: lazo('lowpass', 900, .5, .75), rio: lazo('bandpass', 1900, .5, 1.1), lluvia: lazo('highpass', 1700, .2, .95) };
}
/* un tono breve que se dobla: con él están hechos todos los cantos */
function tono(f0, f1, cu, d, g, tipo = 'sine', pan = 0) { const { A, sal } = N, a = A.createOscillator(), G = A.createGain(), p = pan_(A, pan, sal); a.type = tipo; a.frequency.setValueAtTime(f0, cu); a.frequency.exponentialRampToValueAtTime(max(20, f1), cu + d); G.gain.setValueAtTime(0, cu); G.gain.linearRampToValueAtTime(g, cu + min(.02, d * .3)); G.gain.exponentialRampToValueAtTime(.0004, cu + d); a.connect(G); G.connect(p); a.start(cu); a.stop(cu + d + .05); if (p !== sal) a.onended = () => p.disconnect(); }
const en = (a, b) => a + random() * (b - a);
const AVES = [
  (T, g, p) => { const n = 3 + (random() * 4 | 0); for (let i = 0; i < n; i++) tono(en(3800, 5200), en(2600, 3400), T + i * .09, .07, g, 'sine', p); },                  // rayadito
  (T, g, p) => { for (let i = 0; i < 5; i++) tono(760 - i * 55, 640 - i * 55, T + i * .16, .13, g * 1.5, 'triangle', p); },                                                // chucao
  (T, g, p) => { tono(2400, 3600, T, .22, g, 'sine', p); tono(3600, 2200, T + .25, .3, g, 'sine', p); },                                                                 // un silbido
  (T, g, p) => { let c = T; const n = 4 + (random() * 4 | 0); for (let i = 0; i < n; i++) { const f = en(1900, 3300), d = en(.09, .2); tono(f, f * en(.8, 1.3), c, d, g * .9, 'sine', p); c += d + en(.03, .14); } }, // un zorzal que improvisa
  (T, g, p) => { for (let i = 0; i < 9; i++) tono(4300 + i * 60, 3900 + i * 60, T + i * .055, .04, g * .8, 'sine', p); },                                                  // un trino corrido
];
const lejos = () => { const d = random(); return [mix(1, .22, d), en(-.9, .9)]; };
const ave = (g, i = random() * AVES.length | 0) => { const [k, p] = lejos(), T = N.A.currentTime + en(.02, .4); AVES[i](T, g * k, p); if (random() < .4) AVES[i](T + en(1, 1.9), g * k * .4, -p * .8); }; // a veces otro le responde desde lejos
const grillo = (g) => { const [k, p] = lejos(), T = N.A.currentTime + .03, f = en(4100, 4700), n = 2 + (random() * 3 | 0); for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) tono(f, f * .985, T + j * .34 + i * .045, .035, g * k, 'sine', p); };
const chuncho = (g) => { const p = en(-.7, .7), T = N.A.currentTime; tono(520, 500, T, .4, g, 'sine', p); tono(520, 490, T + .55, .5, g, 'sine', p); };
const rana = (g, p) => { const T = N.A.currentTime + .02, f = en(620, 980), n = 2 + (random() * 3 | 0); for (let i = 0; i < n; i++) tono(f * .8, f * 1.25, T + i * .19, .1, g, 'triangle', p); };
/* el aire: calmas, brisas y ráfagas que llegan, pasan y se van */
function racha(dt) { tR -= dt; if (tR < 0) { const a = random(); meta = a < .3 ? en(.04, .2) : a < .68 ? en(.25, .5) : en(.75, 1); tR = meta > .7 ? en(2.5, 5) : en(4, 10); } RACHA.v = damp(RACHA.v, meta, meta > RACHA.v ? .9 : .45, dt); return cl(RACHA.v + .07 * sin(t * 1.7) * RACHA.v + .05 * sin(t * 4.1) * RACHA.v, 0, 1.1); }
/* llama una ráfaga: al desconectar, lo primero que se siente es el viento */
export const soplar = () => { meta = .95; tR = 4.5; };
/* dónde está el agua más cercana, para oírla de ese lado */
function buscar(p) { let k = 0, x = 0, z = 0; if (M.hG(p.x, p.z) < -.1) k = 1; for (const [r, w] of [[7, 1], [16, .62], [30, .28]]) for (let i = 0; i < 8; i++) { const a = i * .785, c = cos(a) * r, s = sin(a) * r; if (M.hG(p.x + c, p.z + s) < -.15) { x += c / r * w; z += s / r * w; if (w > k) k = w; } } const l = hypot(x, z) || 1; agua.k = k; agua.x = x / l; agua.z = z / l; }
/* x: { G, J } en la tierra, o null en el espacio. alto: metros sobre el suelo */
export function oir(dt, x, alto = 0) {
  t += dt; const r = racha(dt), f0 = x ? U.VIE.value : 0; if (x) U.VIE.value *= mix(.45, 2.3, r);
  if (!N) N = crear(); if (!N) return; const { A } = N, T = A.currentTime, va = (q, k, s = .5) => q.setTargetAtTime(k, T, s);
  solo = damp(solo, !suenaAhora() || MZ.mus < .05 ? 1 : 1 - S.CED.mus, 1.2, dt); const hondo = x ? U.AG.value : 0; va(N.sal.gain, x && !S.callado() ? mix(.5, 1.5, solo) * (1 - .93 * hondo) : 0, .4); if (!x) return;
  const { J, G } = x, p = J.p, cx = cos(G.yaw), cz = -sin(G.yaw), lado = (a, b) => cl(a * cx + b * cz, -1, 1), f = r * min(1.8, f0), arriba = cl(alto / 70), sen = J.sen ? .6 : 1;
  va(N.hondo.g, (.05 + .42 * f * f) * (1 + arriba)); va(N.aire.g, .03 + .30 * f + .10 * arriba); va(N.aire.f, 330 + 620 * r + 260 * arriba, .7); va(N.silba.g, (.02 + .10 * arriba) * max(0, f - .5) * 2); va(N.silba.f, 800 + 700 * r, .9); va(N.hojas.g, .085 * f * f * (1 - arriba) * (p.y > 140 ? .3 : 1), .35);
  const w = lado(.87, .49) * .7 * cos(t * .13); for (const q of [N.aire, N.hojas]) if (q.p) va(q.p, w + (q === N.hojas ? .35 * sin(t * .4) : 0), 1);
  tA -= dt; if (tA < 0) { tA = .45; buscar(p); } const cas = ss(170, 18, hypot(p.x + 52, p.z + 430)), ola = .62 + .38 * sin(t * .72) * sin(t * .31 + 1), cerca = agua.k * ss(26, 3, alto);
  va(N.orilla.g, cerca * .34 * ola + cas * cas * .55, .6); va(N.rio.g, cerca * .05 * (1.3 - ola) + cas * cas * .30, .6); const pa = cas > .15 ? lado((-52 - p.x) / 60, (-430 - p.z) / 60) * .8 : lado(agua.x, agua.z) * .75; if (N.orilla.p) { va(N.orilla.p, pa, .6); va(N.rio.p, pa, .6); } va(N.lluvia.g, U.LLU.value * .16, 1);
  if (hondo > .5 || S.callado()) return; const no = U.NO.value, alba = ss(.21, .25, G.hora) * ss(.36, .29, G.hora), baja = 1 - arriba * .85, seco = 1 - .75 * U.LLU.value;
  tP -= dt * (1 + 1.6 * alba) * sen * seco; if (tP < 0) { tP = en(.5, 2.6) + (random() < .15 ? 4 : 0); if (no < .4 && baja > .2) ave(.055 * baja); }
  tG -= dt; if (tG < 0) { tG = en(.5, 1.6); if (no > .35 && baja > .2) { grillo(.012 * baja * seco); if (cerca > .3 && random() < .5) rana(.022 * cerca, pa + en(-.3, .3)); } }
  tC -= dt * sen; if (tC < 0) { tC = en(14, 34); if (no > .5) chuncho(.035 * baja); } if (cerca > .55 && random() < dt * .35) tono(en(380, 620), en(900, 1500), T, .07, .02, 'sine', pa);
  if (r > .68 && !QUIETO && arriba < .3 && random() < dt * 14 * (r - .5)) { const a = random() * 6.28, d = 3 + random() * 13; o.set(p.x - 6 + cos(a) * d, p.y + .3 + random() * 2.6, p.z - 3 + sin(a) * d); chispa(o, v.set(7.5 + random() * 3, .3 + random(), 4.2 + random() * 2), HOJA, 1.9, .045, -.35); }
}
