// Service worker común de todo el universo Chamalnquimyst (carpeta public/).
// v2 · OFFLINE: el universo entero se guarda en el teléfono/PC la primera vez que se entra
// y después se navega sin señal (aviones, cerros, Patagonia).
//   · Núcleo  (≈ 6 MB): todas las páginas, scripts, Three.js de los CDN, piano de Labs, kpweb → se baja solo al instalar.
//   · Pesado  (≈ Guardianes 35 MB + canciones de Musicosmos): se baja solo después, con wifi, sin bloquear nada.
//   · Lo que no esté en las listas se guarda la primera vez que se usa (fuentes, samples, nuevos archivos).
//   · Páginas: red primero (máx. 3,5 s) → si no hay señal o es lenta, la copia guardada.
//   · Nada de Firebase, streams en vivo ni WebSockets pasa por aquí: eso lo maneja cada app con su cola offline.
const VERSION = 'v86-2026-12-30';
const NUCLEO = 'universo-nucleo-' + VERSION;
const PESADO = 'universo-pesado-v1';      // no cambia con cada versión: no se re-descargan 35 MB por un arreglo
const VIVO = 'universo-vivo-v1';          // lo que se va guardando al usar
const VIEJOS = ['universos-paginas-v1'];

const LOCALES = [ "./", "apps/yemanya.webmanifest", "apps/iconos/yemanya-mar-192.png", "apps/iconos/yemanya-mar-512.png", "apps/iconos/yemanya-mar-maskable-512.png", "yemanya/", "yemanya/index.html",
  "lobos/", "lobos/index.html", "lobos/manifest.webmanifest", "lobos/iconos/lobos-192.png", "lobos/iconos/lobos-512.png", "lobos/iconos/lobos-maskable-512.png", "lobos/libro/libro.js", "lobos/libro/idil.js", "lobos/libro/idil-portada.jpg", "lobos/modelos/lobo.glb", "lobos/libro/portada.jpg",
  "durakinesis/", "durakinesis/index.html", "durakinesis/manifest.webmanifest", "durakinesis/iconos/duraki-192.png", "durakinesis/iconos/duraki-512.png", "durakinesis/iconos/duraki-maskable-512.png", "durakinesis/js/base.js", "durakinesis/js/cielo.js", "durakinesis/js/radar.js", "durakinesis/js/cuerpo.js", "durakinesis/js/efectos.js", "durakinesis/js/espacio.js", "durakinesis/js/juego.js", "durakinesis/js/lunas.js", "durakinesis/js/mezcla.js", "durakinesis/js/mundo.js", "durakinesis/js/poderes.js", "durakinesis/js/red.js", "durakinesis/js/render.js", "durakinesis/js/sonido.js", "durakinesis/js/textos.js", "durakinesis/js/zen.js", "durakinesis/js/usuarios.js", "durakinesis/js/venenos.js", "durakinesis/js/camino.js", "durakinesis/js/aspectos.js", "durakinesis/media/intro.json", "durakinesis/media/portada.json", "durakinesis/media/intro.mp4", "durakinesis/media/titulo.mp4", "durakinesis/v1/index.html", "durakinesis/v1/media/titulo.mp4", "durakinesis/v1/media/intro.mp4", "durakinesis/v1/media/estrella.jpg", "durakinesis/js/biblioteca.js", "durakinesis/js/verbo.js", "durakinesis/js/natura.js", "durakinesis/js/vida.js", "durakinesis/js/cubre.js", "durakinesis/js/preceptos.js", "durakinesis/js/linajes.js", "durakinesis/js/rito.js", "durakinesis/js/estela.js",
  "loopera-fuego/", "loopera-fuego/index.html", "loopera-fuego/manifest.webmanifest", "loopera-fuego/icono-192.png", "constelaciones/lira-5.jpg",
  "clara/salto.js", "umbral.js", "rotulos.js", "fruto-vivo.js", "nave-humana.js", "patrones-vivos.js", "patrones-vivos.bin", "orquesta/esferas/funk.js",
  // v56 · cómo se ve cada app de las constelaciones
  "constelaciones/bosque-1.jpg", "constelaciones/bosque-2.jpg", "constelaciones/bosque-3.jpg", "constelaciones/bosque-4.jpg", "constelaciones/consulta-0.jpg", "constelaciones/consulta-1.jpg", "constelaciones/consulta-2.jpg", "constelaciones/consulta-3.jpg", "constelaciones/consulta-4.jpg", "constelaciones/consulta-5.jpg", "constelaciones/consulta-6.jpg", "constelaciones/consulta-7.jpg", "constelaciones/eneagrama-0.jpg", "constelaciones/eneagrama-1.jpg", "constelaciones/eneagrama-2.jpg", "constelaciones/eneagrama-3.jpg", "constelaciones/eneagrama-4.jpg", "constelaciones/guerrero-0.jpg", "constelaciones/guerrero-1.jpg", "constelaciones/guerrero-3.jpg", "constelaciones/guerrero-4.jpg", "constelaciones/guerrero-5.jpg", "constelaciones/lira-0.jpg", "constelaciones/lira-1.jpg", "constelaciones/lira-2.jpg", "constelaciones/lira-3.jpg", "constelaciones/lira-4.jpg", "constelaciones/pluma-0.jpg", "constelaciones/pluma-1.jpg", "constelaciones/pluma-2.jpg",
  "clara/clara.json", "aerocosmos.html", "aerocosmos-v1.html", "aerocosmos-v2.html", "funk-v2/compositor.js", "funk-v2/nucleo.js", "funk-v2/felino.js", "funk-v2/felino.bin", "funk-v2/caudal.js", "funk-v2/planeta.js", "funk/compositor.js", "funk/nucleo.js", "funk/felino.js", "funk/felino.bin", "funk/caudal.js", "funk/energia.js", "funk/planeta.js", "funk/hondo.js", "funk/entrada.js", "funk/encuentro.js", "funk/snd/index.json", "agujenegrosinf.html", "agujeronegro.html", "agunegrosinf.html", "apps/guardianes.webmanifest", "apps/iconos/guardianes-192.png", "apps/iconos/guardianes-512.png", "apps/iconos/guardianes-maskable-512.png", "apps/iconos/micelator-192.png", "apps/iconos/micelator-512.png", "apps/iconos/micelator-maskable-512.png", "apps/iconos/mundointerior-192.png", "apps/iconos/mundointerior-512.png", "apps/iconos/mundointerior-maskable-512.png", "apps/iconos/musicosmos-192.png", "apps/iconos/musicosmos-512.png", "apps/iconos/musicosmos-maskable-512.png", "apps/iconos/planetafunk-192.png", "apps/iconos/planetafunk-512.png", "apps/iconos/planetafunk-maskable-512.png", "apps/iconos/sol-192.png", "apps/iconos/sol-512.png", "apps/iconos/sol-maskable-512.png", "apps/instalar.js", "apps/micelator.webmanifest", "apps/mundointerior.webmanifest", "apps/musicosmos.webmanifest", "apps/planetafunk.webmanifest", "apps/sol.webmanifest", "blackhole_kp3.html", "blackholesun.html", "chamalnquimyst.html", "chamalnquimystdurakinesis.html", "constelador.html", "cosmos-musicosmos.js", "cosmos-registro.js", "cosmos-shell.html", "forja_boveda.js", "forja_estelar.js", "forja_kairos.js", "forja_soles.js", "hermitano.html", "index.html", "index1.html", "index2.html", "index3.html", "index800x600.swf", "indexbetacontrol.html", "indexoriginal.html", "indexxx.html", "intro.swf", "kalpa.html", "kp-nube.js", "kpweb/app.js", "kpweb/config.js", "kpweb/estilo.css", "kpweb/flotante.js", "kpweb/icono-192.png", "kpweb/icono-512.png", "kpweb/icono.svg", "kpweb/index.html", "kpweb/manifest.json", "kpweb/sw.js", "kpweb/vendor/firebase-app-compat.js", "kpweb/vendor/firebase-auth-compat.js", "kpweb/vendor/firebase-firestore-compat.js", "labs/index.html", "labs/investigacion/index.html", "labs/investigacion/musica-de-las-esferas/index.html", "labs/investigacion/musica-de-las-esferas/figura-1.jpg", "labs/investigacion/musica-de-las-esferas/figura-5.jpg", "labs/investigacion/musica-de-las-esferas/la-musica-de-las-esferas.pdf", "labs/investigacion/musica-de-las-esferas/the-music-of-the-spheres.pdf", "labs/koto/index.html", "labs/koto/sonido.js", "labs/hang-1/index.html", "labs/hang-1/sonido.js", "labs/piano/A2.mp3", "labs/piano/A3.mp3", "labs/piano/A4.mp3", "labs/piano/A5.mp3", "labs/piano/A6.mp3", "labs/piano/C2.mp3", "labs/piano/C3.mp3", "labs/piano/C4.mp3", "labs/piano/C5.mp3", "labs/piano/C6.mp3", "labs/piano/Ds2.mp3", "labs/piano/Ds3.mp3", "labs/piano/Ds4.mp3", "labs/piano/Ds5.mp3", "labs/piano/Ds6.mp3", "labs/piano/Fs2.mp3", "labs/piano/Fs3.mp3", "labs/piano/Fs4.mp3", "labs/piano/Fs5.mp3", "labs/piano/Fs6.mp3", "labs/sonido.js", "micelator.html", "micelator1.html", "micelator5.9fusion.html", "micelator5_9_fusionado.html", "micelator6.html", "micelator8.html", "micelator9.html", "mundointerior_completo.html", "pikitipu.html", "pikitipu2.html", "planetafunk.html", "portal.js", "mando.js", "AUTORIA.md", "humans.txt", "constelaciones-datos.js", "pulmonverde/index.html", "pulmonverde/quest.js", "pulmonverde/subir.html", "pulmonverde/continentes.js", "pulmonverde/mundo.js", "pulmonverde/media.js", "pulmonverde/costa.js", "pulmonverde/kairos.js", "sinfonia_gravitacional.html", "tiempo.html", "kairos.html", "kairos2.html", "karios2.html", "kairos-siembra.js", "blog/", "blog/index.html", "blog/posts.json", "blog/v1/index.html", "blog/notas-capitan.json", "killerpendiente/evolucion.json", "blog/assets/bitacora.js", "blog/llama/", "blog/llama/index.html", "menu-vivo.js", "aerocosmos-v3.html", "funk-v3/compositor.js", "funk-v3/nucleo.js", "funk-v3/felino.js", "funk-v3/felino.bin", "funk-v3/caudal.js", "funk-v3/planeta.js", "funk-v3/hondo.js", "funk/signos.js", "funk/taller-modelo.js", "funk/taller.js",
  // v27 · viajaban solo si se habían abierto antes: los órganos de Alsinea, Buhito y los módulos vivos
  "pulso-vivo.js", "xeno-instrumentos.js", "oido-vivo.js", "ingreso-vivo.js", "mando-vivo.js", "encuentro-vivo.js", "hifas.js", "formas-cosmicas.js", "pip-organismo.js",
  "alsinea.html", "felino.html", "ribera.html", "organismo.html", "arduinator.html", "endofonia.html", "retrato-alsinea.jpg", "retrato-felino.jpg", "retrato-ribera.jpg",
  "buhito/", "buhito/index.html", "buhito/v1/index.html", "buhito/v2/index.html", "buhito/v3/index.html",
  "mundointerior_portales.html", "guerrerosamuray.html", "neurolock.html", "pintor.html", "arduinator4.html",
  "blog/posts/kairos-2-0/index.html", "blog/posts/el-camarote-de-jyorg/index.html", "blog/posts/para-mi-nino/index.html", "blog/posts/los-tres-vuelos/index.html", "blog/posts/ser-el-buho/index.html", "blog/assets/suscribir.js",
  // v40 · La Música de las Esferas y la Orquesta del Surgente. Las grabaciones quedan en su propia caché (surgente-muestras-v1) al sonar
  "orquesta/", "orquesta/agujero.js", "orquesta/anatomia.js", "orquesta/app.js", "orquesta/auroras.js", "orquesta/ave.js", "orquesta/concierto.js", "orquesta/escuela.js", "orquesta/esferas/esferas.js", "orquesta/esferas/index.html", "orquesta/esferas/nucleo.html", "orquesta/esferas/nucleo.js", "orquesta/biblio.js", "orquesta/consola.js", "orquesta/corrige.js", "orquesta/obras/para-mi-nino.mid", "orquesta/esferas/obrero.js", "orquesta/estilo.css", "orquesta/fenix.js", "orquesta/fondo.js", "orquesta/director.js", "orquesta/iconos/orquesta-192.png", "orquesta/iconos/orquesta-512.png", "orquesta/index.html", "orquesta/en.js", "orquesta/harmonia.js", "orquesta/idioma.js", "orquesta/leer.js", "orquesta/lib/jspdf.umd.min.js", "orquesta/lib/lame.min.js", "orquesta/lib/svg2pdf.umd.min.js", "orquesta/lib/three.min.js", "orquesta/lib/vexflow-bravura.js", "orquesta/manifest.webmanifest", "orquesta/mipiano.js", "orquesta/motor.js", "orquesta/obra.js", "orquesta/orquesta.js", "orquesta/partitura.js", "orquesta/piano.js", "orquesta/snd/index.json", "orquesta/snd2/index.json", "orquesta/sonido.js", "orquesta/surgente.webp", "orquesta/toma.js", "orquesta/viaja.js" ];
