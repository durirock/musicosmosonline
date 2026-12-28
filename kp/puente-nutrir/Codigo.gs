// ════════════════════════════════════════════════════════════════════════
//  PUENTE NUTRIR · Mercado Pago y Ko-fi → el Sol Verde
//  Chamalnquimyst Labs
// ════════════════════════════════════════════════════════════════════════
//  Corre solo en Google, con tu cuenta, aunque todos tus equipos estén apagados.
//
//  · La página Nutrir (y el mini sol de cada universo) le pide un pago:
//      doGet ?accion=pagar → crea el pago (una vez) o la suscripción (cada mes)
//      en Mercado Pago y devuelve el enlace. La persona paga en Mercado Pago.
//  · Cada minuto lee los pagos aprobados y, una sola vez por pago, escribe en
//    Firestore (proyecto killer-pendiente-f16fd):
//      nutridores/{id}          la luz de cada persona (nombre o «anónimo», total, último aporte)
//      nutrir_resumen/global    total nutrido, al fondo verde, invertido, por universo
//      nutrir_objetivos/{id}    lo reunido por objetivo (cerco de Puelo…)
//      nutrir_movimientos/{id}  cuentas claras: cada entrada y cada gasto
//      nutrir_pagos/{id}        privado: evita contar dos veces un mismo pago
//  · Ko-fi (público fuera de Chile) avisa por webhook a doPost.
//  · La planilla «Nutrir · cuentas claras» (se crea sola) es donde anotas, si
//    quieres, un gasto (una fila) o cambias un objetivo. Se sube sola cada 10 min.
//
//  Nunca se publica un correo: solo el nombre que la persona escribió.
//  Las llaves van en Propiedades del script (MP_TOKEN, KOFI_TOKEN), nunca en el código.
// ════════════════════════════════════════════════════════════════════════

const NUT = {
  PROYECTO: 'killer-pendiente-f16fd',
  PORCENTAJE_FONDO: 10,                  // % de lo que nutre un universo que va al fondo Pulmón Verde
  MINIMO: 500, MAXIMO: 2000000,          // pesos
  PAGINA: 'https://durirock.github.io/musicosmosonline/public/nutrir/',
  ORIGENES: [/^https:\/\/durirock\.github\.io\//, /^https:\/\/(www\.)?chamalnquimyst(labs)?\.com\//, /^https:\/\/(www\.)?musicosmosonline\.com\//, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//],
  PLANILLA: 'Nutrir · cuentas claras',
  DESCRIPTOR: 'CHAMALNQUIMYST',
  OBJETIVOS_INICIALES: [
    ['cerco-puelo', 'Cercar el bosque de Puelo', 'Entraron a robar árboles. Lo primero es cerrar: cerco y portones para que el bosque se quede en pie.', 0,
      'https://durirock.github.io/musicosmosonline/public/pulmonverde/media/92878c943c62.jpg', 'imagen © Google', 1, ''],
  ],
};

// ════════════════════════════════════════════════════════════════════════
//  INSTALAR (Ejecutar → instalar, una vez)
// ════════════════════════════════════════════════════════════════════════
function instalar() {
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'sincronizar').forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(1).create();
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SAL')) p.setProperty('SAL', Utilities.getUuid());
  planilla_();
  if (!fsLeer_('nutrir_resumen/global')) fsCommit_([fsEscritura_('nutrir_resumen/global', { total: 0, al_fondo: 0, gastado: 0, aportes: 0, nutridores: 0, creado: Date.now() })]);
  planillaANube_(true);
  Logger.log('Listo. El Puente Nutrir corre cada minuto.\nPlanilla: ' + planilla_().getUrl() +
    (p.getProperty('MP_TOKEN') ? '' : '\n· Falta MP_TOKEN en Propiedades del script (tu Access Token de Mercado Pago).'));
}

function desinstalar() {
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'sincronizar').forEach((t) => ScriptApp.deleteTrigger(t));
  Logger.log('Puente Nutrir detenido (no se borró nada).');
}

