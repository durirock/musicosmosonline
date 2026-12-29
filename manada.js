// ═══════════════════════════════════════════════════════════════
// LA MANADA — salas para los universos que se habitan juntos
// (el planeta de los Lobos y, después, Yemanya).
// Identidad anónima: el servidor da un id corto al azar; el nombre lo elige cada quien.
// Nada se guarda en disco, no se inyecta ubicación y no llega a Musicosmos.
// Canales: las fogatas públicas se llenan de a CUPO y se abre otra;
// una sala con nombre y clave la abre quien llega primero y solo entra quien sepa la clave.
// ═══════════════════════════════════════════════════════════════
const crypto = require('crypto');

const CUPO = 16;                       // lobos por fogata: suficiente para un blues, poco para saturar
const UNIVERSOS = new Set(['lobos', 'yemanya', 'durakinesis', 'planetafunk']);
const MAX_MSG = 900;                   // bytes por mensaje (las señales de voz, que llevan la descripción de la llamada, hasta MAX_RTC)
const MAX_RTC = 12000;
const RITMO = 24;                      // mensajes por segundo por persona, como máximo
const salas = new Map();               // clave interna → { nombre, publica, hash, gente: Map(id → ws) }

const limpio = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const hashDe = (clave, sal) => crypto.createHash('sha256').update(sal + '·' + clave).digest('hex');

function enviar(ws, o) { try { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
function aTodos(sala, o, menos) { const s = typeof o === 'string' ? o : JSON.stringify(o); sala.gente.forEach((w) => { if (w !== menos) enviar(w, s); }); }

function salaPublica(univ) {
    for (let n = 1; n < 500; n++) {
        const k = `${univ}:fogata-${n}`; let s = salas.get(k);
        if (!s) { s = { nombre: `fogata-${n}`, publica: true, univ, gente: new Map() }; salas.set(k, s); }
        if (s.gente.size < CUPO) return s;
    }
    return null;
}

function saludo(ws, d) {
    const univ = UNIVERSOS.has(d.univ) ? d.univ : 'lobos';
    const nombre = limpio(d.nombre, 24) || 'Lobo';
    const privada = limpio(d.sala, 32).toLowerCase();
    let sala;
    if (privada) {
        const k = `${univ}:p:${privada}`; sala = salas.get(k);
        const clave = String(d.clave || '').slice(0, 64);
        if (!sala) { const sal = crypto.randomBytes(8).toString('hex'); sala = { nombre: privada, publica: false, univ, sal, hash: hashDe(clave, sal), gente: new Map() }; salas.set(k, sala); }
        else if (hashDe(clave, sala.sal) !== sala.hash) return enviar(ws, { type: 'MANADA_NO', por: 'clave' });
        if (sala.gente.size >= CUPO * 2) return enviar(ws, { type: 'MANADA_NO', por: 'llena' });
    } else {
        sala = salaPublica(univ); if (!sala) return enviar(ws, { type: 'MANADA_NO', por: 'llena' });
    }
    if (ws.manada) salir(ws);
    const id = crypto.randomBytes(4).toString('hex');
    ws.manada = { id, nombre, pel: limpio(d.pel, 12), sala, t: 0, n: 0, ultimo: null };
    const presentes = [];
    sala.gente.forEach((w, oid) => { const m = w.manada; presentes.push({ id: oid, nombre: m.nombre, pel: m.pel, e: m.ultimo }); });
    sala.gente.set(id, ws);
    enviar(ws, { type: 'MANADA_SI', id, univ, sala: sala.nombre, publica: sala.publica, presentes, cupo: sala.publica ? CUPO : CUPO * 2 });
    aTodos(sala, { type: 'MANADA', id, g: 'llega', nombre, pel: ws.manada.pel }, ws);
}

function salir(ws) {
    const m = ws.manada; if (!m) return; ws.manada = null;
    const s = m.sala; s.gente.delete(m.id);
    aTodos(s, { type: 'MANADA', id: m.id, g: 'adios' });
    if (!s.gente.size) for (const [k, v] of salas) if (v === s) salas.delete(k);
}

// devuelve true si el mensaje era de la manada (y ya se atendió)
function mensaje(ws, data, crudo) {
    if (!data || typeof data.type !== 'string' || !data.type.startsWith('MANADA')) return false;
    ws.esManada = true;
    const rtc = data.type === 'MANADA_RTC' || data.g === 'loop';     // las señales de voz y los loops pesan más
    if (crudo.length > (rtc ? MAX_RTC : MAX_MSG)) return true;
    if (data.type === 'MANADA_HORA') { enviar(ws, { type: 'MANADA_HORA', c: +data.c || 0, t: Date.now() }); return true; }   // el reloj común para tocar a tiempo
    const ahora = Date.now(), m = ws.manada;
    if (m) { if (ahora - m.t > 1000) { m.t = ahora; m.n = 0; } if (++m.n > RITMO * (rtc ? 3 : 1)) return true; }
    if (data.type === 'MANADA_HOLA') { saludo(ws, data); return true; }
    if (!m) return true;
    if (data.type === 'MANADA_CHAO') { salir(ws); return true; }
    if (data.type === 'MANADA_RTC') {                   // voz: la señal va solo a quien se nombra, dentro de la misma sala
        const otro = m.sala.gente.get(String(data.a || ''));
        if (otro) enviar(otro, { type: 'MANADA_RTC', de: m.id, s: data.s });
        return true;
    }
    if (data.type === 'MANADA') {
        const o = { type: 'MANADA', id: m.id };
        if (data.e && typeof data.e === 'object') { o.e = data.e; m.ultimo = data.e; }
        if (typeof data.g === 'string') o.g = data.g.slice(0, 12);
        if (data.k != null) o.k = data.k;
        if (data.a) o.a = String(data.a).slice(0, 12);
        if (typeof data.nombre === 'string') { m.nombre = limpio(data.nombre, 24) || m.nombre; o.nombre = m.nombre; }
        if (typeof data.pel === 'string') { m.pel = limpio(data.pel, 12); o.pel = m.pel; }
        if (o.g === 'llama' && o.a) { const otro = m.sala.gente.get(o.a); if (otro) enviar(otro, o); return true; }
        aTodos(m.sala, o, ws);
    }
    return true;
}

function cierra(ws) { salir(ws); }
function estado() {
    const r = {}; salas.forEach((s) => { r[s.univ] = (r[s.univ] || 0) + s.gente.size; });
    return { salas: salas.size, gente: r };
}

module.exports = { mensaje, cierra, estado };