const CDN = [
  "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js",
  "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.core.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/RenderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/OutputPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/ShaderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/MaskPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/Pass.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/shaders/CopyShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/shaders/LuminosityHighPassShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/shaders/OutputShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/renderers/CSS3DRenderer.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/geometries/BoxLineGeometry.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/EffectComposer.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/RenderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/ShaderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/UnrealBloomPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/renderers/CSS3DRenderer.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/CopyShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/LuminosityHighPassShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.145.0/build/three.min.js",
  "https://cdn.jsdelivr.net/npm/three@0.145.0/examples/js/postprocessing/EffectComposer.js",
  "https://cdn.jsdelivr.net/npm/three@0.145.0/examples/js/postprocessing/RenderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.145.0/examples/js/postprocessing/ShaderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.145.0/examples/js/postprocessing/UnrealBloomPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.145.0/examples/js/shaders/CopyShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.145.0/examples/js/shaders/LuminosityHighPassShader.js",
  "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/tween.js/18.6.4/tween.umd.js",
  "https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
  "https://cdn.jsdelivr.net/npm/smplr@1.2.0/dist/index.mjs",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/controls/OrbitControls.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/objects/Sky.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/EffectComposer.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/OutputPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/RenderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/ShaderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/UnrealBloomPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/MaskPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/Pass.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/shaders/CopyShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/shaders/LuminosityHighPassShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/shaders/OutputShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/renderers/CSS3DRenderer.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.core.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/objects/Sky.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/OutputPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/RenderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/ShaderPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/MaskPass.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/Pass.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/shaders/CopyShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/shaders/LuminosityHighPassShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/shaders/OutputShader.js",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/renderers/CSS3DRenderer.js",
  // WebGPU de Alsinea / Felino / Ribera
  "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.webgpu.js",
  "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.tsl.js",
  "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js",
  "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/controls/OrbitControls.js",
  "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/tsl/display/BloomNode.js"
];
const GUARDIANES = [ "guardianes2/index.apple-touch-icon.png", "guardianes2/index.audio.worklet.js", "guardianes2/index.html", "guardianes2/index.icon.png", "guardianes2/index.js", "guardianes2/index.pck", "guardianes2/index.png", "guardianes2/index.wasm", "guardianes2/kp2-celular.js", "guardianes2/kp2-nube.js", "audio/paraisa.m4a" ];
// Lobos (v37): Three.js 0.187.0 que usa el planeta (núcleo), e instrumentos + libro (pesado, con wifi).
const LOBOS_CDN = ["https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/GLTFLoader.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/postprocessing/EffectComposer.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/postprocessing/MaskPass.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/postprocessing/OutputPass.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/postprocessing/Pass.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/postprocessing/RenderPass.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/postprocessing/ShaderPass.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/postprocessing/UnrealBloomPass.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/renderers/CSS3DRenderer.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/shaders/CopyShader.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/shaders/LuminosityHighPassShader.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/shaders/OutputShader.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/utils/BufferGeometryUtils.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/utils/SkeletonUtils.js"];
const LOBOS_PESADO = ["lobos/instrumentos/CREDITOS.md", "lobos/instrumentos/armonica/A3.mp3", "lobos/instrumentos/armonica/A4.mp3", "lobos/instrumentos/armonica/C3.mp3", "lobos/instrumentos/armonica/C4.mp3", "lobos/instrumentos/armonica/C5.mp3", "lobos/instrumentos/armonica/D5.mp3", "lobos/instrumentos/armonica/Ds3.mp3", "lobos/instrumentos/armonica/Ds4.mp3", "lobos/instrumentos/armonica/Fs3.mp3", "lobos/instrumentos/bajo/As1.mp3", "lobos/instrumentos/bajo/As2.mp3", "lobos/instrumentos/bajo/Cs2.mp3", "lobos/instrumentos/bajo/Cs3.mp3", "lobos/instrumentos/bajo/E1.mp3", "lobos/instrumentos/bajo/E2.mp3", "lobos/instrumentos/bajo/E3.mp3", "lobos/instrumentos/bajo/G1.mp3", "lobos/instrumentos/bajo/G2.mp3", "lobos/instrumentos/bajo/G3.mp3", "lobos/instrumentos/bateria/hihat.mp3", "lobos/instrumentos/bateria/kick.mp3", "lobos/instrumentos/bateria/snare.mp3", "lobos/instrumentos/bateria/tom1.mp3", "lobos/instrumentos/guitarra/A2.mp3", "lobos/instrumentos/guitarra/A3.mp3", "lobos/instrumentos/guitarra/A4.mp3", "lobos/instrumentos/guitarra/A5.mp3", "lobos/instrumentos/guitarra/C3.mp3", "lobos/instrumentos/guitarra/C4.mp3", "lobos/instrumentos/guitarra/C5.mp3", "lobos/instrumentos/guitarra/C6.mp3", "lobos/instrumentos/guitarra/Cs2.mp3", "lobos/instrumentos/guitarra/Ds3.mp3", "lobos/instrumentos/guitarra/Ds4.mp3", "lobos/instrumentos/guitarra/Ds5.mp3", "lobos/instrumentos/guitarra/E2.mp3", "lobos/instrumentos/guitarra/Fs2.mp3", "lobos/instrumentos/guitarra/Fs3.mp3", "lobos/instrumentos/guitarra/Fs4.mp3", "lobos/instrumentos/guitarra/Fs5.mp3", "lobos/instrumentos/piano/A2.mp3", "lobos/instrumentos/piano/A3.mp3", "lobos/instrumentos/piano/A4.mp3", "lobos/instrumentos/piano/A5.mp3", "lobos/instrumentos/piano/C2.mp3", "lobos/instrumentos/piano/C3.mp3", "lobos/instrumentos/piano/C4.mp3", "lobos/instrumentos/piano/C5.mp3", "lobos/instrumentos/piano/Ds2.mp3", "lobos/instrumentos/piano/Ds3.mp3", "lobos/instrumentos/piano/Ds4.mp3", "lobos/instrumentos/piano/Ds5.mp3", "lobos/instrumentos/piano/Fs2.mp3", "lobos/instrumentos/piano/Fs3.mp3", "lobos/instrumentos/piano/Fs4.mp3", "lobos/instrumentos/piano/Fs5.mp3", "lobos/libro/esquema-depresion.svg", "lobos/libro/idil-giorgio-tamburini.pdf", "lobos/libro/idil-portada.jpg", "lobos/libro/idil.js", "lobos/libro/la-ultima-batalla-de-los-lobos.epub", "lobos/libro/la-ultima-batalla-de-los-lobos.pdf", "lobos/libro/libro.js", "lobos/libro/portada.jpg", "lobos/libro/programas-2020-giorgio-tamburini.epub", "lobos/libro/programas-2020-giorgio-tamburini.pdf", "lobos/libro/programas.js"];
const CANCIONES = [
  "https://files.catbox.moe/kmzejt.flac",
  "https://files.catbox.moe/sge1i6.flac",
  "https://files.catbox.moe/m4h5se.flac",
  "https://files.catbox.moe/vk6oe3.flac",
  "https://files.catbox.moe/103wdw.mp3",
  "https://files.catbox.moe/q95jbe.flac"
];
// Hosts externos que sí se guardan (librerías, fuentes, samples, canciones). El resto pasa directo.
const HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com',
  'files.catbox.moe', 'cdn.tailwindcss.com', 'gleitz.github.io', 'smpldsnds.github.io'];

