# 3D cartoon animation of ONE shot, run inside Blender:   blender -b -P blender_scene.py -- spec.json out_dir
# Builds the place and the characters from simple shapes using the colours of the cast design, poses them every frame (walk, run, wave, jump,
# sit, talking mouth, blinking, emotions), moves the camera and renders PNG frames (the worker turns them into an MP4).
import bpy, sys, json, math, os, random

argv = sys.argv; a = argv.index('--') if '--' in argv else len(argv)
SPEC = json.load(open(argv[a + 1])); OUT = argv[a + 2]
W, H, FPS, SEC = int(SPEC['w']), int(SPEC['h']), int(SPEC.get('fps', 24)), float(SPEC['sec'])
NF = max(2, int(round(SEC * FPS)))
ENV = SPEC['location']; RNG = random.Random(int(SPEC.get('seed', 1)))
clamp = lambda x, lo=0.0, hi=1.0: max(lo, min(hi, x))

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c] + [1.0]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
_avail = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
_want = os.environ.get('WD_BLENDER_ENGINE', '')
ENGINE = _want if _want in _avail else next((e for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE', 'BLENDER_WORKBENCH', 'CYCLES') if e in _avail), _avail[0])
CEL = 'eevee' if 'EEVEE' in ENGINE else 'cycles' if ENGINE == 'CYCLES' else 'plain'
MATS = {}
def mat(color, rough=0.65, emit=0.0):
    key = (color, rough, emit)
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new('m' + str(len(MATS)))
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF') if nt else None
    if nt and CEL != 'plain' and emit == 0:                       # cel shading: two flat tones instead of smooth light
        try:
            for n in list(nt.nodes): nt.nodes.remove(n)
            out = nt.nodes.new('ShaderNodeOutputMaterial')
            if CEL == 'cycles':
                t = nt.nodes.new('ShaderNodeBsdfToon'); t.inputs['Color'].default_value = lin(color); t.inputs['Size'].default_value = 0.55; t.inputs['Smooth'].default_value = 0.04; nt.links.new(t.outputs[0], out.inputs['Surface'])
            else:
                d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value = (1, 1, 1, 1); s2r = nt.nodes.new('ShaderNodeShaderToRGB'); ramp = nt.nodes.new('ShaderNodeValToRGB')
                ramp.color_ramp.interpolation = 'CONSTANT'; ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (0.55, 0.52, 0.62, 1); ramp.color_ramp.elements[1].position = 0.32; ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
                mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1.0; mul.inputs[7].default_value = lin(color)
                em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(d.outputs[0], s2r.inputs[0]); nt.links.new(s2r.outputs[0], ramp.inputs[0]); nt.links.new(ramp.outputs[0], mul.inputs[6]); nt.links.new(mul.outputs[2], em.inputs['Color']); nt.links.new(em.outputs[0], out.inputs['Surface'])
            m.diffuse_color = lin(color); MATS[key] = m; return m
        except Exception as ex:
            print('WD3D cel fallback', ex); m = bpy.data.materials.new('m' + str(len(MATS))); m.use_nodes = True; nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = lin(color); bsdf.inputs['Roughness'].default_value = rough
        if emit > 0:
            for n in ('Emission Color', 'Emission'):
                if n in bsdf.inputs: bsdf.inputs[n].default_value = lin(color); break
            if 'Emission Strength' in bsdf.inputs: bsdf.inputs['Emission Strength'].default_value = emit
    m.diffuse_color = lin(color); MATS[key] = m; return m

def put(obj, color, parent=None, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), rough=0.65, emit=0.0, smooth=True):
    obj.data.materials.append(mat(color, rough, emit)); obj.location = loc; obj.scale = scale; obj.rotation_euler = rot
    if smooth:
        for p in obj.data.polygons: p.use_smooth = True
    if parent is not None: obj.parent = parent
    return obj
def sphere(r=1.0, **k):  bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=24, ring_count=16); return put(bpy.context.active_object, **k)
def cyl(r=1.0, d=1.0, **k): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, vertices=20); return put(bpy.context.active_object, **k)
def cone(r=1.0, d=1.0, **k): bpy.ops.mesh.primitive_cone_add(radius1=r, depth=d, vertices=16); return put(bpy.context.active_object, **k)
def cube(sx=1.0, sy=1.0, sz=1.0, **k):
    bpy.ops.mesh.primitive_cube_add(size=1.0); o = bpy.context.active_object; k['scale'] = (sx, sy, sz); k.setdefault('smooth', False); return put(o, **k)
