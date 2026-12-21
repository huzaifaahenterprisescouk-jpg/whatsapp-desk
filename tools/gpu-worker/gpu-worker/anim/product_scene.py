# Blender 3D product commercial shot (10-20 s): the real product photo becomes a cut-out hero that floats on a glossy studio floor,
# the camera orbits and pushes in, light and bokeh move, and the name / price / call to action fly in as 3D text.
# Run:  blender -b --factory-startup -P product_scene.py -- spec.json outdir      (spec comes from the PC worker)
import bpy, sys, json, math, os, random, mathutils
import numpy as np
argv = sys.argv; a = argv.index('--') if '--' in argv else len(argv)
SPEC = json.load(open(argv[a + 1])); OUT = argv[a + 2]
W, H, FPS, SEC = int(SPEC['w']), int(SPEC['h']), int(SPEC.get('fps', 30)), float(SPEC['sec'])
NF = max(2, int(round(SEC * FPS))); RNG = random.Random(int(SPEC.get('seed', 1)))
PAL = SPEC.get('palette') or {'bg1': '#101a3a', 'bg2': '#2b0f4f', 'acc': '#27e0ff'}
clamp = lambda x, lo=0.0, hi=1.0: max(lo, min(hi, x))
ease = lambda x: (lambda c: c * c * (3 - 2 * c))(clamp(x))
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c] + [1.0]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
_avail = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
_want = os.environ.get('WD_BLENDER_ENGINE', '')
ENGINE = _want if _want in _avail else next((e for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE', 'BLENDER_WORKBENCH', 'CYCLES') if e in _avail), _avail[0])

def nodes_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); return m, nt, out
def alpha_mode(m):
    for k, v in (('surface_render_method', 'DITHERED'), ('blend_method', 'HASHED')):
        try: setattr(m, k, v)
        except Exception: pass
def emit_mat(color, strength=1.0):
    m, nt, out = nodes_mat('e'); e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = color; e.inputs['Strength'].default_value = strength; nt.links.new(e.outputs[0], out.inputs[0]); return m

# ---------------------------------------------------------------- the product picture -> cut-out with alpha
def load_product():
    p = SPEC.get('image')
    if not p or not os.path.exists(p): return None, 1.0, False
    img = bpy.data.images.load(p); img.colorspace_settings.name = 'sRGB'
    w, h = img.size; k = 768.0 / max(w, h)
    if k < 1: img.scale(int(w * k), int(h * k)); w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(px); rgb = px.reshape(h, w, 4)
    light = rgb[..., :3].min(axis=2) > 0.72                                    # near-white pixels (studio background)
    reach = np.zeros_like(light); reach[0, :] = light[0, :]; reach[-1, :] = light[-1, :]; reach[:, 0] = light[:, 0]; reach[:, -1] = light[:, -1]
    for _ in range(max(w, h)):                                                  # flood from the border through white pixels only
        n = reach.copy(); n[1:, :] |= reach[:-1, :]; n[:-1, :] |= reach[1:, :]; n[:, 1:] |= reach[:, :-1]; n[:, :-1] |= reach[:, 1:]; n &= light
        if (n == reach).all(): break
        reach = n
    cut = reach.mean() > 0.12
    al = (~reach).astype(np.float32) if cut else np.ones((h, w), np.float32)
    if cut:
        pad = np.pad(al, 1, mode='edge'); al = (pad[1:-1, 1:-1] * 2 + pad[:-2, 1:-1] + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:]) / 6.0   # soft edge
        al = np.where(al > 0.98, 1.0, al ** 1.5)
    rgb[..., 3] = al
    out = bpy.data.images.new('prod', w, h, alpha=True); out.pixels.foreach_set(rgb.reshape(-1)); out.update(); out.pack()
    ys, xs = np.where(al > 0.5)
    if cut and len(xs):                                                          # crop to the object so it is centred
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        return out, (x1 - x0) / float(y1 - y0), cut, (x0 / w, x1 / w, y0 / h, y1 / h)
    return out, w / float(h), cut, (0, 1, 0, 1)

