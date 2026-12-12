/* ════════════════════════════════════════════════════════════════════
   Bitácora · el micelio que recuerda
   Un solo script para toda la Bitácora:
   · guarda en este navegador qué leíste, hasta dónde y qué hebras prefieres;
   · si entras con Google (la misma cuenta del ecosistema Chamalnquimyst),
     lo sincroniza en Firebase (colección lectores/{uid}) entre celular y PC;
   · en cada entrada: barra de avance, "¿retomamos?" y "sigue la hebra".
   Firebase se carga solo cuando hace falta, y nada corre en segundo plano
   cuando la pestaña no está a la vista.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const SCRIPT = document.currentScript;
  const ROOT = new URL("../", SCRIPT.src).href;
  const SLUG = SCRIPT.dataset.slug || null;
  const KEY = "bitacora-v2";
  const FB_VER = "10.14.1";
  const FB_CONFIG = {
    apiKey: "AIzaSyCryyIRkWlA_KDzBKV_LNclVlKv3bS-uiE",
    authDomain: "killer-pendiente-f16fd.firebaseapp.com",
    projectId: "killer-pendiente-f16fd",
    storageBucket: "killer-pendiente-f16fd.firebasestorage.app",
    messagingSenderId: "862695509062",
    appId: "1:862695509062:web:7d1ade4296b962905a8e47"
  };

  /* ── memoria local ─────────────────────────────────────────────── */
  const vacio = () => ({ lecturas: {}, prefs: { secciones: [], animo: null }, visitas: 0, ultima: 0 });
  let E = vacio();
  try { E = Object.assign(vacio(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  try {                                   // migra las "vistas" de la bitácora anterior
    const viejas = JSON.parse(localStorage.getItem("bitacora-vistas") || "{}");
    Object.keys(viejas).forEach((s) => { if (!E.lecturas[s]) E.lecturas[s] = { p: 3, y: 0, t: 0, fin: false }; });
  } catch (e) {}
  const guardarLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(E)); } catch (e) {} };

  const oyentes = [];
  const avisar = () => oyentes.forEach((f) => { try { f(E, nube.usuario); } catch (e) { console.warn(e); } });

  /* ── datos (posts.json) ────────────────────────────────────────── */
  let datosP = null;
  const datos = () => datosP || (datosP = fetch(ROOT + "posts.json", { cache: "no-cache" }).then((r) => r.json()));

  /* ── nube (Firebase, carga perezosa) ───────────────────────────── */
  const nube = { usuario: null, estado: "apagada", db: null, auth: null, listaP: null, timer: 0 };
  const cargar = (src) => new Promise((ok, mal) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = mal; document.head.appendChild(s);
  });
  function encender() {
    if (nube.listaP) return nube.listaP;
    nube.listaP = (async () => {
      const b = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
      await cargar(b + "firebase-app-compat.js");
      await Promise.all([cargar(b + "firebase-auth-compat.js"), cargar(b + "firebase-firestore-compat.js")]);
      const fb = window.firebase;
      if (!fb.apps.length) fb.initializeApp(FB_CONFIG);
      nube.auth = fb.auth(); nube.db = fb.firestore();
      nube.estado = "lista";
      nube.auth.onAuthStateChanged(async (u) => {
        nube.usuario = u || null;
        if (u) await traer();
        avisar();
      });
    })().catch((e) => { nube.estado = "sin-red"; console.warn("[bitácora] nube:", e && e.message); });
    return nube.listaP;
  }
  const refYo = () => nube.db.collection("lectores").doc(nube.usuario.uid);
  async function traer() {
    try {
      const d = await refYo().get();
      const r = d.exists ? d.data() : {};
      Object.entries(r.lecturas || {}).forEach(([s, v]) => {
        const l = E.lecturas[s];
        if (!l || (v.t || 0) > (l.t || 0)) E.lecturas[s] = Object.assign({}, l, v, { fin: !!(v.fin || (l && l.fin)) });
      });
      if (r.prefs) {
        const sec = new Set([...(E.prefs.secciones || []), ...(r.prefs.secciones || [])]);
        E.prefs = Object.assign({}, r.prefs, E.prefs, { secciones: [...sec] });
      }
      nube.estado = "sincronizada";
      guardarLocal(); subir(true);
    } catch (e) {
      nube.estado = e.code === "permission-denied" ? "sin-reglas" : "sin-red";
      console.warn("[bitácora] lectura:", e.code || e.message);
    }
  }
  function subir(ya) {
    if (!nube.usuario || nube.estado === "sin-reglas") return;
    clearTimeout(nube.timer);
    nube.timer = setTimeout(() => {
      refYo().set({
        lecturas: E.lecturas, prefs: E.prefs,
        nombre: (nube.usuario.displayName || "").slice(0, 80),
        _mod: window.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch((e) => { if (e.code === "permission-denied") nube.estado = "sin-reglas"; });
    }, ya ? 0 : 4000);
  }
  async function entrar() {
    await encender();
    const g = new window.firebase.auth.GoogleAuthProvider();
    g.setCustomParameters({ prompt: "select_account" });
    try { await nube.auth.signInWithPopup(g); }
    catch (e) {
      if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") return nube.auth.signInWithRedirect(g);
      if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") throw e;
    }
  }
  const salir = () => nube.auth && nube.auth.signOut();

  /* ── API para la portada y el creador ──────────────────────────── */
  function anotar(slug, cambios) {
    E.lecturas[slug] = Object.assign({ p: 0, y: 0, fin: false }, E.lecturas[slug], cambios, { t: Date.now() });
    guardarLocal(); subir(); avisar();
  }
  function setPref(k, v) { E.prefs[k] = v; guardarLocal(); subir(); avisar(); }
  function visita() { E.visitas = (E.visitas || 0) + 1; const antes = E.ultima; E.ultima = Date.now(); guardarLocal(); return antes; }

  window.Bitacora = {
    ROOT, datos, estado: () => E, anotar, setPref, visita, entrar, salir, encender,
    usuario: () => nube.usuario, nube: () => nube.estado, db: () => nube.db,
    onCambio: (f) => { oyentes.push(f); }
  };

  // si ya hay sesión del ecosistema en este navegador, se enciende sola (sin pedir nada)
  const pronto = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
  pronto(() => encender());

  /* ── dentro de una entrada ─────────────────────────────────────── */
  if (!SLUG) return;

  const css = document.createElement("style");
  css.textContent = `
  .bt-barra{position:fixed;left:0;top:0;height:3px;width:100%;transform-origin:0 50%;transform:scaleX(0);background:var(--bt-c,#e2673a);z-index:50;pointer-events:none}
  .bt-toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,140%);transition:transform .5s cubic-bezier(.2,.8,.2,1);z-index:60;
    display:flex;gap:14px;align-items:center;max-width:min(92vw,520px);padding:12px 12px 12px 20px;border-radius:30px;
    background:#121c20;border:1px solid #33443d;color:#e8e2d6;font:16px/1.4 "Newsreader",Georgia,serif;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  .bt-toast.ver{transform:translate(-50%,0)}
  .bt-toast button{min-height:44px;padding:8px 18px;border-radius:22px;border:0;font:inherit;cursor:pointer}
  .bt-toast .si{background:var(--bt-c,#e2673a);color:#120a06}
  .bt-toast .no{background:transparent;color:#a7aea9}
  .bt-hebra{max-width:1000px;margin:64px auto 40px;padding:28px max(4vw,16px) 8px;border-top:1px solid #2a3833;font-family:"Newsreader",Georgia,serif;color:#e8e2d6}
  .bt-hebra h2{font:600 clamp(28px,3vw,36px)/1.1 "Cormorant Garamond",Georgia,serif;margin:0 0 6px}
  .bt-hebra p.bt-l{color:#a7aea9;margin:0 0 20px;font-size:16px}
  .bt-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:14px}
  .bt-g a{display:block;text-decoration:none;color:inherit;border:1px solid #2a3833;border-left:3px solid var(--c);border-radius:8px;padding:14px 16px;background:#0f171b}
  .bt-g a:hover{border-color:var(--c)}
  .bt-g small{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--c)}
  .bt-g b{display:block;font:600 23px/1.15 "Cormorant Garamond",Georgia,serif;margin:4px 0}
  .bt-g span{display:block;font-size:15px;color:#a7aea9;font-style:italic}
  .bt-casa{display:inline-flex;align-items:center;min-height:44px;margin-top:18px;color:#dcdfd5}
  @media(prefers-reduced-motion:reduce){.bt-toast{transition:none}}`;
  document.head.appendChild(css);

  const barra = document.createElement("div"); barra.className = "bt-barra"; barra.setAttribute("aria-hidden", "true");
  document.body.appendChild(barra);

  const alto = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const previo = E.lecturas[SLUG] ? Object.assign({}, E.lecturas[SLUG]) : null;
  let ultimoGuardado = 0, pend = false, maxP = previo ? previo.p || 0 : 0;

  function medir() {
    pend = false;
    const f = Math.min(1, scrollY / alto());
    barra.style.transform = `scaleX(${f})`;
    const p = Math.round(f * 100);
    const ahora = Date.now();
    if (ahora - ultimoGuardado > 1500 || p >= 92) {
      ultimoGuardado = ahora;
      maxP = Math.max(maxP, p);
      anotar(SLUG, { p: maxP, y: f, fin: (E.lecturas[SLUG] && E.lecturas[SLUG].fin) || p >= 92 });
    }
  }
  addEventListener("scroll", () => { if (!pend) { pend = true; requestAnimationFrame(medir); } }, { passive: true });

  if (!previo) anotar(SLUG, { p: 0, y: 0 });

  // ¿retomamos?
  if (previo && !previo.fin && previo.p >= 8 && previo.p <= 90 && previo.y > 0) {
    const t = document.createElement("div"); t.className = "bt-toast"; t.setAttribute("role", "status");
    t.innerHTML = `<span>Te quedaste en el ${previo.p}%. ¿Retomamos donde ibas?</span><button class="si" type="button">Retomar</button><button class="no" type="button" aria-label="Cerrar">No</button>`;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("ver"), 700);
    const cerrar = () => { t.classList.remove("ver"); setTimeout(() => t.remove(), 600); };
    t.querySelector(".si").onclick = () => { scrollTo({ top: previo.y * alto(), behavior: "smooth" }); cerrar(); };
    t.querySelector(".no").onclick = cerrar;
    setTimeout(cerrar, 14000);
  }

  // sigue la hebra
  datos().then((D) => {
    const yo = D.posts.find((p) => p.slug === SLUG);
    if (!yo) return;
    const secc = Object.fromEntries(D.secciones.map((s) => [s.id, s]));
    const color = (secc[yo.seccion] || {}).color || "#e2673a";
    document.documentElement.style.setProperty("--bt-c", color);
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const otros = D.posts.filter((p) => p.slug !== SLUG);
    const leido = (p) => E.lecturas[p.slug] && E.lecturas[p.slug].fin;
    const puntaje = (p) => (yo.serie && p.serie === yo.serie ? 6 : 0) + (p.seccion === yo.seccion ? 3 : 0)
      + ((yo.cruces || []).includes(p.seccion) ? 2 : 0) + ((p.cruces || []).includes(yo.seccion) ? 2 : 0) - (leido(p) ? 4 : 0);
    const lista = otros.map((p) => [puntaje(p), p]).filter(([n]) => n > -3).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, p]) => p);
    if (!lista.length) return;
    const caja = document.createElement("aside"); caja.className = "bt-hebra"; caja.setAttribute("aria-label", "Sigue la hebra");
    caja.innerHTML = `<h2>Sigue la hebra</h2><p class="bt-l">Lo que crece cerca de este texto en el micelio de la Bitácora.</p>
      <div class="bt-g">${lista.map((p) => {
        const s = secc[p.seccion] || {};
        const rel = yo.serie && p.serie === yo.serie ? "Misma serie" : p.seccion === yo.seccion ? s.nombre : "Cruza a " + (s.nombre || "otra hebra");
        return `<a href="${ROOT}posts/${esc(p.slug)}/" style="--c:${esc(s.color || "#dcdfd5")}"><small>${esc(rel)}</small><b>${esc(p.title)}</b><span>${esc(p.hook)}</span></a>`;
      }).join("")}</div>
      <a class="bt-casa" href="${ROOT}">Volver a la portada de la Bitácora</a>`;
    document.body.appendChild(caja);
  }).catch(() => {});
})();
