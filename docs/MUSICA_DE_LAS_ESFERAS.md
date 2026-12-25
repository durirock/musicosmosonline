# La Música de las Esferas · 25-dic-2026

El núcleo sonoro de Chamalnquimyst. Una orquesta que compone sola (El Vuelo del Fénix) y suena de fondo en los universos.

**[A]** = lo dijo Andrés. **[V]** = verificado en el código.

- **[A]** Se llama «La Música de las Esferas». En Musicosmos va arriba, ya no como planeta ni estrella: son estelas que fluyen, como auroras.
- **[A]** Las primeras sinfonías no se borran ni se cambian. El Fénix nace de ellas.
- **[V]** `public/orquesta/`: la app para componer. Nada de compilar; módulos sueltos.
- **[V]** `public/orquesta/esferas/esferas.js`: el conector. Una línea por página. API en la cabecera del archivo.
- **[V]** `public/orquesta/esferas/nucleo.html`: el motor, en un marco oculto del mismo sitio. Compone en `obrero.js`, otro hilo.
- **[V]** `public/orquesta/auroras.js`: las estelas. Una llamada de dibujo por escena; sirve de r128 a r180.
- **[V]** Las grabaciones se guardan en la caché `surgente-muestras-v1`, aparte de las versiones del service worker.

| Universo | Dónde está el gancho | Qué hace |
|---|---|---|
| Musicosmos | `index.html`, antes de `cosmos-musicosmos.js` | Auroras arriba. Se aparta junto a un púlsar o con la lista de canciones |
| Chamalnquimyst | `chamalnquimyst.html`: antes del importmap, tras la nebulosa y en `sonidoFrame` | Auroras. Baja junto al árbol, que tiene su arrullo |
| Sinfonía Gravitacional | `sinfonia_gravitacional.html`: en `init()` y en `updateAudioAnalysis` | Auroras. Graves, medios y agudos mueven la malla |
| Durakinesis | `durakinesis/js/juego.js`, `cuadro()` | Auroras de noche. Silencio en la meditación y con el botón de sonido apagado |

Para sumar otro universo: la línea del conector y, si es Three.js, `Esferas.auroras(THREE, escena)`.
La orquesta de concierto (`snd2/`) no se usa de fondo: su licencia no permite publicidad. De fondo suena la original (CC0 y CC BY).
