/* ══════════════════════════════════════════════════════════════════════
   HIPERVELOCIDAD · Chamalnquimyst (el Sol)
   - Aparece junto al botón de modo universo cuando Killer Pendiente está conectado
     (o hay un huevo .cegg cargado): ahí el universo se recorre en vuelo libre.
   - Gasta la MISMA energía que Musicosmos: localStorage 'musicosmosEnergia' (misma dirección,
     misma barra). Lo que gastas aquí falta allá, y al revés.
   - Recarga: en reposo (como en Musicosmos), cerca del Sol (más rápido) y cuando Guardianes 2
     recarga energía: KP reparte el pulso ENERGIA y aquí la barra sube (solo sube, nunca baja).
   - Teclado: F activa o apaga. Requiere en chamalnquimyst.html: window._cam, window._camMoving,
     window._hyperOn (lo lee updateCamera) y window._energiaPulso (lo llama onKpEvent).
   ══════════════════════════════════════════════════════════════════════ */
(() => {
  const LS = 'musicosmosEnergia';
  const DRAIN = 1.4;      // %/s volando en hipervelocidad (igual que el hipersalto de Musicosmos)
  const REST = 0.6;       // %/s quieto (igual que Musicosmos)
  const SUN_RATE = 6;     // %/s cerca del Sol de la voluntad
  const SUN_R = 170;      // radio de recarga alrededor del Sol
  const MIN_ON = 2;       // % mínimo para encender
  const FOV0 = 52, FOV_HYPER = 70;
  const $ = id => document.getElementById(id);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  let val = 100, saved = 100, shown = -1, on = false, fovRaised = false, last = 0, primera = true, toastT = null;
  const leer = () => { try { const v = parseFloat(localStorage.getItem(LS)); if (isFinite(v)) return clamp(v, 0, 100); } catch (e) {} return null; };
  { const v = leer(); if (v != null) val = saved = v; }

  function toast(txt, ms) {
    const t = $('hyper-toast'); if (!t) return;
    t.textContent = txt; t.style.opacity = '1';
    clearTimeout(toastT); toastT = setTimeout(() => { t.style.opacity = '0'; }, ms || 3600);
  }
  function setOn(v) {
    on = !!v; window._hyperOn = on;
    const b = $('btn-hyper'); if (b) { b.classList.toggle('active', on); b.textContent = on ? '⚡ HIPERVELOCIDAD · ON' : '⚡ HIPERVELOCIDAD'; }
  }
  function toggle() {
    if (!on && val < MIN_ON) { toast(`⚡ Energía insuficiente (${Math.floor(val)} %). Recarga quieto, cerca del Sol, en Musicosmos o en Guardianes.`); return; }
    setOn(!on);
    if (on) toast('⚡ Hipervelocidad: avanza con W (o el joystick). Gasta energía solo mientras te mueves.', 3000);
  }
  function paint(note) {
    const v = Math.round(val);
    if (v !== shown) { shown = v; const f = $('hyper-fill'); if (f) f.style.width = v + '%'; }
    const box = $('hyper-box'); if (box) box.classList.toggle('low', val < 15);
    const n = $('hyper-note'); if (n && n.textContent !== note) n.textContent = note;
  }
  function guardar() {
    if (Math.abs(val - saved) >= 1 || (val !== saved && (val === 0 || val === 100))) { saved = val; try { localStorage.setItem(LS, val.toFixed(1)); } catch (e) {} }
  }

  // Guardianes 2 → KP → pulso ENERGIA (lo entrega onKpEvent o el canal entre pestañas)
  window._energiaPulso = (valor, origen) => {
    const v = Number(valor);
    if (isFinite(v) && v > val) { val = clamp(v, 0, 100); saved = -1; guardar(); toast(`⚡ Energía recargada${origen ? ' desde ' + String(origen).slice(0, 12) : ''}: ${Math.round(val)} %`); }
  };
  try { const bc = new BroadcastChannel('kp-universos'); bc.addEventListener('message', e => { const m = e.data || {}; if (m.type === 'ENERGIA') window._energiaPulso(m.valor, m.origen); }); } catch (e) {}
  // otra pestaña (Musicosmos) gastó o recargó
  addEventListener('storage', e => { if (e.key === LS) { const v = leer(); if (v != null) { val = saved = v; } } });

  function montar() {
    const b = $('btn-hyper'); if (!b) return false;
    b.addEventListener('click', e => { e.stopPropagation(); b.blur(); toggle(); });
    addEventListener('keydown', e => {
      if (e.key.toLowerCase() !== 'f' || e.repeat) return;
      const a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
      if (window._swfPlanoAbierto && window._swfPlanoAbierto()) return;
      if ($('hyper-box').style.display === 'flex') toggle();
    });
    return true;
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const box = $('hyper-box'), cam = window._cam; if (!box || !cam) return;
    // aparece con KP conectado (o huevo cargado): es cuando el universo se recorre en vuelo libre
    const listo = !!(window._CEGG || window._kpLive || window._kpNube);
    if (listo && box.style.display !== 'flex') {
      box.style.display = 'flex';
      if (primera) { primera = false; toast('🌌 Killer Pendiente conectado: ya puedes volar. En el horizonte te esperan los paneles de Durakinesis · ⚡ hipervelocidad (F) gasta la energía de Musicosmos.', 7000); }
    }
    if (!listo) { if (on) setOn(false); return; }

    const moving = !!window._camMoving;
    let note = '';
    if (on && moving) {
      val = Math.max(0, val - DRAIN * dt); note = 'hipervelocidad';
      if (val <= 0) { setOn(false); toast('⚡ Sin energía: la hipervelocidad se apagó. Recarga quieto, cerca del Sol, en Musicosmos o en Guardianes.'); }
    } else if (val < 100) {
      const sol = (window._universeGroup && window._universeGroup.position) || { x: 0, y: 0, z: 0 };
      const d = Math.hypot(cam.position.x - sol.x, cam.position.y - sol.y, cam.position.z - sol.z);
      if (d < SUN_R) { val = Math.min(100, val + SUN_RATE * (1 - d / SUN_R * 0.6) * dt); note = 'cargando en el Sol…'; }
      else if (!moving) { val = Math.min(100, val + REST * dt); note = 'en reposo: recuperando'; }
    }
    if (!note && val < 15) note = 'baja: descansa o acércate al Sol';
    paint(note); guardar();

    // la vista se abre al ir rápido
    if (on && moving) {
      if (cam.fov < FOV_HYPER - 0.1) { cam.fov += (FOV_HYPER - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
      fovRaised = true;
    } else if (fovRaised) {
      cam.fov += (FOV0 - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix();
      if (Math.abs(cam.fov - FOV0) < 0.1) { cam.fov = FOV0; cam.updateProjectionMatrix(); fovRaised = false; }
    }
  }

  const start = () => { if (!montar()) return setTimeout(start, 300); paint(''); requestAnimationFrame(loop); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
