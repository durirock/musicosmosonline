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

La luna cambia de fase. El viaje empieza en luna nueva y la primera luna llena sale a los diez minutos de juego.
En luna llena todas las manadas aúllan a la vez: es la invitación a la gran junta.
Todas las otras noches hay una fogata de blues más chica en algún claro, anunciada por un aullido con quiebre de blues.
El radar marca hacia dónde queda.

En el claro arde un fuego y los Lobos de distintas jaurías sueltan la forma de la ciudad: lobos y lobas, cada uno con sus colores.
Hay una banda que toca blues procedural (guitarra, bajo, cajón, armónica), danza alrededor del fuego y el juego de los hombres.
Damián está ahí: primero como un hongo junto al fuego; al acercarse el alba se sienta al piano.
Al amanecer vuelven a ser lobos y cada uno regresa a su jauría.

El botón de luna con flecha (en ⚙) activa el **modo sincrónico**: el bosque sigue la luna real de hoy y la hora del sol del lugar de quien lo visita (se ubica por su conexión).

## La cabaña y los libros

En el cerro del sur está la cabaña de Jack. Con E (o R) se entra y se ve en primera persona. Cada cosa se usa acercándose (R) o tocándola:
- **el sillón de cuero, frente al fuego**: sentado se fuma la pipa (F). El humo sube liso, después se enrosca, y a veces sale en argollas que avanzan, se abren y se deshacen;
- **el brasero** con su parrilla y un trozo de carne que se va dorando (se le puede dar vuelta), y al lado **el mate y la pava** (M para tomar mate);
- **el taburete junto al sillón** tiene *La última batalla de los Lobos* (el lector recuerda la página);
- **el escritorio bajo la ventana** tiene **la bitácora** y **IDIL** (2006), el libro antiguo de Giorgio, que también se lee entero y se descarga en PDF;
- **la bitácora** es para escribir lo que uno quiera. Se guarda en el mismo equipo y se puede bajar o subir como archivo JSON;
- **la radio vieja**: un clic y suena el blues, otro clic y se apaga;
- **la guitarra vieja**, apoyada en la pared, abre el panel de la banda para tocar con ella;
- **la ventana** muestra el mundo de afuera: cielo, estrellas, la luna en su fase, la cordillera, el lago y dos araucarias. Es un cuadro con profundidad, sin el costo de dibujar el bosque.

Los dos libros también se leen y se descargan desde la luna llena del espacio. *La última batalla de los Lobos* también está en EPUB. El lector funciona incluso abriendo index.html directo desde el computador.

## Otras formas de estar

- **V**: vista en primera persona (los ojos del lobo).
- **G**: modo errante, el lobo recorre el bosque solo mientras se escucha el ambiente.
- **F**: olfatear: hebras sutiles de olor llevan a la junta, a una piedra, a los animales y a la cabaña.
- **Canal de blues** (en ⚙, después de escuchar la primera junta): la banda queda sonando como pista para improvisar con guitarra, armónica o teclado MIDI. Con **T** se toca con el teclado del computador.

## La banda y los instrumentos reales

La banda de las juntas toca con instrumentos grabados (carpeta `instrumentos/`): piano Salamander, guitarra eléctrica, bajo, armonio como lengüeta de armónica y batería acústica. Los créditos están en `instrumentos/CREDITOS.md`.
Al llegar al fuego, el lobo se vuelve Jack (pelo canoso, poncho largo) y puede tocar con la banda: en el panel se elige el tono, la forma (12 compases, cambio rápido, 8 compases, blues menor), el pulso (shuffle, lento 12/8, recto), el tempo, la afinación del La, la escala y el instrumento (armónica, piano, guitarra o bajo). También se puede silenciar cualquier instrumento de la banda para tomar su lugar.

## Versiones

La primera versión queda guardada en `lobos/v1/`.

## Cómo ponerlo en tu sitio

La carpeta `lobos/` está completa por sí sola. Contiene:

