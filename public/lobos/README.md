# Psicología Conjetural · el planeta de los Lobos

Un regalo de Andrés Prado Ceroni (Chamalnquimyst Labs) para **Giorgio Tamburini**.

Es un planeta 3D de solo bosque. Se llega desde el espacio y se entra como un **lobo sigma**.
En el planeta hay bosques, estepas, lagos, ríos, cascadas y una cordillera, todo generado por código.
Hay día y noche, con luna llena y aurora austral, y no hay ninguna ciudad.
Repartidas por el mundo hay 32 piedras con ideas y herramientas de *La última batalla de los Lobos*, en español e inglés.
En el cerro del sur está la cabaña, con la dedicatoria.

Alrededor del planeta giran tres satélites:
- **la luna llena**: el libro, con la manada de personajes, la metáfora y las herramientas;
- **la luna del misterio del humano**: los 8 programas de YouTube de 2020, con su esencia y su traducción;
- **la luna conjetural**: el blog, que se puede leer en una ventana redonda.

## La luna y las juntas de Lobos

La luna cambia de fase: un ciclo cada seis días del bosque. El viaje empieza en luna nueva; la luna llena llega después.
En luna llena todas las manadas aúllan a la vez: es la invitación a la gran junta.
Otras noches, a veces, se oye a lo lejos un aullido con quiebre de blues: también hay junta, más chica.
El radar marca hacia dónde queda.

En el claro arde un fuego y los Lobos de distintas jaurías sueltan la forma de la ciudad: lobos y lobas, cada uno con sus colores.
Hay una banda que toca blues procedural (guitarra, bajo, cajón, armónica), danza alrededor del fuego y el juego de los hombres.
Damián está ahí: primero como un hongo junto al fuego; al acercarse el alba se sienta al piano.
Al amanecer vuelven a ser lobos y cada uno regresa a su jauría.

El botón de luna con flecha (en ⚙) activa el **modo sincrónico**: el bosque sigue la luna real de hoy y la hora del sol del lugar de quien lo visita (se ubica por su conexión).

## Cómo ponerlo en tu sitio

La carpeta `lobos/` está completa por sí sola. Contiene:

```
lobos/
  index.html              ← todo el mundo vive en este archivo
  manifest.webmanifest    ← para instalarlo como app en el celular
  iconos/                 ← los íconos de la app
```

1. Sube la carpeta completa a tu hosting (por el administrador de archivos o por FTP), por ejemplo a `tamburini.cl/lobos/`.
2. Abre `https://tamburini.cl/lobos/` y listo. No necesita base de datos, plugins ni servidor especial.
3. Si lo quieres dentro de WordPress, crea una página de ancho completo con este bloque HTML:
   `<iframe src="/lobos/" style="width:100%;height:100vh;border:0" allow="autoplay; fullscreen"></iframe>`

Necesita conexión a internet para bajar Three.js (la librería 3D) y las fuentes.
Funciona en PC, tablet y celular, y ajusta la calidad al equipo que lo abre.
En el planeta, el botón ⚙ deja cambiarla a mano.

## Cómo cambiar los textos

Abre `index.html` con cualquier editor de texto y busca `CONTENIDO`. Todo el texto está ahí:

- `DEDICATORIA`: la dedicatoria de la cabaña.
- `SITIOS`: los enlaces de los satélites (blog, canal, novela).
  Para la empresa de tests, completa la línea `empresa: { url: '…', nombre: {…} }` y aparece un cuarto satélite.
- `FRAG`: las 32 piedras. Cada una tiene la cita, el capítulo y una nota o práctica.
  Los `id` no se tocan, porque guardan qué piedras encontró cada visitante.
- `MANADA`, `VIDEOS`, `TX`: los personajes, los programas y la interfaz.

## Controles

| PC | Celular |
|---|---|
| W A S D o flechas: andar · Shift: correr | stick izquierdo (al fondo, corre) |
| Espacio: saltar (en el agua, zambullirse) | botón de salto |
| H: aullar · F: olfatear el rastro | luna · ondas |
| E o Enter: leer la piedra / entrar a la cabaña | botón dorado |
| B: bitácora · P: volver al planeta | arrastrar a la derecha: mirar |

También funciona con mando (gamepad).

## Los lobos

La jauría aparece de pronto, camina con el lobo un rato y se va.
Los aullidos siguen la etología del lobo:
- el aullido marca dónde está cada manada, y las otras no siempre responden;
- cada lobo tiene su propia voz, con una fundamental entre 270 y 900 Hz;
- en coro suenan como más lobos de los que son;
- se aúlla por quien se queda atrás.

Los huemules viven en los bordes entre territorios, los guanacos en la estepa y los pudúes en lo hondo del bosque.
Ningún animal es cazado.

## Créditos

- Citas: *La última batalla de los Lobos*, Giorgio Tamburini (2018).
- Aullidos y sonidos sintetizados en el navegador. La grabación lejana que suena a veces de noche es de Yellowstone National Park (NPS, dominio público).
- 3D: Three.js. Código: Chamalnquimyst Labs, diciembre de 2026.
