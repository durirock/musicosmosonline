# Traspaso · Durakinesis · 24-dic-2026

Para quien siga en el proyecto Chamalnquimyst. Léelo entero antes de tocar código.
Lee también `docs/TRASPASO_GEMINI.md` (reglas de trabajo con Andrés) y `docs/lobos-fuente/LEEME.md`.

**[A]** = lo dijo Andrés. **[P]** = propuesta de Claude, sin aprobar. **[V]** = verificado en el código o en la web.

---

## 1. El encargo

**[A]** A **Chamalnquimyst Labs** es a quien le piden estos universos. Este es el tercero:

| | Universo | Para quién |
|---|---|---|
| 1 | Yemanya | encargo externo. El primero |
| 2 | Lobos | encargo externo. El segundo: evolucionó sobre sí mismo y trajo el primer objeto 3D real (el lobo) |
| 3 | **Durakinesis** | **un regalo de Chamalnquimyst Labs a Durakinesis** |

**[A]** Durakinesis es la fusión de los dos anteriores y mucho más. No debe parecerse a ninguno: necesita algo distintivo.

**[A]** Vive en dos casas, igual que los otros:
- **Independiente**, en su propio repositorio de GitHub.
- **Dentro de `public/`** de este repositorio, donde se conecta con todos los otros universos. Las dos se actualizan juntas.

**[V]** Qué cambia entre las dos casas de Lobos hoy: la independiente trae Three.js en `vendor/`, su propio `sw.js` y su `servidor/`. La de `public/` usa el CDN, `../mando.js` y `../apps/instalar.js`.

**[V]** El repositorio independiente `durirock/durakinesis` **todavía no existe**. Hay que crearlo.

---

## 2. Estado actual