def prod_mat(img, tint=1.0, alpha=1.0, emit=0.35):
    m, nt, out = nodes_mat('prod'); alpha_mode(m)
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img; tex.interpolation = 'Smart'
    pb = nt.nodes.new('ShaderNodeBsdfPrincipled'); em = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mixc = nt.nodes.new('ShaderNodeMixRGB'); mixc.blend_type = 'MULTIPLY'; mixc.inputs['Fac'].default_value = 1.0; mixc.inputs['Color2'].default_value = (tint, tint, tint, 1)
    nt.links.new(tex.outputs['Color'], mixc.inputs['Color1'])
    nt.links.new(mixc.outputs[0], pb.inputs['Base Color']); pb.inputs['Roughness'].default_value = 0.35
    nt.links.new(mixc.outputs[0], em.inputs['Color']); em.inputs['Strength'].default_value = emit
    add = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(pb.outputs[0], add.inputs[0]); nt.links.new(em.outputs[0], add.inputs[1])
    mx = nt.nodes.new('ShaderNodeMixShader'); mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = alpha
    nt.links.new(tex.outputs['Alpha'], mul.inputs[0]); nt.links.new(mul.outputs[0], mx.inputs['Fac']); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(add.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0]); return m

IMG, ASPECT, CUT, BOX = None, 1.0, False, (0, 1, 0, 1)
r = load_product()
if r and r[0] is not None: IMG, ASPECT, CUT, BOX = r
PH = 3.0; PWD = min(3.0, PH * ASPECT); PH = PWD / ASPECT if PWD < PH * ASPECT else PH
LAYERS = []
def plane(name, mat, w, h, loc):
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.active_object; o.name = name; o.scale = (w, h, 1); o.rotation_euler = (math.pi / 2, 0, 0); o.location = loc; o.data.materials.append(mat)
    uv = o.data.uv_layers.active.data; x0, x1, y0, y1 = BOX
    for i, loop in enumerate(uv):                                               # map only the object's part of the picture
        u, v = loop.uv; loop.uv = (x0 + u * (x1 - x0), y0 + v * (y1 - y0))
    return o
if IMG is not None:
    for k in range(5):                                                          # thin dark layers behind = thickness
        LAYERS.append(plane('edge%d' % k, prod_mat(IMG, 0.25, 1.0, 0.0), PWD, PH, (0, 0.012 * (k + 1), PH / 2)))
    FRONT = plane('front', prod_mat(IMG, 1.0, 1.0, 0.45), PWD, PH, (0, 0, PH / 2)); LAYERS.append(FRONT)
    REFL = plane('refl', prod_mat(IMG, 0.9, 0.22, 0.3), PWD, PH, (0, 0, -PH / 2)); REFL.scale = (PWD, -PH, 1)
else:
    bpy.ops.mesh.primitive_cube_add(size=1.6, location=(0, 0, 0.8)); FRONT = bpy.context.active_object; FRONT.data.materials.append(emit_mat(lin(PAL['acc']), 2.0)); LAYERS.append(FRONT); REFL = None

# ---------------------------------------------------------------- optional REAL 3D MODEL of the product (.glb/.obj/.fbx made by the PC's image-to-3D step): replaces the cut-out card
PIVOT = None
MODEL = SPEC.get('model')
SHAPE = SPEC.get('shape')                                  # a model described by Claude/Gemini from the picture: revolved parts (bottle, can, cup, jar...) or a box, plus colours and a label band
def _mat(c, rough=0.4, metal=0.0, glass=False):
    m, nt, out = nodes_mat('sh'); pb = nt.nodes.new('ShaderNodeBsdfPrincipled'); col = lin('#%02x%02x%02x' % tuple(int(max(0, min(255, v))) for v in c)) if isinstance(c, (list, tuple)) else lin(str(c))
    pb.inputs['Base Color'].default_value = col; pb.inputs['Roughness'].default_value = rough
    try: pb.inputs['Metallic'].default_value = metal
    except Exception: pass
    if glass:
        try: pb.inputs['Alpha'].default_value = 0.35
        except Exception: pass
        alpha_mode(m)
    nt.links.new(pb.outputs[0], out.inputs[0]); return m
def _revolve(name, prof, mat, segs=56):
    import bmesh
    prof = [(max(0.0, float(r)), float(z)) for r, z in prof]
    if prof[0][0] > 1e-4: prof.insert(0, (0.0, prof[0][1]))
    if prof[-1][0] > 1e-4: prof.append((0.0, prof[-1][1]))
    bm = bmesh.new(); rings = []
    for r, z in prof:
        if r < 1e-4: rings.append([bm.verts.new((0, 0, z))]); continue
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / segs), r * math.sin(2 * math.pi * k / segs), z)) for k in range(segs)])
    for i in range(len(rings) - 1):
        A, B = rings[i], rings[i + 1]
        for k in range(segs):
            k2 = (k + 1) % segs
            try:
                if len(A) == 1: bm.faces.new((A[0], B[k2], B[k]))
                elif len(B) == 1: bm.faces.new((A[k], A[k2], B[0]))
                else: bm.faces.new((A[k], A[k2], B[k2], B[k]))
            except Exception: pass
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    for f in me.polygons: f.use_smooth = True
    o.data.materials.append(mat); return o
