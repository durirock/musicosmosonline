/* ════════════════════════════════════════════════════════════════════
   NUTRIR · configuración (lo único que se edita a mano, una vez)
   ════════════════════════════════════════════════════════════════════ */
window.NUTRIR_CFG = {
  // URL de la aplicación web del «Puente Nutrir» (Apps Script → Implementar → Aplicación web).
  // Mientras esté vacía, el botón lleva a Ko-fi.
  puente: '',

  // Público fuera de Chile (Ko-fi conectado a PayPal)
  kofi: 'https://ko-fi.com/chamalnquimyst',

  // Tu música (enlace del álbum o de tu página en Bandcamp). Vacío = la sección no aparece.
  bandcamp: '',
  bandcampEmbed: '',        // opcional: el código «album=NNNN» que da Bandcamp en Compartir → Insertar

  montos: [1000, 3000, 5000, 10000],
  montoInicial: 3000,
  porcentajeFondo: 10,      // de lo que nutre un universo, va al fondo Pulmón Verde

  // Quien recibe (se muestra en «cuentas claras»)
  titular: 'Andrés Prado Ceroni · persona natural, mientras nace la fundación Pulmón Verde',

  // Objetivos iniciales (los reemplaza lo que haya en la nube, que se edita desde la planilla del Puente)
  objetivos: [
    {
      id: 'cerco-puelo',
      titulo: 'Cercar el bosque de Puelo',
      texto: 'Entraron a robar árboles. Lo primero es cerrar: cerco y portones para que el bosque se quede en pie.',
      meta: 0,                // monto meta en pesos (0 = aún sin calcular)
      recaudado: 0,
      foto: '../pulmonverde/media/92878c943c62.jpg',
      credito: 'imagen © Google',
      orden: 1,
    },
  ],
};
