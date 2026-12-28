"""Boîte à outils Blender (bpy) des décors de la glissade : matières, formes, lumière, rendu d'un objet en image détourée."""
import bpy, bmesh, math, random, os, json
import numpy as np
from mathutils import Vector, Matrix, noise

R = random.Random(7)

def lin(c):
    if isinstance(c, str):
        c = [int(c.lstrip('#')[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c[:3]) + (1,)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True
    return s

def light(sun='#FFF1D6', power=3.2, angle=(50, 0, -35), sky='#9DB4FF', sky_power=.8, soft=8, rim=None, rim_power=0):
    """Soleil doux et ciel uni ; `angle` : hauteur depuis la verticale, 0, azimut."""
    s = bpy.context.scene
    bg = s.world.node_tree.nodes.get('Background') or s.world.node_tree.nodes.new('ShaderNodeBackground')
    out = s.world.node_tree.nodes.get('World Output') or s.world.node_tree.nodes.new('ShaderNodeOutputWorld')
    s.world.node_tree.links.new(bg.outputs[0], out.inputs[0])
    bg.inputs[0].default_value = lin(sky); bg.inputs[1].default_value = sky_power
    def add(col, p, ang, softness):
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = p; l.color = lin(col)[:3]; l.angle = math.radians(softness)
        o = bpy.data.objects.new('sun', l); o.rotation_euler = [math.radians(a) for a in ang]
        s.collection.objects.link(o)
    add(sun, power, angle, soft)
    if rim: add(rim, rim_power, (-62, 0, 40), 12)

def mat(color, rough=.6, metal=0., emit=None, glow=0., bump=0., bscale=6., var=0., vscale=2., top=None, topat=.45,
        sss=0., alpha=1., coat=0., stripes=None):
    """`top` : couleur posée sur les faces qui regardent le ciel (neige, mousse) ; `var` : variation de teinte ;
    `stripes` : (couleur, fréquence, axe) en bandes torsadées."""
    m = bpy.data.materials.new('m'); m.use_nodes = True
    n = m.node_tree.nodes; k = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha; b.inputs['Coat Weight'].default_value = coat
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Scale'].default_value = .12
    co = n.new('ShaderNodeTexCoord').outputs['Object']
    rgb = n.new('ShaderNodeRGB'); rgb.outputs[0].default_value = lin(color); c = rgb.outputs[0]
    def mix(a, bcol, fac):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; k.new(a, x.inputs[6]); x.inputs[7].default_value = lin(bcol)
        k.new(fac, x.inputs[0]); return x.outputs[2]
    if stripes:
        col, freq, twist = stripes
        sep = n.new('ShaderNodeSeparateXYZ'); k.new(co, sep.inputs[0])
        at = n.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; k.new(sep.outputs[1], at.inputs[0]); k.new(sep.outputs[0], at.inputs[1])
        t = n.new('ShaderNodeMath'); t.operation = 'MULTIPLY'; k.new(at.outputs[0], t.inputs[0]); t.inputs[1].default_value = twist
        z = n.new('ShaderNodeMath'); z.operation = 'MULTIPLY_ADD'; k.new(sep.outputs[2], z.inputs[0]); z.inputs[1].default_value = freq; k.new(t.outputs[0], z.inputs[2])
        s = n.new('ShaderNodeMath'); s.operation = 'SINE'; k.new(z.outputs[0], s.inputs[0])
        g = n.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; k.new(s.outputs[0], g.inputs[0]); g.inputs[1].default_value = 0
        c = mix(c, col, g.outputs[0])
    if var:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = vscale; t.inputs['Detail'].default_value = 5; k.new(co, t.inputs['Vector'])
        h = n.new('ShaderNodeHueSaturation'); k.new(c, h.inputs['Color'])
        r = n.new('ShaderNodeMapRange'); k.new(t.outputs[0], r.inputs[0]); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7
        r.inputs[3].default_value = 1-var; r.inputs[4].default_value = 1+var; k.new(r.outputs[0], h.inputs['Value']); c = h.outputs[0]
    if top:
        geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); k.new(geo.outputs['Normal'], sep.inputs[0])
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 5; k.new(co, t.inputs['Vector'])
        a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; k.new(t.outputs[0], a.inputs[0]); a.inputs[1].default_value = .5; k.new(sep.outputs[2], a.inputs[2])
        r = n.new('ShaderNodeMapRange'); k.new(a.outputs[0], r.inputs[0]); r.inputs[1].default_value = topat+.2; r.inputs[2].default_value = topat+.32
        c = mix(c, top, r.outputs[0])
    k.new(c, b.inputs['Base Color'])
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale; t.inputs['Detail'].default_value = 6; k.new(co, t.inputs['Vector'])
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .12
        k.new(t.outputs[0], bp.inputs['Height']); k.new(bp.outputs[0], b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value = lin(emit); seen(m, glow or 3)
    return m

def seen(m, glow, src=None):
    """Éclaire ses voisins à `glow` mais garde sa couleur franche à l'image (sinon elle vire au blanc)."""
    n = m.node_tree.nodes; k = m.node_tree.links; lp = n.new('ShaderNodeLightPath'); r = n.new('ShaderNodeMapRange')
    k.new(lp.outputs['Is Camera Ray'], r.inputs[0]); r.inputs[3].default_value = glow; r.inputs[4].default_value = min(glow, .92); o = r.outputs[0]
    if src:
        x = n.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; k.new(o, x.inputs[0]); k.new(src, x.inputs[1]); o = x.outputs[0]
    k.new(o, n['Principled BSDF'].inputs['Emission Strength'])

def crackmat(base, crack, glow=6, scale=1.6, width=.05, rough=.8):
    """Roche sombre parcourue de fissures lumineuses."""
    m = mat(base, rough, bump=.8, bscale=5, var=.3); n = m.node_tree.nodes; k = m.node_tree.links; b = n['Principled BSDF']
    co = n.new('ShaderNodeTexCoord'); ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2; k.new(co.outputs['Object'], ns.inputs['Vector'])
    mx = n.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY_ADD'; k.new(ns.outputs[1], mx.inputs[0]); mx.inputs[1].default_value = (.5,)*3; k.new(co.outputs['Object'], mx.inputs[2])
    v = n.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = scale; k.new(mx.outputs[0], v.inputs['Vector'])
    r = n.new('ShaderNodeMapRange'); k.new(v.outputs[0], r.inputs[0]); r.inputs[1].default_value = 0; r.inputs[2].default_value = width; r.inputs[3].default_value = 1; r.inputs[4].default_value = 0
    b.inputs['Emission Color'].default_value = lin(crack); seen(m, glow, r.outputs[0])
    return m

def _done(o, m, smooth=True, bevel=0.):
    if m: o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if bevel:
        x = o.modifiers.new('b', 'BEVEL'); x.width = bevel; x.segments = 3; x.limit_method = 'ANGLE'; x.harden_normals = False
    return o

def obj(verts, faces, m, smooth=False, at=(0, 0, 0)):
    me = bpy.data.meshes.new('x'); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new('x', me); o.location = at; bpy.context.scene.collection.objects.link(o)
    return _done(o, m, smooth)

def rot(o, r):
    o.rotation_euler = [math.radians(a) for a in r]; return o

def box(size, at, m, r=(0, 0, 0), bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at); o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return rot(_done(o, m, True, min(bevel, min(size)*.45)), r)

def ball(r, at, m, scale=(1, 1, 1), rough=0., seed=0, freq=1.2, sub=4, smooth=True):
    """Sphère, ou rocher quand `rough` > 0 (déplacement par bruit)."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=at); o = bpy.context.object; o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rough:
        off = Vector((seed*13.7, seed*5.1, seed*9.3))
        for v in o.data.vertices:
            v.co *= 1 + rough*noise.fractal(v.co/r*freq+off, .9, 2.2, 4)
    return _done(o, m, smooth)

def cyl(r1, r2, h, at, m, r=(0, 0, 0), n=32, bevel=.02, smooth=True):
    """Cylindre ou cône posé sur `at` (base), orienté par `r` autour de sa base."""
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r1, radius2=r2, depth=h, location=(0, 0, 0)); o = bpy.context.object
    for v in o.data.vertices: v.co.z += h/2
    o.location = at
    return rot(_done(o, m, smooth, bevel), r)

def torus(R1, r2, at, m, r=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R1, minor_radius=r2, major_segments=64, minor_segments=20, location=at)
    return rot(_done(bpy.context.object, m), r)

def tube(pts, rad, m, taper=None, res=6, cyclic=False):
    """Tuyau le long de points ; `taper` : rayon relatif par point."""
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = rad; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1); sp.use_cyclic_u = cyclic
    for i, p in enumerate(pts):
        q = sp.bezier_points[i]; q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'; q.radius = taper[i] if taper else 1
    o = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(o)
    if m: cu.materials.append(m)
    return o

def blend(parts, m, voxel=.03, smooth=6):
    """Fond des formes ensemble en un seul volume lisse (mains, nuages, coraux)."""
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new()
    for p in parts:
        ev = p.evaluated_get(dg); me = ev.to_mesh(); me.transform(p.matrix_world); bm.from_mesh(me); ev.to_mesh_clear()
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free()
    for p in parts: bpy.data.objects.remove(p)
    o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o); me.materials.clear()
    x = o.modifiers.new('r', 'REMESH'); x.mode = 'VOXEL'; x.voxel_size = voxel; x.use_smooth_shade = True
    if smooth:
        y = o.modifiers.new('s', 'SMOOTH'); y.iterations = smooth; y.factor = .6
    me.materials.append(m); return o

def upd(): bpy.context.view_layer.update()

def dup(o, at, r=None, s=None):
    c = o.copy(); c.location = at
    if r: rot(c, r)
    if s: c.scale = (s,)*3 if isinstance(s, (int, float)) else s
    bpy.context.scene.collection.objects.link(c); return c

def wipe():
    for o in list(bpy.data.objects):
        if o.type not in ('LIGHT',): bpy.data.objects.remove(o)

def shadow_floor(size=60):
    bpy.ops.mesh.primitive_plane_add(size=size); o = bpy.context.object; o.is_shadow_catcher = True; return o

def shoot(path, w, h, samples=48, loc=(0, -24, 2.3), ppm=60, base=.12, floor=True):
    """Rend la scène vue de la piste : `ppm` pixels par mètre à la distance de l'objet, origine au sol à `base` du bas."""
    s = bpy.context.scene
    if floor: shadow_floor()
    cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); s.collection.objects.link(o); s.camera = o
    o.location = loc; o.rotation_euler = (math.pi/2, 0, 0); big = max(w, h)
    cam.sensor_fit = 'HORIZONTAL' if w >= h else 'VERTICAL'; cam.sensor_width = cam.sensor_height = 36
    cam.lens = ppm*abs(loc[1])/big*36
    # Horizon au centre sans décalage ; on décale pour poser l'origine à `base`.
    cam.shift_y = (h*(.5-base) - loc[2]*ppm)/big
    s.render.resolution_x = w; s.render.resolution_y = h; s.cycles.samples = int(os.environ.get("SPP", samples)); s.cycles.adaptive_threshold = .04; s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    glow_pass(path)
    bpy.data.objects.remove(o)

def glow_pass(path):
    """Second rendu sans aucune lumière : ne reste que ce qui brille, pour le halo ajouté par pack.py."""
    s = bpy.context.scene
    for l in bpy.data.lights: l.energy = 0
    s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    for m in bpy.data.materials:
        for e in m.node_tree.nodes if m.node_tree else ():
            if e.type == 'EMISSION': e.inputs[1].default_value = 0
    s.cycles.max_bounces = 0; s.cycles.samples = 8; s.cycles.use_denoising = False
    s.render.filepath = path.replace('.png', '.glow.png'); bpy.ops.render.render(write_still=True)
