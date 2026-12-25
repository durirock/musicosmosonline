/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// red.js: estar con otros. Dos caminos con la misma cara: la sala del artefacto de Claude (room)
// y la Manada de Chamalnquimyst (WebSocket, la misma de Lobos). Sin ninguna, el mundo sigue entero.
export const RED = { on: false, otros: new Map(), alLlegar: () => { }, alIrse: () => { }, alEstado: () => { }, alDecir: () => { }, alKi: () => { }, libre: false };
let sala = null, ws = null, ult = '', tE = 0, yoInfo = {};
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d), txt = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
export const limpio = (e) => (e && typeof e === 'object' ? { n: txt(e.n, 24), x: num(e.x), y: num(e.y), z: num(e.z), r: num(e.r), v: Math.min(80, Math.abs(num(e.v))), m: txt(e.m, 12), f: ['lobo', 'ave', 'mar'].includes(e.f) ? e.f : '', k: Math.min(1, Math.max(0, num(e.k))), a: Array.isArray(e.a) ? e.a.slice(0, 8).map((v) => Math.min(9, Math.max(0, num(v) | 0))) : [0, 0, 0, 0, 0, 0, 0, 0], e: num(e.e, 1) ? 1 : 0, g: Math.min(1e6, Math.max(0, num(e.g))), l: Math.min(999, Math.max(0, num(e.l) | 0)), b: e.b ? 1 : 0 } : null);
function llega(id, e) { const p = limpio(e); if (!p || !p.n) return; let o = RED.otros.get(id); if (!o) { o = { id, e: p }; RED.otros.set(id, o); RED.alLlegar(o); } o.e = p; o.t = performance.now(); RED.alEstado(o); }
function sale(id) { const o = RED.otros.get(id); if (o) { RED.otros.delete(id); RED.alIrse(o); } }
export async function conectar() {
  try { if (window.claude && window.claude.use) { sala = await window.claude.use('room'); if (sala) { RED.on = RED.libre = true; sala.onPeers((ch) => { const hay = new Set(); for (const p of ch.peers) { if (p.sameTab || p.kind === 'agent') continue; const e = p.presence && p.presence.dk; if (!e) continue; hay.add(p.peer); const antes = (RED.otros.get(p.peer) || {}).dt; llega(p.peer, e); const o = RED.otros.get(p.peer); if (o && e.di && e.dt !== antes) { o.dt = e.dt; RED.alDecir(o, txt(e.di, 140)); } } for (const id of [...RED.otros.keys()]) if (!hay.has(id)) sale(id); }); return; } } } catch (e) { console.warn('[sala]', e && e.message); }
  if (!window.DK_MANADA) return; abrirM = () => { nomE = yoInfo.n; try { ws = new WebSocket(window.DK_MANADA); } catch (e) { return; } ws.onopen = () => ws.send(JSON.stringify({ type: 'MANADA_HOLA', univ: 'durakinesis', nombre: yoInfo.n || 'Alguien', pel: 'ki', sala: '', clave: '' })); ws.onclose = () => { RED.on = false; for (const id of [...RED.otros.keys()]) sale(id); setTimeout(abrirM, 8000); };
    ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (m.type === 'MANADA_SI') { RED.on = true; ult = ''; (m.presentes || []).forEach((p) => p.e && llega(p.id, { ...p.e, n: p.nombre })); } else if (m.type === 'MANADA') { if (m.g === 'adios') sale(m.id); else { if (m.g === 'llega') ult = ''; if (m.e) llega(m.id, { n: m.nombre || (RED.otros.get(m.id) || { e: {} }).e.n || 'Alguien', ...m.e }); if (m.g === 'dice') { const o = RED.otros.get(m.id); if (o) RED.alDecir(o, txt(m.k, 140)); } } } }; };
}
let dicho = '', dichoT = 0, abrirM = null, nomE = '';
export function estado(e, dt) { yoInfo = e; if (abrirM && !ws) abrirM(); if (RED.on && ws && ws.readyState === 1 && e.n !== nomE) { nomE = e.n; ws.send(JSON.stringify({ type: 'MANADA', g: 'nombre', nombre: e.n })); } tE -= dt; if (tE > 0 || !RED.on) return; tE = .16; const p = { ...e, di: dicho, dt: dichoT }, s = JSON.stringify(p); if (s === ult) return; ult = s; try { if (sala) sala.presence({ dk: p }).catch(() => { }); else if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'MANADA', g: 'e', e })); } catch (x) { } }
export function decir(t) { dicho = txt(t, 140); dichoT = Date.now() % 1e9; ult = ''; if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'MANADA', g: 'dice', k: dicho })); }

/* ═══ KILLER PENDIENTE ═══ el filtro: cada persona se mide con su propia vara.
   vara = mediana de Pv por minuto que esa persona se da en ese aspecto. minutos justos = Pv / vara (con tope de 3× el tiempo declarado).
   Quien se da 10 y quien se da 1000 por la misma media hora llegan al mismo lugar. */
export function minutosJustos(tareas) {
  const T = (tareas || []).filter((t) => t && t.completed && +t.xp > 0 && +t.time > 0); if (!T.length) return 0;
  const r = T.map((t) => t.xp / t.time).sort((a, b) => a - b), v = r[r.length >> 1] || 1; return T.reduce((s, t) => s + Math.min(t.xp / v, t.time * 3), 0);
}
export async function leerKP() {
  const N = window.KPNube; if (!N) return null; try { const h = await N.huevo(); if (!h) return null; let min = 0, asp = 0; for (const k in h.perfiles_usuarios) { const m = minutosJustos(((h.perfiles_usuarios[k] || {}).datos_cualitativos || {}).tareas_detalladas); if (m) { min += m; asp++; } }
    let zen = 0; const c = await N.contexto(); if (c) { const s = await c.db.collection('dhana').where('aspecto', '==', c.aspecto).get(); s.docs.forEach((d) => { zen += (d.data().real_seg || 0) / 60; }); } return { min, asp, zen, quien: h.aspecto_en_sesion }; } catch (e) { console.warn('[KP]', e && e.message); return null; }
}
export const anillos = (zen, aik, kp = 0) => { const s = zen + aik, ar = s > 0 ? 2 * Math.min(zen, aik) / s : 0, t = s * (.7 + .3 * ar) + kp * .25; return { total: t, n: 1 + Math.floor(Math.sqrt(t / 1.5)), f: Math.sqrt(t / 1.5) % 1, ar }; };
