// Kairós de los bosques: escribe en el MISMO almacén de Mundo Interior (mundointerior_forja),
// así cada bosque tiene su estrella allá. Nunca borra ni pisa: solo agrega.
// Ojo: IndexedDB vive en este navegador y este dominio; los visitantes no ven tus Kairós.
(function () {
  let db = null;
  const abrir = () => db ? Promise.resolve(db) : new Promise((ok, mal) => {
    const r = indexedDB.open('mundointerior_forja', 1);
    r.onupgradeneeded = () => ['entities', 'messages', 'blobs'].forEach(s => {
      if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' });
    });
    r.onsuccess = () => { db = r.result; db.onversionchange = () => { db.close(); db = null; }; ok(db); };
    r.onerror = () => mal(r.error);
  });
  const op = (almacen, modo, fn) => abrir().then(d => new Promise((ok, mal) => {
    const t = d.transaction(almacen, modo), q = fn(t.objectStore(almacen));
    t.oncomplete = () => ok(q && q.result);
    t.onerror = t.onabort = () => mal(t.error);
  }));
  const idDe = lugar => 'k_pv_' + lugar;
  const uid = () => 'm_pv_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function posicion(t) {
    const M = window.PV_MUNDO, T = M.territorios, k = M.kairos.unidadesPorKm, o = M.kairos.origen;
    const lat0 = T.reduce((s, x) => s + x.lat, 0) / T.length, lon0 = T.reduce((s, x) => s + x.lon, 0) / T.length;
    return [o[0] + (t.lon - lon0) * 111.32 * Math.cos(lat0 * Math.PI / 180) * k, o[1], o[2] - (t.lat - lat0) * 110.95 * k];
  }

  window.PVKairos = {
    posicion,
    async leer(lugar) {
      const todos = await op('messages', 'readonly', s => s.getAll());
      return (todos || []).filter(m => m.kairosId === idDe(lugar)).sort((a, b) => b.createdAt - a.createdAt);
    },
    blob: id => op('blobs', 'readonly', s => s.get(id)).then(r => r && r.blob),
    async dejar(t, datos) {   // datos: { type: 'text'|'voice'|'video', text?, blob?, name? }
      const kid = idDe(t.id);
      if (!await op('entities', 'readonly', s => s.get(kid))) {
        await op('entities', 'readwrite', s => s.add({ id: kid, kind: 'kairos', name: 'Pulmón · ' + t.nombre,
          hue: t.id === 'curarrehue' ? 'ambar' : 'calipso', createdAt: Date.now(), position: posicion(t) }));
      }
      const m = { id: uid(), kairosId: kid, type: datos.type, text: datos.text || '', name: datos.name || '', createdAt: Date.now(), bounces: [] };
      if (datos.blob) await op('blobs', 'readwrite', s => s.put({ id: m.id, blob: datos.blob }));
      await op('messages', 'readwrite', s => s.put(m));
      return m;
    }
  };
})();
