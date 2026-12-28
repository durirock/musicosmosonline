/* ════════════════════════════════════════════════════════════════════
   NUTRIR · datos compartidos (página Nutrir, orbe de cada universo y Sol Verde)
   Lee por REST, sin cargar Firebase, las colecciones públicas que escribe el Puente:
     nutrir_resumen/global · nutridores · nutrir_objetivos · nutrir_movimientos
   Nadie escribe desde la web: solo el Puente (con la cuenta dueña del proyecto).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.NutrirDatos) return;
  const KEY = 'AIzaSyCryyIRkWlA_KDzBKV_LNclVlKv3bS-uiE';
  const BASE = 'https://firestore.googleapis.com/v1/projects/killer-pendiente-f16fd/databases/(default)/documents/';
  const VIVO_DIAS = 40;                    // aportó hace menos de esto → su luz orbita; si no, queda detenida en el tiempo

  const NODOS = {
    ecosistema: 'todo el ecosistema', sol: 'el Sol de Voluntad', musicosmos: 'Musicosmos', kalpa: 'Kalpa',
    mundointerior: 'Mundo Interior', planetafunk: 'Planeta Funk', kp: 'Killer Pendiente', sagitario: 'Sinfonía Gravitacional',
    pikitipu: 'Pikitipu', kairos: 'Kairós', guardianes: 'Guardianes del Umbral', micelator: 'Micelator',
    pulmonverde: 'Pulmón Verde', organismo: 'Alsinea', arduinator: 'Arduinator', lobos: 'el planeta de los Lobos',
    yemanya: 'Yemanya', hermitano: 'el Hermitaño', botica: 'La Botica', bitacora: 'la Bitácora', buhito: 'Buhito',
  };

  function desdeFs(v) {
    if (!v) return null;
    if ('nullValue' in v) return null;
    if ('booleanValue' in v) return v.booleanValue;
    if ('integerValue' in v) return +v.integerValue;
    if ('doubleValue' in v) return v.doubleValue;
    if ('stringValue' in v) return v.stringValue;
    if ('timestampValue' in v) return Date.parse(v.timestampValue);
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(desdeFs);
    if ('mapValue' in v) { const o = {}, f = v.mapValue.fields || {}; for (const k in f) o[k] = desdeFs(f[k]); return o; }
    return null;
  }
  const doc = (d) => Object.assign({ id: decodeURIComponent(d.name.split('/').pop()) }, desdeFs({ mapValue: { fields: d.fields || {} } }));

  async function leer(ruta) {
    const r = await fetch(BASE + ruta + (ruta.includes('?') ? '&' : '?') + 'key=' + KEY);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('nutrir ' + r.status);
    return r.json();
  }
  async function coleccion(nombre) {
    const out = []; let token = '';
    for (let i = 0; i < 10; i++) {
      const j = await leer(nombre + '?pageSize=300' + (token ? '&pageToken=' + token : ''));
      (j && j.documents || []).forEach((d) => out.push(doc(d)));
      token = j && j.nextPageToken; if (!token) break;
    }
    return out;
  }

  let promesa = null;
  function cargar(fresco) {
    if (promesa && !fresco) return promesa;
    const CACHE = 'nutrir_cache_v1';
    if (!fresco) {
      try { const c = JSON.parse(sessionStorage.getItem(CACHE) || 'null'); if (c && Date.now() - c.t < 60e3) return (promesa = Promise.resolve(c.d)); } catch (e) { }
    }
    promesa = Promise.all([
      leer('nutrir_resumen/global').then((d) => (d && d.fields ? doc(d) : null)).catch(() => null),
      coleccion('nutridores').catch(() => []),
      coleccion('nutrir_objetivos').catch(() => []),
      coleccion('nutrir_movimientos').catch(() => []),
    ]).then(([resumen, nutridores, objetivos, movimientos]) => {
      const d = { resumen: resumen || {}, nutridores, objetivos, movimientos };
      try { sessionStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), d })); } catch (e) { }
      return d;
    });
    return promesa;
  }

  // Tamaño de una luz según lo nutrido (crece rápido al comienzo y luego despacio, sin límite duro)
  const tamano = (total) => 0.35 + Math.log10(1 + (total || 0) / 1000) * 0.55;
  // Tamaño del Sol Verde según el total nutrido
  const tamanoSol = (total) => 1 + Math.log10(1 + (total || 0) / 20000) * 0.45;
  const vivo = (n) => !!n && (Date.now() - (n.ultimo || 0)) < VIVO_DIAS * 864e5;
  // Semilla estable por persona: su órbita y su color no cambian entre visitas
  function semilla(id) { let h = 2166136261; for (const c of String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
  const pesos = (n) => '$' + Math.round(n || 0).toLocaleString('es-CL');

  window.NutrirDatos = { cargar, NODOS, tamano, tamanoSol, vivo, semilla, pesos, VIVO_DIAS };
})();
