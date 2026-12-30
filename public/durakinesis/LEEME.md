# Durakinesis

© 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs. Tercer universo del Labs, un regalo a su comunidad. Se abre en `/durakinesis/`.

| Archivo | Qué hace |
|---|---|
| `js/textos.js` | todo lo que se lee, en español e inglés |
| `js/espacio.js` | el planeta visto desde lejos, hecho sobre el código de Lobos y Yemanyá: su aire, su cielo, las cuatro lunas en órbita, la cámara y el título original de 2004 |
| `js/lunas.js` | tocar una luna, acercarse y abrir en ella la web original que guarda |
| `js/mundo.js` | terreno infinito, agua, árboles, casas, luz del día |
| `js/cuerpo.js` | personas y animales |
| `js/rito.js` | cómo se llega al cojín (reverencia, media vuelta, reverencia a la sangha) y los grupos que meditan en el valle |
| `js/estela.js` | la estela de quien vuela y el estampido al romper la barrera del sonido |
| `js/poderes.js` · `js/juego.js` | árbol de poderes, zazen, joyas, mapa, paneles |
| `js/biblioteca.js` | la gran biblioteca: el trébol y las dos serpientes del cráter, la trenza (zen y aikido a la vez), el menú (tecla L), las salas y la práctica de los preceptos |
| `js/linajes.js` · `js/preceptos.js` | lo que se lee en ella. Una hoja nueva se agrega en `linajes.js`; con `revisar: 1` queda oculta hasta comprobarla |
| `js/luces.js` | la luz que entrena mientras alguien se sienta, y las dos que se van trenzadas |
| `js/natura.js` | lo que se oye cuando la música calla: ráfagas de viento que también mueven el pasto, pájaros, grillos, ranas, agua y lluvia |
| `js/verbo.js` | el texto modula el universo: cada enseñanza cambia un rato viento, niebla, luz, color, sonido y flores |
| `js/usuarios.js` | quién habita: cada usuario (o aspecto de Killer Pendiente) guarda su nombre, cuerpo, nivel, poderes y lugar en el navegador. El que lleva `suma` reúne el nivel y los poderes de todos los aspectos sin quitárselos |
| `js/camino.js` | niveles y misiones: qué pide la gente, cuánto hace crecer y qué poder enseña. `avisa()` y el evento `dk-buena-accion` |
| `js/venenos.js` | odio, codicia e ignorancia: cómo se mueve cada uno y qué gesto lo suelta |
| `js/vida.js` | en qué se transforman: el odio en animales, la codicia en flores y árboles con fruto, la ignorancia en agua clara, mariposas y luciérnagas. Queda guardado en el navegador (`dk_vida`, hasta 72) |
| `js/cubre.js` | la oscuridad que de pronto se posa en un animal, un árbol o un agua del mundo, y cómo se libera. El oscurecimiento es el uniforme `OSC` de `base.js` |
| `js/aspectos.js` | los aspectos y pendientes de Killer Pendiente, del PC (:5000 y :8765) o de la nube (`kp-nube.js`) |
| `js/red.js` | compañía en vivo y lectura de Killer Pendiente |
| `js/zen.js` | el reloj zen de Killer Pendiente en este mismo computador: sentarse aquí lo enciende, y sus bloques marcan zazen y kinhin. Se activa llegando con `?kp=1` |
| `media/*.json` | los SWF originales, con sus enlaces dirigidos a las lunas |
| `v1/` | el prototipo anterior, completo |

Three.js 0.180 y Ruffle 0.8.0 llegan por CDN. `FUENTES.md` reconoce de dónde viene cada enseñanza.

**Apagado por ahora:** jugar con otros y conversar. Para encenderlo: agregar `'durakinesis'` a `UNIVERSOS` en `manada.js` y definir `window.DK_MANADA` antes de `js/juego.js`. Falta decidir antes cómo se cuida el chat.
**Falta:** rescatar el libro de visitas original.
**Pendiente en Killer Pendiente (en descanso, nada cambiado allá):** `/api/micelator-task` solo avisa que el timer partió (`TIMER_STARTED`) cuando el origen es «Musicosmos»; por eso `aspectos.js` se presenta con ese nombre y la ventana de la clave dice Musicosmos. Al aceptar también «Durakinesis», cambiarlo en `empezar()`.
**Nivel:** un nivel es un anillo. Suma lo meditado, lo practicado y lo cuidado (`PR.zen`, `PR.aik`, `PR.cui`). El historial de Killer Pendiente no sube el nivel de golpe: cuenta solo lo que ese aspecto completa en el día, igual para todos y sin mirar los Pv. `leerKP()` y `minutosJustos()` quedan en `red.js` sin usarse.