const base = new URL('./', self.registration.scope).href;
const abs = (u) => new URL(u, base).href;

async function guardarUno(cache, url) {
  try {
    if (await cache.match(url)) return 'ya';
    let r;
    try { r = await fetch(url, { mode: 'cors', credentials: 'omit' }); } catch (e) { r = null; }
    if (!r || !(r.ok || r.type === 'opaque')) { try { r = await fetch(url, { mode: 'no-cors' }); } catch (e) { return false; } }
    if (r && (r.ok || r.type === 'opaque')) { await cache.put(url, r); return true; }
  } catch (e) { }
  return false;
}
async function guardarLista(nombre, lista, avisar) {
  const cache = await caches.open(nombre);
  let hechos = 0, nuevos = 0;
  const cola = lista.slice();
  const trabajar = async () => { while (cola.length) { const u = cola.shift(); const r = await guardarUno(cache, u); hechos++; if (r !== 'ya') { nuevos++; if (avisar) avisar(hechos, lista.length); } } };
  await Promise.all([trabajar(), trabajar(), trabajar(), trabajar()]);
  return nuevos;
}
async function avisarClientes(msg) {
  const cs = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  cs.forEach((c) => c.postMessage(msg));
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(guardarLista(NUCLEO, LOCALES.map(abs).concat(CDN, LOBOS_CDN), (h, t) => { if (h % 10 === 0 || h === t) avisarClientes({ tipo: 'offline-progreso', fase: 'nucleo', h, t }); }));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => VIEJOS.includes(k) || (k.startsWith('universo-nucleo-') && k !== NUCLEO)).map((k) => caches.delete(k)));
    await self.clients.claim();
    avisarClientes({ tipo: 'offline-listo', fase: 'nucleo' });
  })());
});