// ════════════════════════════════════════════════════════════════════════
//  LA PÁGINA PIDE UN PAGO
// ════════════════════════════════════════════════════════════════════════
function doGet(e) {
  const q = (e && e.parameter) || {};
  try {
    if (q.accion === 'pagar') return json_(crearPago_(q));
    if (q.accion === 'estado') return json_({ ok: true, mp: !!PropertiesService.getScriptProperties().getProperty('MP_TOKEN') });
    return json_({ ok: true, puente: 'nutrir' });
  } catch (err) {
    console.error('[nutrir] ' + (err && err.stack || err));
    return json_({ error: String(err && err.message || err).slice(0, 200) });
  }
}

function crearPago_(q) {
  const token = PropertiesService.getScriptProperties().getProperty('MP_TOKEN');
  if (!token) throw new Error('El puente aún no tiene la llave de Mercado Pago');
  const monto = Math.round(+String(q.monto || '').replace(/\D/g, ''));
  if (!(monto >= NUT.MINIMO && monto <= NUT.MAXIMO)) throw new Error('Monto fuera de rango');
  const tipo = q.tipo === 'mensual' ? 'mensual' : 'una';
  const nodo = /^[a-z0-9_-]{1,24}$/.test(q.nodo || '') ? q.nodo : 'ecosistema';
  const objetivo = /^[a-z0-9_-]{1,40}$/.test(q.objetivo || '') ? q.objetivo : '';
  const nombre = limpiarNombre_(q.nombre);
  const volver = NUT.ORIGENES.some((r) => r.test(q.volver || '')) ? String(q.volver).split('?')[0] : NUT.PAGINA;
  const ref = ['n1', nodo, objetivo, tipo, Utilities.base64EncodeWebSafe(Utilities.newBlob(nombre).getBytes()), Utilities.getUuid().slice(0, 8)].join('|');
  const motivo = objetivo ? 'Nutrir · ' + objetivo.replace(/-/g, ' ') : 'Nutrir · ' + (nodo === 'ecosistema' ? 'Chamalnquimyst' : nodo);

  if (tipo === 'mensual') {
    const correo = String(q.correo || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Error('Falta el correo');
    const r = mp_('post', '/preapproval', {
      reason: motivo + ' (cada mes)', external_reference: ref, payer_email: correo,
      auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: monto, currency_id: 'CLP' },
      back_url: volver + '?gracias=1', status: 'pending',
    });
    return { url: r.init_point };
  }
  const r = mp_('post', '/checkout/preferences', {
    items: [{ title: motivo, quantity: 1, unit_price: monto, currency_id: 'CLP' }],
    external_reference: ref, statement_descriptor: NUT.DESCRIPTOR,
    back_urls: { success: volver + '?gracias=1', pending: volver, failure: volver }, auto_return: 'approved',
    metadata: { nutrir: ref },
  });
  return { url: r.init_point };
}

// ════════════════════════════════════════════════════════════════════════
//  CADA MINUTO
// ════════════════════════════════════════════════════════════════════════
function sincronizar() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    if (PropertiesService.getScriptProperties().getProperty('MP_TOKEN')) leerMercadoPago_();
    planillaANube_(false);
  } catch (e) {
    console.error('[nutrir] ' + (e && e.stack || e));
  } finally {
    lock.releaseLock();
  }
}

function leerMercadoPago_() {
  const r = mp_('get', '/v1/payments/search?sort=date_created&criteria=desc&range=date_created&begin_date=NOW-3DAYS&end_date=NOW&status=approved&limit=100');
  (r.results || []).slice().reverse().forEach((p) => {
    try {
      if (p.currency_id && p.currency_id !== 'CLP') return;
      const ref = referenciaDe_(p);
      if (!ref) return;                                       // un cobro que no vino de Nutrir: no se toca
      const correo = (p.payer && p.payer.email) || '';
      aplicarAporte_({
        id: 'mp' + p.id, origen: 'mercadopago', monto: Math.round(+p.transaction_amount || 0),
        ref, correo, fecha: Date.parse(p.date_approved || p.date_created) || Date.now(),
      });
    } catch (e) { console.error('[nutrir] pago ' + p.id + ': ' + (e && e.message || e)); }
  });
}