def torus(R=1.0, r=0.1, **k): bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=28, minor_segments=8); return put(bpy.context.active_object, **k)
def plane(sx, sy, **k): bpy.ops.mesh.primitive_plane_add(size=1.0); o = bpy.context.active_object; k['scale'] = (sx, sy, 1); k.setdefault('smooth', False); return put(o, **k)
def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None); scene.collection.objects.link(e); e.location = loc
    if parent is not None: e.parent = parent
    return e

# ------------------------------------------------------------------ the place
night, sunset = ENV['time'] == 'night', ENV['time'] == 'sunset'
sky = ENV['sky']; ty = ENV['type']
world = bpy.data.worlds.new('w'); scene.world = world
try: world.use_nodes = True
except Exception: pass
bg = world.node_tree.nodes.get('Background') if world.node_tree else None
if bg: bg.inputs['Color'].default_value = lin(sky); bg.inputs['Strength'].default_value = 0.35 if night else 1.0
plane(80, 80, color=ENV['ground'], rough=0.95)
def tree(x, y, s):
    cyl(r=0.12 * s, d=1.0 * s, color='#5a3d2b', loc=(x, y, 0.5 * s))
    cone(r=0.7 * s, d=1.6 * s, color='#2f7a40' if not night else '#1d4d2c', loc=(x, y, 1.6 * s)); cone(r=0.55 * s, d=1.3 * s, color='#3f9250' if not night else '#235a34', loc=(x, y, 2.3 * s))
def building(x, y, w, d, h, col):
    cube(w, d, h, color=col, loc=(x, y, h / 2), rough=0.9)
    for r in range(int(h / 0.9)):
        for c in range(max(1, int(w / 0.9))):
            if RNG.random() > 0.4:
                cube(0.32, 0.04, 0.4, color='#ffd77a' if (night or sunset) else '#cfe6f5', loc=(x - w / 2 + 0.5 + c * 0.9, y - d / 2 - 0.02, 0.8 + r * 0.9), emit=2.0 if (night or sunset) else 0.0)
def lamp(x, y):
    cyl(r=0.05, d=3.2, color='#2b2d36', loc=(x, y, 1.6)); sphere(r=0.16, color='#ffe9a8', loc=(x, y, 3.2), emit=6.0)
    if night:
        bpy.ops.object.light_add(type='POINT', location=(x, y, 3.0)); L = bpy.context.active_object; L.data.energy = 600; L.data.color = (1.0, 0.85, 0.55)
if ty in ('field', 'forest', 'beach'):
    for i in range(24 if ty == 'forest' else 9):
        x = RNG.uniform(-16, 16); y = RNG.uniform(6, 22)
        if ty == 'beach' and y > 7: continue
        tree(x, y, RNG.uniform(1.6, 3.0) * (1.2 if ty == 'forest' else 1.0))
    if ty == 'beach':
        plane(80, 40, color='#2b8fd8', loc=(0, 30, 0.02), rough=0.15)
    else:
        for i in range(8): sphere(r=RNG.uniform(5, 9), color=ENV['ground'], loc=(RNG.uniform(-30, 30), RNG.uniform(26, 34), -3), scale=(1.6, 1, 0.5))