// Las páginas piden el paquete pesado (con wifi) o el usuario lo fuerza.
let pesadoEnCurso = null;
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.tipo === 'llevar-todo') {
    if (!pesadoEnCurso) pesadoEnCurso = (async () => {
      const a = await guardarLista(PESADO, GUARDIANES.map(abs), (h, t) => avisarClientes({ tipo: 'offline-progreso', fase: 'guardianes', h, t }));
      const b = await guardarLista(PESADO, CANCIONES, (h, t) => avisarClientes({ tipo: 'offline-progreso', fase: 'canciones', h, t }));
      const c = await guardarLista(PESADO, LOBOS_PESADO.map(abs), (h, t) => avisarClientes({ tipo: 'offline-progreso', fase: 'lobos', h, t }));
      if (a + b + c) avisarClientes({ tipo: 'offline-listo', fase: 'todo' });
    })().finally(() => { pesadoEnCurso = null; });
    e.waitUntil(pesadoEnCurso);
  } else if (d.tipo === 'estado') {
    // cuenta exacta de lo que falta del núcleo y de lo pesado
    e.waitUntil((async () => {
      const faltan = async (nombre, lista) => { const c = await caches.open(nombre); let n = 0; for (const u of lista) if (!(await c.match(u, { ignoreVary: true }))) n++; return n; };
      const nucleo = LOCALES.map(abs).concat(CDN, LOBOS_CDN);
      const fN = await faltan(NUCLEO, nucleo);
      const fP = await faltan(PESADO, GUARDIANES.map(abs).concat(CANCIONES, LOBOS_PESADO.map(abs)));
      e.source && e.source.postMessage({ tipo: 'offline-estado', faltaNucleo: fN, totalNucleo: nucleo.length, faltaPesado: fP, version: VERSION });
    })());
  } else if (d.tipo === 'completar') {
    e.waitUntil(guardarLista(NUCLEO, LOCALES.map(abs).concat(CDN, LOBOS_CDN), (h, t) => avisarClientes({ tipo: 'offline-progreso', fase: 'nucleo', h, t }))
      .then(() => avisarClientes({ tipo: 'offline-listo', fase: 'nucleo' })));
  }
});

