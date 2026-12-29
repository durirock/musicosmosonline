/* ══════════════════════════════════════════════════════════════════════════
   umbral.js · la luz que une dos mundos
   © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · ver AUTORIA.md
   ──────────────────────────────────────────────────────────────────────────
   El mundo que se deja sube hasta un color incandescente (portal.js) y guarda ese mismo color.
   Este archivo, al principio del <head> del mundo que llega, lo pinta antes que cualquier otra cosa:
   el cambio de página ocurre dentro de la luz y no se ve. Después la luz se degrada hasta el lugar:
   la retira portal.js cuando la escena está lista o, en los mundos que no lo usan, este mismo archivo.
       <script src="umbral.js"></script>
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.Umbral) return;
  let marco = true; try { marco = window.self !== window.top; } catch (_) {}
  const raiz = document.documentElement, CLAVE = 'cml_luz';
  const U = window.Umbral = {
    nodo: null, activo: false,
    guardar(luz) { try { sessionStorage.setItem(CLAVE, JSON.stringify({ luz, t: Date.now() })); } catch (_) {} },
    poner(luz, op) {
      if (!U.nodo) { U.nodo = document.createElement('div'); U.nodo.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;opacity:0'; raiz.appendChild(U.nodo); }
      U.nodo.style.transition = 'none'; U.nodo.style.display = 'block'; U.nodo.style.background = luz; U.nodo.style.opacity = op; return U.nodo;
    },
    // de la luz al lugar: rápido al principio, muy lento al final
    degradar(ms) {
      if (!U.activo) return; U.activo = false; const n = U.nodo; ms = ms || 2400;
      requestAnimationFrame(() => requestAnimationFrame(() => { n.style.transition = 'opacity ' + ms + 'ms cubic-bezier(.3,.1,.25,1)'; n.style.opacity = 0; setTimeout(() => { if (!U.activo) n.style.display = 'none'; }, ms + 100); }));
    }
  };
  if (marco) return;
  let g = null; try { g = JSON.parse(sessionStorage.getItem(CLAVE)); sessionStorage.removeItem(CLAVE); } catch (_) {}
  if (!g || !g.luz || Date.now() - g.t > 20000 || /[?&]salto=/.test(location.search)) return;
  U.activo = true; U.poner(g.luz, 1);
  addEventListener('load', () => setTimeout(() => { if (!window.Portal) U.degradar(); }, 500));
  setTimeout(() => U.degradar(), 9000);                                                     // respaldo: nunca dejar a nadie dentro de la luz
})();
