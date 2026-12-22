import cairocffi as cairo, math
def icono(S, path, mask=False):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); c = cairo.Context(s); c.scale(S / 512, S / 512)
    if not mask:
        c.arc(256, 256, 256, 0, 2 * math.pi); c.clip()
    g = cairo.LinearGradient(0, 0, 0, 512); g.add_color_stop_rgb(0, .03, .12, .14); g.add_color_stop_rgb(.55, .05, .2, .16); g.add_color_stop_rgb(1, .02, .08, .06)
    c.set_source(g); c.paint()
    # estrellas verdes y azules
    import random; random.seed(7)
    for i in range(70):
        x, y, r = random.random() * 512, random.random() * 300, random.random() * 1.6 + .4
        c.set_source_rgba(.7 + random.random() * .2, .95, .85 + random.random() * .15, .5 + random.random() * .5); c.arc(x, y, r, 0, 6.3); c.fill()
    # luna llena con halo
    rg = cairo.RadialGradient(300, 190, 40, 300, 190, 190); rg.add_color_stop_rgba(0, .95, .93, .8, .55); rg.add_color_stop_rgba(1, .95, .93, .8, 0)
    c.set_source(rg); c.arc(300, 190, 190, 0, 6.3); c.fill()
    c.set_source_rgb(.97, .94, .82); c.arc(300, 190, 92, 0, 6.3); c.fill()
    c.set_source_rgba(.85, .8, .66, .55)
    for (x, y, r) in [(272, 168, 18), (322, 214, 24), (316, 152, 10), (276, 222, 9)]: c.arc(x, y, r, 0, 6.3); c.fill()
    # cordillera y bosque
    c.set_source_rgb(.06, .22, .17); c.move_to(0, 380)
    for x, y in [(60, 330), (120, 352), (190, 300), (250, 344), (330, 310), (400, 346), (460, 318), (512, 340), (512, 512), (0, 512)]: c.line_to(x, y)
    c.close_path(); c.fill()
    c.set_source_rgb(.03, .12, .09)
    for i in range(14):
        x = i * 40 - 10 + (i % 3) * 7; h = 70 + (i * 37) % 50; b = 430 + (i % 2) * 10
        c.move_to(x, b - h); c.line_to(x + 22, b); c.line_to(x - 22, b); c.close_path(); c.fill()
    c.rectangle(0, 425, 512, 90); c.fill()
    # lobo aullando sobre una roca
    c.set_source_rgb(.015, .05, .04)
    c.move_to(150, 430); c.curve_to(150, 400, 175, 392, 210, 395); c.line_to(250, 398); c.curve_to(265, 395, 268, 420, 268, 430); c.close_path(); c.fill()
    c.move_to(118, 410); c.curve_to(136, 400, 150, 386, 162, 378)
    c.curve_to(142, 342, 160, 298, 192, 270); c.curve_to(206, 252, 212, 232, 214, 214)
    c.line_to(208, 184); c.line_to(224, 200); c.line_to(232, 194); c.line_to(264, 156); c.line_to(270, 163); c.line_to(250, 192); c.line_to(262, 186); c.line_to(250, 202)
    c.curve_to(254, 222, 258, 244, 256, 264); c.curve_to(256, 300, 250, 334, 254, 402); c.line_to(240, 402); c.line_to(236, 352)
    c.curve_to(228, 372, 218, 392, 216, 402); c.line_to(152, 404); c.curve_to(140, 408, 128, 412, 118, 410); c.close_path(); c.fill()
    s.write_to_png(path)
for S in (192, 512): icono(S, f'/home/claude/lobos-src/iconos/lobos-{S}.png')
icono(512, '/home/claude/lobos-src/iconos/lobos-maskable-512.png', mask=True)
print('ok')