def build_shape(sh):
    objs = []
    if sh.get('kind') == 'box':
        w, d, h = [max(0.05, float(x)) for x in (sh.get('w', 0.6), sh.get('d', 0.4), sh.get('h', 1.0))]
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object; o.scale = (w, d, h); o.location = (0, 0, h / 2)
        bpy.ops.object.transform_apply(scale=True); bv = o.modifiers.new('bv', 'BEVEL'); bv.width = min(w, d, h) * float(sh.get('bevel', 0.04)); bv.segments = 4
        o.data.materials.append(_mat(sh.get('color', [200, 200, 200]), float(sh.get('rough', 0.35)), float(sh.get('metal', 0.0)))); objs.append(o)
        for k, pt in enumerate(sh.get('bands', [])[:3]):
            zc, zh = float(pt.get('z', 0.5)) * h, float(pt.get('h', 0.2)) * h
            bpy.ops.mesh.primitive_cube_add(size=1); b = bpy.context.active_object; b.scale = (w * 1.01, d * 1.01, zh); b.location = (0, 0, zc); bpy.ops.object.transform_apply(scale=True); b.data.materials.append(_mat(pt.get('color', [255, 255, 255]), 0.5)); objs.append(b)
        front = -d / 2 - 0.004; top = h
    else:
        front = 0; top = 1.0
        for k, part in enumerate(sh.get('parts', [])[:4]):
            prof = part.get('profile') or []
            if len(prof) < 2: continue
            o = _revolve('part%d' % k, prof, _mat(part.get('color', [200, 200, 200]), float(part.get('rough', 0.35)), float(part.get('metal', 0.0)), bool(part.get('glass'))), 56); objs.append(o)
            top = max(top, max(z for r, z in prof))
            if k == 0:
                def rat(z):
                    pr = [(float(r), float(zz)) for r, zz in prof]
                    for (r0, z0), (r1, z1) in zip(pr, pr[1:]):
                        if min(z0, z1) <= z <= max(z0, z1) and abs(z1 - z0) > 1e-6: return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
                    return max(r for r, _ in pr)
                lb = sh.get('label')
                if lb and float(lb.get('z1', 0)) > float(lb.get('z0', 0)):
                    z0, z1 = float(lb['z0']), float(lb['z1']); zs = [z0 + (z1 - z0) * i / 6 for i in range(7)]
                    objs.append(_revolve('label', [(rat(z) * 1.006, z) for z in zs], _mat(lb.get('color', [255, 255, 255]), 0.55)))
                    front = -max(rat(z) for z in zs) * 1.012; LB = (lb, (z0 + z1) / 2, z1 - z0)
    txt = (sh.get('text') or '').strip()
    if txt:
        zc = (sh.get('textZ') if sh.get('textZ') is not None else 0.45) * (top if sh.get('kind') != 'box' else top)
        bpy.ops.object.text_add(); t = bpy.context.active_object; t.data.body = txt[:24]; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.data.size = 0.12 * float(sh.get('textSize', 1.0)); t.data.extrude = 0.004
        t.rotation_euler = (math.pi / 2, 0, 0); t.location = (0, front - 0.004 if front else -0.3, zc); t.data.materials.append(_mat(sh.get('textColor', [20, 20, 20]), 0.4)); objs.append(t)
    return objs
