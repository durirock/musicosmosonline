/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// aspectos.js: los aspectos de Killer Pendiente y sus pendientes, como en Musicosmos. Solo lee lo que KP ya entrega:
//   en este computador   GET :5000/api/cinturon · POST :5000/api/micelator-task · pulsos por el WS 8765 que ya abre zen.js
//   desde la nube        kp-nube.js, si este navegador entró a kpweb (KP del PC apagado, o el celular)
// Nada se consulta hasta que la persona lo conecta una vez. Ningún nombre de pendiente sale de aquí ni queda guardado.
import { KZ, buscarKP } from './zen.js';
const HTTP = 'http://127.0.0.1:5000';
export const AS = { on: false, fuente: '', L: [], actual: '', cargando: false, alCambiar: () => { }, alEmpezar: () => { }, alTerminar: () => { }, alCancelar: () => { } };
let pide = null, tm = 0, nube = null, falla = 0, quiere = false;
async function pc(ruta, o = {}) { const c = new AbortController(), t = setTimeout(() => c.abort(), 5000); try { const r = await fetch(HTTP + ruta, { cache: 'no-store', signal: c.signal, ...o }); return await r.json(); } finally { clearTimeout(t); } }
async function traeNube() { let hay = false; try { hay = !!localStorage.getItem('kp-nube-sesion'); } catch (e) { } if (!hay) return null; if (!window.KPNube) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../kp-nube.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); if (!nube) { nube = window.KPNube; if (await nube.sesion()) { nube.escucharPulsos((m) => { if (!KZ.on) oye(m); }); nube.escucharCambios(() => lee()); } else return null; } return nube.cinturon(); }
const PRI = ['A', 'B', 'C', 'R'], txt = (s, n) => String(s ?? '').slice(0, n), color = (c) => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '');
export async function lee() {
  if (AS.cargando) return AS.on; AS.cargando = true; clearTimeout(tm); let j = null, f = ''; try { j = await pc('/api/cinturon'); if (j && j.ok) f = 'pc'; } catch (e) { } if (!f) try { j = await traeNube(); if (j && j.ok) f = 'nube'; } catch (e) { } AS.cargando = false;
  AS.on = !!f; AS.fuente = f; falla = f ? 0 : falla + 1; if (f) { AS.actual = txt(j.actual, 60); AS.L = (Array.isArray(j.aspectos) ? j.aspectos : []).map((a) => ({ n: txt(a.nombre, 60), c: color(a.color), p: (a.pendientes || []).map((t) => ({ id: txt(t.id, 80), n: txt(t.name, 160), pr: PRI.includes(t.priority) ? t.priority : 'C', min: Math.max(1, Math.min(600, parseInt(t.time, 10) || 25)), pv: Math.max(1, parseInt(t.xp, 10) || 25) })), h: (a.completadas_hoy || []).map((t) => ({ n: txt(t.name, 160), pr: PRI.includes(t.priority) ? t.priority : 'C' })) })).filter((a) => a.n); }
  AS.alCambiar(); if (quiere) tm = setTimeout(() => (document.hidden ? (tm = setTimeout(lee, 30000)) : lee()), f === 'nube' ? 60000 : f ? 25000 : Math.min(180000, 25000 * falla)); return AS.on;
}
/* lo que KP cuenta por su canal */
function oye(m) { if (!m || !m.type) return; if (m.type === 'TIMER_STARTED' && pide && (txt(m.task_id, 80) === pide.t.id || m.task_name === pide.t.n)) { const p = pide; pide = null; AS.alEmpezar(p.a, p.t); } else if (m.type === 'TIMER_CANCELADO' && pide && m.user === pide.a.n) { pide = null; AS.alCancelar(); } else if (m.type === 'TASK_COMPLETE') { AS.alTerminar(m.user, txt(m.task_name, 160), txt(m.task_id, 80)); setTimeout(lee, 2500); } else if (m.type === 'TASK_CREATED') setTimeout(lee, 600); }
export function conectarAspectos() { quiere = true; try { localStorage.setItem('dk_kpzen', '1'); } catch (e) { } KZ.alMensaje = oye; buscarKP(); return lee(); }
export function reanudar() { let si = false; try { si = localStorage.getItem('dk_kpzen') === '1' || /[?&]kp=1/.test(location.search); } catch (e) { } if (si) conectarAspectos(); }
/* encender el timer de un pendiente. KP pide la clave en su propia ventana y avisa cuando parte */
export async function empezar(a, t) {
  if (AS.fuente === 'nube') { const r = await window.KPNube.lanzar(t.id, 'durakinesis', a.n); if (r && r.ok) { AS.alEmpezar(a, t); return { ok: true, ya: true }; } return { ok: false, e: r && r.error }; }
  pide = { a, t }; /* origen «Musicosmos»: es el único al que KP 8.48 le avisa que el timer partió. Cuando KP conozca a Durakinesis, se cambia aquí */
  try { const r = await pc('/api/micelator-task', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: a.n, task_name: t.n, task_id: t.id, pv_points: t.pv, timer_minutes: t.min, priority: t.pr, abrir_timer: true, existente: true, origen: 'Musicosmos' }) }); if (r && r.ok) return { ok: true }; pide = null; return { ok: false, e: r && r.error }; } catch (e) { pide = null; return { ok: false }; }
}
