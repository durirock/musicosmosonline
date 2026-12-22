// El mundo de Pulmón Verde: TODO el contenido se edita aquí (las fotos las ordena sembrar.py en media.js).
// Ojo: la web es pública. aprox:true = punto a nivel localidad; aprox:false = punto exacto del terreno.
window.PV_MUNDO = {
  nombre: 'Pulmón Verde',
  lema: 'tres bosques · una sola raíz',
  territorios: [
    { id: 'lenca', nombre: 'Lenca · Metri', lat: -41.62, lon: -72.68, aprox: true, color: '#5dffa0', ha: 1.13,
      datos: '1 ha de bosque milenario + 1.300 m²', texto: 'El bosque milenario, junto al río Lenca.' },
    { id: 'puelo', nombre: 'Puelo', lat: -41.70, lon: -72.30, aprox: true, color: '#7ff0d0', ha: 1,
      datos: 'Valle del Diablo · 1 ha', texto: 'La tierra del río.',
      // Se ven en Google Maps (no son copias): para tenerlas aquí dentro, deja los originales en entrada/puelo
      enlaces: [
        ['▶ el río en video', 'https://maps.app.goo.gl/i963zNMVH1wTQegL6'],
        ['◇ foto 1', 'https://maps.app.goo.gl/kUuCikDUxxSBWSUY6'],
        ['◇ foto 2', 'https://maps.app.goo.gl/PUizpcdxYf2CvgJfA'],
        ['◇ foto 3', 'https://maps.app.goo.gl/ufy5pESMR4DeVMW89']
      ], credito: 'Camping Don Checho, en Google Maps' },
    { id: 'curarrehue', nombre: 'Añihuarraqui', lat: -39.40, lon: -71.55, aprox: true, color: '#c8ff6a', ha: 2,
      datos: 'Curarrehue · 2 ha · cascada', texto: 'Proyecto Caracol: la sauna espiral (Fibonacci, tradición estonia). Por ahora, sus fundaciones.' }
  ],
  // Kairós de cada bosque dentro de Mundo Interior: mismas proporciones del mapa (3 unidades = 1 km)
  kairos: { unidadesPorKm: 3, origen: [0, 40, -300] },
  referencias: [
    ['Puerto Montt', -41.47, -72.94], ['Puerto Varas', -41.32, -72.99], ['Osorno', -40.57, -73.13],
    ['Valdivia', -39.81, -73.24], ['Pucón', -39.28, -71.95]
  ],
  revista: [
    { numero: 0, titulo: 'Raíz', fecha: '2026-12', estado: 'en preparación',
      texto: 'La revista de Pulmón Verde está brotando. Aquí vivirán los registros de los bosques, sus proyectos y los puentes entre ciencia, naturaleza y saber ancestral.' }
  ],
  noticias: [
    { fecha: '2026-12-04', titulo: 'Nace el planeta Pulmón Verde', texto: 'Se abre la primera ventana a los tres territorios. Los registros empezarán a llenar cada Kairós verde.' }
  ],
  apoyo: {
    estado: 'La fundación todavía no está constituida. Mientras nace, los bosques y los aportes los resguarda Chamalnquimyst Labs, a la vista en las cuentas claras de Nutrir.',
    url: '../nutrir/?nodo=pulmonverde&desde=pulmonverde',   // cuando exista un canal formal, pega aquí el enlace y aparecerá el botón
    causas: [
      ['Conservar', 'Mantener en pie los bosques, sin venderlos.'],
      ['Registrar', 'Fotos, videos y sensores para ver cómo respira cada territorio.'],
      ['Construir', 'La sauna espiral de Curarrehue.'],
      ['Compartir', 'La revista y los puentes entre ciencia y saber ancestral.']
    ]
  }
};