// La referencia viaja en el pago; los cobros mensuales la traen desde su suscripción
function referenciaDe_(p) {
  const directo = p.external_reference || (p.metadata && p.metadata.nutrir);
  if (directo && /^n1\|/.test(directo)) return directo;
  const sid = (p.metadata && p.metadata.preapproval_id) ||
    (p.point_of_interaction && p.point_of_interaction.transaction_data && p.point_of_interaction.transaction_data.subscription_id) || null;
  if (!sid) return null;
  const cache = CacheService.getScriptCache(), k = 'pre_' + sid;
  let ref = cache.get(k);
  if (!ref) {
    try { ref = mp_('get', '/preapproval/' + encodeURIComponent(sid)).external_reference || ''; } catch (e) { ref = ''; }
    cache.put(k, ref || '-', 6 * 3600);
  }
  return ref && /^n1\|/.test(ref) ? ref : null;
}

// ════════════════════════════════════════════════════════════════════════
//  KO-FI (Ajustes de Ko-fi → API → Webhook URL = la URL de esta aplicación web)
// ════════════════════════════════════════════════════════════════════════
function doPost(e) {
  try {
    const d = JSON.parse((e && e.parameter && e.parameter.data) || '{}');
    const tk = PropertiesService.getScriptProperties().getProperty('KOFI_TOKEN');
    if (!tk || d.verification_token !== tk) return json_({ ok: false });
    const p = PropertiesService.getScriptProperties();
    const tasa = { CLP: 1, USD: +(p.getProperty('USD_CLP') || 950), EUR: +(p.getProperty('EUR_CLP') || 1030) };
    const moneda = String(d.currency || 'USD').toUpperCase();
    const monto = Math.round((+d.amount || 0) * (tasa[moneda] || tasa.USD));
    if (!(monto > 0)) return json_({ ok: true });
    const m = /#([a-z0-9_-]{2,24})/i.exec(d.message || '');
    const nombre = d.is_public === false ? '' : limpiarNombre_(d.from_name);
    const ref = ['n1', m ? m[1].toLowerCase() : 'ecosistema', '', d.is_subscription_payment ? 'mensual' : 'una',
      Utilities.base64EncodeWebSafe(Utilities.newBlob(nombre).getBytes()), 'kofi'].join('|');
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { aplicarAporte_({ id: 'kf' + String(d.kofi_transaction_id || d.message_id).replace(/[^a-zA-Z0-9-]/g, ''), origen: 'ko-fi', monto, ref, correo: d.email || '', fecha: Date.parse(d.timestamp) || Date.now(), moneda, original: +d.amount }); }
    finally { lock.releaseLock(); }
  } catch (err) { console.error('[nutrir] ko-fi: ' + (err && err.stack || err)); }
  return json_({ ok: true });
}

