"""Renders the empty room behind zettelkasten/gust/ as one still picture. The paper, drawers and threads are drawn live.

    blender -b --factory-startup -P tools/gust/room.py -- wide out.png [percent] [samples]
    blender -b --factory-startup -P tools/gust/room.py -- tall out.png [percent] [samples]

Positions are written as in three.js (x right, y up, z towards the viewer). SHAPE must match gust.js.
"""
import bpy, math, random, sys
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:]
kind, out = args[0], args[1]
percent, samples = int((args + [100])[2]) if len(args) > 2 else 100, int(args[3]) if len(args) > 3 else 160
SHAPE = {'wide': dict(cols=9, rows=5, dist=9.4, tan_y=.46, size=(3072, 1920), window=6.55),
         'tall': dict(cols=5, rows=9, dist=11.5, tan_y=.62, size=(1600, 2360), window=4.35)}[kind]
DW, DH, BASE, DEPTH, BACK = 1.02, .60, .42, 1.4, -1.45
cols, rows = SHAPE['cols'], SHAPE['rows']
W, H = cols * DW, rows * DH
TOP, MID = BASE + H, BASE + H / 2
random.seed(4)
P = lambda x, y, z: Vector((x, -z, y))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- materials ----------
def material(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); build(n, l, b); return m

def ramp(n, stops):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for k, (p, c) in zip(e, stops): k.position = p; k.color = (*c, 1)
    return r

def wood(name, stops, along, rough=(.3, .5), coat=.25):
    """Grain runs along one axis; every object gets its own piece of the tree."""
    def build(n, l, b):
        co, info, add = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeObjectInfo'), n.new('ShaderNodeVectorMath')
        mul = n.new('ShaderNodeVectorMath'); mul.operation = 'SCALE'; mul.inputs[0].default_value = (37, 53, 71)
        l.new(info.outputs['Random'], mul.inputs['Scale']); l.new(co.outputs['Object'], add.inputs[0]); l.new(mul.outputs[0], add.inputs[1])
        def noise(short, long, detail, distort):
            m = n.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = [long if i == along else short for i in range(3)]
            t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = detail; t.inputs['Distortion'].default_value = distort
            l.new(add.outputs[0], m.inputs[0]); l.new(m.outputs[0], t.inputs['Vector']); return t
        figure, pores = noise(7, .55, 7, 1.1), noise(150, 3.5, 3, 0)
        r = ramp(n, stops); l.new(figure.outputs['Fac'], r.inputs[0])
        dark = n.new('ShaderNodeMix'); dark.data_type = 'RGBA'; dark.blend_type = 'MULTIPLY'; dark.inputs['Factor'].default_value = .55
        pr = ramp(n, [(.36, (.35, .3, .28)), (.52, (1, 1, 1))]); l.new(pores.outputs['Fac'], pr.inputs[0])
        l.new(r.outputs[0], dark.inputs[6]); l.new(pr.outputs[0], dark.inputs[7])
        hue = n.new('ShaderNodeHueSaturation'); mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .72; mr.inputs['To Max'].default_value = 1.22
        l.new(info.outputs['Random'], mr.inputs[0]); l.new(mr.outputs[0], hue.inputs['Value']); l.new(dark.outputs[2], hue.inputs['Color']); l.new(hue.outputs[0], b.inputs['Base Color'])
        rr = n.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value, rr.inputs['To Max'].default_value = rough; l.new(figure.outputs['Fac'], rr.inputs[0]); l.new(rr.outputs[0], b.inputs['Roughness'])
        bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .12; bump.inputs['Distance'].default_value = .01; l.new(pores.outputs['Fac'], bump.inputs['Height']); l.new(bump.outputs[0], b.inputs['Normal'])
        b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .22
    return material(name, build)