**[V]** Hay un prototipo en `public/durakinesis/` (PR #90), instalable y sin señal:
https://durirock.github.io/musicosmosonline/public/durakinesis/

**[A]** Su veredicto: «prototipo razonable». **Se ve pésimo e infantil, y la letra parece Comic Sans.** Sirve para probar ideas, no como base visual.

**Se conserva**, porque ya funciona:
- Título vivo: grabación de la animación de `intro.swf` (`media/titulo.mp4`, `media/intro.mp4`).
- Las reglas de juego de la sección 5.
- Terreno que se repite sobre sí mismo (1536 m): caminar derecho te devuelve al inicio. Horizonte curvo, anillos de detalle, pasto en la GPU.

**Se rehace:** personajes, árboles, casas, pasto, luz, letra e interfaz.

**No está hecho:** multijugador, login de KP, radio, guías, libro de visitas, entrada en `clara/clara.json`.

---

## 3. Dirección de arte

**[A]** Un mundo zen de paisajes prístinos: cordillera, mar, ríos, bosques. La superación de los otros dos. Que dé la ilusión de infinito con el mínimo de recursos, cargue rápido y corra en cualquier celular.

**[A]** Guiño al mundo de los humanos de Dragon Ball Online: sus detalles, su forma, su esperanza. **Nunca nombrarlo dentro del juego** ni usar sus personajes o logos.

**[A]** Runas y dibujos propios de Andrés, que irán apareciendo de a poco.

**[V]** Lo distintivo está en la intro original: **letras de tinta negra que solo se ven por la luz que pasa detrás**, en magenta, verde y celeste. La portada (`index800x600.swf`) es una figura luminosa sentada dentro de una estrella, entre fuego y hojas de roble.

**[P]** Para que deje de verse infantil:
1. **Partir del motor de Lobos** (`docs/lobos-fuente/`: terreno, agua, ríos, árboles, cielo, bloom) y de la luz y las partículas de Yemanya, en vez de seguir puliendo el prototipo.
2. **Modelos reales, no cilindros.** Lo mismo que resolvió al lobo: un humano GLB con esqueleto y licencia clara, proporciones adultas, tela con movimiento. Además rocas y árboles de verdad. Presupuesto: ~2 MB por personaje.
3. **Menos saturación.** Piedra, niebla, agua y madera en tonos bajos. El color fuerte se reserva para el ki.
4. **Atmósfera antes que objetos:** niebla por capas, luz rasante, silencio, vacío.
5. **Tinta** como lenguaje: trazo, enso, sombra. Los seres de tinta van en esa línea.
6. **Letra:** fuera Klee One. Lobos y Yemanya usan Cinzel, Cormorant Garamond y Jost. Probar Shippori Mincho para títulos y una sans sobria para la interfaz, y mostrárselas a Andrés antes de decidir.
7. **Interfaz de símbolos,** casi sin texto, como en Lobos. Fuera los botones redondos con palabras.

---

## 4. El espacio: la historia en satélites

**[A]** El planeta Durakinesis al centro y, alrededor, la historia en el tiempo, con el año bajo cada satélite:

1. **La primera web:** solo enlaces a videos que ya no están.
2. **La segunda web:** la que daba acceso a los viajes astrales y otros temas.
3. **La web oficial,** el satélite más cercano al planeta: primero la intro, luego la portada Flash.
4. **El libro de visitas.** De importancia vital. Debe estar dentro del mundo y también como satélite.

**[A]** Las guías se podrán descargar, incluida la del ki que escribió su hermano cuando era muy pequeño.

**[A]** Dedicatoria en la portada, arriba: **para Wilux, Dante, Chico Bestia y todos los que hicieron esto posible.** Cierre: «Creciendo y floreciendo juntos, en silencio», con un enlace futuro a la canción «Florecer» (en el dictado, «Nanostem»; confirmar si es Nano Stern).

**[A]** Al entrar, muy grande, lo que dijo Chico Bestia sobre qué es Durakinesis. **[V]** Son sus mensajes de marzo de 2009 en https://durakinesis.foroactivo.com/t74-la-historia-de-durakinesis. El prototipo lleva un resumen. Para el texto completo, copiarlo del foro con su crédito y, si se le encuentra, su permiso.

**[A]** Guiño al misterio: muchos preguntaban quién era Durakinesis y el nombre estaba en la página: Andrés Daniel Prado Ceroni, Curicó, Chile.

---

## 5. El mundo y sus reglas

**[A]** El ki impera. Todos sus habitantes pueden moverlo y usarlo. Lo que antes fue motivo de burla aquí es la vida normal.

**[A]** Dos líneas que se desarrollan juntas. No se elige una: todos tienen ambos potenciales.
- **Zen:** linaje de Robert Aitken, John Tarrant y Daniel Terragno, con algo del Cuarto Camino. (Los nombres vienen de un dictado: confirmar la escritura.)
- **Aikido:** línea y libros de Gérard Blaize. El bastón (bo) es parte de ella.
- También tai chi, qigong, energía y medicina.

**[A]** Lanzar ki, mover cosas, volar, y las antiguas «kinesis» (piro, aero…). Se sube de nivel. Meditar de verdad, solo o en grupo, suma como la moneda Dana de KP.

**[A]** Equivalencia: 5 minutos = 150 puntos de voluntad. Cada persona define qué valora y un algoritmo universal lo convierte en nivel. No se compite: se cultiva y se conversa.

**[V]** Fórmula del prototipo, que premia el equilibrio:
`armonía = 2·min(zen, aikido)/(zen+aikido)` · `total = (zen+aikido)·(0,5+0,5·armonía)` · `nivel = 1 + ⌊√(total/150)⌋`

**[A]** «Yo voy detrás tuyo, tú corre»: ese gesto de padre debe estar en el mundo. **[V]** En el prototipo partes de niño y un adulto con farol te sigue. Al despertar los tres bosques creces, y ahora vas tú detrás de un niño.

**[A]** Los tres bosques reales de Pulmón Verde se habitan aquí a medida que se desbloquean. **[V]** En el prototipo:

| Bosque | Despierta con |
|---|---|
| Lenca · Metri | lanzar ki a cinco faroles |
| Puelo | mover tres piedras y dejarlas en equilibrio |
| Añihuarraqui (Curarrehue) | sentarse 30 segundos en la espiral |

**[V]** Seres de tinta: si los chocas, crecen. Si giras con ellos al llegar, se vuelven luz.

**Ideas útiles de Dragon Ball Online** (según su wiki): empezar niño y hacerse adulto tras una prueba, vuelo limitado por aire, impulso corto, guardia y contraataque, energía que se acumula.

---

## 6. Conexiones

**[A]** Se entra sin crear usuario. Con usuario de KP web se abren más posibilidades y todo suma al nivel global.

- **Multijugador: ya existe.** **[V]** `manada.js` da salas públicas de 16, salas con clave, voz y nombre libre, sin cuenta. Hay que agregar `'durakinesis'` a `UNIVERSOS` (hoy solo `lobos` y `yemanya`) y llevar el cliente de red de Lobos (`MANADA_HOLA`, `recibirRed`). El cliente de Yemanya aún no lo tiene.
- **La Clara:** agregar la yema en `public/clara/clara.json` y en el respaldo dentro de `chamalnquimyst.html` (~línea 4309). Tipos de orilla actuales: mar y bosque; habría que crear una propia. Incluir el salto hiperespacial y `data-salto-color`.
- **KP:** `kp-nube.js` y `kpweb/`. Zen y aikido escriben en el mismo sistema de Pv.
- **Radio Tagua Tagua** y música procedural.
- **Reliquias:** `chamalnquimyst.html` ya tiene `intro.swf` en el cenit e `index800x600.swf` en el nadir. Decidir si llevan al planeta nuevo.
- **Sin señal:** ya está en `universos-sw.js` (v38). Subir `VERSION` con cada cambio de archivos.

### Decisión abierta: el chat

**[A]** Quiere conversación abierta, sin filtros ni moderación, con la libertad anónima de los foros.
**[P]** Claude no está de acuerdo en ese punto. El mundo quiere acompañar también a gente joven y a hombres que lo pasan mal, y ahí un chat sin nadie a cargo puede hacer daño. Propuesta: mantener el anonimato y sumar personas moderadoras, botón de ayuda, reportar y bloquear, y un espacio aparte para menores. Resolver antes de abrir el chat al público.

---

## 7. Arqueología pendiente

- **Copia recuperada:** `durakinesis_recuperado.zip`, 154 archivos de Geocities. Está en el PC de Andrés (sin verificar que abra bien). De ahí salen guías y años.
- **Libro de visitas:** `gbooks.melodysoft.com/duranga`. Melodysoft cerró el 30-jun-2021. Buscar en `web.archive.org/web/*/gbooks.melodysoft.com/duranga*`. Desde la nube el archivo está bloqueado; en noviembre funcionó con Claude en Chrome.
- **`durakinesis2.swf`** no está en el repositorio.
- **Dante:** chileno, defendió a Durakinesis en el libro de visitas. Andrés espera encontrarlo ahí.
- **Archivos de Dragon Ball Online:** en el PC de Andrés, solo como referencia visual. No copiar sus modelos ni texturas.

---

## 8. Ruta propuesta [P]

1. **Una sola vista, bien hecha.** Una bahía al alba con cordillera, un humano real de pie y el ki en la mano. Sin juego. Si esa imagen no emociona a Andrés, no se avanza.
2. Crear el repositorio `durakinesis` y `docs/durakinesis-fuente/` con su `build.py`, como Lobos.
3. Mundo: motor de Lobos + luz de Yemanya + los tres bosques.
4. Cuerpo y ki: caminar, sentarse, girar, lanzar, mover, volar.
5. Satélites y libro de visitas, con el material del zip.
6. Manada en línea y zazen en grupo.
7. KP, La Clara y realidad virtual.

## 9. Cuidado

Este repositorio es público. Aquí no van historias personales, datos de pacientes ni claves. Lo íntimo que Andrés cuente se queda en la conversación.