// ════════════════════════════════════════════════════════════════════════
//  UN APORTE → LUZ, SOL, OBJETIVO Y CUENTAS CLARAS (una sola vez por pago)
// ════════════════════════════════════════════════════════════════════════
function aplicarAporte_(a) {
  if (fsLeer_('nutrir_pagos/' + a.id)) return;            // ya contado
  const [, nodo, objetivo, tipo, nombreB64, extra] = a.ref.split('|');
  let nombre = '';
  try { nombre = limpiarNombre_(Utilities.newBlob(Utilities.base64DecodeWebSafe(nombreB64 || '')).getDataAsString()); } catch (e) { }
  const sal = PropertiesService.getScriptProperties().getProperty('SAL') || 'nutrir';
  const semilla = a.correo ? a.correo.trim().toLowerCase() : a.ref;
  const nid = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + semilla).map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('').slice(0, 20);
  const previo = fsLeer_('nutridores/' + nid);
  const alFondo = objetivo ? a.monto : Math.round(a.monto * NUT.PORCENTAJE_FONDO / 100);

  const w = [];
  // 1) el pago, privado: si ya existe, todo el lote falla y no se cuenta dos veces
  w.push(Object.assign(fsEscritura_('nutrir_pagos/' + a.id, { monto: a.monto, origen: a.origen, nodo, objetivo, tipo, nutridor: nid, fecha: a.fecha }), { currentDocument: { exists: false } }));
  // 2) su luz
  const luz = { nodo, ultimo: a.fecha, mensual: tipo === 'mensual' || !!(previo && previo.mensual) };
  if (nombre || !previo) luz.nombre = nombre || 'anónimo';
  w.push(fsEscritura_('nutridores/' + nid, luz, Object.keys(luz), [
    { fieldPath: 'total', increment: { integerValue: String(a.monto) } },
    { fieldPath: 'aportes', increment: { integerValue: '1' } },
    { fieldPath: 'desde', minimum: { integerValue: String(a.fecha) } },
    { fieldPath: 'nodos', appendMissingElements: { values: [{ stringValue: nodo }] } },
  ]));
  // 3) el sol
  const sumas = [
    { fieldPath: 'total', increment: { integerValue: String(a.monto) } },
    { fieldPath: 'al_fondo', increment: { integerValue: String(alFondo) } },
    { fieldPath: 'aportes', increment: { integerValue: '1' } },
    { fieldPath: 'por_nodo.`' + nodo + '`', increment: { integerValue: String(a.monto) } },
  ];
  if (!previo) sumas.push({ fieldPath: 'nutridores', increment: { integerValue: '1' } });
  w.push(fsEscritura_('nutrir_resumen/global', { actualizado: Date.now() }, ['actualizado'], sumas));
  // 4) el objetivo
  if (objetivo) w.push(fsEscritura_('nutrir_objetivos/' + objetivo, { actualizado: Date.now() }, ['actualizado'], [{ fieldPath: 'recaudado', increment: { integerValue: String(a.monto) } }]));
  // 5) cuentas claras
  const mov = { fecha: a.fecha, tipo: 'entrada', monto: a.monto, nombre: nombre || 'anónimo', nodo, objetivo, origen: a.origen, mensual: tipo === 'mensual' };
  if (a.moneda && a.moneda !== 'CLP') { mov.moneda = a.moneda; mov.original = a.original; }
  w.push(fsEscritura_('nutrir_movimientos/' + a.id, mov));

  try { fsCommit_(w); }
  catch (e) { if (/ALREADY_EXISTS|FAILED_PRECONDITION|409/.test(String(e.message))) return; throw e; }
  console.log(`[nutrir] +${a.monto} ${nodo}${objetivo ? ' · ' + objetivo : ''} · ${nombre || 'anónimo'} (${a.origen})`);
}

// ════════════════════════════════════════════════════════════════════════
//  LA PLANILLA: gastos y objetivos (se suben solos cada 10 minutos)
// ════════════════════════════════════════════════════════════════════════
function planilla_() {
  const p = PropertiesService.getScriptProperties();
  let id = p.getProperty('PLANILLA_ID'), ss = null;
  if (id) try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create(NUT.PLANILLA);
    const g = ss.getSheets()[0]; g.setName('gastos');
    g.getRange(1, 1, 1, 5).setValues([['fecha', 'monto (pesos)', 'en qué se usó', 'objetivo (id, opcional)', 'subido']]).setFontWeight('bold');
    g.setFrozenRows(1); g.setColumnWidth(3, 360);
    const o = ss.insertSheet('objetivos');
    o.getRange(1, 1, 1, 8).setValues([['id', 'título', 'texto', 'meta (pesos)', 'foto (url)', 'crédito foto', 'orden', 'oculto (sí/no)']]).setFontWeight('bold');
    o.getRange(2, 1, NUT.OBJETIVOS_INICIALES.length, 8).setValues(NUT.OBJETIVOS_INICIALES);
    o.setFrozenRows(1); o.setColumnWidth(3, 420);
    p.setProperty('PLANILLA_ID', ss.getId());
  }
  return ss;
}