elif ty in ('street', 'city'):
    plane(80, 5, color='#3a3d48', loc=(0, 1.0, 0.01), rough=0.9)
    for i in range(14): building(-26 + i * 4.0 + RNG.uniform(-.4, .4), RNG.uniform(8, 11), RNG.uniform(2.6, 3.6), 3.0, RNG.uniform(5, 14), RNG.choice(['#27344f', '#3a4a6b', '#4a3d5c', '#32485a']))
    lamp(-4.5, 3.4); lamp(4.8, 3.4)
elif ty == 'station':
    cube(60, 3, 0.4, color='#6a6d78', loc=(0, 4, 0.2)); cube(60, 0.12, 0.1, color='#2b2b30', loc=(0, 7.4, 0.06)); cube(60, 0.12, 0.1, color='#2b2b30', loc=(0, 8.4, 0.06))
    for i in range(7): cyl(r=0.18, d=4.0, color='#3a3d4b', loc=(-9 + i * 3, 5.2, 2.0))
    cube(60, 3.6, 0.2, color='#4a4f5e', loc=(0, 4.8, 4.1)); cyl(r=0.45, d=0.1, color='#e8e4d8', loc=(0, 3.3, 3.4), rot=(math.pi / 2, 0, 0), emit=0.6)
elif ty == 'school':
    cube(16, 3, 5, color='#d9c8a8', loc=(0, 9, 2.5), rough=0.9); cube(16.6, 3.4, 0.5, color='#8a3b3b', loc=(0, 9, 5.2))
    for i in range(8): cube(1.1, 0.05, 1.4, color='#cfe6f5' if not night else '#ffd77a', loc=(-7 + i * 2, 7.45, 2.7), emit=0 if not night else 2.0)
elif ty == 'room':
    cube(18, 0.3, 7, color='#e8d9bf', loc=(0, 6, 3.5), rough=0.95); cube(0.3, 14, 7, color='#dccdb0', loc=(-8, 0, 3.5), rough=0.95); cube(0.3, 14, 7, color='#dccdb0', loc=(8, 0, 3.5), rough=0.95)
    plane(18, 14, color=ENV['ground'], loc=(0, 0, 0.01), rough=0.55); cube(2.2, 0.06, 2.2, color='#8fc6ee' if not night else '#141a3a', loc=(3.0, 5.8, 3.4), emit=1.2 if not night else 0.2)
    cube(2.4, 1.2, 0.8, color='#7a5538', loc=(-3.5, 3.2, 0.4)); cube(1.4, 0.05, 1.0, color='#c8a46a', loc=(-3, 5.8, 3.6))
if night:
    sphere(r=1.1, color='#f5f0d0', loc=(9, 28, 12), emit=8.0)

# ink outlines (Freestyle)
try:
    scene.render.use_freestyle = True; scene.render.line_thickness_mode = 'ABSOLUTE'; scene.render.line_thickness = max(1.0, H / 360.0 * 1.2)
    vl = bpy.context.view_layer; vl.use_freestyle = True; fs = vl.freestyle_settings; ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new('ink')
    if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('ink')
    ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True; ls.linestyle.color = (0.07, 0.04, 0.09); ls.linestyle.thickness = 1.6
except Exception as ex:
    print('WD3D outline skipped', ex)
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), math.radians(10), math.radians(25)))
sun = bpy.context.active_object; sun.data.energy = 0.8 if night else 2.2 if sunset else 3.0; sun.data.color = (0.55, 0.62, 1.0) if night else (1.0, 0.72, 0.5) if sunset else (1.0, 0.96, 0.9)
bpy.ops.object.light_add(type='AREA', location=(-3, -6, 5)); fill = bpy.context.active_object; fill.data.energy = 250; fill.data.size = 6; fill.rotation_euler = (math.radians(65), 0, math.radians(-25))