if (MODEL and os.path.exists(MODEL)) or (SHAPE and isinstance(SHAPE, dict)):
    try:
        for o in list(LAYERS) + ([REFL] if REFL is not None else []): bpy.data.objects.remove(o, do_unlink=True)
        LAYERS.clear(); REFL = None; FRONT = None
        before = set(bpy.data.objects); ext = os.path.splitext(MODEL or '')[1].lower()
        if MODEL and os.path.exists(MODEL):
            if ext in ('.glb', '.gltf'): bpy.ops.import_scene.gltf(filepath=MODEL)
            elif ext == '.fbx': bpy.ops.import_scene.fbx(filepath=MODEL)
            else:
                try: bpy.ops.wm.obj_import(filepath=MODEL)
                except Exception: bpy.ops.import_scene.obj(filepath=MODEL)
        else: build_shape(SHAPE)
        new = [o for o in bpy.data.objects if o not in before]; meshes = [o for o in new if o.type in ('MESH', 'FONT')]
        if not meshes: raise RuntimeError('model has no mesh')
        for o in [m for m in meshes if m.type == 'MESH']:                         # models that only carry vertex colours: show them
            has_tex = any(n.type == 'TEX_IMAGE' for sl in o.material_slots if sl.material and sl.material.use_nodes for n in sl.material.node_tree.nodes)
            if not has_tex and o.data.color_attributes:
                m, nt, out = nodes_mat('vc'); pbs = nt.nodes.new('ShaderNodeBsdfPrincipled'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = o.data.color_attributes[0].name
                nt.links.new(vc.outputs[0], pbs.inputs['Base Color']); pbs.inputs['Roughness'].default_value = 0.35; nt.links.new(pbs.outputs[0], out.inputs[0])
                o.data.materials.clear(); o.data.materials.append(m)
        PIVOT = bpy.data.objects.new('pivot', None); scene.collection.objects.link(PIVOT); PIVOT.location = (0, 0, PH / 2)
        ROOT = bpy.data.objects.new('root', None); scene.collection.objects.link(ROOT); ROOT.parent = PIVOT
        for o in new:
            if o.parent is None or o.parent not in new: o.parent = ROOT
        bpy.context.view_layer.update()
        pts = [o.matrix_world @ mathutils.Vector(c) for o in meshes for c in o.bound_box]
        lo = mathutils.Vector((min(q.x for q in pts), min(q.y for q in pts), min(q.z for q in pts))); hi = mathutils.Vector((max(q.x for q in pts), max(q.y for q in pts), max(q.z for q in pts)))
        size = max(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z) or 1.0; k = PH / size; cen = (lo + hi) / 2 - PIVOT.location            # the pivot already sits at the middle height
        ROOT.scale = (k, k, k); ROOT.location = -cen * k; FRONT = ROOT
        print('WD3D model loaded', MODEL or 'shape', 'size', round(size, 3))
    except Exception as ex:
        print('WD3D model failed, using the picture card instead:', ex)
        PIVOT = None
        if not LAYERS:
            for kk in range(5): LAYERS.append(plane('edge%d' % kk, prod_mat(IMG, 0.25, 1.0, 0.0), PWD, PH, (0, 0.012 * (kk + 1), PH / 2))) if IMG is not None else None
            if IMG is not None: FRONT = plane('front', prod_mat(IMG, 1.0, 1.0, 0.45), PWD, PH, (0, 0, PH / 2)); LAYERS.append(FRONT); REFL = plane('refl', prod_mat(IMG, 0.9, 0.22, 0.3), PWD, PH, (0, 0, -PH / 2)); REFL.scale = (PWD, -PH, 1)

# ---------------------------------------------------------------- studio: backdrop, glossy floor, glow ring, bokeh, lights
def gradient_backdrop():
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.active_object; o.scale = (40, 24, 1); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, 9, 8)
    m, nt, out = nodes_mat('bg'); tc = nt.nodes.new('ShaderNodeTexCoord'); gr = nt.nodes.new('ShaderNodeTexGradient'); cr = nt.nodes.new('ShaderNodeValToRGB'); em = nt.nodes.new('ShaderNodeEmission')
    cr.color_ramp.elements[0].color = lin(PAL['bg1']); cr.color_ramp.elements[1].color = lin(PAL['bg2'])
    sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Y'], cr.inputs['Fac'])
    nt.links.new(cr.outputs[0], em.inputs['Color']); em.inputs['Strength'].default_value = 0.9; nt.links.new(em.outputs[0], out.inputs[0]); o.data.materials.append(m)
