/* ═══════════════════════════════════════════════════════════════════════════
   Constelaciones del Sol de Voluntad · las aplicaciones 2D de Chamalnquimyst Labs
   © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs
   ───────────────────────────────────────────────────────────────────────────
   Cada constelación reúne apps hermanas. Cada estrella es una app; sus versiones
   anteriores («viejas») quedan como estrellas tenues unidas a ella: el registro en el tiempo.
   Para sumar una app: agrega un objeto en «estrellas» de la constelación que corresponda.
   forma: posiciones de las estrellas en el plano de la constelación (unidades del Sol).
   lineas: pares de índices que dibujan la figura.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  const CX = 'https://chamalnquimyst.com/', GH = 'https://durirock.github.io/';
  window.CONSTELACIONES = [
    {
      id: 'eneagrama', sim: '✦', col: 0xc9a6ff,
      nombre: { es: 'El Eneagrama', en: 'The Enneagram' },
      que: { es: 'Los nueve aspectos y las tríadas: mapas, música y mentes que deliberan.', en: 'The nine aspects and the triads: maps, music and minds that deliberate.' },
      // los puntos 9, 3 y 6 del triángulo y 1, 4 de la héxada
      forma: [[0, 16], [13.9, -8], [-13.9, -8], [10.3, 12.3], [15.8, -2.8]],
      lineas: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 1]],
      figura: 'eneagrama',
      estrellas: [
        { t: { es: 'Eneagramator', en: 'Enneagramator' }, url: CX + 'eneagramator.html', d: { es: 'Quests largas que recorren los nueve aspectos', en: 'Long quests through the nine aspects' } },
        { t: { es: 'El eneagrama en movimiento', en: 'The enneagram in motion' }, url: CX + 'chmn.html', d: { es: 'El eneagrama como proceso vivo', en: 'The enneagram as a living process' }, viejas: [{ t: 'v1', url: CX + 'indeeneagrama.html' }] },
        { t: { es: 'Sinfonía Atlante', en: 'Atlantean Symphony' }, url: CX + 'Eneasynf.html', d: { es: 'El eneagrama que suena', en: 'The enneagram, played as music' } },
        { t: { es: 'MAGI · síntesis triádica', en: 'MAGI · triadic synthesis' }, url: CX + 'ETHOSMAGUI3.html', d: { es: 'Tres mentes que deliberan juntas', en: 'Three minds that deliberate together' } },
        { t: { es: 'Doble Hélice', en: 'Double Helix' }, url: GH + 'magi/doble-helice.html', d: { es: 'Dos hebras que se buscan', en: 'Two strands seeking each other' } }
      ]
    },
    {
      id: 'consulta', sim: '♡', col: 0xff9ec4,
      nombre: { es: 'La Consulta', en: 'The Consulting Room' },
      que: { es: 'Lo que acompaña una consulta: para pacientes y, con ✚, para profesionales.', en: 'What accompanies a consultation: for patients and, marked ✚, for clinicians.' },
      // un corazón
      forma: [[0, -16], [-9, -6], [-15, 4], [-10, 13], [0, 7], [10, 13], [15, 4], [9, -6]],
      lineas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]],
      estrellas: [
        { t: { es: 'Mapa del eneagrama', en: 'Enneagram map' }, url: GH + 'paramispacientespacientes/eneagramapctes.html', d: { es: 'Para pacientes: el mapa de tus procesos', en: 'For patients: the map of your processes' }, para: 'pacientes' },
        { t: { es: 'El Laberinto Interior', en: 'The Inner Labyrinth' }, url: GH + 'paramispacientespacientes/toc.html', d: { es: 'Para pacientes: atravesar el miedo paso a paso', en: 'For patients: walking through fear step by step' }, para: 'pacientes' },
        { t: { es: 'NeuroLock', en: 'NeuroLock' }, url: 'neurolock.html', d: { es: 'Sonido que ayuda a enfocar', en: 'Sound that helps you focus' }, para: 'pacientes' },
        { t: { es: 'NeuroLector', en: 'NeuroReader' }, url: CX + 'lecturarapida.html', d: { es: 'Lectura rápida, palabra por palabra', en: 'Speed reading, word by word' }, para: 'pacientes' },
        { t: { es: 'Comprender la psicosis', en: 'Understanding psychosis' }, url: GH + 'wildmedicine/psicosis.html', d: { es: 'Explorar para entender, sin miedo', en: 'Explore to understand, without fear' }, para: 'pacientes' },
        { t: { es: 'Plataforma clínica', en: 'Clinical platform' }, url: GH + 'paramispacientespacientes/superficha.html', d: { es: 'Para profesionales', en: 'For clinicians' }, para: 'profesionales' },
        { t: { es: 'Ficha clínica', en: 'Clinical record' }, url: GH + 'paramispacientespacientes/ficha_clinica_prado_meersohn.html', d: { es: 'Para profesionales', en: 'For clinicians' }, para: 'profesionales' },
        { t: { es: 'Minimental', en: 'Mini-Mental' }, url: GH + 'paramispacientespacientes/minimental.html', d: { es: 'Para profesionales: MMSE', en: 'For clinicians: MMSE' }, para: 'profesionales', viejas: [{ t: 'v1', url: GH + 'wildmedicine/minimental.html' }] }
      ]
    },
    {
      id: 'guerrero', sim: '⚔', col: 0xffc46a,
      nombre: { es: 'El Guerrero', en: 'The Warrior' },
      que: { es: 'La caza de voluntad: foco, misiones y las primeras versiones de Killer Pendiente.', en: 'The hunt for willpower: focus, missions and the first versions of Killer Pendiente.' },
      // una espada: hoja, guarda y empuñadura
      forma: [[0, 18], [0, 8], [0, -2], [-9, -6], [9, -6], [0, -14]],
      lineas: [[0, 1], [1, 2], [3, 2], [2, 4], [2, 5]],
      estrellas: [
        { t: { es: 'Warrior Log 侍', en: 'Warrior Log 侍' }, url: 'guerrerosamuray.html', d: { es: 'Cuenta regresiva y foco certero', en: 'Countdown and sharp focus' } },
        { t: { es: 'Nucleus', en: 'Nucleus' }, url: CX + 'transmutator3.html', d: { es: 'El cortacircuitos del lobo', en: 'The wolf’s circuit breaker' }, viejas: [{ t: 'v2', url: CX + 'transmutator2.html' }, { t: 'v1', url: CX + 'transmutator.html' }] },
        { t: { es: 'Killer Pendiente clásico', en: 'Killer Pendiente classic' }, url: CX + 'kp.html', d: { es: 'Donde empezó la caza de voluntad', en: 'Where the hunt for willpower began' } },
        { t: { es: 'Portal de Invocación', en: 'Summoning Portal' }, url: GH + 'ent/', d: { es: 'Entes y misiones', en: 'Beings and missions' } },
        { t: { es: 'Compañero existencial', en: 'Existential companion' }, url: GH + 'ent/mascota.html', d: { es: 'Una criatura que vive de tus tareas', en: 'A creature that lives on your tasks' } },
        { t: { es: 'Killer Pendiente móvil', en: 'Killer Pendiente mobile' }, url: CX + 'kpmovil/', d: { es: 'La primera versión de bolsillo', en: 'The first pocket version' } }
      ]
    },
    {
      id: 'lira', sim: '♪', col: 0x7fe6ff,
      nombre: { es: 'La Lira', en: 'The Lyre' },
      que: { es: 'Lo que se toca y se respira: sonido, aliento y trazo.', en: 'What you play and breathe: sound, breath and stroke.' },
      // una lira: dos brazos, el puente y una cuerda
      forma: [[-9, 14], [9, 14], [-7, -2], [7, -2], [0, -13], [0, 5]],
      lineas: [[0, 1], [0, 2], [1, 3], [2, 4], [4, 3], [4, 5]],
      estrellas: [
        { t: { es: 'Endofonía', en: 'Endophony' }, url: 'endofonia.html', d: { es: 'El sonido que se pliega hacia adentro (con audífonos)', en: 'Sound folding inward (use headphones)' } },
        { t: { es: 'Loopera Eje Z', en: 'Z-Axis Looper' }, url: GH + 'LooperaEjeZ/', d: { es: 'Loops que se apilan en profundidad', en: 'Loops stacked in depth' } },
        { t: { es: 'Ley de 7', en: 'Law of Seven' }, url: CX + 'newnotes2.html', d: { es: 'Sintetizador de los choques conscientes', en: 'Synth of the conscious shocks' } },
        { t: { es: 'Buhito que respira', en: 'The breathing owlet' }, url: 'buhito/v1/', d: { es: 'Respira con él', en: 'Breathe with him' } },
        { t: { es: 'Trazo', en: 'Stroke' }, url: 'pintor.html', d: { es: 'Pintar el mandala', en: 'Paint the mandala' } },
        { t: { es: 'Loopera del Fuego', en: 'The Fire Looper' }, url: 'loopera-fuego/', d: { es: 'Mar, fuego, tambor y charango en vueltas, sin audífonos', en: 'Sea, fire, drum and charango in loops, no headphones' } }
      ]
    },
    {
      id: 'pluma', sim: '✎', col: 0xf2e3b8,
      nombre: { es: 'La Pluma', en: 'The Quill' },
      que: { es: 'Lo que se escribe y se cuenta: libros, visitas y bitácora.', en: 'What is written and told: books, visitors and the log.' },
      // una pluma: cañón y barbas
      forma: [[0, 16], [-5, 6], [0, -3], [5, 6]],
      lineas: [[0, 1], [1, 2], [2, 3], [3, 0]],
      estrellas: [
        { t: { es: 'El Hermitaño', en: 'The Hermit' }, url: 'hermitano.html', d: { es: 'Escribir un libro con todos tus aspectos', en: 'Write a book with all your aspects' } },
        { t: { es: 'Libro de visitas', en: 'Guestbook' }, url: 'comunidad/', d: { es: 'Deja tu huella', en: 'Leave your mark' } },
        { t: { es: 'La Bitácora del Capitán', en: 'The Captain’s Log' }, url: 'blog/', d: { es: 'Cada versión, contada', en: 'Every version, told' } },
        { t: { es: 'Cosmos Shell', en: 'Cosmos Shell' }, url: 'cosmos-shell.html', d: { es: 'El hilo que teje los universos', en: 'The thread weaving the universes' } }
      ]
    },
    {
      id: 'bosque', sim: '❦', col: 0x7dffb0,
      nombre: { es: 'El Bosque', en: 'The Forest' },
      que: { es: 'La tierra: bosques, sensores y animales.', en: 'The land: forests, sensors and animals.' },
      // un árbol: tronco y copa
      forma: [[0, -15], [0, -4], [-10, 5], [10, 5], [0, 16]],
      lineas: [[0, 1], [1, 2], [1, 3], [2, 4], [4, 3]],
      estrellas: [
        { t: { es: 'Sembrar', en: 'Sow' }, url: 'pulmonverde/subir.html', d: { es: 'Sube una foto o un video del bosque', en: 'Share a photo or video of the forest' } },
        { t: { es: 'Arduinator · Holobionte', en: 'Arduinator · Holobiont' }, url: 'arduinator4.html', d: { es: 'Ensambla el organismo de sensores', en: 'Assemble the sensor organism' }, viejas: [{ t: 'v3', url: CX + 'arduinator3.html' }, { t: 'v2', url: CX + 'arduinator2.html' }, { t: 'v1', url: CX + 'arduinator1.html' }] },
        { t: { es: 'El Depredador Mayor', en: 'The Apex Predator' }, url: GH + 'wildmedicine/depredadormayor.html', d: { es: 'Revista Wild Medicine', en: 'Wild Medicine magazine' } },
        { t: { es: 'El Yeti del Bosque', en: 'The Forest Yeti' }, url: GH + 'juegos/yetisexy2.html', d: { es: 'Cuidar el equilibrio de la manada', en: 'Keep the herd in balance' }, viejas: [{ t: 'v1', url: GH + 'juegos/yetisexy.html' }] },
        { t: { es: 'Pulmón Verde', en: 'Green Lung' }, url: 'pulmonverde/index.html', d: { es: 'Los tres bosques', en: 'The three forests' } }
      ]
    }
  ];
})();
