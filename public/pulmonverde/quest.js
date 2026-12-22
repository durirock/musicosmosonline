/* ═══════════════════════════════════════════════════════════════════════════
   Pulmón Verde · la primera quest: cerrar los tres alvéolos
   © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs
   ───────────────────────────────────────────────────────────────────────────
   Al entrar al planeta aparece la quest (una vez por visita; ◈ la vuelve a abrir).
   Tres bosques, tres alvéolos de un mismo pulmón. Cada uno necesita un portón y un cerco.
   Lo que se nutre para estos objetivos va completo a ellos (ver ../nutrir/config.js:
   objetivos «portones-alveolos» y «cercos-alveolos»). El avance se lee de la nube de Nutrir.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  const ALV = [
    { id: 'lenca', es: 'Lenca · Metri', en: 'Lenca · Metri', col: '#5dffa0' },
    { id: 'puelo', es: 'Puelo', en: 'Puelo', col: '#7ff0d0' },
    { id: 'curarrehue', es: 'Añihuarraqui', en: 'Añihuarraqui', col: '#c8ff6a' }
  ];
  const TXT = {
    es: {
      tag: 'La primera quest', titulo: 'Cerrar los tres alvéolos',
      a: 'Tres bosques del sur de Chile respiran como un solo pulmón. En uno ya entraron a cortar árboles.',
      b: 'Un bosque sin cerco es un pulmón abierto a la herida. Con un portón y un cerco, cada alvéolo puede volver a respirar tranquilo, y los árboles viejos seguir en pie para quienes vienen.',
      c: 'Donde estés, puedes ser parte: cada aporte para esta quest va completo a ella.',
      porton: 'portón', cerco: 'cerco', nPorton: '◈ nutrir un portón', nCerco: '◈ nutrir un cerco', mirar: '◌ ver los bosques',
      nota: 'La fundación Pulmón Verde todavía no está constituida. Mientras nace, los bosques y los aportes los resguarda Chamalnquimyst Labs, a la vista en las cuentas claras.',
      falta: 'por cerrar', listo: 'cerrado'
    },
    en: {
      tag: 'The first quest', titulo: 'Close the three alveoli',
      a: 'Three forests in southern Chile breathe like a single lung. Someone has already come into one to cut down trees.',
      b: 'A forest without a fence is a lung left open to harm. With a gate and a fence, each alveolus can breathe in peace again, and the old trees can keep standing for those still to come.',
      c: 'Wherever you are, you can be part of it: every gift for this quest goes entirely to it.',
      porton: 'gate', cerco: 'fence', nPorton: '◈ nourish a gate', nCerco: '◈ nourish a fence', mirar: '◌ see the forests',
      nota: 'The Pulmón Verde foundation is not yet incorporated. Until it is born, the forests and the gifts are held by Chamalnquimyst Labs, in plain sight in the open accounts.',
      falta: 'to close', listo: 'closed'
    }
  };
  let L = 'es'; try { L = localStorage.getItem('cml_idioma') || ((navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en'); } catch (_) {}
  const NUTRIR = '../nutrir/';

  const css = document.createElement('style');
  css.textContent = `
  #quest{position:fixed;inset:0;z-index:2147483100;display:none;align-items:safe center;overflow-y:auto;justify-content:center;padding:18px;background:radial-gradient(circle at 50% 40%,rgba(3,30,16,.5),rgba(0,6,3,.94) 72%);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  #quest.si{display:flex}
  #quest .q{max-width:560px;width:100%;text-align:center;color:#eafff1;font-family:'Cormorant Garamond',Georgia,serif;animation:qa 1s ease both}
  #quest .tag{font:600 11px 'Space Mono',ui-monospace,monospace;letter-spacing:.3em;text-transform:uppercase;color:#7dffb0;opacity:.85}
  #quest h2{font-weight:400;font-size:clamp(30px,7vw,44px);margin:.15em 0 .3em}
  #quest p{font-size:clamp(17px,4vw,20px);line-height:1.45;margin:.45em auto;max-width:30em;color:#d6f3e1}
  #quest p.b{color:#a9d3b9;font-style:italic}
  #quest .pulmon{display:flex;justify-content:center;gap:clamp(10px,4vw,28px);margin:20px 0 8px}
  #quest .alv{width:clamp(92px,26vw,128px);text-align:center}
  #quest .bola{position:relative;width:100%;aspect-ratio:1;border-radius:50%;margin:0 auto 6px;border:1px solid var(--c);background:radial-gradient(circle at 50% 60%,color-mix(in srgb,var(--c) 30%,transparent),transparent 70%);animation:respira 10s ease-in-out infinite;animation-delay:var(--d)}
  #quest .bola svg{position:absolute;inset:16%;width:68%;height:68%}
  #quest .alv b{display:block;font-weight:500;font-size:16px}
  #quest .alv small{font:11px 'Space Mono',monospace;color:#9fc7af;letter-spacing:.08em}
  #quest .barra{height:4px;border-radius:2px;background:rgba(255,255,255,.1);overflow:hidden;margin:4px 6px 0}
  #quest .barra i{display:block;height:100%;width:var(--p,0%);background:var(--c);box-shadow:0 0 8px var(--c);transition:width 1.4s ease}
  #quest .acc{display:flex;gap:9px;justify-content:center;flex-wrap:wrap;margin-top:18px}
  #quest .acc a,#quest .acc button{min-height:48px;padding:0 18px;border-radius:24px;border:1px solid rgba(125,255,176,.35);background:rgba(0,0,0,.35);color:#eafff1;font:600 12.5px 'Space Mono',ui-monospace,monospace;letter-spacing:.1em;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
  #quest .acc a.luz{border:0;color:#021a0c;background:radial-gradient(120% 180% at 50% 0%,#eaffc2 0%,#7dffb0 45%,#2fd17a 100%);box-shadow:0 6px 24px rgba(60,255,140,.3)}
  #quest .nota{margin-top:16px;font:italic 13.5px Georgia,serif;color:#8fb9a0;max-width:34em}
  #quest .arriba{position:fixed;top:12px;right:12px;display:flex;gap:8px;z-index:3}
  #quest .arriba button{min-width:44px;height:40px;border-radius:20px;border:1px solid rgba(125,255,176,.3);background:rgba(0,0,0,.35);color:#eafff1;font:600 12px 'Space Mono',monospace;cursor:pointer}
  #quest-abrir{position:fixed;left:12px;top:12px;z-index:2147483050;width:42px;height:42px;border-radius:50%;border:1px solid rgba(125,255,176,.45);background:rgba(2,18,10,.55);color:#bfffd5;font-size:18px;cursor:pointer;animation:late 3.5s ease-in-out infinite;backdrop-filter:blur(8px)}
  @keyframes respira{0%,100%{transform:scale(.94);box-shadow:0 0 12px color-mix(in srgb,var(--c) 25%,transparent)}40%{transform:scale(1.04);box-shadow:0 0 30px color-mix(in srgb,var(--c) 55%,transparent)}}
  @keyframes qa{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
  @keyframes late{0%,100%{box-shadow:0 0 0 rgba(125,255,176,0)}50%{box-shadow:0 0 16px rgba(125,255,176,.55)}}
  @media (prefers-reduced-motion:reduce){#quest .bola,#quest-abrir{animation:none}}`;
  document.head.appendChild(css);

  // portón y cerco, dibujados (sin texto): el portón se cierra y el cerco se completa con el avance
  const dibujo = (pp, pc, col) => `<svg viewBox="0 0 100 100" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round">
    ${[10, 22, 34, 66, 78, 90].map((x, k) => `<line x1="${x}" y1="${k % 3 === 1 ? 46 : 50}" x2="${x}" y2="86" opacity="${pc > k / 6 ? 1 : .25}"/>`).join('')}
    <line x1="8" y1="60" x2="36" y2="60" opacity="${pc > .3 ? 1 : .25}"/><line x1="64" y1="60" x2="92" y2="60" opacity="${pc > .6 ? 1 : .25}"/>
    <line x1="8" y1="74" x2="36" y2="74" opacity="${pc > .5 ? 1 : .25}"/><line x1="64" y1="74" x2="92" y2="74" opacity="${pc > .9 ? 1 : .25}"/>
    <path d="M40 86 V34 Q50 24 60 34 V86" opacity="${pp > 0 ? 1 : .35}"/>
    <path d="M40 ${86 - 40 * pp} H60 M40 ${86 - 26 * pp} H60" opacity="${pp > 0 ? 1 : .2}"/>
    <path d="M50 14 C46 20 46 24 50 28 C54 24 54 20 50 14Z" fill="${col}" stroke="none" opacity=".8"/></svg>`;

  const Q = document.createElement('div'); Q.id = 'quest'; Q.setAttribute('role', 'dialog'); Q.setAttribute('aria-modal', 'true');
  const btn = document.createElement('button'); btn.id = 'quest-abrir'; btn.type = 'button'; btn.textContent = '◈'; btn.setAttribute('aria-label', 'Quest · cerrar los tres alvéolos');
  let avance = { portones: 0, cercos: 0 };
  function pintar() {
    const t = TXT[L];
    Q.innerHTML = `<div class="arriba"><button data-q="idioma" aria-label="Español · English">ES · EN</button><button data-q="cerrar" aria-label="cerrar · close">✕</button></div>
    <div class="q"><div class="tag">◈ ${t.tag}</div><h2>${t.titulo}</h2><p>${t.a}</p>
    <div class="pulmon">${ALV.map((a, k) => `<div class="alv" style="--c:${a.col};--d:${k * -1.3}s"><div class="bola">${dibujo(avance.portones, avance.cercos, a.col)}</div><b>${a[L]}</b>
      <small>${avance.portones >= 1 && avance.cercos >= 1 ? '✓ ' + t.listo : '⊓ ' + t.porton + ' · ⋮ ' + t.cerco}</small><div class="barra"><i style="--p:${Math.round(100 * Math.min(1, (avance.portones + avance.cercos) / 2))}%"></i></div></div>`).join('')}</div>
    <p class="b">${t.b}</p><p>${t.c}</p>
    <div class="acc"><a class="luz" href="${NUTRIR}?objetivo=portones-alveolos&desde=pulmonverde">${t.nPorton}</a><a class="luz" href="${NUTRIR}?objetivo=cercos-alveolos&desde=pulmonverde">${t.nCerco}</a><button data-q="cerrar">${t.mirar}</button></div>
    <p class="nota">${t.nota}</p></div>`;
  }
  function abrir() { pintar(); Q.classList.add('si'); }
  function cerrar() { Q.classList.remove('si'); try { sessionStorage.setItem('pv_quest', '1'); } catch (_) {} }
  Q.addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]'); if (!b) { if (e.target === Q) cerrar(); return; }
    if (b.dataset.q === 'cerrar') cerrar();
    else { L = L === 'es' ? 'en' : 'es'; try { localStorage.setItem('cml_idioma', L); } catch (_) {} pintar(); }
  });
  ['pointerdown', 'wheel', 'touchstart'].forEach(ev => { Q.addEventListener(ev, e => e.stopPropagation(), { passive: true }); btn.addEventListener(ev, e => e.stopPropagation(), { passive: true }); });
  btn.addEventListener('click', (e) => { e.stopPropagation(); abrir(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && Q.classList.contains('si')) cerrar(); });

  // el avance: lo recaudado frente a la meta de cada objetivo (nube de Nutrir; si no hay, config)
  function leerAvance() {
    const usar = (objs) => {
      const f = (id) => { const o = (objs || []).find((x) => x.id === id); return o && o.meta > 0 ? Math.min(1, (o.recaudado || 0) / o.meta) : 0; };
      avance = { portones: f('portones-alveolos'), cercos: f('cercos-alveolos') }; if (Q.classList.contains('si')) pintar();
    };
    const cfg = () => (window.NUTRIR_CFG && window.NUTRIR_CFG.objetivos) || [];
    if (window.NutrirDatos && window.NutrirDatos.cargar) window.NutrirDatos.cargar(true).then((d) => usar(d && d.objetivos && d.objetivos.length ? d.objetivos : cfg())).catch(() => usar(cfg()));
    else usar(cfg());
  }
  const cargar = (src) => new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
  function iniciar() {
    document.body.appendChild(Q); document.body.appendChild(btn);
    Promise.all([window.NUTRIR_CFG ? 0 : cargar(NUTRIR + 'config.js'), window.NutrirDatos ? 0 : cargar(NUTRIR + 'datos.js')]).then(leerAvance);
    let visto = false; try { visto = sessionStorage.getItem('pv_quest') === '1'; } catch (_) {}
    if (!visto) setTimeout(abrir, 1800);   // al entrar al universo, cuando el planeta ya se ve
  }
  if (document.body) iniciar(); else addEventListener('DOMContentLoaded', iniciar);
})();