gradient_backdrop()
bpy.ops.mesh.primitive_plane_add(size=1); FL = bpy.context.active_object; FL.scale = (40, 30, 1)
fm, fnt, fo = nodes_mat('floor'); pb = fnt.nodes.new('ShaderNodeBsdfPrincipled'); pb.inputs['Base Color'].default_value = [c * 0.25 for c in lin(PAL['bg1'])[:3]] + [1]; pb.inputs['Roughness'].default_value = 0.12
try: pb.inputs['Metallic'].default_value = 0.0
except Exception: pass
fe = fnt.nodes.new('ShaderNodeEmission'); fe.inputs['Color'].default_value = [c * 0.55 for c in lin(PAL['bg1'])[:3]] + [1]; fe.inputs['Strength'].default_value = 0.6
fad = fnt.nodes.new('ShaderNodeAddShader'); fnt.links.new(pb.outputs[0], fad.inputs[0]); fnt.links.new(fe.outputs[0], fad.inputs[1]); alpha_mode(fm); ftr = fnt.nodes.new('ShaderNodeBsdfTransparent'); fmx = fnt.nodes.new('ShaderNodeMixShader'); fmx.inputs['Fac'].default_value = 0.72
fnt.links.new(ftr.outputs[0], fmx.inputs[1]); fnt.links.new(fad.outputs[0], fmx.inputs[2]); fnt.links.new(fmx.outputs[0], fo.inputs[0]); FL.data.materials.append(fm)
bpy.ops.mesh.primitive_torus_add(major_radius=2.0, minor_radius=0.025, location=(0, 0.35, PH / 2)); RING = bpy.context.active_object; RING.rotation_euler = (math.pi / 2, 0, 0); RING.data.materials.append(emit_mat(lin(PAL['acc']), 6.0))
BOKEH = []
for i in range(46):
    s = RNG.uniform(0.03, 0.11); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(0, 0, 0)); o = bpy.context.active_object
    c = lin(PAL['acc']) if RNG.random() < .5 else [1, 1, 1, 1]; o.data.materials.append(emit_mat(c, RNG.uniform(1.5, 4.0)))
    BOKEH.append((o, RNG.uniform(-3.6, 3.6), RNG.uniform(-1.5, 3.5), RNG.uniform(0.15, 0.5), RNG.uniform(0, 6)))
bpy.ops.object.light_add(type='AREA', location=(-3, -3, 3.5)); KEY = bpy.context.active_object; KEY.data.energy = 900; KEY.data.size = 3.0; KEY.data.color = lin(PAL['acc'])[:3]
bpy.ops.object.light_add(type='AREA', location=(3, -2, 2)); RIM = bpy.context.active_object; RIM.data.energy = 500; RIM.data.size = 3.0

# ---------------------------------------------------------------- camera + text that rides on the camera (always readable)
bpy.ops.object.camera_add(); CAM = bpy.context.active_object; scene.camera = CAM; CAM.data.lens = 35; CAM.data.sensor_fit = 'AUTO'
TD = 2.2                                                                                  # text distance from the camera (close, so it is always above the floor)
ASP = W / float(H); HALFH = TD * math.tan(math.atan(18.0 / 35.0) if ASP < 1 else math.atan(18.0 / 35.0 / ASP)); HALFW = HALFH * ASP
TEXTS = []
def text(body, size, y, t0, color, bold=1.0, dur=0.5, t1=None):
    bpy.ops.object.text_add(); o = bpy.context.active_object; o.data.body = str(body); o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'; o.data.size = size; o.data.extrude = 0.03 * bold
    o.data.materials.append(emit_mat(color, 3.0)); o.parent = CAM; o.location = (0, y, -TD); TEXTS.append((o, t0, dur, t1)); return o
def fit(s, n): return min(s * TD / 4.0, 1.85 * HALFW / (0.56 * max(4, n)))
lines = [l for l in (SPEC.get('lines') or [SPEC.get('name', '')]) if l][:3]; WHITE = [1, 1, 1, 1]; ACC = lin(PAL['acc'])
SHORT = bool(SPEC.get('shot')); SHOW = SPEC.get('show') or ['tag', 'lines', 'price', 'cta', 'brand']; MOVE = SPEC.get('move') or 'orbit'      # cinematic shots: short, one camera move, only the text that belongs to the shot
if SPEC.get('tag') and 'tag' in SHOW: text(SPEC['tag'].upper(), fit(0.2, len(SPEC['tag'])), HALFH * 0.82, 0.3, ACC, 0.5)
if 'lines' in SHOW:
    for i, l in enumerate(lines): text(l, fit(0.34, len(l)), -HALFH * (0.50 + 0.16 * i), (0.3 if SHORT else 0.8) + 0.25 * i, WHITE, 1.0, t1=None if SHORT else SEC - 3.2)