# ------------------------------------------------------------------ the characters
POS = {'left': -1.35, 'center': 0.0, 'right': 1.35}
CAST = {c['name'].lower(): c for c in SPEC.get('cast', [])}
ACTORS = []
def build(c, act, idx):
    d = c['design']; s = float(d.get('height', 1.0)); fem = c.get('voice') == 'female'
    root = empty('root_' + c['name']); hip = empty('hip', root, (0, 0, 0.95 * s))
    cyl(r=0.19 * s * (1.1 if fem else 1.0), d=0.62 * s, color=d['outfit'], parent=hip, loc=(0, 0, 0.3 * s)); cyl(r=0.2 * s, d=0.12 * s, color=d['outfit2'], parent=hip, loc=(0, 0, 0.02 * s))
    legs = []
    for sx in (-1, 1):
        p = empty('leg', hip, (sx * 0.09 * s, 0, 0)); cyl(r=0.075 * s, d=0.9 * s, color=d['outfit2'], parent=p, loc=(0, 0, -0.45 * s)); sphere(r=0.1 * s, color='#2a2630', parent=p, loc=(0, -0.05 * s, -0.9 * s), scale=(1, 1.5, 0.7)); legs.append(p)
    arms = []
    for sx in (-1, 1):
        p = empty('arm', hip, (sx * 0.24 * s, 0, 0.54 * s)); cyl(r=0.06 * s, d=0.6 * s, color=d['outfit'], parent=p, loc=(0, 0, -0.3 * s)); sphere(r=0.07 * s, color=d['skin'], parent=p, loc=(0, 0, -0.62 * s)); arms.append(p)
    neck = empty('neck', hip, (0, 0, 0.66 * s)); head = empty('head', neck, (0, 0, 0.25 * s)); head.scale = (1.22, 1.22, 1.22); r = 0.19 * s
    cyl(r=0.05 * s, d=0.1 * s, color=d['skin'], parent=neck, loc=(0, 0, 0.02 * s)); sphere(r=r, color=d['skin'], parent=head, scale=(1, 0.95, 1.06))
    eyes = []
    for sx in (-1, 1):
        e = empty('eye', head, (sx * 0.075 * s, -0.165 * s, 0.03 * s)); sphere(r=0.056 * s, color='#fbfbff', parent=e, scale=(0.85, 0.4, 1.3)); sphere(r=0.044 * s, color=d['eyes'], parent=e, loc=(0, -0.02 * s, -0.006 * s), scale=(0.9, 0.4, 1.3)); sphere(r=0.03 * s, color='#1a2a44', parent=e, loc=(0, -0.028 * s, 0.012 * s), scale=(0.9, 0.4, 1.2)); sphere(r=0.014 * s, color='#15131c', parent=e, loc=(0, -0.034 * s, 0), scale=(1, 0.4, 1.2)); sphere(r=0.014 * s, color='#ffffff', parent=e, loc=(-0.018 * s, -0.04 * s, 0.026 * s), emit=4.0); sphere(r=0.007 * s, color='#ffffff', parent=e, loc=(0.016 * s, -0.04 * s, -0.022 * s), emit=4.0); cube(0.14 * s, 0.02 * s, 0.016 * s, color='#1a1420', parent=e, loc=(sx * 0.01 * s, -0.038 * s, 0.075 * s), rot=(0, sx * -0.18, 0)); eyes.append(e)
    brows = []
    for sx in (-1, 1):
        b = empty('brow', head, (sx * 0.075 * s, -0.168 * s, 0.1 * s)); cube(0.075 * s, 0.015 * s, 0.014 * s, color=d['hair'], parent=b); brows.append(b)
    for sx in (-1, 1): sphere(r=0.035 * s, color=d['skin'], parent=head, loc=(sx * r * 0.98, 0, 0), scale=(0.5, 0.8, 1))
    mouth = empty('mouth', head, (0, -0.17 * s, -0.06 * s)); sphere(r=0.03 * s, color='#7a2530', parent=mouth, scale=(1.2, 0.4, 0.5))
    hr = r * 1.08; sphere(r=hr, color=d['hair'], parent=head, loc=(0, 0.035 * s, 0.075 * s), scale=(1.0, 0.92, 0.72));    # cap + fringe (pointed bang strands) + side locks
    for k in range(5):
        bx = (k - 2) * 0.062 * s; cone(r=0.052 * s, d=0.17 * s, color=d['hair'], parent=head, loc=(bx, -0.15 * s, 0.13 * s - abs(k - 2) * 0.012 * s), rot=(math.pi + 0.35, 0, (k - 2) * 0.1))
    for sx in (-1, 1): cone(r=0.045 * s, d=0.24 * s, color=d['hair'], parent=head, loc=(sx * 0.165 * s, -0.07 * s, -0.03 * s), rot=(math.pi, 0, sx * 0.08))
    st = d.get('hairStyle', 'short')
    if st == 'long': cyl(r=0.17 * s, d=0.5 * s, color=d['hair'], parent=head, loc=(0, 0.07 * s, -0.17 * s), scale=(1, 0.55, 1))
    elif st == 'bob': sphere(r=0.2 * s, color=d['hair'], parent=head, loc=(0, 0.05 * s, -0.04 * s), scale=(1.05, 0.85, 0.8))
    elif st == 'ponytail': sphere(r=0.07 * s, color=d['hair'], parent=head, loc=(0, 0.2 * s, 0.05 * s)); cyl(r=0.05 * s, d=0.35 * s, color=d['hair'], parent=head, loc=(0, 0.25 * s, -0.12 * s), rot=(0.2, 0, 0))
    elif st == 'twin':
        for sx in (-1, 1): sphere(r=0.075 * s, color=d['hair'], parent=head, loc=(sx * 0.2 * s, 0.03 * s, 0.05 * s)); cyl(r=0.045 * s, d=0.3 * s, color=d['hair'], parent=head, loc=(sx * 0.22 * s, 0.03 * s, -0.14 * s))
    elif st == 'bun': sphere(r=0.085 * s, color=d['hair'], parent=head, loc=(0, 0.03 * s, 0.24 * s))
    elif st == 'spiky':
        for k in range(7):
            ang = -0.9 + k * 0.3; cone(r=0.045 * s, d=0.16 * s, color=d['hair'], parent=head, loc=(math.sin(ang) * 0.17 * s, 0.0, 0.2 * s + 0.03 * s * math.cos(ang)), rot=(0, ang, 0))
    acc = d.get('accessory', 'none')
    if acc == 'glasses':
        for sx in (-1, 1): torus(R=0.062 * s, r=0.006 * s, color='#222222', parent=head, loc=(sx * 0.075 * s, -0.19 * s, 0.03 * s), rot=(math.pi / 2, 0, 0))
    elif acc == 'hat': cyl(r=0.2 * s, d=0.1 * s, color=d['outfit2'], parent=head, loc=(0, 0, 0.21 * s)); cyl(r=0.15 * s, d=0.1 * s, color=d['outfit2'], parent=head, loc=(0, 0, 0.28 * s)); cube(0.24 * s, 0.14 * s, 0.02 * s, color=d['outfit2'], parent=head, loc=(0, -0.2 * s, 0.21 * s))
    elif acc == 'headphones':
        torus(R=0.2 * s, r=0.015 * s, color='#2b2d36', parent=head, loc=(0, 0, 0.02 * s), rot=(math.pi / 2, 0, 0)); [cyl(r=0.06 * s, d=0.05 * s, color='#2b2d36', parent=head, loc=(sx * 0.2 * s, 0, 0), rot=(0, math.pi / 2, 0)) for sx in (-1, 1)]
    elif acc == 'scarf': torus(R=0.12 * s, r=0.045 * s, color=d['outfit2'], parent=neck, loc=(0, 0, -0.01 * s)); cube(0.07 * s, 0.03 * s, 0.3 * s, color=d['outfit2'], parent=hip, loc=(0.08 * s, -0.17 * s, 0.4 * s))
    elif acc == 'ribbon':
        for sx in (-1, 1): cone(r=0.06 * s, d=0.12 * s, color=d['outfit2'], parent=head, loc=(0.12 * s + sx * 0.06 * s, -0.03 * s, 0.2 * s), rot=(0, sx * math.pi / 2, 0))
    ACTORS.append(dict(root=root, hip=hip, legs=legs, arms=arms, neck=neck, head=head, eyes=eyes, brows=brows, mouth=mouth, s=s, act=act['action'], emo=act['emotion'], name=c['name'], x0=POS.get(act['pos'], 0.0), idx=idx, seed=idx * 1.7 + 1))