def plain(name, colour, rough=.5, metal=0, emit=0, grime=0):
    def build(n, l, b):
        b.inputs['Base Color'].default_value = (*colour, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
        if emit: b.inputs['Emission Color'].default_value = (*colour, 1); b.inputs['Emission Strength'].default_value = emit
        if grime:
            t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 9; t.inputs['Detail'].default_value = 8
            r = n.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough - grime; r.inputs['To Max'].default_value = rough + grime; l.new(t.outputs['Fac'], r.inputs[0]); l.new(r.outputs[0], b.inputs['Roughness'])
    return material(name, build)

WALNUT = [(.3, (.045, .016, .007)), (.48, (.15, .055, .022)), (.62, (.25, .1, .04)), (.78, (.34, .15, .065))]
front, frame, upright = wood('front', WALNUT, 0), wood('frame', [(p, tuple(v * .62 for v in c)) for p, c in WALNUT], 0), wood('upright', [(p, tuple(v * .62 for v in c)) for p, c in WALNUT], 2)
parquet = wood('parquet', [(.3, (.05, .024, .012)), (.5, (.13, .062, .03)), (.75, (.22, .11, .055))], 0, (.22, .42), .35)
brass, paper = plain('brass', (.72, .47, .17), .26, 1, grime=.14), plain('paper', (.80, .72, .55), .9)
shade, bulb = plain('shade', (1, .62, .28), .8, emit=2.6), plain('bulb', (1, .70, .38), .5, emit=26)
velvet, black = plain('velvet', (.10, .012, .022), .95), plain('gap', (.004, .003, .003), 1)
velvet.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .6

def paper_wall(n, l, b):
    """Navy wallpaper with a faint brass fan pattern, drawn with arcs."""
    size = 512; img = bpy.data.images.new('fans', size, size); px = [0.0] * (size * size * 4); r = size / 2
    for j in range(size):
        for i in range(size):
            v = 0
            for cx, cy in ((0, 0), (size, 0), (r, r / 2), (0, r), (size, r), (r, 3 * r / 2), (-r, r / 2), (3 * r, r / 2), (0, 2 * r), (size, 2 * r), (r, -r / 2)):
                d = math.hypot(i - cx, j - cy)
                if d < r and j >= cy:                                     # nearer rows cover the ones behind
                    ring = (r - d) % (r / 4); v = 1 if ring < 3.2 else .12; break
            k = (j * size + i) * 4; px[k:k + 4] = (v, v, v, 1)
    img.pixels = px; img.pack()
    co, m, t = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'), n.new('ShaderNodeTexImage'); t.image = img; t.image.colorspace_settings.name = 'Non-Color'
    m.inputs['Scale'].default_value = (1.25, 1.25, 1); l.new(co.outputs['UV'], m.inputs[0]); l.new(m.outputs[0], t.inputs[0])
    r = ramp(n, [(0, (.018, .036, .105)), (1, (.17, .125, .07))]); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .62
wall = material('wall', paper_wall)

# ---------- shapes ----------
def place(mesh, mat, x, y, z, bevel=0, segments=3, rot=0):
    o = bpy.data.objects.new(mesh.name, mesh); o.location = P(x, y, z); o.rotation_euler[2] = rot; scene.collection.objects.link(o)
    if not mesh.materials: mesh.materials.append(mat)
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = segments; m.limit_method = 'ANGLE'; m.harden_normals = True
        for f in mesh.polygons: f.use_smooth = True
    return o

def block(w, h, d, name='block'):
    a, b, c = w / 2, d / 2, h / 2
    v = [(sx * a, sy * b, sz * c) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    m = bpy.data.meshes.new(name); m.from_pydata(v, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); return m

def box(w, h, d, mat, x, y, z, bevel=.01): return place(block(w, h, d), mat, x, y, z, bevel)

def lathe(profile, name, steps=40):
    """Turn a list of (radius, height) round the height axis."""
    v = [(r * math.cos(a), r * math.sin(a), h) for r, h in profile for a in (2 * math.pi * k / steps for k in range(steps))]
    f = [(i * steps + k, i * steps + (k + 1) % steps, (i + 1) * steps + (k + 1) % steps, (i + 1) * steps + k) for i in range(len(profile) - 1) for k in range(steps)]
    m = bpy.data.meshes.new(name); m.from_pydata(v, [], f)
    for q in m.polygons: q.use_smooth = True
    return m

def moulding(profile, width, mat, y, z0):
    """Run a (z, y) outline across the cabinet."""
    v = [P(sx * (width / 2 + max(0, z)), py, z) for sx in (-1, 1) for z, py in profile]; k = len(profile)
    m = bpy.data.meshes.new('moulding'); m.from_pydata(v, [], [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(range(k))[::-1], tuple(range(k, 2 * k))]); o = place(m, mat, 0, y, z0)
    b = o.modifiers.new('b', 'BEVEL'); b.width = .006; b.segments = 2; b.limit_method = 'ANGLE'; return o

# ---------- the cabinet ----------
box(W + .06, H + .06, .04, frame, 0, MID, -DEPTH, 0)
box(W, H, .02, black, 0, MID, -.30, 0)
for c in range(cols + 1): box(.05, H, .34, upright, (c - cols / 2) * DW, MID, -.17, .006)
for r in range(rows + 1): box(W + .05, .04, .33, frame, 0, BASE + r * DH, -.17, .006)
for s in (-1, 1): box(.16, H + .04, DEPTH, upright, s * (W / 2 + .1), MID, -DEPTH / 2, .02); box(.05, H - .3, .03, brass, s * (W / 2 + .1), MID, .005, .012)
f, plate = block(DW - .07, DH - .06, .05, 'front'), block(DW - .17, DH - .16, .02, 'panel')
bars, label = [block(.60, .028, .022, 'bar'), block(.028, .27, .022, 'post')], block(.555, .235, .006, 'label')
knob = lathe([(0, .10), (.022, .098), (.04, .084), (.046, .064), (.038, .044), (.02, .034), (.016, .014), (.034, .008), (.040, 0)], 'knob')
for i in range(cols * rows):
    x, y = (i % cols - (cols - 1) / 2) * DW, BASE + (rows - 1 - i // cols + .5) * DH
    place(f, front, x, y, 0, .014); place(plate, front, x, y, .026, .012); place(label, paper, x, y + .075, .037)
    for s in (-1, 1): place(bars[0], brass, x, y + .075 + s * .121, .044, .008); place(bars[1], brass, x + s * .287, y + .075, .044, .008)
    k = place(knob, brass, x, y - .15, .036); k.rotation_euler = (math.pi / 2, 0, 0)
moulding([(-DEPTH, 0), (.02, 0), (.05, .03), (.05, .07), (.10, .10), (.17, .20), (.22, .23), (.22, .30), (-DEPTH, .30)], W + .2, frame, TOP + .02, 0)
moulding([(-DEPTH, 0), (.16, 0), (.16, .22), (.12, .26), (.09, .32), (.04, .36), (.04, .40), (-DEPTH, .40)], W + .2, frame, 0, 0)
box(W + .3, .018, .02, brass, 0, TOP + .06, .055, .005)

# ---------- things on top ----------
CAP = TOP + .32
def lamp(x, z, s=1.0):
    place(lathe([(0, 0), (.24, 0), (.25, .03), (.20, .05), (.07, .10), (.045, .16), (.085, .24), (.10, .32), (.06, .42), (.028, .48), (.028, .74)], 'stand'), brass, x, CAP, z)
    place(lathe([(.36, .60), (.355, .61), (.20, 1.0), (.205, 1.0)], 'shade'), shade, x, CAP, z)
    l = bpy.data.lights.new('lamp', 'POINT'); l.energy = 95 * s; l.color = (1, .60, .28); l.shadow_soft_size = .11; o = bpy.data.objects.new('lamp', l); o.location = P(x, CAP + .70, z); scene.collection.objects.link(o)
    l = bpy.data.lights.new('spill', 'SPOT'); l.energy = 420 * s; l.color = (1, .60, .28); l.spot_size = 1.9; l.spot_blend = 1; l.shadow_soft_size = .25; o = bpy.data.objects.new('spill', l); o.location = P(x, CAP + .9, z + 1.5); o.rotation_euler = (math.radians(14), 0, 0); scene.collection.objects.link(o)
for s in (-1, 1): lamp(s * W * .36, -.55)
x = -W * .10
cloth = [plain(f'cloth{i}', c, .75) for i, c in enumerate([(.13, .02, .025), (.02, .05, .045), (.03, .035, .09), (.16, .10, .04)])]
for i in range(7 if cols > 6 else 5):                                     # a short row of ledgers, one leaning
    w, h = random.uniform(.09, .15), random.uniform(.55, .78); b = box(w, h, .5, cloth[i % 4], x + w / 2, CAP + h / 2, -.6, .012)
    for q in (.2, .75): box(w + .004, .02, .504, brass, x + w / 2, CAP + h * q, -.6, .003)
    x += w + .008
x += .5
place(lathe([(0, .02), (.21, .02), (.22, 0), (.22, .035), (.19, .05), (.19, .06), (.17, .13), (.10, .19), (.03, .205), (.03, .24), (.045, .25), (.04, .275), (0, .28)], 'bell'), brass, x, CAP, -.35)

# ---------- the room ----------
def sheet(w, h, mat, o, uv=1):
    m = bpy.data.meshes.new('sheet'); m.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); u = m.uv_layers.new()
    for k, c in enumerate(((0, 0), (w * uv, 0), (w * uv, h * uv), (0, h * uv))): u.data[k].uv = c
    return place(m, mat, *o)
sheet(30, 16, wall, (0, 8, BACK))
box(30, 1.0, .06, frame, 0, .5, BACK + .03, .01); box(30, .07, .12, frame, 0, 1.02, BACK + .06, .02); box(30, .24, .10, frame, 0, .12, BACK + .05, .02)
rail = TOP + (2.1 if cols > 6 else 3.6); box(30, .05, .07, brass, 0, rail, BACK + .03, .015)
L, B = .96, .16; plank = block(L - .006, .04, B - .006, 'plank')          # herringbone floor, laid at 45 degrees
u, v = Vector((math.cos(math.pi / 4), math.sin(math.pi / 4))), Vector((-math.sin(math.pi / 4), math.cos(math.pi / 4)))
for i in range(-70, 71):
    for j in range(-12, 13):
        for turn in (0, 1):
            a, b = i * B + j * L * 1.0, i * B - j * L * 1.0
            q = u * (a + (L / 2 if not turn else B / 2)) + v * (b + (B / 2 if not turn else B + L / 2))
            if abs(q.x) < 11 and -2.2 < q.y < 11: place(plank, parquet, q.x, -.02, q.y - .2, .004, 1, -math.pi / 4 if not turn else math.pi / 4)
def night(n, l, b):
    """Moonlit cloud: brighter high up, broken by soft noise."""
    co, t, sep, add = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMath'); g = n.new('ShaderNodeNewGeometry')
    t.inputs['Scale'].default_value = .55; t.inputs['Detail'].default_value = 7; t.inputs['Distortion'].default_value = .6
    l.new(g.outputs['Position'], t.inputs['Vector']); l.new(g.outputs['Position'], sep.inputs[0]); m = n.new('ShaderNodeMapRange'); m.inputs['From Min'].default_value = .8; m.inputs['From Max'].default_value = 5.6; m.inputs['To Min'].default_value = -.22; m.inputs['To Max'].default_value = .16
    l.new(sep.outputs['Z'], m.inputs[0]); l.new(t.outputs['Fac'], add.inputs[0]); l.new(m.outputs[0], add.inputs[1])
    r = ramp(n, [(.25, (.006, .012, .04)), (.5, (.03, .065, .19)), (.66, (.12, .22, .48)), (.8, (.42, .56, .85))]); l.new(add.outputs[0], r.inputs[0])
    b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = .2; l.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.3
sky = material('sky', night)
for s in (-1, 1):                                                         # tall windows with moonlight behind and velvet at the sides
    wx, wy, ww, wh = s * SHAPE['window'], 3.3, 1.7, 4.4; box(ww, wh, .02, sky, wx, wy, BACK + .02, 0)
    for k in range(4): box(.05 if 0 < k < 3 else .13, wh, .09, frame, wx + (k / 3 - .5) * ww, wy, BACK + .06, .012)
    for k in range(6): box(ww, .05 if 0 < k < 5 else .13, .08, frame, wx, wy + (k / 5 - .5) * wh, BACK + .06, .012)
    box(ww + .5, .12, .3, frame, wx, wy - wh / 2 - .08, BACK + .15, .02); rod = box(ww + 1.5, .05, .05, brass, wx, wy + wh / 2 + .28, BACK + .30, .02)
    for e in (-1, 1):
        n = 90; pts = []
        for r in range(2):
            for i in range(n): t = i / (n - 1); pts.append(tuple(P(wx + e * (ww / 2 - .12 + .72 * t), .06 if r == 0 else wy + wh / 2 + .26, BACK + .27 + .075 * math.sin(t * 34 + e + s) + .03 * math.sin(t * 13))))
        m = bpy.data.meshes.new('drape'); m.from_pydata(pts, [], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]); [setattr(q, 'use_smooth', True) for q in m.polygons]; o = place(m, velvet, 0, 0, 0)

# ---------- light, matched by the live lights in gust.js ----------
def light(kind_, at, to, energy, colour, size, **k):
    l = bpy.data.lights.new('l', kind_); l.energy = energy; l.color = colour
    if kind_ == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    for a, b in k.items(): setattr(l, a, b)
    o = bpy.data.objects.new('l', l); o.location = P(*at); o.rotation_euler = (P(*to) - P(*at)).to_track_quat('-Z', 'Y').to_euler(); scene.collection.objects.link(o)
light('SPOT', (3.2, TOP + 3.6, 6.5), (.2, MID - .3, 0), 3300 if cols > 6 else 4600, (1, .70, .42), .35, spot_size=1.25, spot_blend=1)
light('AREA', (-8, MID + 3, 6), (0, MID, 0), 330, (.38, .55, 1), 3)
scene.world = bpy.data.worlds.new('w'); scene.world.use_nodes = True; scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.05, .08, .16, 1); scene.world.node_tree.nodes['Background'].inputs[1].default_value = .35

cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); scene.collection.objects.link(o); scene.camera = o
o.location = P(0, MID + .15, SHAPE['dist']); o.rotation_euler = (math.pi / 2, 0, 0)      # level: gust.js only has to know height, distance and tan_y
w, h = SHAPE['size']; cam.sensor_fit = 'VERTICAL'; cam.angle_y = 2 * math.atan(SHAPE['tan_y'])
r = scene.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, percent; r.filepath = out; r.threads_mode = 'FIXED'; r.threads = 12
c = scene.cycles; prefs = bpy.context.preferences.addons['cycles'].preferences
try:                                                                      # the graphics card if there is one, else the processor
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU' if any(d.use for d in prefs.devices) else 'CPU'
except TypeError: c.device = 'CPU'
print('rendering on', c.device); c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.sample_clamp_indirect = 6
scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'
bpy.ops.render.render(write_still=True); print('saved', out)
