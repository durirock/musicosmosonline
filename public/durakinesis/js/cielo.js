/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// cielo.js: la hora y el clima reales del lugar de quien juega. Apagado de fábrica; se enciende en el panel del cielo.
// Al encenderlo, el navegador consulta ipwho.is (lugar aproximado) y Open-Meteo (clima). No se guarda el lugar ni se comparte con nadie.
import { THREE, U, V, cl, mix, damp, mat, esc, CAL, random } from './base.js';
export const CIE = { on: false, ok: 0, hora: null, nub: 0, llu: 0, nie: 0, nb: 0, vie: 1, temp: null, lugar: '', cod: 0, sr: 6.6, st: 19.8, off: null };
const m = { nub: 0, llu: 0, nie: 0, nb: 0, vie: 1 }; let L, reloj = null;
const json = async (u) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const r = await fetch(u, { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw 0; return await r.json(); } finally { clearTimeout(t); } };
const h_ = (s) => { const [a, b] = String(s).split('T')[1].split(':'); return +a + b / 60; };
async function mirar() {
  let g = null; try { const r = await json('https://ipwho.is/'); if (r.success !== false && r.latitude != null) g = { la: r.latitude, lo: r.longitude, c: r.city }; } catch (e) { }
  if (!g) try { const r = await json('https://ipapi.co/json/'); if (r.latitude != null) g = { la: r.latitude, lo: r.longitude, c: r.city }; } catch (e) { }
  if (!CIE.on) return; if (!g) { CIE.ok = -1; return; }
  try { const w = await json(`https://api.open-meteo.com/v1/forecast?latitude=${g.la.toFixed(1)}&longitude=${g.lo.toFixed(1)}&current=temperature_2m,cloud_cover,rain,showers,snowfall,wind_speed_10m,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=1`), c = w.current; if (!CIE.on) return;
    Object.assign(CIE, { ok: 1, lugar: String(g.c || '').slice(0, 40), temp: Math.round(c.temperature_2m), cod: c.weather_code, off: w.utc_offset_seconds, sr: h_(w.daily.sunrise[0]), st: h_(w.daily.sunset[0]) }); poner(c.weather_code, c.cloud_cover / 100, c.wind_speed_10m, (c.rain || 0) + (c.showers || 0)); } catch (e) { CIE.ok = -1; CIE.lugar = String(g.c || '').slice(0, 40); }
}
/* los códigos de Open-Meteo, llevados a cuatro cantidades */
export function poner(k, nubes, viento = 10, mm = 0) { m.nub = cl(nubes); m.vie = mix(.7, 2.6, cl(viento / 50)); const l = k >= 51 && k <= 67 || k >= 80 && k <= 82 || k >= 95; m.llu = l ? cl(({ 51: .15, 53: .25, 55: .35, 56: .2, 57: .35, 61: .35, 63: .6, 65: 1, 66: .4, 67: .8, 80: .4, 81: .65, 82: 1, 95: .9, 96: 1, 99: 1 })[k] ?? .4 + mm * .1) : 0; m.nie = k >= 71 && k <= 77 || k === 85 || k === 86 ? (k === 71 || k === 85 ? .45 : 1) : 0; m.nb = k === 45 || k === 48 ? 1 : 0; if (m.llu || m.nie) m.nub = Math.max(m.nub, .75); }
export function encender(v) { CIE.on = v; clearInterval(reloj); if (v) { CIE.ok = 0; mirar(); reloj = setInterval(mirar, 15 * 60e3); } else { Object.assign(m, { nub: 0, llu: 0, nie: 0, nb: 0, vie: 1 }); CIE.ok = 0; CIE.lugar = ''; CIE.temp = null; } }
/* la hora del lugar, estirada para que su amanecer y su ocaso caigan en los de este mundo */
export function horaReal() { const d = new Date(), t = CIE.off == null ? d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 : ((d.getTime() / 3600e3 + CIE.off / 3600) % 24 + 24) % 24, a = CIE.sr, b = CIE.st; return t < a ? mix(-.235, .245, (t + 24 - b) / (24 - b + a)) : t < b ? mix(.245, .765, (t - a) / (b - a)) : mix(.765, 1.245, (t - b) / (24 - b + a)); }
export const NOMC = (k) => k <= 1 ? ['despejado', 'clear'] : k === 2 ? ['algo nublado', 'partly cloudy'] : k === 3 ? ['nublado', 'cloudy'] : k <= 48 ? ['neblina', 'fog'] : k <= 57 ? ['llovizna', 'drizzle'] : k <= 67 ? ['lluvia', 'rain'] : k <= 77 ? ['nieve', 'snow'] : k <= 82 ? ['chubascos', 'showers'] : k <= 86 ? ['nieve', 'snow'] : ['tormenta', 'storm'];
export function crearLluvia() {
  const n = [700, 1500, 2600][CAL.q], p = new Float32Array(n * 6), e = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = [random(), random(), random()], q = random(); p.set(a, i * 6); p.set(a, i * 6 + 3); e.set([0, q, 1, q], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 2));
  L = new THREE.LineSegments(g, mat({ op: { transparent: true, depthWrite: false }, v: 'in vec2 e;out float a;void main(){float nv=step(.01,NIE);vec3 B=vec3(34.,22.,34.),o=position*B,c=cameraPosition;float ve=mix(17.+5.*e.y,1.6+e.y,nv);o.y-=T*ve;o.xz+=T*vec2(1.6,.9)*VIE*mix(1.,.5,nv)+nv*.5*vec2(sin(T*.9+e.y*40.),cos(T*.7+e.y*31.));vec3 w=c+mod(o-c,B)-B*.5;w.y+=e.x*mix(.55,.05,nv);w.xz-=e.x*mix(vec2(.05,.03)*VIE,vec2(.05,0.),nv);float d=length(w.xz-c.xz);a=smoothstep(17.,8.,d)*smoothstep(.5,2.,d)*step(e.y,max(LLU,NIE))*(1.-AG)*step(max(hT(w.xz).x,0.),w.y);fin(w);}', f: 'in float a;void main(){sal=vec4((A1*1.5+SC*.25+.05)*mix(.75,1.3,step(.01,NIE)),a*mix(.34,.9,step(.01,NIE)));}' })); L.frustumCulled = false; L.renderOrder = 9; L.visible = false; esc.add(L); return L;
}
const gris = V();
/* se aplica después de luzDia: nubla la luz del día que ya estaba */
export function aplicar(dt) {
  for (const k in m) CIE[k] = damp(CIE[k], m[k], .8, dt); const n = CIE.nub, o = CIE.llu * .5 + n * .5; U.NUB.value = n; U.LLU.value = CIE.llu < .01 ? 0 : CIE.llu; U.NIE.value = CIE.nie < .01 ? 0 : CIE.nie; U.VIE.value = CIE.vie; L.visible = CIE.llu > .01 || CIE.nie > .01; if (n < .005 && CIE.nb < .005) return;
  U.SC.value.multiplyScalar(1 - .8 * o); for (const [q, f] of [[U.Z0, .75], [U.Z1, .55]]) { const c = q.value, l = c.x * .3 + c.y * .5 + c.z * .2; gris.set(l * .92, l * .98, l * 1.06).multiplyScalar(1 - .42 * CIE.llu - .12 * n); c.lerp(gris, n * f); } U.A1.value.multiplyScalar(1 + .18 * n); U.FG.value.x += .0011 * CIE.llu + .0016 * CIE.nie + .004 * CIE.nb; U.FG.value.z += .02 * CIE.nb;
}
