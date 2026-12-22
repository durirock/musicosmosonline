/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md */
// cosmos-musicosmos.js — Musicosmos lee el cosmos ordenado en el Constelador (cosmos-registro.js).
//
//  · Cada púlsar sembrado aparece en su coordenada y suena al acercarte (igual que los púlsares MP3).
//  · Si su audio vive en otro dispositivo, aparece como un fantasma tenue con su nombre y,
//    al llegar, avisa dónde está («el audio está en «Celular»»).
//  · Los satélites giran de verdad alrededor de su centro; las nebulosas muestran su nombre.
//  · Cualquier cambio en el Constelador (mover, agrupar, borrar) se ve aquí en vivo.
//  · Botón ◈ junto a las coordenadas: la carpeta de respaldo, igual que en Kairós.
//    Si ya tenías «Carpeta de Musicosmos» (jams y mapa), se usa esa misma.
//  · Llegada directa: index.html?pos=x,y,z
(function () {
  'use strict';
  const R = window.CosmosRegistro; if (!R) return;
  const M = { vivos: new Map(), fantasmas: new Map(), nebs: new Map(), avisados: new Set(), datos: new Map(), tex: null };
  const listo = () => typeof scene !== 'undefined' && scene && typeof avatarObject !== 'undefined' && avatarObject &&
    typeof audioContext !== 'undefined' && audioContext && typeof audioListener !== 'undefined' && audioListener &&
    typeof RadioNebula !== 'undefined' && typeof gestorDePulsares !== 'undefined';

  // ── la carpeta: si Musicosmos ya tenía una (pestaña Sesión), se adopta ──
  function carpetaDeSesion() {
    return new Promise((ok) => {
      try {
        const rq = indexedDB.open('musicosmosSession', 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
        rq.onerror = () => ok(null);
        rq.onsuccess = () => { try { const g = rq.result.transaction('kv', 'readonly').objectStore('kv').get('jamDir'); g.onsuccess = () => ok(g.result || null); g.onerror = () => ok(null); } catch (e) { ok(null); } };
      } catch (e) { ok(null); }
    });
  }

  // ── botones junto a las coordenadas ──
  const css = document.createElement('style');
  css.textContent = `
    #cosmosBar{display:flex;gap:6px;align-items:stretch}
    #cosmosBar button,#cosmosBar a{background:rgba(0,0,0,.7);border:1px solid rgba(98,215,255,.35);color:#c7e5ff;border-radius:5px;padding:0 10px;
      font:11px Orbitron,sans-serif;cursor:pointer;text-decoration:none;display:flex;align-items:center;white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis}
    #cosmosBar .ok{border-color:rgba(98,255,176,.45);color:#b9ffe0}
    #cosmosBar .pide{border-color:#ffc870;color:#ffe2b0;animation:cosmosLatir 2.4s infinite}
    @keyframes cosmosLatir{50%{box-shadow:0 0 0 3px rgba(255,200,112,.2)}}
    #cosmosAviso{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:3000;background:rgba(6,16,32,.94);border:1px solid #ffc870;
      color:#ffe2b0;border-radius:12px;padding:10px 16px;font:13px sans-serif;max-width:80vw;text-align:center;opacity:0;transition:opacity .6s;pointer-events:none}
    #cosmosAviso.on{opacity:1}
    #cosmosAviso b{color:#fff}`;
  document.head.appendChild(css);
  function montarBotones() {
    if (document.getElementById('cosmosBar')) return;
    const bar = document.createElement('div'); bar.id = 'cosmosBar';
    const b = document.createElement('button'); b.id = 'cosmosBoveda';
    const a = document.createElement('a'); a.href = 'constelador.html'; a.target = '_blank'; a.textContent = '◈ Constelador'; a.title = 'Sembrar audios en coordenadas y ordenar el cosmos';
    bar.append(b, a);
    const cb = document.getElementById('coordBar');
    if (cb) cb.appendChild(bar);
    else { bar.style.cssText = 'position:fixed;left:10px;bottom:70px;z-index:160;height:30px'; document.body.appendChild(bar); }
    R.botonBoveda(b);
  }
  function aviso(html, ms) {
    let el = document.getElementById('cosmosAviso');
    if (!el) { el = document.createElement('div'); el.id = 'cosmosAviso'; document.body.appendChild(el); }
    el.innerHTML = html; el.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => el.classList.remove('on'), ms || 5000);
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

  // ── texturas y etiquetas ──
  function brillo() {
    if (M.tex) return M.tex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (M.tex = new THREE.CanvasTexture(c));
  }
  function etiqueta(t, hue, op) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '600 30px Orbitron, sans-serif';
    const w = Math.ceil(g.measureText(t).width) + 20; c.width = w; c.height = 44; g.font = '600 30px Orbitron, sans-serif';
    g.fillStyle = `hsl(${hue},85%,78%)`; g.fillText(t, 10, 32);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: op == null ? .7 : op }));
    s.scale.set(w * 0.9, 40, 1); return s;
  }
  const quitar = (o) => { if (!o) return; scene.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map && x.material.map !== M.tex) x.material.map.dispose(); x.material.dispose(); } }); };

  // ── púlsar que suena (mismo motor que «Forjar Púlsar MP3») ──
  function crearVivo(o, blob) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => { });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(); audio.crossOrigin = 'anonymous'; audio.loop = true;
    const an = audioContext.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = 0.75;
    const pa = new THREE.PositionalAudio(audioListener); pa.setRefDistance(40); pa.setRolloffFactor(1.0); pa.setMaxDistance(3000);
    const neb = new RadioNebula(scene, new THREE.Vector3().fromArray(o.pos), an, GALAXY_PULSAR_CONFIG, 'mp3', false);
    neb.particlesObject.add(pa);
    const lab = etiqueta('♪ ' + o.nombre, o.hue, .55); lab.position.set(0, 70, 0); neb.particlesObject.add(lab);
    const gid = 'cosmos_' + o.id;   // no empieza con «user_»: no se duplica en musicosmos-mapa.json
    gestorDePulsares.activos[gid] = { id: gid, nebula: neb, audio, analyser: an, positionalAudio: pa, url, tiempoGuardado: 0, mediaSource: null, isLoaded: false, isPlaying: false, cosmos: o.id };
    M.vivos.set(o.id, { gid, url, lab, sello: o.nombre + '|' + o.hue });
  }
  function quitarVivo(id) {
    const v = M.vivos.get(id); if (!v) return;
    const p = gestorDePulsares.activos[v.gid];
    if (p) {
      try { p.audio.pause(); p.audio.src = ''; } catch (e) { }
      try { p.nebula.particlesObject.remove(v.lab); v.lab.material.map.dispose(); v.lab.material.dispose(); } catch (e) { }
      try { p.nebula.dispose(); } catch (e) { }
      if (gestorDePulsares.pulsarAudible === p) gestorDePulsares.pulsarAudible = null;
      delete gestorDePulsares.activos[v.gid];
    }
    try { URL.revokeObjectURL(v.url); } catch (e) { }
    M.vivos.delete(id);
  }
  // ── fantasma: el púlsar cuyo audio vive en otro dispositivo ──
  function crearFantasma(o) {
    const g = new THREE.Group();
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo(), color: new THREE.Color().setHSL(o.hue / 360, .7, .6), transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(110); g.add(s);
    const donde = (o.dispositivo && o.dispositivo.nombre) || 'otro dispositivo';
    const l = etiqueta(`◌ ${o.nombre} · en «${donde}»`, 38, .5); l.position.set(0, 80, 0); g.add(l);
    g.position.fromArray(o.pos); scene.add(g);
    M.fantasmas.set(o.id, { g, s, sello: o.nombre + '|' + o.hue + '|' + donde });
  }
  function quitarFantasma(id) { const f = M.fantasmas.get(id); if (f) { quitar(f.g); M.fantasmas.delete(id); } }

  // ── leer el registro y reflejarlo ──
  let ocupado = false, otraVez = false;
  async function reflejar() {
    if (ocupado) { otraVez = true; return; }
    ocupado = true;
    try {
      const xs = await R.listar(), tengo = await R.conAudio();
      M.datos = new Map(xs.map((o) => [o.id, o]));
      const vistos = new Set();
      for (const o of xs) {
        vistos.add(o.id);
        if (o.tipo === 'nebulosa') {
          const n = M.nebs.get(o.id), sello = o.nombre + '|' + o.hue;
          if (n && n.sello !== sello) { quitar(n.l); M.nebs.delete(o.id); }
          if (!M.nebs.has(o.id)) { const l = etiqueta('◇ ' + o.nombre, o.hue, .45); l.scale.multiplyScalar(2.2); scene.add(l); M.nebs.set(o.id, { l, sello }); }
          M.nebs.get(o.id).l.position.set(o.pos[0], o.pos[1] + 260, o.pos[2]);
          continue;
        }
        const suena = !!(o.archivo && tengo.has(o.id));
        if (suena) {
          quitarFantasma(o.id);
          const v = M.vivos.get(o.id);
          if (v && v.sello !== o.nombre + '|' + o.hue) quitarVivo(o.id);
          if (!M.vivos.has(o.id)) { const b = await R.audio(o.id); if (b) crearVivo(o, b); }
          const p = M.vivos.get(o.id) && gestorDePulsares.activos[M.vivos.get(o.id).gid];
          if (p) { p.nebula.initialStaticPosition.fromArray(o.pos); if (!o.orbita) p.nebula.orbitCenter.fromArray(o.pos); }
        } else {
          quitarVivo(o.id);
          const f = M.fantasmas.get(o.id), donde = (o.dispositivo && o.dispositivo.nombre) || 'otro dispositivo';
          if (f && f.sello !== o.nombre + '|' + o.hue + '|' + donde) quitarFantasma(o.id);
          if (!M.fantasmas.has(o.id)) crearFantasma(o);
          if (!o.orbita) M.fantasmas.get(o.id).g.position.fromArray(o.pos);
        }
      }
      for (const id of [...M.vivos.keys()]) if (!vistos.has(id)) quitarVivo(id);
      for (const id of [...M.fantasmas.keys()]) if (!vistos.has(id)) quitarFantasma(id);
      for (const id of [...M.nebs.keys()]) if (!vistos.has(id)) { quitar(M.nebs.get(id).l); M.nebs.delete(id); }
    } catch (e) { console.warn('[Cosmos]', e); }
    finally { ocupado = false; if (otraVez) { otraVez = false; reflejar(); } }
  }

  // ── cada cuadro: órbitas reales, fantasmas que respiran, aviso al llegar ──
  const posDe = (id) => {
    const v = M.vivos.get(id), p = v && gestorDePulsares.activos[v.gid];
    if (p) return p.nebula.orbitCenter;
    const f = M.fantasmas.get(id); if (f) return f.g.position;
    const o = M.datos.get(id); return o ? new THREE.Vector3().fromArray(o.pos) : null;
  };
  function cuadro() {
    requestAnimationFrame(cuadro);
    const t = performance.now() / 1000;
    for (const o of M.datos.values()) {
      if (!o.orbita) continue;
      const c = posDe(o.orbita.centro); if (!c) continue;
      const cdat = M.datos.get(o.orbita.centro), dy = cdat ? o.pos[1] - cdat.pos[1] : 0;
      const a = (o.orbita.fase || 0) + t * (o.orbita.vel || 0.02), r = o.orbita.radio || 450;
      const x = c.x + Math.cos(a) * r, y = c.y + dy, z = c.z + Math.sin(a) * r;
      const v = M.vivos.get(o.id), p = v && gestorDePulsares.activos[v.gid];
      if (p) p.nebula.orbitCenter.set(x, y, z);
      const f = M.fantasmas.get(o.id); if (f) f.g.position.set(x, y, z);
    }
    for (const [id, f] of M.fantasmas) {
      f.s.material.opacity = .25 + .12 * Math.sin(t * 1.3 + id.length);
      const d = avatarObject.position.distanceTo(f.g.position);
      if (d < 260 && !M.avisados.has(id)) {
        M.avisados.add(id);
        const o = M.datos.get(id) || {};
        aviso(`◌ <b>${esc(o.nombre)}</b> está aquí, pero su audio vive en «${esc((o.dispositivo || {}).nombre || 'otro dispositivo')}».<br>Ábrelo desde ese dispositivo para escucharlo${o.mensaje ? `<br><i>${esc(o.mensaje)}</i>` : ''}`, 7000);
      } else if (d > 600) M.avisados.delete(id);
    }
  }

  // ── llegada junto a un púlsar: ?pos=x,y,z desde el Constelador, o en vivo por el canal «musicosmos-ir» ──
  function irA(v, id) {
    // si el púlsar ya está en escena, se llega a su posición actual (los satélites giran)
    const p = id && posDe(id); if (p) v = [p.x, p.y, p.z];
    avatarObject.position.set(v[0], v[1] + 30, v[2] + 240);   // dentro de la zona audible, mirando al púlsar
    if (typeof updateCameraPosition === 'function') updateCameraPosition();
    try { if (audioContext && audioContext.state === 'suspended') audioContext.resume(); } catch (e) { }
  }
  function llegada() {
    const qs = new URLSearchParams(location.search), q = qs.get('pos'); if (!q) return;
    const v = q.split(',').map(Number); if (v.length !== 3 || v.some(isNaN)) return;
    irA(v, qs.get('cosmos'));
  }
  let canalIr = null; try { canalIr = new BroadcastChannel('musicosmos-ir'); } catch (e) { }
  if (canalIr) canalIr.onmessage = (e) => {
    const d = e.data || {}; if (d.tipo !== 'ir' || !Array.isArray(d.pos) || !listo()) return;
    irA(d.pos, d.id);
    const o = M.datos.get(d.id);
    aviso(`◎ Llegaste junto a <b>${esc(o ? o.nombre : 'el púlsar')}</b>`, 3500);
    canalIr.postMessage({ tipo: 'aqui', nonce: d.nonce, app: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches });
  };

  function arrancar() {
    if (!listo()) return setTimeout(arrancar, 300);
    montarBotones();
    R.iniciar({ adoptar: carpetaDeSesion }).then(reflejar);
    R.alCambiar(() => { clearTimeout(arrancar.t); arrancar.t = setTimeout(reflejar, 80); });
    setTimeout(llegada, 900);
    requestAnimationFrame(cuadro);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
