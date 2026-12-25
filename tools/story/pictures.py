"""Renders the still pictures behind zettelkasten/story/. Paper, drawers, threads, window panes and curtains move live on top.

    blender -b --factory-startup -P tools/story/pictures.py -- wide|tall view out.png [percent] [samples]

view: room  = the cabinet, windows shut         (seen from where scenes 2 to 4 stand)
      open  = the same without panes or curtains
      desk  = the desk, lamp and books          (seen from where scene 1 rests)
      floor = the same without the desk
The room itself is tools/gust/room.py with a 36-drawer cabinet and windows that open. SHAPE, DESK and the lamp outline must match story.js.
"""
import math, pathlib, sys

args = sys.argv[sys.argv.index('--') + 1:]
kind, view, out = args[:3]
src = (pathlib.Path(__file__).resolve().parents[1] / 'gust/room.py').read_text(encoding='utf-8')
def swap(a, b, n=1):
    global src; assert src.count(a) == n, (src.count(a), a); src = src.replace(a, b)
swap("args = sys.argv[sys.argv.index('--') + 1:]\nkind, out = args[0], args[1]", "kind, out, args = args[0], args[2], [args[0]] + args[2:]")
swap("dict(cols=9, rows=5, dist=9.4, tan_y=.46, size=(3072, 1920), window=6.55)", "dict(cols=6, rows=6, dist=8.2, tan_y=.46, size=(3072, 1920), window=5.02)")
swap("dict(cols=5, rows=9, dist=11.5, tan_y=.62, size=(1600, 2360), window=4.35)", "dict(cols=4, rows=9, dist=9.6, tan_y=.62, size=(1600, 2360), window=3.84)")
src = src.replace('cols > 6', "kind == 'wide'")
swap("    for k in range(4): box(.05 if 0 < k < 3 else .13, wh, .09, frame, wx + (k / 3 - .5) * ww, wy, BACK + .06, .012)\n", """
    for e in (-1, 1):
        box(.13, wh + .13, .09, frame, wx + e * (ww / 2 + .02), wy, BACK + .05, .012); box(ww + .17, .13, .09, frame, wx, wy + e * (wh / 2 + .02), BACK + .05, .012)
        lx, lw = wx + e * ww / 4, ww / 2 - .06                            # one pane of the pair, hinged on the outside
        for q in (-1, 1): moving.append(box(.075, wh - .1, .06, frame, lx + q * (lw / 2 - .02), wy, BACK + .09, .01)); moving.append(box(lw, .075, .06, frame, lx, wy + q * (wh / 2 - .09), BACK + .09, .01))
        moving.append(box(.03, wh - .2, .04, frame, lx, wy, BACK + .09, .006))
        for q in range(1, 5): moving.append(box(lw, .03, .04, frame, lx, wy + (q / 5 - .5) * (wh - .1), BACK + .09, .006))
        moving.append(box(.03, .16, .05, brass, wx + e * .055, wy - .35, BACK + .14, .01))
""")
swap("    for k in range(6): box(ww, .05 if 0 < k < 5 else .13, .08, frame, wx, wy + (k / 5 - .5) * wh, BACK + .06, .012)\n", "")
swap("o = place(m, velvet, 0, 0, 0)", "moving.append(place(m, velvet, 0, 0, 0))")
swap("range(-70, 71)", "range(-70, 111)"); swap("-2.2 < q.y < 11", "-2.2 < q.y < 17")     # the phone looks down past the old edge of the floor
swap("sky = material('sky', night)", "sky = material('sky', night); moving = []")
head, tail = src.split("\ncam = bpy.data.cameras.new('c')")
exec(compile(head, 'room.py', 'exec'))
if view == 'open':
    for m in moving: m.hide_render = True
    sky.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.9

# ---------- the desk. It stands behind the place the room is pictured from ----------
wide = kind == 'wide'
DY, DZ, dw, dd = 1.5, SHAPE['dist'] + 1.65, 6.2 if wide else 2.5, 2.9 if wide else 3.1
LX, LZ, LS = -dw / 2 + (.42 if wide else .36), DZ - dd / 2 + .4, .85 if wide else .72
if view == 'desk':
    top = wood('desktop', [(p, tuple(v * .9 for v in c)) for p, c in WALNUT], 0, (.18, .34), .5)
    leather = plain('leather', (.018, .05, .036), .5, grime=.12); green = leather.node_tree; b = green.nodes['Principled BSDF']
    t = green.nodes.new('ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value = 55; k = green.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = .16; k.inputs['Distance'].default_value = .004
    green.links.new(t.outputs[0], k.inputs['Height']); green.links.new(k.outputs[0], b.inputs['Normal'])
    box(dw, .12, dd, top, 0, DY - .06, DZ, .025); box(dw - .3, .9, dd - .3, frame, 0, DY - .57, DZ, .02)
    iw, id_ = dw - (1.5 if wide else .34), dd - .5
    box(iw, .003, id_, leather, 0, DY + .0006, DZ + .06, 0)
    for s in (-1, 1): box(iw - .1, .0015, .012, brass, 0, DY + .0025, DZ + .06 + s * (id_ / 2 - .05), 0); box(.012, .0015, id_ - .1, brass, s * (iw / 2 - .05), DY + .0025, DZ + .06, 0)
    CAP = DY
    def at(profile, name, mat): place(lathe([(r * LS, h * LS) for r, h in profile], name, 64), mat, LX, DY, LZ)
    at([(0, 0), (.24, 0), (.25, .03), (.20, .05), (.07, .10), (.045, .16), (.085, .24), (.10, .32), (.06, .42), (.028, .48), (.028, .74)], 'desk stand', brass)
    at([(.36, .60), (.355, .61), (.20, 1.0), (.205, 1.0)], 'desk shade', shade)
    light('POINT', (LX, DY + .7 * LS, LZ), (0, 0, 0), 34, (1, .60, .28), .09)
    if wide:
        for i, (w, h, d, turn) in enumerate(((.62, .13, .86, .06), (.56, .10, .80, -.10), (.50, .12, .72, .16))):
            y = DY + sum((.13, .10, .12)[:i]); o = box(w, h, d, cloth[(i + 1) % 4], dw / 2 - .44, y + h / 2, DZ - .72, .012); o.rotation_euler[2] = turn
    x, _, z = (-(2.05 if wide else .8) * 1.1, 0, DZ - 1.5)
    light('SPOT', (x, DY + 4.1, z), (0, DY, DZ), 900 if wide else 760, (1, .70, .42), .3, spot_size=1.25, spot_blend=1)

exec(compile("\ncam = bpy.data.cameras.new('c')" + tail.split("\nbpy.ops.render.render")[0], 'room.py', 'exec'))
if view in ('desk', 'floor'):                                             # the same lens, standing where scene 1 rests
    a, b = (P(0, DY + 2.05, DZ + 3.3), P(0, DY + .4, DZ - 1.5)) if wide else (P(0, DY + 3, DZ + 2.7), P(0, DY + .2, DZ - 1.3))
    scene.camera.location = a; scene.camera.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler()
if '--build-only' in args: print('built', kind, view, len(scene.objects), 'objects')
else: bpy.ops.render.render(write_still=True); print('saved', out)
