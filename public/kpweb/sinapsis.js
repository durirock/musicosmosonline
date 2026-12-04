// ════════════════════════════════════════════════════════════════════
//  ◈ PRIMERA SINAPSIS · entrar con Google
//  La cuenta nace en cuentas/{uid}. Solo entra a la app si está ligada a un aspecto
//  (python kp_sinapsis.py ligar <correo> <Aspecto>). Sin ese lazo no ve datos de nadie.
//  Animación de un solo disparo en CSS: no gasta energía cuando termina.
// ════════════════════════════════════════════════════════════════════
(function () {
  const $ = (s) => document.querySelector(s);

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

  // Cuenta de Google sin aspecto: se registra y queda esperando germinar
  async function germinar(u) {
    $('#f-entrada').classList.add('oculto'); $('#e-recordado').classList.add('oculto'); $('#e-google').classList.add('oculto');
    $('#e-germen-correo').textContent = u.email;
    $('#e-germen').classList.remove('oculto');
    try {
      await firebase.firestore().collection('cuentas').doc(u.uid).set({
        correo: u.email, nombre: (u.displayName || '').slice(0, 80),
        visto: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (e) { console.warn('[sinapsis]', e.message); }
  }

  function reposo() { $('#e-germen').classList.add('oculto'); $('#e-google').classList.remove('oculto'); }

  $('#b-google').onclick = entrar;
  $('#b-germen-revisar').onclick = () => location.reload();
  $('#b-germen-salir').onclick = () => firebase.auth().signOut();
  window.Sinapsis = { esGoogle, germinar, reposo };
})();