async function buscarCopia(req) {
  const m = await caches.match(req, { ignoreVary: true });
  if (m) return m;
  // Sin la consulta (?v=…) solo para páginas: un script pedido con versión nueva nunca recibe la copia vieja
  // (eso rompía Labs: página nueva + sonido.js viejo → «does not provide an export named VOCES»).
  if (req.mode !== 'navigate' && new URL(req.url).search) return null;
  return caches.match(req.url.split('#')[0], { ignoreSearch: true, ignoreVary: true });
}
// La copia fresca reemplaza a la vieja en TODAS las cachés que la tengan (si no, una copia
// offline antigua — p. ej. el .pck de Guardianes — seguiría ganando en caches.match para siempre).
async function refrescar(req, resp) {
  if (!resp || !resp.ok || resp.status === 206) return;
  let puesto = false;
  for (const nombre of await caches.keys()) {
    const c = await caches.open(nombre);
    if (await c.match(req, { ignoreVary: true })) { await c.put(req, resp.clone()); puesto = true; }
  }
  if (!puesto) await guardarVivo(req, resp, NUCLEO);
}
async function guardarVivo(req, resp, nombre) {
  try { if (resp && (resp.ok || resp.type === 'opaque') && resp.status !== 206) { const c = await caches.open(nombre || VIVO); await c.put(req, resp); } } catch (e) { }
}
// Audios con Range (el <audio> pide trozos): se responde el trozo desde la copia completa.
async function responderRango(req, copia) {
  if (copia.type === 'opaque') return copia;
  const rango = req.headers.get('range');
  const buf = await copia.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(rango || '');
  const total = buf.byteLength;
  const ini = m && m[1] ? +m[1] : 0;
  const fin = m && m[2] ? Math.min(+m[2], total - 1) : total - 1;
  return new Response(buf.slice(ini, fin + 1), { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': copia.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${ini}-${fin}/${total}`,
    'Content-Length': String(fin - ini + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  const propio = url.origin === self.location.origin;
  if (!propio && !HOSTS.includes(url.hostname)) return;            // Firebase, zeno.fm, YouTube… directo
  if (propio && !url.href.startsWith(base)) return;
  if (propio && url.pathname.includes('/kpweb/')) return;          // kpweb tiene su propio service worker

  // Páginas: red primero con paciencia limitada, después la copia
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const red = fetch(req).then((r) => { if (r && r.ok) { const c = r.clone(); caches.open(NUCLEO).then((ca) => ca.put(req.url.split('?')[0].split('#')[0], c)); } return r; });
      const plazo = new Promise((ok) => setTimeout(ok, 3500, null));
      try {
        const r = await Promise.race([red, plazo]);
        if (r) return r;
        const copia = await buscarCopia(req);
        if (copia) { red.catch(() => { }); return copia; }
        return await red;
      } catch (err) {
        let copia = await buscarCopia(req);
        // /yemanya (la coordenada de una yema) sin señal: el cosmos guardado, que lee ?en / la ruta y llega frente a ella
        if (!copia && propio && /^\/[a-z0-9-]+$/i.test(url.pathname) && base === url.origin + '/') copia = await buscarCopia(new Request(base + 'chamalnquimyst.html'));
        return copia || new Response('<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#05070a;color:#9db0a7;font:16px system-ui;display:grid;place-items:center;height:100vh;margin:0;text-align:center">◈<br>Este rincón aún no viajaba contigo.<br><a style="color:#7dffb0" href="' + base + 'chamalnquimyst.html">volver al Sol</a></body>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  // Audio/video con Range
  if (req.headers.has('range')) {
    e.respondWith((async () => {
      const copia = await buscarCopia(new Request(req.url));
      if (copia) return responderRango(req, copia);
      return fetch(req);
    })());
    return;
  }

  // Pulmón Verde se actualiza desde subir.html: sus datos, red primero
  if (propio && /\/pulmonverde\/(media|mundo)\.js$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => { if (r.ok) e.waitUntil(guardarVivo(req, r.clone(), NUCLEO)); return r; })
      .catch(async () => (await buscarCopia(req)) || new Response('', { status: 504 })));
    return;
  }

  // Código propio (scripts, módulos, estilos, json): red primero con paciencia corta, igual que las páginas,
  // para que una página nueva nunca corra con un módulo viejo. Sin señal, la copia guardada.
  if (propio && /\.(m?js|css|json)$/.test(url.pathname)) {
    e.respondWith((async () => {
      const red = fetch(req).then((r) => { if (r && r.ok) e.waitUntil(refrescar(req, r.clone())); return r; });
      const plazo = new Promise((ok) => setTimeout(ok, 3500, null));
      try {
        const r = await Promise.race([red, plazo]);
        if (r) return r;
        const copia = await buscarCopia(req);
        if (copia) { red.catch(() => { }); return copia; }
        return await red;
      } catch (err) { return (await buscarCopia(req)) || new Response('', { status: 504, statusText: 'sin señal' }); }
    })());
    return;
  }

  // Todo lo demás: la copia al instante. Archivos propios se refrescan por detrás; CDN versionados no se vuelven a pedir.
  e.respondWith((async () => {
    const copia = await buscarCopia(req);
    if (copia) {
      if (propio) e.waitUntil(fetch(req).then((r) => refrescar(req, r)).catch(() => { }));
      return copia;
    }
    try { const r = await fetch(req); e.waitUntil(guardarVivo(req, r.clone(), propio ? NUCLEO : VIVO)); return r; }
    catch (err) { return new Response('', { status: 504, statusText: 'sin señal' }); }
  })());
});
