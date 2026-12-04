// ════════════════════════════════════════════════════════════════════
//  ◈ PRIMERA SINAPSIS · entrar con Google
//  · Cuenta ligada a un aspecto (claim): entra a los datos de siempre.
//  · Cualquier otra cuenta de Google: tiene su propio espacio en cuentas/{uid}/…
//    La primera vez nombra su primer aspecto y queda dentro. Nadie más lo ve.
//  Animación de un solo disparo en CSS: no gasta energía cuando termina.
// ════════════════════════════════════════════════════════════════════
(function () {
  const $ = (s) => document.querySelector(s);
  const CLAVE = (uid) => 'kp-cuenta-aspecto-' + uid;
  const recordado = (uid) => { try { return localStorage.getItem(CLAVE(uid)) || ''; } catch (e) { return ''; } };
  const recordar = (uid, a) => { try { localStorage.setItem(CLAVE(uid), a); } catch (e) { } };

  function destello() {
    const d = document.createElement('div');
    d.className = 'sinapsis-destello';
    d.innerHTML = '<svg viewBox="0 0 200 80" aria-hidden="true">'
      + '<path class="hifa" pathLength="1" d="M0 52 C30 50 38 24 62 34 S88 44 99 40"/>'
      + '<path class="hifa" pathLength="1" d="M200 28 C170 30 162 58 138 46 S112 36 101 40"/>'
      + '<circle class="chispa" cx="100" cy="40" r="4"/><circle class="onda" cx="100" cy="40" r="6"/></svg>';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1900);
  }

  async function entrar() {
    const error = $('#e-error-g'); error.textContent = '';
    const google = new firebase.auth.GoogleAuthProvider();
    google.setCustomParameters({ prompt: 'select_account' });
    try {
      await firebase.auth().signInWithPopup(google);
      destello();
    } catch (e) {
      if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
      error.textContent = {
        'auth/popup-blocked': 'Permite las ventanas emergentes y vuelve a tocar.',
        'auth/operation-not-allowed': 'Falta activar Google en Firebase.',
        'auth/unauthorized-domain': 'Falta autorizar este dominio en Firebase.',
        'auth/network-request-failed': 'Sin señal.'
      }[e.code] || 'No se pudo entrar: ' + e.message;
    }
  }

  const esGoogle = (u) => u.providerData.some((p) => p.providerId === 'google.com');

  // El mismo db de siempre, pero con la raíz dentro de la cuenta
  function espacio(nube, uid) {
    const raiz = nube.collection('cuentas').doc(uid);
    return {
      collection: (n) => raiz.collection(n),
      batch: () => nube.batch(),
      runTransaction: (f) => nube.runTransaction(f),
      waitForPendingWrites: () => nube.waitForPendingWrites(),
      enableNetwork: () => nube.enableNetwork(),
      disableNetwork: () => nube.disableNetwork()
    };
  }

  // "  ana   maría " → "Ana maría" · '' si no sirve (sin «_» ni «/»: KP los usa en archivos y chats)
  function limpiarNombre(t) {
    const n = String(t || '').normalize('NFC').replace(/\s+/g, ' ').trim();
    if (!/^[\p{L}\p{N}][\p{L}\p{N} ]{0,23}$/u.test(n) || n.toLowerCase() === 'dios') return '';
    return n.charAt(0).toUpperCase() + n.slice(1);
  }

  function colorDeNombre(n) {
    const h = [...n].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 360, 7);
    const f = (k) => { const x = (k + h / 30) % 12; return Math.round(255 * (0.68 - 0.24 * Math.max(-1, Math.min(x - 3, 9 - x, 1)))).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  }

  async function crearAspecto(db, nombre) {
    const ref = db.collection('aspectos').doc(nombre);
    // se pregunta al servidor: sin certeza no se escribe, para no pisar Pv ya ganados
    if (!(await ref.get({ source: 'server' })).exists) ref.set({ nombre, color: colorDeNombre(nombre), descripcion: '', pv: 0, mu: 0, pv_canjeables: 0, _mod: Date.now() })
      .catch((e) => console.warn('[sinapsis]', e.message));       // sin señal queda en cola
  }

  function pedirNombre() {
    $('#f-entrada').classList.add('oculto'); $('#e-recordado').classList.add('oculto'); $('#e-google').classList.add('oculto');
    $('#e-germen').classList.remove('oculto');
    setTimeout(() => $('#e-germen-nombre').focus(), 50);
    return new Promise((ok) => {
      $('#e-germen').onsubmit = (ev) => {
        ev.preventDefault();
        const n = limpiarNombre($('#e-germen-nombre').value);
        $('#e-germen-error').textContent = n ? '' : 'Usa letras o números (hasta 24).';
        if (n) { destello(); ok(n); }
      };
    });
  }

  // → nombre del aspecto con que entra esta cuenta propia (lo crea la primera vez)
  async function aspectoPropio(db, u) {
    const previo = recordado(u.uid);
    if (previo) return previo;
    const s = await db.collection('aspectos').get({ source: 'server' });
    let nombre = s.docs.length ? s.docs[0].id : '';
    if (!nombre) { nombre = await pedirNombre(); await crearAspecto(db, nombre); }
    recordar(u.uid, nombre);
    return nombre;
  }

  // La ficha de la cuenta (para saber quién ha llegado). No frena la entrada.
  function registrar(nube, u) {
    nube.collection('cuentas').doc(u.uid).set({
      correo: u.email, nombre: (u.displayName || '').slice(0, 80),
      visto: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).catch((e) => console.warn('[sinapsis]', e.message));
  }

  function reposo() { $('#e-germen').classList.add('oculto'); $('#e-google').classList.remove('oculto'); $('#e-germen-nombre').value = ''; }

  $('#b-google').onclick = entrar;
  $('#b-germen-salir').onclick = () => firebase.auth().signOut();
  window.Sinapsis = { esGoogle, espacio, aspectoPropio, crearAspecto, limpiarNombre, recordado, recordar, registrar, reposo };
})();
