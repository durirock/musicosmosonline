/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// usuarios.js: quién habita. Cada usuario guarda su nombre, su cuerpo, su nivel y sus poderes en este navegador.
// El nombre se pide una vez, al crearlo. Un aspecto de Killer Pendiente es un usuario más, con «asp».
// Lo que crece en la tierra (flores, ki común, cielo) es de todos: no se separa por usuario.
const K = 'dk_', PROPIO = new Set(['yo2', 'pr2', 'ep']);
const leeC = (c, d) => { try { return JSON.parse(localStorage.getItem(c)) ?? d; } catch (e) { return d; } }, guardaC = (c, v) => { try { localStorage.setItem(c, JSON.stringify(v)); } catch (e) { } };
const REG = Object.assign({ act: '', l: [] }, leeC(K + 'usuarios', {})); if (!Array.isArray(REG.l)) REG.l = [];
const clave = (k) => (PROPIO.has(k) ? (REG.act ? `${K}u.${REG.act}.${k}` : '') : K + k);
export const lee = (k, d) => { const c = clave(k); return c ? leeC(c, d) : d; };
export const guarda = (k, v) => { const c = clave(k); if (c) guardaC(c, v); };
const anota = () => guardaC(K + 'usuarios', REG);
export const usuarios = () => REG.l, actual = () => REG.l.find((u) => u.id === REG.act) || null, deAspecto = (n) => REG.l.find((u) => u.asp === n) || null;
/* con entra=false solo lo anota: quien está jugando debe guardarse antes de cambiar */
export function nuevo(o = {}, entra = true) { const id = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); REG.l.push({ id, n: '', nv: 1, ...o }); if (entra) REG.act = id; anota(); return id; }
export function elegir(id) { if (REG.l.some((u) => u.id === id)) { REG.act = id; anota(); } }
/* lo guardado por otro usuario, sin habitarlo. «suma» marca al que reúne lo ganado por todos los aspectos */
export const leeDe = (id, k) => leeC(`${K}u.${id}.${k}`, null), guardaDe = (id, k, v) => guardaC(`${K}u.${id}.${k}`, v), aspectos = () => REG.l.filter((u) => u.asp), elQueSuma = () => REG.l.find((u) => u.suma) || null;
export function ficha(o, de) { const u = de || actual(); if (!u) return; let c = false; for (const k in o) if (u[k] !== o[k]) { u[k] = o[k]; c = true; } if (c) anota(); }
/* quien ya jugaba antes de que hubiera usuarios pasa a ser el primero, con todo lo suyo. Lo antiguo no se borra */
if (!REG.l.length) { const y = leeC(K + 'yo2', null), p = leeC(K + 'pr2', null), e = leeC(K + 'ep', null); if (y || p) { nuevo({ n: (y && y.n) || '', listo: 1 }); if (y) guarda('yo2', y); if (p) guarda('pr2', p); if (e) guarda('ep', e); } }
if (!actual() && REG.l.length) { REG.act = REG.l[0].id; anota(); }