for i, a in enumerate(SPEC.get('actors', [])):
    c = CAST.get(a['name'].lower())
    if c: build(c, a, i)

TALK = SPEC.get('talk', [])
def pose(A, t):
    act, f = A['act'], 1 if A['x0'] <= 0.3 else -1; s = A['s']; moving = act in ('walk', 'run'); ph = t * (11 if act == 'run' else 7.2)
    legL = legR = armL = armR = 0.0; ay = 0.0; z = 0.0; sit = 0.0; x = A['x0']; yaw = 0.38 * f; tilt = 0.0
    bob = math.sin(t * 2.1 + A['seed']) * 0.006; armL = -0.1; armR = 0.1; armLy = 0.0; armRy = 0.0
    if moving:
        sw = math.sin(ph) * (0.95 if act == 'run' else 0.55); legL, legR = sw, -sw; armL, armR = -sw * 0.9, sw * 0.9; bob = abs(math.sin(ph)) * (0.06 if act == 'run' else 0.035)
        sp = (4.2 if act == 'run' else 2.2); x = A['x0'] + (clamp(t / SEC) - 0.5) * sp * f; yaw = (math.pi / 2) * f * 0.85; tilt = 0.12 if act == 'run' else 0.0
    elif act == 'wave': armRy = -2.5; armR = 0.0; armLy = 0.0
    elif act == 'cheer': armLy, armRy = 2.6, -2.6; armL = armR = 0; z = abs(math.sin(t * 5)) * 0.18
    elif act == 'jump': c = (t * 1.4 + A['seed'] * 0.1) % 1; z = math.sin(c * math.pi) * 0.55; legL = legR = math.sin(c * math.pi) * 0.4; armLy, armRy = 1.1 * math.sin(c * math.pi), -1.1 * math.sin(c * math.pi)
    elif act == 'point': armR = -1.45; yaw = 0.2 * f
    elif act == 'sit': legL = legR = -1.45; z = -0.4 * s; sit = 1.0
    wave = math.sin(t * 9) * 0.35 if act == 'wave' else 0.0
    talk = next((k for k in TALK if k['who'].lower() == A['name'].lower() and k['a'] <= t <= k['b']), None); mouth = 0.0
    if talk:
        env = min(1.0, (t - talk['a']) * 8, (talk['b'] - t) * 8); mouth = clamp(abs(math.sin(t * 13 + math.sin(t * 5) * 2)) * (0.55 + 0.45 * math.sin(t * 3.3))) * env
        if not moving and act == 'idle': armR = 0.5 + math.sin(t * 4) * 0.2
    bt = t * 0.55 + A['seed']; blink = math.sin((bt % 1) / 0.06 * math.pi) if (bt % 1) < 0.06 else 0.0
    A['root'].location = (x, 0.0, max(0.0, z) if sit == 0 else 0.0); A['root'].rotation_euler = (0, 0, yaw)
    A['hip'].location = (0, 0, 0.95 * s + bob + (z if sit else 0.0)); A['hip'].rotation_euler = (tilt, 0, 0)
    A['legs'][0].rotation_euler = (legL, 0, 0); A['legs'][1].rotation_euler = (legR, 0, 0)
    A['arms'][0].rotation_euler = (armL, armLy if armLy else 0.0, 0); A['arms'][1].rotation_euler = (armR, armRy - wave if armRy else 0.0, 0)
    em = A['emo']; A['head'].rotation_euler = (0.04 * math.sin(t * 3) if talk else (0.15 if em == 'sad' else -0.05 if em == 'happy' else 0.0), 0.0, 0.08 * math.sin(t * 1.3 + A['seed']) + (0.12 if em in ('thinking', 'shy') else 0.0))
    ey = (1.0 - 0.92 * blink) * (1.35 if em == 'surprised' else 0.7 if em == 'happy' else 1.0)
    for e in A['eyes']: e.scale = (1, 1, max(0.06, ey))
    bro = {'happy': (0.02, 0.0), 'sad': (-0.01, -0.35), 'angry': (-0.01, 0.45), 'surprised': (0.05, 0.0), 'scared': (0.04, -0.2), 'thinking': (0.0, 0.25), 'shy': (0.0, -0.2)}.get(em, (0.0, 0.0))
    for k, b in enumerate(A['brows']): b.location = (b.location.x, b.location.y, (0.1 + bro[0]) * s); b.rotation_euler = (0, bro[1] * (1 if k else -1), 0)
    wide = 1.4 if em == 'happy' else 0.8 if em in ('sad', 'scared') else 1.0
    A['mouth'].scale = (wide * (0.9 + 0.5 * mouth), 1, 0.35 + 2.6 * mouth + (0.9 if em in ('surprised', 'happy') and not mouth else 0.0))

