/* ════════════════════════════════════════════════════════════════════
   suscribir.js · una sola lista de correo para la Bitácora y Wild Medicine
   Pégalo en cualquier página (también en wildmedicine.cl):
     <div id="suscribir"></div>
     <script src="https://durirock.github.io/musicosmosonline/public/blog/assets/suscribir.js" data-origen="wildmedicine"></script>
   Guarda {correo, nombre, origen, fecha} en Firestore «suscriptores» (proyecto killer-pendiente-f16fd)
   por la API REST: no carga Firebase y no deja nada corriendo.
   Las reglas solo permiten crear: nadie puede leer la lista desde la web (se exporta desde la consola).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const S = document.currentScript, ORIGEN = (S && S.dataset.origen) || (location.hostname.includes('wildmedicine') ? 'wildmedicine' : 'bitacora');
  const KEY = 'AIzaSyCryyIRkWlA_KDzBKV_LNclVlKv3bS-uiE', URL_ = 'https://firestore.googleapis.com/v1/projects/killer-pendiente-f16fd/databases/(default)/documents/suscriptores?key=' + KEY;
  const caja = document.getElementById('suscribir') || (() => { const d = document.createElement('div'); S.parentNode.insertBefore(d, S); return d; })();
  if (!document.getElementById('suscribir-css')) { const st = document.createElement('style'); st.id = 'suscribir-css'; st.textContent = `
.sus{max-width:520px;margin:1.5em auto;padding:18px 20px;border-radius:14px;border:1px solid rgba(127,216,255,.3);background:rgba(6,14,26,.55);font-family:Georgia,serif;color:#e6eef5}
.sus b{display:block;font-size:19px;font-weight:400;margin-bottom:4px}
.sus p{margin:0 0 12px;font-size:14.5px;color:#9fb3c2}
.sus form{display:flex;flex-wrap:wrap;gap:8px}
.sus input{flex:1 1 180px;min-height:44px;border-radius:22px;border:1px solid rgba(127,216,255,.35);background:rgba(0,8,20,.6);color:#fff;padding:0 16px;font:16px Georgia,serif}
.sus button{min-height:44px;padding:0 20px;border-radius:22px;border:0;background:#7fd8ff;color:#021020;font:16px Georgia,serif;cursor:pointer}
.sus .ok{color:#7fd8ff;font-size:15px;margin-top:10px;min-height:1.2em}`; document.head.appendChild(st); }
  caja.innerHTML = `<div class="sus"><b>✉ Recibir las novedades</b><p>Textos nuevos de Wild Medicine y versiones nuevas del universo Chamalnquimyst. Pocas veces al mes. Para darte de baja, responde «baja» a cualquier correo.</p>
    <form><input type="text" name="nombre" placeholder="tu nombre" autocomplete="given-name" maxlength="80"><input type="email" name="correo" placeholder="tu correo" required autocomplete="email" maxlength="160"><button type="submit">✓</button></form><div class="ok" aria-live="polite"></div></div>`;
  const f = caja.querySelector('form'), ok = caja.querySelector('.ok');
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const correo = f.correo.value.trim().toLowerCase(), nombre = f.nombre.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { ok.textContent = 'Revisa el correo.'; return; }
    ok.textContent = '…';
    try {
      const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: {
        correo: { stringValue: correo }, nombre: { stringValue: nombre }, origen: { stringValue: ORIGEN }, fecha: { timestampValue: new Date().toISOString() } } }) });
      if (!r.ok) throw new Error(r.status);
      ok.textContent = 'Listo. Te llegará la próxima novedad.'; f.reset();
    } catch (er) { ok.textContent = 'No se pudo guardar ahora. Intenta de nuevo en un rato.'; }
  });
})();
