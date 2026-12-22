#!/usr/bin/env python3
"""Arma public/lobos/index.html: salto (de Yemanya) + estilo + cuerpo + módulos."""
import re, sys, pathlib
SRC = pathlib.Path(__file__).parent
REPO = pathlib.Path('/home/claude/musicosmosonline')
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / 'public/lobos/index.html'
yem = (REPO / 'public/yemanya/index.html').read_text().split('\n')
a = next(i for i, l in enumerate(yem) if l.strip() == '<script>')
b = next(i for i in range(a, len(yem)) if yem[i].strip() == '</script>')
salto = '\n'.join(yem[a:b + 1])
assert 'Salto' in salto and 'llegar' in salto
terreno = (SRC / 'terreno.js').read_text()
terreno = re.sub(r"\nif \(typeof module !== 'undefined'\).*\n?", '\n', terreno)
js = '\n'.join([terreno, (SRC / 'contenido.js').read_text()] + [(SRC / f'main{i}.js').read_text() for i in (1, 2, 3, '3b', 5, '5b', 4, 6, '6b', 7, 8, 9)])
V = '0.187.0'
head = f'''<!DOCTYPE html>
<html lang="es" data-salto-color="#7FD38A" data-salto-color2="#2F8FB8">
<head>
<meta charset="utf-8">
<meta name="author" content="Andrés Daniel Prado Ceroni · Chamalnquimyst Labs">
<meta name="copyright" content="© 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs">
{salto}
{(SRC / 'estilo.html').read_text()}
</head>
'''
imports = f'''<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@{V}/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@{V}/examples/jsm/"}}}}</script>
<script type="module">
import * as THREE from 'three';
import {{mergeGeometries,mergeVertices}} from 'three/addons/utils/BufferGeometryUtils.js';
import {{EffectComposer}} from 'three/addons/postprocessing/EffectComposer.js';
import {{RenderPass}} from 'three/addons/postprocessing/RenderPass.js';
import {{UnrealBloomPass}} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {{OutputPass}} from 'three/addons/postprocessing/OutputPass.js';
import {{CSS3DRenderer,CSS3DObject}} from 'three/addons/renderers/CSS3DRenderer.js';
import {{GLTFLoader}} from 'three/addons/loaders/GLTFLoader.js';
import {{clone as skClone}} from 'three/addons/utils/SkeletonUtils.js';
'''
html = head + (SRC / 'body.html').read_text() + imports + js + '\n</script>\n<script src="../mando.js"></script>\n</body>\n</html>\n'
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html)
print(OUT, len(html) // 1024, 'KB')