function planillaANube_(forzar) {
  const p = PropertiesService.getScriptProperties();
  if (!forzar && Date.now() - (+p.getProperty('planillaRevisada') || 0) < 10 * 60e3) return;
  p.setProperty('planillaRevisada', String(Date.now()));
  const ss = planilla_();

  // objetivos (lo reunido no se toca: solo lo suman los aportes)
  const o = ss.getSheetByName('objetivos');
  if (o && o.getLastRow() > 1) {
    const w = [];
    o.getRange(2, 1, o.getLastRow() - 1, 8).getValues().forEach((f) => {
      const id = String(f[0] || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{1,40}$/.test(id)) return;
      const d = { titulo: String(f[1] || ''), texto: String(f[2] || ''), meta: Math.round(+f[3] || 0), foto: String(f[4] || ''), credito: String(f[5] || ''), orden: +f[6] || 9, oculto: /^s/i.test(String(f[7] || '')) };
      w.push(fsEscritura_('nutrir_objetivos/' + id, d));
    });
    if (w.length) fsCommit_(w);
  }

  // gastos: cada fila nueva se sube una vez y queda marcada
  const g = ss.getSheetByName('gastos');
  if (g && g.getLastRow() > 1) {
    const filas = g.getRange(2, 1, g.getLastRow() - 1, 5).getValues();
    filas.forEach((f, i) => {
      const monto = Math.round(+String(f[1]).replace(/[^\d-]/g, '') || 0);
      if (f[4] || !(monto > 0) || !String(f[2] || '').trim()) return;
      const fecha = f[0] instanceof Date ? f[0].getTime() : (Date.parse(f[0]) || Date.now());
      const objetivo = String(f[3] || '').trim().toLowerCase();
      const id = 'g' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      const w = [
        fsEscritura_('nutrir_movimientos/' + id, { fecha, tipo: 'salida', monto, nota: String(f[2]).trim().slice(0, 140), objetivo: /^[a-z0-9_-]{1,40}$/.test(objetivo) ? objetivo : '' }),
        fsEscritura_('nutrir_resumen/global', { actualizado: Date.now() }, ['actualizado'], [{ fieldPath: 'gastado', increment: { integerValue: String(monto) } }]),
      ];
      if (/^[a-z0-9_-]{1,40}$/.test(objetivo)) w.push(fsEscritura_('nutrir_objetivos/' + objetivo, { actualizado: Date.now() }, ['actualizado'], [{ fieldPath: 'gastado', increment: { integerValue: String(monto) } }]));
      fsCommit_(w);
      g.getRange(i + 2, 5).setValue('✓ ' + Utilities.formatDate(new Date(), 'America/Santiago', 'dd-MM-yyyy HH:mm'));
    });
  }
}

