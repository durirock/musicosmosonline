# Durakinesis

© 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs. Tercer universo del Labs, un regalo a su comunidad. Se abre en `/durakinesis/`.

| Archivo | Qué hace |
|---|---|
| `js/textos.js` | todo lo que se lee, en español e inglés |
| `js/espacio.js` | el planeta visto desde lejos, hecho sobre el código de Lobos y Yemanyá: su aire, su cielo, las cuatro lunas en órbita, la cámara y el título original de 2004 |
| `js/lunas.js` | tocar una luna, acercarse y abrir en ella la web original que guarda |
| `js/mundo.js` | terreno infinito, agua, árboles, casas, luz del día |
| `js/cuerpo.js` | personas y animales |
| `js/poderes.js` · `js/juego.js` | árbol de poderes, zazen, joyas, mapa, paneles |
| `js/biblioteca.js` | la gran biblioteca: el trébol y las dos hebras del cráter, el menú (tecla L), las salas y la práctica de los preceptos |
| `js/linajes.js` · `js/preceptos.js` | lo que se lee en ella. Una hoja nueva se agrega en `linajes.js`; con `revisar: 1` queda oculta hasta comprobarla |
| `js/red.js` | compañía en vivo y lectura de Killer Pendiente |
| `media/*.json` | los SWF originales, con sus enlaces dirigidos a las lunas |
| `v1/` | el prototipo anterior, completo |

Three.js 0.180 y Ruffle 0.8.0 llegan por CDN. `FUENTES.md` reconoce de dónde viene cada enseñanza.

**Apagado por ahora:** jugar con otros y conversar. Para encenderlo: agregar `'durakinesis'` a `UNIVERSOS` en `manada.js` y definir `window.DK_MANADA` antes de `js/juego.js`. Falta decidir antes cómo se cuida el chat.
**Falta:** cargar `kp-nube.js` para que el zazen de KP sume anillos, y rescatar el libro de visitas original.