if SPEC.get('price') and 'price' in SHOW: text((SPEC.get('priceLabel') or 'ONLY') + '  ' + SPEC['price'], fit(0.3, len(SPEC['price']) + 6), -HALFH * (0.30 if SHORT else 0.50), 0.4 if SHORT else SEC - 3.4, ACC, 1.2, 0.5)
cta = ' · '.join([x for x in (SPEC.get('cta'), SPEC.get('phone') or SPEC.get('url')) if x])
if cta and 'cta' in SHOW: text(cta, fit(0.25, len(cta)), -HALFH * (0.55 if SHORT else 0.70), 0.4 if SHORT else SEC - 2.6, WHITE, 1.0, 0.5)
if SPEC.get('brand') and 'brand' in SHOW: text(SPEC['brand'], fit(0.2, len(SPEC['brand'])), -HALFH * (0.80 if SHORT else 0.90), 0.8 if SHORT else SEC - 2.2, ACC, 0.6, 0.5)
def cam_path(u):                                                                          # (angle deg, radius, height, look-at height factor)
    if MOVE == 'pushin': return (-8 + 16 * u, 7.0 - 3.4 * u, 1.2 - 0.3 * u, 0.2)
    if MOVE == 'pullout': return (12 - 20 * u, 3.0 + 3.2 * u, 0.8 + 0.5 * u, 0.2)
    if MOVE == 'low': return (-20 + 30 * u, 5.2 - 1.2 * u, 0.25 + 0.25 * u, 0.3)
    if MOVE == 'crane': return (-10 + 20 * u, 6.5 - 1.6 * u, 3.2 - 2.4 * u, 0.2)
    if MOVE == 'macro': return (-14 + 10 * u, 2.7 - 0.7 * u, 0.9, 0.36)
    return (-34 + 62 * u, 6.0 - 1.4 * u, 1.5 - 0.5 * u, 0.2)

def update(scn):
    t = (scn.frame_current - 1) / FPS; u = ease(t / SEC)
    ang_d, rad, hgt, lk = cam_path(u); ang = math.radians(ang_d)
    CAM.location = (math.sin(ang) * rad, -math.cos(ang) * rad, hgt)
    tgt = (0, 0, PH * lk); dx, dy, dz = tgt[0] - CAM.location[0], tgt[1] - CAM.location[1], tgt[2] - CAM.location[2]
    direction = mathutils.Vector(tgt) - CAM.location; CAM.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    bob = math.sin(t * 1.8) * 0.05; sway = math.sin(t * 0.9) * 0.28
    if PIVOT is not None: PIVOT.location.z = PH / 2 + bob; PIVOT.rotation_euler = (0, 0, t * 0.55 + 0.4)
    for k, o in enumerate(LAYERS):
        o.location.z = PH / 2 + bob; o.rotation_euler = (math.pi / 2, 0, sway)
        if o.name.startswith('edge'): o.location.y = 0.012 * (k + 1) * math.cos(sway) + 0.0; o.location.x = 0.012 * (k + 1) * math.sin(sway) * -1
    if REFL is not None: REFL.location.z = -PH / 2 - bob; REFL.rotation_euler = (math.pi / 2, 0, sway)
    RING.location.z = PH / 2 + bob; RING.rotation_euler = (math.pi / 2, 0, t * 0.6); RING.scale = (1 + 0.04 * math.sin(t * 3),) * 3
    for o, x, z0, sp, ph in BOKEH: o.location = (x + math.sin(t * .5 + ph) * .2, 1.2 + (ph % 2), -1.0 + ((z0 + t * sp + ph) % 5.5))
    KEY.location.x = -3 + 6 * u
    for o, t0, dur, t1 in TEXTS:
        x = clamp((t - t0) / dur); s = 0 if x <= 0 else (1 + 0.12 * math.sin(x * math.pi)) * ease(x)
        if t1 is not None and t > t1: s *= clamp(1 - (t - t1) / 0.3)
        o.scale = (s, s, s)
bpy.app.handlers.frame_change_pre.append(update)

scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = W, H, 100
scene.render.fps = FPS; scene.frame_start, scene.frame_end = 1, NF
scene.render.image_settings.file_format = 'PNG'; scene.render.filepath = os.path.join(OUT, 'f_')
try: scene.view_settings.view_transform = 'Standard'
except Exception: pass
scene.render.engine = ENGINE
if ENGINE == 'CYCLES':
    scene.cycles.samples = int(os.environ.get('WD_CYCLES_SAMPLES', '32')); scene.cycles.use_denoising = False; scene.cycles.device = 'CPU'
elif 'EEVEE' in ENGINE:
    try: scene.eevee.taa_render_samples = 32
    except Exception: pass
print('WD3D engine', ENGINE, 'frames', NF)
os.makedirs(OUT, exist_ok=True); update(scene); bpy.ops.render.render(animation=True)
print('WD3D done')
