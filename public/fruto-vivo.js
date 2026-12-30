/* ════════════════════════════════════════════════════════════════════════════
   EL FRUTO VIVO · el cuerpo de la Música de las Esferas, dentro del cosmos
   © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md
   ----------------------------------------------------------------------------
   Es la misma animación de las Esferas (orquesta/harmonia.js): el disco de la partitura, la raíz
   de doce notas y los granos que forman el fénix, la dragona, el lobo… Vive bajo el Sol, al otro
   extremo del árbol del búho. Se dibuja en 3D con la cámara del cosmos: los planetas pasan por delante.

     DUERME     sin mirarlo no existe: ni se descarga ni gasta un cuadro
     DESPIERTA  cuando la mirada se acerca: se descarga y arma sus figuras de a una, sin dibujar
     VIVE       al entrar en pantalla aparece de a poco. Lejos lleva menos granos; si el equipo sufre, menos aún

     const q = crearFruto({ THREE, camera, renderer, tactil, partitura });   composer.insertPass(q.crearPase(RenderPass), 1)
     q.cuadro(dt, { cerca, ve, brillo })       cerca: que despierte · ve: que se dibuje · brillo: 0..1
   ════════════════════════════════════════════════════════════════════════════ */
const guion = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL(src, import.meta.url).href; s.onload = ok; s.onerror = no; document.head.append(s); });
const FORMAS = ['nebulosa', 'fenix', 'dragon', 'hijo', 'esfera', 'polvo', 'lobo', 'galaxia', 'flor', 'caracola', 'lunas', 'umbral', 'eneagrama', 'solidos', 'arbol'];

export function crearFruto({ THREE, camera, renderer, tactil, partitura, centro, escala = 26, fuerza = .5 }) {
  const NP = tactil ? 15000 : 64000, cam = new THREE.PerspectiveCamera(), base = new THREE.Group(), inv = new THREE.Matrix4(), v = new THREE.Vector3(), tam = new THREE.Vector2();
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false; base.position.copy(centro); base.scale.setScalar(escala); base.rotation.order = 'YXZ';
  let H = null, pase = null, pide = null, mats = [], uTrazo = [], luz = 0, px = 0, giro = null, cola = [], calidad = 1, lento = 0, listo = false, tarea = 0;

  function cargar() {
    return pide || (pide = (async () => {
      if (!window.Motor) await guion('orquesta/motor.js'); if (!window.Harmonia) await guion('orquesta/harmonia.js');
      const papel = { clientWidth: 2, clientHeight: 2, width: 2, height: 2, addEventListener() {}, getContext: () => null };
      H = window.Harmonia.crear(THREE, papel, { presta: true, quieto: true, sinAuroras: true, granos: NP, notas: tactil ? 2500 : 7000 }); H.sin = true;
      H.esc.remove(H.cielo); H.cielo.geometry.dispose(); H.cielo.material.dispose();
      H.esc.traverse((o) => { if (o.material && !mats.includes(o.material)) { const m = o.material; m.depthTest = true; m.blendSrc = THREE.ConstantAlphaFactor; m.blendAlpha = 0; mats.push(m); } });
      pase.scene = H.esc; cola = FORMAS.slice();
    })().catch((e) => { console.warn('Fruto', e); H = null; setTimeout(() => { pide = null; }, 20000); }));
  }
  // cada figura son miles de granos por calcular: una por vez, en los ratos libres
  function preparar() {
    if (tarea || !cola.length) { listo = listo || !cola.length || cola.length < FORMAS.length - 3; return; }
    const f = () => { tarea = 0; H.prepara(cola.shift()); }; tarea = window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 60);
  }
  function mirarse(dt) {                                              // da la cara a quien lo mira, y desde arriba se inclina como una flor hacia el Sol
    v.copy(camera.position).sub(centro).normalize(); const y = Math.atan2(v.x, v.z), e = Math.asin(THREE.MathUtils.clamp(v.y, -1, 1)), x = -Math.max(0, e - .30) * .86;
    if (giro === null) { giro = y; base.rotation.x = x; } const f = 1 - Math.exp(-dt * 1.3); giro += Math.atan2(Math.sin(y - giro), Math.cos(y - giro)) * f; base.rotation.y = giro; base.rotation.x += (x - base.rotation.x) * f; base.updateMatrixWorld(true);
  }
  function camara() {                                                 // la misma cámara, vista desde el espacio propio del fruto: por eso la profundidad calza
    camera.updateMatrixWorld(); inv.copy(base.matrixWorld).invert(); cam.matrixWorld.multiplyMatrices(inv, camera.matrixWorld); cam.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, base.matrixWorld);
    cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); cam.position.setFromMatrixPosition(cam.matrixWorld);
  }

  return {
    centro, base, cuerpo: () => H,
    crearPase(RenderPass) { pase = new RenderPass(new THREE.Scene(), cam); pase.clear = false; pase.enabled = false; return pase; },
    cuadro(dt, { cerca, ve, brillo = 1 }) {
      if (!cerca) { pase.enabled = false; luz = 0; giro = null; return; }
      cargar(); if (!H) return; preparar();
      if (!ve || !listo) { pase.enabled = false; luz = 0; return; }
      luz += (brillo - luz) * (1 - Math.exp(-dt * 1.6)); pase.enabled = luz > .012; if (!pase.enabled) return;
      renderer.getDrawingBufferSize(tam); if (px !== tam.x * 1e5 + tam.y) { px = tam.x * 1e5 + tam.y; H.fija(tam.x, tam.y); }
      const d = camera.position.distanceTo(centro), k = Math.min(1, 19 * escala / d);   // 19: la distancia de la cámara propia de las Esferas; ahí todo mide lo que debe
      if (dt > .034) lento++; else lento = Math.max(0, lento - .5); if (lento > 40 && calidad > .3) { calidad *= .75; lento = 0; }
      H.granos.setDrawRange(0, Math.floor(NP * Math.max(.25, Math.min(1, k * 1.25)) * calidad));
      const p = partitura(); H.pinta(dt, p && p.C, p ? p.seg : 0, !!p && p.son);
      H.punto.value = tam.y * .0088 * escala * Math.tan(Math.PI / 9) / Math.tan(camera.fov * Math.PI / 360);
      H.fino.value = Math.max(.35, k); H.hilo.value = Math.max(1, 900 / tam.y) * Math.max(.4, k);
      const b = luz * fuerza * (.55 + .45 * k); mats.forEach((m) => { m.blendAlpha = b; }); H.figura.children.forEach((x) => { x.material.blendAlpha = b * .2; }); H.cuerdas.material.blendAlpha = H.cabezas.material.blendAlpha = b * .6; H.savia.material.blendAlpha = b * Math.min(.55, k * k * .6);   // de lejos la savia se junta en pocos píxeles: menos luz por grano
      mirarse(dt); camara();
    },
    estado: () => ({ cargado: !!H, listo, vive: !!pase && pase.enabled, luz, calidad, granos: H ? H.granos.drawRange.count : 0, ...(H ? H.estado() : {}) })
  };
}
