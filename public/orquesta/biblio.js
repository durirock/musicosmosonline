/* ORQUESTA DEL SURGENTE · la biblioteca que recuerda
   by Andrés Prado Ceroni · © 2026 Chamalnquimyst Labs
   Lo que subes o creas queda en este navegador, en su base de datos (IndexedDB), sin límite práctico de tamaño:
   · midis   cada MIDI que subes, tal cual llegó, para volver a abrirlo sin buscar el archivo
   · obras   cada obra que guardas, también las tomas del Fénix
   · sesion  lo último que tenías abierto
   Cada cosa lleva un id y la fecha en que cambió, así una cuenta en la nube (Firebase, con tu correo) podrá
   sincronizarla más adelante sin cambiar nada de aquí: Biblio.nube = { pon, quita, todos } y la biblioteca la usa. */
(function (G) {
'use strict';
const X = { nube: null }; G.Biblio = X; const NOM = 'surgente-biblioteca', ALM = ['midis', 'obras', 'sesion'];
let db = null; const abre = () => db || (db = new Promise((ok, no) => { if (!G.indexedDB) return no(new Error('sin IndexedDB')); const r = indexedDB.open(NOM, 1); r.onupgradeneeded = () => ALM.forEach(a => { if (!r.result.objectStoreNames.contains(a)) r.result.createObjectStore(a, { keyPath: 'id' }); }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('bloqueada')); }).catch(e => { db = null; throw e; }));
const tx = async (a, modo, f) => { const d = await abre(); return new Promise((ok, no) => { const t = d.transaction(a, modo), s = t.objectStore(a), r = f(s); t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); };
X.pon = async (a, o) => { o = { ...o, f: o.f || Date.now() }; await tx(a, 'readwrite', s => s.put(o)); if (X.nube) X.nube.pon(a, o).catch(e => console.warn('nube', e)); return o; };
X.quita = async (a, id) => { await tx(a, 'readwrite', s => s.delete(id)); if (X.nube) X.nube.quita(a, id).catch(e => console.warn('nube', e)); };
X.uno = (a, id) => tx(a, 'readonly', s => s.get(id));
X.todos = async a => ((await tx(a, 'readonly', s => s.getAll())) || []).sort((p, q) => (q.f || 0) - (p.f || 0));
X.hay = async () => { try { await abre(); return true; } catch (e) { return false; } };
/* el mismo MIDI no se guarda dos veces: su huella es su contenido */
X.huella = async b => { try { const h = await crypto.subtle.digest('SHA-1', b); return 'm' + [...new Uint8Array(h)].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { let h = 2166136261; const u = new Uint8Array(b); for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619); } return 'm' + (h >>> 0).toString(16) + u.length.toString(36); } };
X.guardaMidi = async (nombre, b) => { const id = await X.huella(b), v = await X.uno('midis', id).catch(() => null); return X.pon('midis', { id, nombre: v ? v.nombre : nombre, tam: b.byteLength, datos: b, f: Date.now() }); };
X.archivoMidi = o => new File([o.datos], /\.(midi?|smf|kar)$/i.test(o.nombre) ? o.nombre : o.nombre + '.mid', { type: 'audio/midi' });
})(typeof window !== 'undefined' ? window : globalThis);
