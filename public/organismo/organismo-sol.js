/* Organismo del Ser — panel flotando sobre el sol (Chamalanquimyst Labs · Three.js)
 *
 * Muestra, anclado sobre el sol de tu universo 3D, el árbol ideal y el árbol de hoy, uno al lado del otro.
 * Requiere arbol.js cargado antes (define window.OrganismoArbol).
 *
 *   <script src="organismo/arbol.js"></script>
 *   import { crearPanelSol } from './organismo/organismo-sol.js';
 *   const panel = crearPanelSol({ THREE, camera, renderer, sol: solMesh, wsUrl: 'wss://tu-relay.onrender.com/organismo' });
 *   // en tu loop de animación:
 *   panel.update();
 *
 * Fuentes de datos, en orden:
 *   1. WebSocket (wsUrl): mensajes JSON con el reporte {organismo:{actual, ideal, indice, edad, ...}}
 *   2. localStorage 'organismo.reporte': lo escribe la app Organismo si vive en el mismo dominio
 *   3. panel.actualizar(reporte): llamada directa desde tu código (por ejemplo, al leer el .cegg)
 */
export function crearPanelSol({ THREE, camera, renderer, sol, alto = 1.25, wsUrl = null, estado = null, alClic = null }) {
  const Arbol = window.OrganismoArbol;
  if (!Arbol) throw new Error('Carga arbol.js antes de organismo-sol.js');
  const host = renderer.domElement.parentElement;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

  if (!document.getElementById('organismo-sol-css')) {
    const css = document.createElement('style'); css.id = 'organismo-sol-css';
    css.textContent = `
.organismo-panel{position:absolute;left:0;top:0;z-index:20;width:min(440px,86vw);padding:10px;border-radius:20px;
 background:rgba(12,26,19,.72);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(232,178,61,.45);
 color:#e5eee1;font:13px/1.4 Figtree,system-ui,sans-serif;box-shadow:0 0 40px rgba(232,178,61,.25);cursor:pointer;transition:width .35s}
.organismo-panel.grande{width:min(860px,94vw)}
.organismo-panel .op-duo{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.organismo-panel canvas{width:100%;height:240px;display:block;border-radius:14px;background:rgba(0,0,0,.18);color:#e5eee1}
.organismo-panel.grande canvas{height:480px}
.organismo-panel .op-pie{display:flex;justify-content:space-between;gap:8px;margin-top:6px;padding:0 4px}
.organismo-panel .op-pie b{color:#e8b23d;font-size:18px}
.organismo-panel .op-vacio{padding:18px;text-align:center;opacity:.8}`;
    document.head.appendChild(css);
  }

  const panel = document.createElement('div');
  panel.className = 'organismo-panel';
  panel.setAttribute('role', 'img');
  panel.setAttribute('aria-label', 'Árbol ideal y árbol de hoy');
  panel.innerHTML = '<div class="op-duo"><canvas></canvas><canvas></canvas></div><div class="op-pie"><span><b class="op-i">–</b> índice</span><span class="op-t"></span></div><div class="op-vacio" hidden>Responde el cuestionario del Organismo para ver tu árbol.</div>';
  host.appendChild(panel);
  const [cvI, cvH] = panel.querySelectorAll('canvas');
  const vacio = panel.querySelector('.op-vacio'), duo = panel.querySelector('.op-duo');
  let st = null;

  function dibujar() {
    const ok = st && st.actual && st.ideal;
    vacio.hidden = !!ok; duo.hidden = !ok;
    if (!ok) return;
    Arbol.draw(cvI, st.ideal, { titulo: 'Ideal', etiquetas: panel.classList.contains('grande'), edad: 1, energia: .8 });
    Arbol.draw(cvH, st.actual, { titulo: 'Hoy', etiquetas: panel.classList.contains('grande'), edad: st.edad == null ? 1 : st.edad });
    panel.querySelector('.op-i').textContent = st.indice != null ? st.indice : '–';
    panel.querySelector('.op-t').textContent = st.arquetipo ? `${st.arquetipo} · ${({ buho: 'búho', colibri: 'colibrí', alondra: 'alondra' })[st.cronotipo] || ''}` : '';
  }
  function actualizar(r) { if (!r) return; st = r.organismo || r; dibujar(); }

  // fuente 2: localStorage (misma app, mismo dominio)
  const leerLocal = () => { try { const r = JSON.parse(localStorage.getItem('organismo.reporte')); if (r) actualizar(r); } catch (e) { } };
  leerLocal();
  const onStorage = e => { if (e.key === 'organismo.reporte') leerLocal(); };
  addEventListener('storage', onStorage);
  if (estado) actualizar(estado);

  // fuente 1: WebSocket (puente Python o relay)
  let ws = null, retry = 0, vivo = true;
  function conectar() {
    if (!wsUrl || !vivo) return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = ev => { try { const j = JSON.parse(ev.data); if (j.organismo || j.actual) actualizar(j); } catch (e) { } };
      ws.onopen = () => { retry = 0; };
      ws.onclose = () => { if (vivo) setTimeout(conectar, Math.min(30000, 1000 * 2 ** retry++)); };
    } catch (e) { }
  }
  conectar();

  panel.addEventListener('click', () => { if (alClic) alClic(st); else { panel.classList.toggle('grande'); dibujar(); } });

  // anclaje sobre el sol, cada frame
  const v = new THREE.Vector3(), caja = new THREE.Box3(), tam = new THREE.Vector3();
  let radio = null;
  function update() {
    if (radio == null) { caja.setFromObject(sol); caja.getSize(tam); radio = Math.max(tam.x, tam.y, tam.z) / 2 || 1; }
    sol.getWorldPosition(v); v.y += radio * alto; v.project(camera);
    const visible = v.z < 1 && Math.abs(v.x) < 1.3 && Math.abs(v.y) < 1.3;
    panel.style.display = visible ? '' : 'none';
    if (!visible) return;
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    panel.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`;
  }
  function destruir() { vivo = false; if (ws) ws.close(); removeEventListener('storage', onStorage); panel.remove(); }
  return { panel, update, actualizar, destruir };
}
