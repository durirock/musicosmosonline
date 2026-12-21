"""Arma el libro «Los programas de 2020» de Giorgio Tamburini: lector (programas.js), PDF y EPUB.
Las transcripciones completas van en programas/transcripciones/<id>.txt (un párrafo por línea).
Uso: python3 programas/armar.py  (desde lobos-src)"""
import json, subprocess, pathlib, html, zipfile, datetime
from reportlab.lib.pagesizes import A5
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Image
from reportlab.lib import colors

AQUI = pathlib.Path(__file__).parent
SRC = AQUI.parent
OUT = pathlib.Path('/home/claude/musicosmosonline/public/lobos/libro')
D = json.loads(subprocess.check_output(['node', str(AQUI / 'extraer.mjs'), str(SRC / 'contenido.js')]))
V = D['VIDEOS']
TR = AQUI / 'transcripciones'
MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
def fecha(f): y, m, d = f.split('-'); return f'{int(d)} de {MES[int(m)-1]} de {y}'
def trans(v):
    p = TR / f"{v['id']}.txt"
    if p.exists():
        L = [x.strip() for x in p.read_text(encoding='utf-8').splitlines() if x.strip()]
        if L: return L
    return None

# el esquema de estudio del programa sobre la depresión (a partir de su esencia)
ESQ_ID = '5ocGtQMYfMI'
ESQUEMA = [
    ('h', 'Esquema de estudio'),
    ('p', '<b>1. Qué es.</b> La depresión es un síndrome: un conjunto de síntomas que puede tener causas distintas.'),
    ('p', '<b>2. Dos orígenes, igual de válidos.</b> Orgánico: el tratamiento central es psiquiátrico. Psíquico: el tratamiento central es la psicoterapia.'),
    ('p', '<b>3. El núcleo psíquico.</b> La experiencia temprana de perder el amor a pesar de todo esfuerzo.'),
    ('p', '<b>4. El camino.</b> (a) Volverse una fuente de amor imposible de perder: mirarse como se mira a un hijo o a un amigo. (b) Llevar ese amor afuera. (c) Agradecer. (d) Meditar.'),
    ('p', '<i>Apunte armado a partir de la esencia del programa. Cuando esté la transcripción completa, se afina con sus palabras.</i>'),
]
SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 520" font-family="Georgia,serif">
<rect width="640" height="520" fill="#f4ecd8"/>
<defs><marker id="f" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5a4020"/></marker></defs>
<g stroke="#5a4020" stroke-width="1.6" fill="none" marker-end="url(#f)">
<path d="M320 78V108M320 108L170 140M320 108L470 140"/><path d="M170 196V226"/><path d="M470 196V226"/><path d="M470 282V312"/>
<path d="M470 368L420 398M420 398H340"/></g>
<g font-size="15" text-anchor="middle" fill="#2a1c0c">
<rect x="200" y="28" width="240" height="50" rx="10" fill="#e6d3a8" stroke="#5a4020"/><text x="320" y="50" font-size="17" font-weight="bold">Depresión</text><text x="320" y="69" font-size="13">un síndrome</text>
<rect x="60" y="140" width="220" height="56" rx="10" fill="#fff8e8" stroke="#5a4020"/><text x="170" y="163">Causa orgánica</text><text x="170" y="183" font-size="13">igual de válida</text>
<rect x="360" y="140" width="220" height="56" rx="10" fill="#fff8e8" stroke="#5a4020"/><text x="470" y="163">Causa psíquica</text><text x="470" y="183" font-size="13">igual de válida</text>
<rect x="60" y="226" width="220" height="56" rx="10" fill="#dfe8d8" stroke="#3a5a3a"/><text x="170" y="250">Tratamiento central:</text><text x="170" y="270" font-weight="bold">psiquiátrico</text>
<rect x="360" y="226" width="220" height="56" rx="10" fill="#dfe8d8" stroke="#3a5a3a"/><text x="470" y="250">Tratamiento central:</text><text x="470" y="270" font-weight="bold">psicoterapia</text>
<rect x="340" y="312" width="260" height="56" rx="10" fill="#f0dcc8" stroke="#7a3a1e"/><text x="470" y="335">Núcleo: haber perdido el amor</text><text x="470" y="355" font-size="13">pese a todo esfuerzo (temprano)</text>
</g>
<g font-size="14" fill="#2a1c0c"><text x="40" y="412" font-size="16" font-weight="bold">El camino</text>
<rect x="40" y="424" width="132" height="70" rx="10" fill="#fff8e8" stroke="#5a4020"/><text x="106" y="448" text-anchor="middle">1. Ser fuente</text><text x="106" y="466" text-anchor="middle" font-size="12">de un amor que</text><text x="106" y="482" text-anchor="middle" font-size="12">no se pierde</text>
<rect x="188" y="424" width="132" height="70" rx="10" fill="#fff8e8" stroke="#5a4020"/><text x="254" y="448" text-anchor="middle">2. Mirarse</text><text x="254" y="466" text-anchor="middle" font-size="12">como a un hijo</text><text x="254" y="482" text-anchor="middle" font-size="12">o a un amigo</text>
<rect x="336" y="424" width="132" height="70" rx="10" fill="#fff8e8" stroke="#5a4020"/><text x="402" y="448" text-anchor="middle">3. Llevarlo</text><text x="402" y="466" text-anchor="middle" font-size="12">afuera</text>
<rect x="484" y="424" width="132" height="70" rx="10" fill="#fff8e8" stroke="#5a4020"/><text x="550" y="448" text-anchor="middle">4. Agradecer</text><text x="550" y="466" text-anchor="middle" font-size="12">y meditar</text></g>
<g stroke="#5a4020" stroke-width="1.6" marker-end="url(#f)"><path d="M172 459H186"/><path d="M320 459H334"/><path d="M468 459H482"/></g>
<text x="320" y="512" text-anchor="middle" font-size="11" fill="#7a6040">Psicología de la depresión · Giorgio Tamburini, 2020 · esquema de estudio</text>
</svg>"""
(OUT / 'esquema-depresion.svg').write_text(SVG, encoding='utf-8')

# ── el libro para el lector
pags, caps = [], []
pags.append([['h', 'Los programas de 2020'], ['p', 'Giorgio M. Tamburini'], ['p', 'Ocho programas de Psicología Conjetural, publicados en YouTube entre marzo y noviembre de 2020: su esencia, su descripción y, cuando está, la transcripción completa.'],
             ['p', '<i>Reunidos para la biblioteca de la cabaña de Jack.</i>']])
for i, v in enumerate(V):
    caps.append([v['t']['es'], len(pags)])
    p1 = [['h', html.escape(v['t']['es'])], ['p', f"{fecha(v['f'])} · {v['dur']} · <a href=\"https://www.youtube.com/watch?v={v['id']}\" target=\"_blank\" rel=\"noopener\">YouTube ↗</a>"],
          ['p', '<b>Esencia.</b> ' + html.escape(v['e']['es'])], ['p', '<i>' + html.escape(v['e']['en']) + '</i>'], ['p', '<b>Descripción.</b> ' + html.escape(v['d']['es'])]]
    pags.append(p1)
    if v['id'] == ESQ_ID:
        pags.append([[k, t] for k, t in ESQUEMA] + [['p', '<img src="libro/esquema-depresion.svg" alt="Esquema" style="width:100%;border-radius:8px">']])
    T = trans(v)
    if T:
        pg, n = [['h', 'Transcripción']], 0
        for x in T:
            if n > 1600: pags.append(pg); pg, n = [], 0
            pg.append(['p', html.escape(x)]); n += len(x)
        if pg: pags.append(pg)
    else:
        pags.append([['h', 'Transcripción'], ['p', '<i>La transcripción completa de este programa todavía no está en la biblioteca.</i>']])
data = {'titulo': 'Los programas de 2020', 'autor': 'Giorgio M. Tamburini', 'anio': 2020, 'capitulos': caps, 'paginas': pags}
(OUT / 'programas.js').write_text('window.PROGRAMAS_DATA=' + json.dumps(data, ensure_ascii=False) + ';\n', encoding='utf-8')

# ── PDF
st = lambda **k: ParagraphStyle('x', **{'fontName': 'Times-Roman', 'fontSize': 10.5, 'leading': 15, **k})
T1, T2, P, PI = st(fontSize=20, leading=24, spaceAfter=10, fontName='Times-Bold'), st(fontSize=15, leading=19, spaceAfter=6, fontName='Times-Bold'), st(spaceAfter=7), st(spaceAfter=7, fontName='Times-Italic', textColor=colors.HexColor('#5a4a30'))
E = [Spacer(1, 40 * mm), Paragraph('Los programas de 2020', T1), Paragraph('Giorgio M. Tamburini', T2), Spacer(1, 6 * mm),
     Paragraph('Ocho programas de Psicología Conjetural publicados en YouTube entre marzo y noviembre de 2020: su esencia, su descripción y, cuando está, la transcripción completa.', P), PageBreak()]
for v in V:
    E += [Paragraph(html.escape(v['t']['es']), T1), Paragraph(f"{fecha(v['f'])} · {v['dur']} · youtube.com/watch?v={v['id']}", PI), Paragraph('<b>Esencia.</b> ' + html.escape(v['e']['es']), P),
          Paragraph(html.escape(v['e']['en']), PI), Paragraph('<b>Descripción.</b> ' + html.escape(v['d']['es']), P)]
    if v['id'] == ESQ_ID:
        E.append(Paragraph('Esquema de estudio', T2))
        for k, t in ESQUEMA[1:]: E.append(Paragraph(t, PI if t.startswith('<i>') else P))
        try:
            import cairosvg; png = OUT.parent / '.esq.png'; cairosvg.svg2png(bytestring=SVG.encode(), write_to=str(png), output_width=1280); E += [Spacer(1, 3 * mm), Image(str(png), width=120 * mm, height=97.5 * mm)]
        except Exception as ex: print('sin diagrama en el PDF:', ex)
    T = trans(v); E.append(Paragraph('Transcripción', T2))
    E += [Paragraph(html.escape(x), P) for x in T] if T else [Paragraph('La transcripción completa de este programa todavía no está en la biblioteca.', PI)]
    E.append(PageBreak())
SimpleDocTemplate(str(OUT / 'programas-2020-giorgio-tamburini.pdf'), pagesize=A5, leftMargin=16 * mm, rightMargin=16 * mm, topMargin=16 * mm, bottomMargin=16 * mm, title='Los programas de 2020', author='Giorgio M. Tamburini').build(E)
png = OUT.parent / '.esq.png'
# ── EPUB
def xh(t, cuerpo): return f'<?xml version="1.0" encoding="utf-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xml:lang="es"><head><title>{html.escape(t)}</title><link rel="stylesheet" href="e.css"/></head><body>{cuerpo}</body></html>'
cap = []
for i, v in enumerate(V):
    b = f"<h1>{html.escape(v['t']['es'])}</h1><p class='m'>{fecha(v['f'])} · {v['dur']}</p><p><b>Esencia.</b> {html.escape(v['e']['es'])}</p><p class='m'>{html.escape(v['e']['en'])}</p><p><b>Descripción.</b> {html.escape(v['d']['es'])}</p>"
    if v['id'] == ESQ_ID: b += '<h2>Esquema de estudio</h2>' + ''.join(f'<p>{t}</p>' for k, t in ESQUEMA[1:]) + '<p><img src="esquema-depresion.svg" alt="Esquema"/></p>'
    T = trans(v); b += '<h2>Transcripción</h2>' + (''.join(f'<p>{html.escape(x)}</p>' for x in T) if T else "<p class='m'>La transcripción completa de este programa todavía no está en la biblioteca.</p>")
    cap.append((f'c{i}.xhtml', v['t']['es'], xh(v['t']['es'], b)))
uid = 'urn:uuid:programas-2020-tamburini'; hoy = datetime.date.today().isoformat()
man = ''.join(f'<item id="c{i}" href="{f}" media-type="application/xhtml+xml"/>' for i, (f, t, _) in enumerate(cap))
opf = f'<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">{uid}</dc:identifier><dc:title>Los programas de 2020</dc:title><dc:creator>Giorgio M. Tamburini</dc:creator><dc:language>es</dc:language><meta property="dcterms:modified">{hoy}T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="e.css" media-type="text/css"/><item id="t" href="titulo.xhtml" media-type="application/xhtml+xml"/><item id="svg" href="esquema-depresion.svg" media-type="image/svg+xml"/>{man}</manifest><spine><itemref idref="t"/>{"".join(f"<itemref idref=\"c{i}\"/>" for i in range(len(cap)))}</spine></package>'
nav = xh('Índice', '<nav epub:type="toc" xmlns:epub="http://www.idpf.org/2007/ops"><h1>Índice</h1><ol>' + ''.join(f'<li><a href="{f}">{html.escape(t)}</a></li>' for f, t, _ in cap) + '</ol></nav>')
with zipfile.ZipFile(OUT / 'programas-2020-giorgio-tamburini.epub', 'w') as z:
    z.writestr(zipfile.ZipInfo('mimetype'), 'application/epub+zip', compress_type=zipfile.ZIP_STORED)
    z.writestr('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/c.opf" media-type="application/oebps-package+xml"/></rootfiles></container>', compress_type=zipfile.ZIP_DEFLATED)
    z.writestr('OEBPS/c.opf', opf, compress_type=zipfile.ZIP_DEFLATED); z.writestr('OEBPS/nav.xhtml', nav, compress_type=zipfile.ZIP_DEFLATED)
    z.writestr('OEBPS/e.css', 'body{font-family:serif;line-height:1.5}h1{font-size:1.5em}.m{color:#6a5a40;font-style:italic}img{max-width:100%}', compress_type=zipfile.ZIP_DEFLATED)
    z.writestr('OEBPS/titulo.xhtml', xh('Los programas de 2020', '<h1>Los programas de 2020</h1><p>Giorgio M. Tamburini</p>'), compress_type=zipfile.ZIP_DEFLATED)
    z.writestr('OEBPS/esquema-depresion.svg', SVG, compress_type=zipfile.ZIP_DEFLATED)
    for f, t, x in cap: z.writestr('OEBPS/' + f, x, compress_type=zipfile.ZIP_DEFLATED)
if png.exists(): png.unlink()
print('listo:', len(pags), 'páginas;', sum(1 for v in V if trans(v)), 'transcripciones')