```
lobos/
  index.html              ← todo el mundo vive en este archivo
  libro/                  ← el libro: PDF, EPUB, portada y texto para el lector
  v1/                     ← la primera versión, guardada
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
| R o Enter: leer la piedra / entrar a la cabaña · Q y E: girar · Z y X: bucear | botón dorado |
| B: bitácora · P: volver al planeta | arrastrar a la derecha: mirar |

También funciona con mando (gamepad).

## Los lobos

Los lobos son el modelo de Dennis Haupt (3DHaupt.com, licencia CC BY-NC-SA 4.0, en `modelos/`). Su caminar, trotar, galopar, sentarse y echarse vienen de sus animaciones. Encima, el planeta les agrega el aullido a la luna, el olfateo, el beber, el salto con las patas recogidas y el tranco largo del galope.
Ningún lobo es igual a otro: grises, blancos, negros, rojizos, canela, plateados, y cada uno con su variación.
El lobo tiene sed: con el tiempo y la carrera la gota junto al radar se vacía. Olfateando aparece una estela azul hacia el agua, y quieto en la orilla, mirando el agua, bebe.
En primera persona el lobo mira al frente; solo levanta la vista al cielo cuando aúlla.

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
- *IDIL*, Giorgio M. Tamburini (2006), en `libro/`.
- Lobo 3D: Dennis Haupt (3DHaupt.com), «Wolf rigged and game ready», CC BY-NC-SA 4.0 (detalles en `modelos/CREDITOS.md`).
- 3D: Three.js. Código: Chamalnquimyst Labs, diciembre de 2026.

## La manada en línea (v5)

El botón 🐺 de la columna derecha abre la manada. Entras con un nombre que eliges y el pelaje con que te verán; no se pide correo ni se guarda nada. Sin sala, llegas a una fogata pública de 16 lobos, y cuando se llena se abre la siguiente. Con sala y clave entra solo quien las sepa; la sala la abre quien llega primero.

Dentro se ven los lobos de los demás con su nombre encima, y de noche, junto al fuego, a Jack con su manta. Se oyen sus aullidos y las notas que tocan, más suaves cuanto más lejos. **Llamar** le manda tu aullido a una persona y le muestra un haz de luz donde estás. **Ir** te lleva a su lado. **Hablar con voz** abre el micrófono: la voz viaja de navegador a navegador (WebRTC) entre quienes lo encendieron, hasta 8 a la vez.

Servidor: `manada.js` en la raíz del repositorio, conectado a `server.js` (el mismo de Musicosmos en Render). Nada de esto se mezcla con el tráfico de Musicosmos. `/health` cuenta cuántos lobos hay en línea.

### La banda de la manada y los loops

En el panel de la banda está **● Grabar loop**. Graba lo que tocas durante 2, 4 u 8 compases, desde el compás siguiente, y lo deja sonando sobre la banda. Sirve también estando solo, como un pedal de loops.

En la manada, una persona pulsa **Llevar el pulso**. Su banda (tono, forma, tempo y afinación) suena igual y al mismo compás para todos, con la hora del servidor como reloj común. Los loops de cada uno los oyen todos. Así dos o más personas tocan sobre la misma base, o sobre los loops que van dejando.

### En la wifi de la casa (sin Render)

1. Instala Node.js (https://nodejs.org) en el computador.
2. Descarga este repositorio y abre `iniciar-manada-local.bat` en Windows, o `./iniciar-manada-local.sh` en Mac o Linux. La primera vez instala lo necesario.
3. La ventana muestra `En la wifi de la casa: http://192.168.x.x:8080/lobos/`. Abre esa dirección en cada celular o computador conectado a la misma wifi. Si Windows pregunta por el firewall, permite el acceso en **redes privadas**.
4. En cada aparato: 🐺 → Entrar a la manada. Para estar solos en familia, usen una sala con nombre y clave.

La página necesita internet para bajar Three.js. Sin https el navegador no abre el micrófono, así que en la wifi de la casa la voz no está; aullidos, notas, banda y loops sí.
