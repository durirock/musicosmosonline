/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// zen.js: el reloj zen de Killer Pendiente y el cojín de aquí laten juntos.
// Sentarse aquí enciende el reloj de KP; comenzar allá sienta al cuerpo aquí, y sus bloques marcan zazen y kinhin.
// Solo busca a KP en este mismo computador (127.0.0.1) y solo si se llegó desde KP una vez (?kp=1): a nadie más se le pide permiso.
export const KZ = { on: false, sigue: false, pausa: false, fase: 'fuera', tipo: '', dur: 0, sig: '', origen: '', alCambiar: () => { }, alMensaje: () => { },
  u() { return Math.min(KZ.dur, KZ.pausa ? va : va + (performance.now() - t0) / 1000); } };
let va = 0, t0 = 0, ws = null, espera = 4000;
const TIPOS = ['zazen', 'kinhin', 'samu', 'comida', 'te', 'canto', 'teisho', 'descanso', 'otro', 'preparar'], seg = (v) => (Number.isFinite(+v) ? Math.min(864e2, Math.max(0, +v)) : 0);
function recibe(m, corte) {
  const antes = { fase: KZ.fase, tipo: KZ.tipo, sigue: KZ.sigue }; if (!['espera', 'marcha', 'pausa'].includes(m.fase) || !TIPOS.includes(m.tipo)) { KZ.fase = 'fuera'; KZ.sigue = KZ.pausa = false; KZ.tipo = ''; } else { KZ.fase = m.fase; KZ.tipo = m.tipo; KZ.dur = seg(m.dur); KZ.sig = TIPOS.includes(m.sig) ? m.sig : ''; KZ.origen = m.origen === 'dk' ? 'dk' : 'kp'; va = seg(m.va); t0 = performance.now(); KZ.pausa = m.fase === 'pausa'; KZ.sigue = m.fase !== 'espera' && (KZ.tipo === 'zazen' || KZ.tipo === 'kinhin'); }
  KZ.alCambiar(antes, corte);
}
const manda = (type) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type })); };
export const sentarKP = () => manda('ZEN_SENTAR'), levantarKP = () => manda('ZEN_LEVANTAR');
function abre() {
  try { ws = new WebSocket('ws://127.0.0.1:8765'); } catch (e) { return; }
  ws.onopen = () => { KZ.on = true; espera = 4000; manda('ZEN_HOLA'); };
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && m.type === 'ZEN') recibe(m); else KZ.alMensaje(m); /* los demás pulsos de KP: aspectos.js */ };
  ws.onclose = () => { KZ.on = false; if (KZ.fase !== 'fuera') recibe({}, 1); setTimeout(abre, espera); espera = Math.min(60000, espera * 1.6); };
}
export function buscarKP() {
  if (ws) return;
  let si = /[?&]kp=1/.test((window.Salto && window.Salto.llegada && window.Salto.llegada.q || '') + location.search); try { if (si) localStorage.setItem('dk_kpzen', '1'); else si = localStorage.getItem('dk_kpzen') === '1'; } catch (e) { } if (si) abre();
}
