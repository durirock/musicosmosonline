/* La Música de las Esferas · el obrero: compone en otro hilo, para que ningún universo pierda un cuadro */
const B = self.ESF_BASE || ''; importScripts(B + '../motor.js', B + '../piano.js', B + '../orquesta.js', B + '../fenix.js', B + '../toma.js');
let V = null;
const manda = (C, x) => postMessage({ ...x, C: JSON.parse(JSON.stringify({ bars: C.bars, secs: C.secs, parts: C.parts, dur: C.dur, p: { so: (C.p && C.p.so) || 1 }, titulo: C.titulo, pre: C.pre || null })) });
onmessage = e => { const d = e.data; try {
  if (d.que === 'fenix') { V = Fenix.nuevo({ fenix: { seed: d.seed, v: d.v, ser: d.ser } }); V.clima = d.clima || null; for (let i = 0; i < d.vuelo; i++) { V.mas(); V.vaciar(); } V.mas(); manda(V.C, { id: d.id, vuelo: d.vuelo }); V.vaciar(); V.i = d.vuelo; }
  else if (d.que === 'mas' && V) { V.clima = d.clima || null; V.mas(); V.i++; manda(V.C, { id: d.id, vuelo: V.i }); V.vaciar(); }
  else if (d.que === 'obra') { V = null; const C = Motor.componer(d.P); if (d.partes) Motor.INST.forEach(x => { C.parts[x.id] = d.partes[x.id] || []; }); if (!C.dur) C.dur = C.bars[C.bars.length - 1].t + C.bars[C.bars.length - 1].len; manda(C, { id: d.id, vuelo: 0 }); }
} catch (x) { postMessage({ id: d.id, error: String(x && x.message || x) }); } };
