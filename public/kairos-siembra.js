/* ══════════════════════════════════════════════════════════════════════════
   kairos-siembra.js · Chamalnquimyst Labs — sembrar un Kairós tiene precio
   ──────────────────────────────────────────────────────────────────────────
   Lo usan Mundo Interior (huerto infinito) y Kairós 2.0.
   Cada usuario (cada aspecto de KP) decide cuántos Puntos de Voluntad cuesta
   sembrar un Kairós. La primera vez se le pregunta; después se cambia con
   KairosSiembra.configurar().

       const pago = await KairosSiembra.cobrar('Kairós III', 'mundointerior');
       pago → { ok:true, precio, saldo }            se cobró
              { ok:true, libre:true, precio }       sin sesión de KP: siembra libre
              { ok:false, falta, saldo, precio }    no alcanzan los Pv
              { ok:false, cancelado:true }          cerró la ventana

   Se cobran Pv canjeables del aspecto en sesión (misma nube que kpweb) y queda
   un movimiento { tipo:'siembra' } en aspectos/{aspecto}/movimientos.
   Sin sesión de KP el universo sigue funcionando: nunca dependen de KP.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.KairosSiembra) return;

  const BASE = (function () {
    const s = document.currentScript && document.currentScript.src;
    try { return s ? new URL('.', s).href : new URL('./', location.href).href; } catch (e) { return './'; }
  })();
  const KEY = 'kairos-precio-siembra';
  const SUGERIDO = 150;   // el valor por defecto del ecosistema

  let nubeP = null;
  function cargarNube() {
    if (window.KPNube) return Promise.resolve(window.KPNube);
    if (!nubeP) nubeP = new Promise((ok) => {
      const s = document.createElement('script'); s.src = BASE + 'kp-nube.js';
      s.onload = () => ok(window.KPNube || null); s.onerror = () => ok(null);
      document.head.appendChild(s);
    });
    return nubeP;
  }
  async function contexto() {
    try { const K = await cargarNube(); return (K && K.contexto) ? await K.contexto() : null; } catch (e) { return null; }
  }
  const clave = (asp) => KEY + (asp ? ':' + asp : '');
  function guardado(asp) {
    try { const v = localStorage.getItem(clave(asp)); return v == null ? null : Math.max(0, parseInt(v, 10) || 0); } catch (e) { return null; }
  }
  function fijar(n, asp) { try { localStorage.setItem(clave(asp), String(Math.max(0, Math.round(+n) || 0))); } catch (e) { } }

  async function saldoDe(c) {
    try { const d = await c.db.collection('aspectos').doc(c.aspecto).get(); return d.exists ? (d.data().pv_canjeables || 0) : 0; }
    catch (e) { return null; }
  }

  /* ── ventana: símbolos, casi sin texto ── */
  let css = false;
  function estilos() {
    if (css) return; css = true;
    const st = document.createElement('style');
    st.textContent = `
.ks-velo{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(2,6,14,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:Georgia,serif}
.ks-caja{min-width:260px;max-width:86vw;padding:22px 26px 18px;border-radius:18px;background:linear-gradient(160deg,rgba(14,30,52,.92),rgba(8,14,30,.94));border:1px solid rgba(120,200,255,.35);box-shadow:0 0 40px rgba(90,200,255,.18);color:#dff3ff;text-align:center}
.ks-sim{font-size:30px;color:#7fd8ff;text-shadow:0 0 18px #49b8ff;line-height:1}
.ks-tit{margin:8px 0 14px;font-size:15px;letter-spacing:.14em;text-transform:uppercase;color:#a9d8f5}
.ks-fila{display:flex;align-items:center;justify-content:center;gap:10px;font-size:22px}
.ks-fila input{width:110px;padding:8px 10px;border-radius:10px;border:1px solid rgba(127,216,255,.45);background:rgba(0,10,22,.7);color:#fff;font:22px Georgia,serif;text-align:center}
.ks-fila button.paso{width:40px;height:40px;border-radius:50%;border:1px solid rgba(127,216,255,.4);background:transparent;color:#bfe9ff;font-size:20px;cursor:pointer}
.ks-sub{margin:10px 0 0;font-size:13px;color:#87a9bf;min-height:1.2em}
.ks-acc{display:flex;justify-content:center;gap:14px;margin-top:16px}
.ks-acc button{min-width:56px;height:44px;border-radius:22px;border:1px solid rgba(127,216,255,.45);background:transparent;color:#dff3ff;font-size:20px;cursor:pointer}
.ks-acc button.si{background:#5ccaff;color:#021020;border-color:#5ccaff}`;
    document.head.appendChild(st);
  }
  function ventana(actual, saldo, asp) {
    estilos();
    return new Promise((ok) => {
      const v = document.createElement('div'); v.className = 'ks-velo';
      v.innerHTML = `<div class="ks-caja" role="dialog" aria-label="Precio de siembra de un Kairós">
        <div class="ks-sim">✦</div>
        <div class="ks-tit">sembrar un Kairós</div>
        <div class="ks-fila"><button class="paso" data-d="-50" aria-label="menos">−</button>
          <input type="number" min="0" step="10" inputmode="numeric" value="${actual}" aria-label="Pv por siembra"><span>Pv</span>
          <button class="paso" data-d="50" aria-label="más">+</button></div>
        <p class="ks-sub">${asp ? '◈ ' + asp + (saldo != null ? ' · ' + saldo + ' Pv' : '') : '◌ sin sesión de KP · siembra libre'}</p>
        <div class="ks-acc"><button data-r="no" aria-label="cancelar">✕</button><button class="si" data-r="si" aria-label="confirmar">✓</button></div>
      </div>`;
      const inp = v.querySelector('input');
      const fin = (r) => { v.remove(); ok(r); };
      v.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (e.target === v) return fin(null);
        if (!b) return;
        if (b.dataset.d) { inp.value = Math.max(0, (parseInt(inp.value, 10) || 0) + parseInt(b.dataset.d, 10)); return; }
        if (b.dataset.r === 'no') return fin(null);
        fin(Math.max(0, parseInt(inp.value, 10) || 0));
      });
      v.addEventListener('keydown', (e) => { if (e.key === 'Enter') fin(Math.max(0, parseInt(inp.value, 10) || 0)); if (e.key === 'Escape') fin(null); });
      document.body.appendChild(v);
      setTimeout(() => { inp.focus(); inp.select(); }, 30);
    });
  }

  async function configurar() {
    const c = await contexto(); const asp = c && c.aspecto;
    const s = c ? await saldoDe(c) : null;
    const p = await ventana(guardado(asp) ?? SUGERIDO, s, asp);
    if (p != null) fijar(p, asp);
    return p;
  }

  async function cobrar(nombre, mundo) {
    const c = await contexto(); const asp = c && c.aspecto;
    let precio = guardado(asp);
    if (precio == null) {
      precio = await ventana(SUGERIDO, c ? await saldoDe(c) : null, asp);
      if (precio == null) return { ok: false, cancelado: true };
      fijar(precio, asp);
    }
    if (!c) return { ok: true, libre: true, precio };
    if (precio === 0) return { ok: true, precio: 0 };
    const ref = c.db.collection('aspectos').doc(asp);
    try {
      return await c.db.runTransaction(async (tx) => {
        const d = await tx.get(ref); const saldo = (d.exists && d.data().pv_canjeables) || 0;
        if (saldo < precio) return { ok: false, saldo, falta: precio - saldo, precio };
        tx.set(ref, { pv_canjeables: saldo - precio, _mod: Date.now() }, { merge: true });
        tx.set(ref.collection('movimientos').doc(), { tipo: 'siembra', pv: -precio,
          motivo: ('Sembrar Kairós · ' + (nombre || '')).slice(0, 80), mundo: mundo || '', fecha: new Date().toISOString(), _mod: Date.now() });
        return { ok: true, saldo: saldo - precio, precio };
      });
    } catch (e) {
      console.warn('[KairosSiembra]', e.message);
      return { ok: true, libre: true, precio };   // la nube falló: no se castiga la siembra
    }
  }

  window.KairosSiembra = {
    cobrar, configurar, sugerido: SUGERIDO,
    async precio() { const c = await contexto(); return guardado(c && c.aspecto); },
    async sesion() { const c = await contexto(); return c ? { aspecto: c.aspecto, saldo: await saldoDe(c) } : null; }
  };
})();