// ════════════════════════════════════════════════════════════════════════
//  UTILIDADES
// ════════════════════════════════════════════════════════════════════════
function limpiarNombre_(s) {
  return String(s || '').replace(/[<>{}[\]\\|`"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function mp_(metodo, ruta, cuerpo) {
  const token = PropertiesService.getScriptProperties().getProperty('MP_TOKEN');
  const r = UrlFetchApp.fetch('https://api.mercadopago.com' + ruta, {
    method: metodo, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token, 'X-Idempotency-Key': Utilities.getUuid() },
    payload: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const code = r.getResponseCode(), txt = r.getContentText();
  if (code >= 300) throw new Error('Mercado Pago ' + code + ': ' + txt.slice(0, 200));
  return txt ? JSON.parse(txt) : {};
}

// ── Firestore por REST, con tu cuenta (dueña del proyecto) ──
const FS_RAIZ_N = () => `projects/${NUT.PROYECTO}/databases/(default)/documents`;
function fsPedirN_(metodo, url, cuerpo) {
  const r = UrlFetchApp.fetch(url, {
    method: metodo, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': NUT.PROYECTO },
    payload: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const code = r.getResponseCode();
  if (code === 404) return null;
  if (code >= 300) throw new Error(`Firestore ${code}: ${r.getContentText().slice(0, 300)}`);
  const txt = r.getContentText(); return txt ? JSON.parse(txt) : {};
}
function fsLeer_(ruta) {
  const d = fsPedirN_('get', `https://firestore.googleapis.com/v1/${FS_RAIZ_N()}/${ruta.split('/').map(encodeURIComponent).join('/')}`);
  return d && d.fields ? desdeFsN_({ mapValue: { fields: d.fields } }) : null;
}
function fsEscritura_(ruta, datos, mascara, transformaciones) {
  const w = { update: { name: `${FS_RAIZ_N()}/${ruta}`, fields: aFsN_(datos).mapValue.fields } };
  w.updateMask = { fieldPaths: (mascara || Object.keys(datos)).map((k) => /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(k) ? k : '`' + k + '`') };
  if (transformaciones && transformaciones.length) w.updateTransforms = transformaciones;
  return w;
}
function fsCommit_(escrituras) { fsPedirN_('post', `https://firestore.googleapis.com/v1/${FS_RAIZ_N()}:commit`, { writes: escrituras }); }
function aFsN_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(aFsN_) } };
  const fields = {}; Object.keys(v).forEach((k) => { if (v[k] !== undefined) fields[k] = aFsN_(v[k]); });
  return { mapValue: { fields } };
}
function desdeFsN_(v) {
  if (!v || 'nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return +v.integerValue;
  if ('doubleValue' in v) return v.doubleValue;
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(desdeFsN_);
  if ('mapValue' in v) { const o = {}, f = v.mapValue.fields || {}; Object.keys(f).forEach((k) => { o[k] = desdeFsN_(f[k]); }); return o; }
  return null;
}

// ════════════════════════════════════════════════════════════════════════
//  PRUEBAS (Ejecutar → probarSinPagar: crea una luz de prueba de $1.000 y la cuenta)
//  Después: borrarPrueba para dejar todo como estaba.
// ════════════════════════════════════════════════════════════════════════
function probarSinPagar() {
  aplicarAporte_({ id: 'prueba' + Date.now(), origen: 'prueba', monto: 1000, correo: 'prueba@nutrir',
    ref: ['n1', 'ecosistema', '', 'una', Utilities.base64EncodeWebSafe(Utilities.newBlob('luz de prueba').getBytes()), 'prueba'].join('|'), fecha: Date.now() });
  Logger.log('Abre la página Nutrir: debería aparecer «luz de prueba». Luego ejecuta borrarPrueba.');
}
function borrarPrueba() {
  const sal = PropertiesService.getScriptProperties().getProperty('SAL') || 'nutrir';
  const nid = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + 'prueba@nutrir').map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('').slice(0, 20);
  const n = fsLeer_('nutridores/' + nid);
  if (!n) { Logger.log('No hay luz de prueba.'); return; }
  const base = `https://firestore.googleapis.com/v1/${FS_RAIZ_N()}`;
  const lista = (fsPedirN_('get', `${base}/nutrir_movimientos?pageSize=300`) || {}).documents || [];
  const w = [{ delete: `${FS_RAIZ_N()}/nutridores/${nid}` }];
  lista.filter((d) => /\/prueba\d+$/.test(d.name)).forEach((d) => { w.push({ delete: d.name }); w.push({ delete: d.name.replace('nutrir_movimientos', 'nutrir_pagos') }); });
  w.push(fsEscritura_('nutrir_resumen/global', { actualizado: Date.now() }, ['actualizado'], [
    { fieldPath: 'total', increment: { integerValue: String(-(n.total || 0)) } },
    { fieldPath: 'al_fondo', increment: { integerValue: String(-Math.round((n.total || 0) * NUT.PORCENTAJE_FONDO / 100)) } },
    { fieldPath: 'aportes', increment: { integerValue: String(-(n.aportes || 0)) } },
    { fieldPath: 'nutridores', increment: { integerValue: '-1' } },
    { fieldPath: 'por_nodo.`ecosistema`', increment: { integerValue: String(-(n.total || 0)) } },
  ]));
  fsCommit_(w);
  Logger.log('Luz de prueba borrada.');
}
