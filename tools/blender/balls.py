# 球球龍（原創）：有幾顆圓球，就是數字幾；肚子上也有數字。
# 用法：blender -b --factory-startup -P tools/blender/balls.py -- <輸出資料夾>
import bpy, math, os, sys
from mathutils import Vector
OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
R, STEP = .5, .86   # 每顆球一樣大，數量才看得準
FAMILY = {1: ('17A79B', '7FDDD2', '0C6F67'), 2: ('2F86E0', '93C6F8', '1B5497'), 3: ('6DB52C', 'BCE37F', '437A14'), 4: ('8A5BDC', 'C9AEF7', '573299'), 5: ('F07F22', 'FBC07F', 'A84E0C')}

def srgb(h):
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)
def mat(name, h, rough=.5):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = srgb(h); b.inputs['Roughness'].default_value = rough
    return m
def put(o, name, m, parent):
    o.name = name; o.data.materials.append(m); o.parent = parent; return o
def ball(name, loc, scale, m, parent, seg=20, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = scale; bpy.ops.object.shade_smooth(); return put(o, name, m, parent)
def cone(name, loc, r, h, m, parent, rot):
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=r, radius2=r * .18, depth=h, location=loc, rotation=rot)
    bpy.ops.object.shade_smooth(); return put(bpy.context.object, name, m, parent)
def empty(name, parent, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.parent = parent; o.location = loc; return o
def mesh(o, name, m, parent):
    bpy.context.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); return put(bpy.context.object, name, m, parent)

def dino(n):
    main, light, dark = (mat(f'n{n}{k}', h) for k, h in zip('abc', FAMILY[n]))
    ink, white = mat('ink', '33241E', .3), mat('white', 'FFFFFF', .25)
    root = empty(f'ball{n}', None)
    for i in range(n):                                                    # 第一顆是頭，後面的球一深一淺、一高一低
        b = empty(f'ball{n}.b{i + 1}', root, (i * STEP, 0, .62 + (.13 if i % 2 else 0)))
        ball(f'ball{n}.b{i + 1}.body', (0, 0, 0), (R, R, R), light if i % 2 else main, b, 32)
        for s in (-1, 1): ball(f'ball{n}.foot{i + 1}{s}', (i * STEP + s * .17, -.1, .075), (.115, .165, .08), dark, root, 14)
    head = bpy.data.objects[f'ball{n}.b1']
    for s, side in ((-1, 'L'), (1, 'R')):
        cone(f'ball{n}.horn{side}', (s * .21, -.02, .53), .085, .24, dark, head, (0, s * .32, 0))
        e = empty(f'ball{n}.eye{side}', head, (s * .16, -.395, .255))
        ball(f'ball{n}.white{side}', (0, 0, 0), (.125, .075, .135), white, e)
        ball(f'ball{n}.pupil{side}', (-s * .012, -.056, 0), (.07, .034, .08), ink, e, 16)
        ball(f'ball{n}.glint{side}', (.016, -.088, .032), (.022, .011, .022), white, e, 10)
    c = bpy.data.curves.new('m', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .018; c.bevel_resolution = 2; c.use_fill_caps = True
    sp = c.splines.new('POLY'); sp.points.add(8)
    for i, p in enumerate(sp.points): t = -1 + i / 4; p.co = (t * .12, -.503 + .02 * t * t, .075 + .045 * t * t, 1)
    mesh(bpy.data.objects.new('m', c), f'ball{n}.mouth', ink, head)
    belly = empty(f'ball{n}.belly', head, (0, -.425, -.185)); belly.rotation_euler.x = math.radians(12)   # 肚子和數字
    ball(f'ball{n}.plate', (0, 0, 0), (.285, .075, .235), mat('cream', 'FFF6DC'), belly, 28)
    t = bpy.data.curves.new('t', 'FONT'); t.body = str(n); t.align_x = 'CENTER'; t.align_y = 'CENTER'; t.size = .52; t.extrude = .02; t.offset = .016; t.resolution_u = 4
    o = bpy.data.objects.new('t', t); o.location = (0, -.082, 0); o.rotation_euler.x = math.radians(90); mesh(o, f'ball{n}.number', ink, belly)
    last = bpy.data.objects[f'ball{n}.b{n}']
    cone(f'ball{n}.tail', (.55, .12, -.14), .15, .36, dark, last, (0, math.radians(72), math.radians(12)))
    return root

bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(OUT, exist_ok=True)
AT = {1: (-3.5, 1.6), 2: (-1.6, 1.6), 3: (1.25, 1.6), 4: (-3.95, -2), 5: (.4, -2)}
for n in FAMILY:
    r = dino(n); bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
    kids = [r, *r.children_recursive]
    for o in kids: o.select_set(True)
    f = os.path.join(OUT, f'ball{n}.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_apply=True, export_animations=False)
    print('MODEL', n, sum(len(p.vertices) - 2 for o in kids if o.type == 'MESH' for p in o.data.polygons), 'triangles', os.path.getsize(f) // 1024, 'KB', flush=True)
    r.location = (*AT[n], 0)

bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('sand', 'F3DFAE', .9))
w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
bg = next((x for x in w.node_tree.nodes if x.type == 'BACKGROUND'), None)
if bg: bg.inputs[0].default_value = srgb('DCEBFA'); bg.inputs[1].default_value = .75
def aim(o, to): o.rotation_euler = (Vector(to) - o.location).to_track_quat('-Z', 'Y').to_euler()
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.3; sun.data.angle = .3; sun.location = (-3, -7, 8); aim(sun, (0, 0, 0)); bpy.context.collection.objects.link(sun)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.lens = 50; cam.location = (.1, -14.5, 7.6); aim(cam, (.1, -.35, .45)); bpy.context.collection.objects.link(cam)
s = bpy.context.scene; s.camera = cam; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 10; s.cycles.use_denoising = True; s.cycles.max_bounces = 3
s.render.threads_mode = 'FIXED'; s.render.threads = 4; s.view_settings.view_transform = 'Standard'
s.render.resolution_x, s.render.resolution_y = 960, 540; s.render.filepath = os.path.join(OUT, 'balls.png')
bpy.ops.render.render(write_still=True)
