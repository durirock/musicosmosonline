# De los dibujos al Quinto Elemento

Cómo se hizo `public/patrones-vivos.bin` a partir de los 17 dibujos `.svg` del repo `durirock/ent`. En una carpeta de trabajo, con `ent/` clonado dentro:

1. `node raster.js` pasa cada SVG a PNG (necesita Playwright).
2. `for n in $(seq 0 16); do python3 trazos.py $n; done` limpia los bordes del cuaderno, halla la línea central de cada trazo y mide el recorrido de la tinta desde el nudo del dibujo (numpy, scipy, scikit-image, pillow).
3. `python3 empacar.py` junta todo en un archivo (la ruta de salida es relativa a esta carpeta).

Para sumar un dibujo: ponlo en `ent/`, agrega en `trazos.py` las zonas de papel que haya que borrar (`FUERA`) y su lugar en `LUGAR`, en `public/patrones-vivos.js`.