# ------------------------------------------------------------------ the camera
bpy.ops.object.camera_add(); cam = bpy.context.active_object; scene.camera = cam; cam.data.lens = 38
target = empty('target', None, (0, 0, 1.05)); tc = cam.constraints.new('TRACK_TO'); tc.target = target; tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'
span = 3.0 + 0.9 * max(1, len(ACTORS)); mv = SPEC.get('camera', 'none')
def camera(t):
    p = clamp(t / SEC); e = p * p * (3 - 2 * p); D, X, Hh = span * 1.25, 0.0, 1.35
    if mv == 'push': D = span * (1.35 - 0.3 * e)
    elif mv == 'pull': D = span * (1.05 + 0.3 * e)
    elif mv == 'left': X = 1.2 - 2.4 * e
    elif mv == 'right': X = -1.2 + 2.4 * e
    elif mv == 'orbit': ang = math.radians(-28 + 56 * e); X = math.sin(ang) * D; D = math.cos(ang) * D
    cam.location = (X, -D, Hh)
def update(scn):
    t = (scn.frame_current - 1) / FPS
    for A in ACTORS: pose(A, t)
    camera(t)
bpy.app.handlers.frame_change_pre.append(update)

# ------------------------------------------------------------------ render
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = W, H, 100
scene.render.fps = FPS; scene.frame_start, scene.frame_end = 1, NF
scene.render.image_settings.file_format = 'PNG'; scene.render.filepath = os.path.join(OUT, 'f_')
try: scene.view_settings.view_transform = 'Standard'
except Exception: pass
engine = ENGINE
scene.render.engine = engine
if engine == 'CYCLES':
    scene.cycles.samples = int(os.environ.get('WD_CYCLES_SAMPLES', '24')); scene.cycles.use_denoising = False; scene.cycles.device = 'CPU'
elif 'EEVEE' in engine:
    try: scene.eevee.taa_render_samples = 24
    except Exception: pass
print('WD3D engine', engine, 'frames', NF)
os.makedirs(OUT, exist_ok=True); update(scene); bpy.ops.render.render(animation=True)
print('WD3D done')
