# Fuente del planeta de los Lobos

`public/lobos/index.html` se arma con `python3 docs/lobos-fuente/build.py`, que une estas piezas:

- `terreno.js`: el mundo procedural (alturas, ríos, cascadas, lagos). Se prueba con `node stats.js`.
- `contenido.js`: todos los textos en español e inglés (piedras, programas, manada, interfaz).
- `main1.js`: el espacio, las lunas, los archivos holográficos (CSS3D) y el portal del blog.
- `main2.js`: el bosque (terreno, agua, ríos, árboles instanciados, pasto en GPU, cielo, piedras, cabaña, fogatas, huellas).
- `main3.js`: los cuerpos: el lobo sigma, la jauría con su etología, la fauna y las aves.
- `main5.js`: la luna que cambia (y el modo sincrónico con el cielo real) y las juntas de Lobos: el fuego, la gente, Damián y el blues procedural.
- `main6.js`: la cabaña por dentro en primera persona (fuego, sillón, pipa), el lector del libro, la vista del lobo y el canal de blues para tocar encima.
- `main7.js`: el panel de la banda (tono, forma, pulso, afinación, escala, tu instrumento), Jack en la junta, bajo el agua, el andar en primera persona y las tres lunas del cielo.
- `main4.js`: el día y la noche, las piedras, la bitácora, el sonido, la entrada y salida del bosque y el latido del mundo.
- `estilo.html` y `body.html`: la cabeza y la interfaz.
- El túnel hiperespacial (salto) se copia de `public/yemanya/index.html`, idéntico en todas las yemas.

Three.js 0.187.0 por CDN. Con `?debug` en la dirección aparece `LOBOS.dbg` para pruebas.
