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
  bandcamp: 'https://chamalnquimyst.bandcamp.com',
  bandcampEmbed: 'track=3199008899',   // The Ralok Journeys

  montos: [1000, 3000, 5000, 10000],
  montoInicial: 3000,
  porcentajeFondo: 10,      // de lo que nutre un universo, va al fondo Pulmón Verde

  // Quien recibe (se muestra en «cuentas claras»)
  titular: 'Andrés Prado Ceroni · persona natural, mientras nace la fundación Pulmón Verde',

  // Objetivos iniciales (los reemplaza lo que haya en la nube, que se edita desde la planilla del Puente)
  objetivos: [
    {
      id: 'portones-alveolos',
      titulo: 'Portones para los tres alvéolos',
      texto: 'Lenca · Metri, Puelo y Añihuarraqui: tres bosques, un solo pulmón. Un portón en cada uno, para que entre quien cuida y no quien corta.',
      meta: 0,                // monto meta en pesos (0 = aún sin calcular)
      recaudado: 0,
      foto: '../pulmonverde/media/92878c943c62.jpg',
      credito: 'imagen © Google',
      orden: 1,
    },
    {
      id: 'cercos-alveolos',
      titulo: 'Cercos para los tres alvéolos',
      texto: 'Entraron a robar árboles en Puelo. Lo primero es cerrar: un cerco alrededor de cada bosque para que siga en pie.',
      meta: 0,
      recaudado: 0,
      foto: '../pulmonverde/media/c0f08f423434.jpg',
      orden: 2,
    },
  ],
};
