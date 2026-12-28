from kit import *
ROCK = '#B06038'
def strata(o, base=(ROCK, '#CF8A56', '#8E4A30', '#DCA672')):
    """Roche en couches : couleur par hauteur."""
    m = mat(base[0], .9, bump=1, bscale=2.5, var=.15); n = m.node_tree.nodes; k = m.node_tree.links; b = n['Principled BSDF']
    geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); k.new(geo.outputs['Position'], sep.inputs[0]); ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = .5; k.new(geo.outputs['Position'], ns.inputs['Vector'])
    a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; k.new(ns.outputs[0], a.inputs[0]); a.inputs[1].default_value = 1.2; k.new(sep.outputs[2], a.inputs[2])
    w = n.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; k.new(a.outputs[0], w.inputs[0]); w.inputs[1].default_value = .55; f = n.new('ShaderNodeMath'); f.operation = 'FRACT'; k.new(w.outputs[0], f.inputs[0])
    r = n.new('ShaderNodeValToRGB'); k.new(f.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].color = lin(base[0]); e[1].color = lin(base[0]); e[1].position = 1
    for p, c in ((.22, base[1]), (.34, base[0]), (.55, base[2]), (.7, base[3]), (.8, base[0])): x = e.new(p); x.color = lin(c)
    k.new(r.outputs[0], b.inputs['Base Color'])
    if o: o.data.materials.clear(); o.data.materials.append(m)
    return m
def terrace(o, step=.55, amt=.6):
    for v in o.data.vertices: q = round(v.co.z/step)*step; v.co.z += (q-v.co.z)*amt
def mesa(r, h, at, seed, m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=r, depth=h, location=(0, 0, 0), end_fill_type='TRIFAN'); o = bpy.context.object
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z) > .1], cuts=30); bm.to_mesh(o.data); bm.free()
    for v in o.data.vertices:
        z = v.co.z/h+.5; a = math.atan2(v.co.y, v.co.x); q = noise.fractal(Vector((math.cos(a)*1.6+seed*9, math.sin(a)*1.6, z*1.2)), .9, 2, 4); l = noise.noise(Vector((seed, 0, z*h*1.7)))
        s = 1.25-.35*z+.35*q+.16*l; v.co.x *= s; v.co.y *= s; v.co.z += h/2
    o.location = at; o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def o_mesa(): m = strata(None); mesa(1.7, 6, (0, .5, 0), 1, m); mesa(1.1, 3, (2, 0, 0), 4, m); ball(.6, (-1.9, -.6, .15), m, rough=.5, seed=2)
def cactus(h, at, m, arms):
    x, y, z = at
    def rib(P, r):
        o = tube(P, r, m)
        for i in range(10):
            a = i/10*6.28; tube([(p[0]+math.cos(a)*r*.96, p[1]+math.sin(a)*r*.96, p[2]) if j not in (0,) else (p[0]+math.cos(a)*r*.96, p[1]+math.sin(a)*r*.96, p[2]) for j, p in enumerate(P)], r*.13, m)
        ball(r*1.05, P[-1], m, sub=3)
    rib([(x, y, z), (x, y, z+h*.5), (x, y, z+h)], .42)
    for s, hh, l in arms: rib([(x+s*.3, y, z+hh), (x+s*.85, y, z+hh+.08), (x+s*1.15, y, z+hh+.5), (x+s*1.15, y, z+hh+l)], .26)
def o_cactus(): m = mat('#3F7D4A', .7, bump=.3, bscale=10, var=.15); cactus(4.6, (0, 0, 0), m, ((-1, 1.7, 1.7), (1, 2.3, 1.5))); ball(.3, (0, -.1, 5.05), mat('#FF5C8A', .5, bump=.6, bscale=12)); ball(.2, (1.15, -.1, 4.05), mat('#FFC22E', .5))
def o_prickly():
    m = mat('#5B9A55', .7, bump=.4, bscale=14, var=.15); p = mat('#FF4F7B', .5)
    for x, z, r, t in ((0, .8, .8, 0), (-.75, 1.75, .6, -25), (.7, 1.8, .62, 25), (-.1, 2.3, .55, 5), (1.3, 2.7, .42, 40), (-1.35, 2.5, .42, -35)): rot(ball(r, (x, abs(x)*.2, z), m, (.78, .22, 1)), (0, t, 0)); ball(.13, (x+math.sin(math.radians(t))*r, abs(x)*.2-.05, z+r*math.cos(math.radians(t))), p, sub=2)
    s = strata(None); ball(.55, (1.7, -.4, .1), s, rough=.5, seed=3); ball(.35, (-1.5, -.5, .05), s, rough=.5, seed=8)
def o_wheel():
    w = mat('#8A5A34', .9, bump=.8, bscale=6, var=.2); k = mat('#4B4A50', .5, .8); rad = 1.4; T = (90, 0, 12)
    g = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(g); L = [torus(rad, .12, (0, 0, 0), w, (90, 0, 0)), torus(rad+.09, .07, (0, 0, 0), k, (90, 0, 0)), cyl(.25, .25, .4, (0, .2, 0), w, (90, 0, 0))]
    L += [box((rad*2, .1, .13), (0, 0, 0), w, (0, a, 0)) for a in (0, 30, 60, 90, 120, 150)]
    for o in L: o.parent = g
    g.location = (0, 0, 1.3); rot(g, (-14, 0, 22)); s = strata(None); ball(1, (1.6, .5, .2), s, (1.3, 1, .8), .5, 7); ball(.6, (-1.5, -.2, .1), s, rough=.5, seed=9)
def o_mill():
    w = mat('#7B5638', .9, bump=.7, bscale=5, var=.2); k = mat('#C9CDD6', .4, .7); red = mat('#C8402C', .6)
    for x in (-1, 1):
        for y in (-1, 1): tube([(x*1.05, y*.9, 0), (x*.62, y*.55, 3), (x*.22, y*.2, 6)], .08, w)
    for z, s in ((1.2, .88), (2.6, .68), (4, .48)):
        for y in (-1, 1): box((2*s, .08, .1), (0, y*s*.88, z), w); tube([(-s, y*s*.88, z), (s*.78, y*s*.7, z+1.3)], .035, w)
    for i in range(14): a = i*360/14; o = box((.36, .04, 1.25), (math.sin(math.radians(a))*.95, -.55, 6.4+math.cos(math.radians(a))*.95), k if i % 7 else red, (12, a, 0), .01)
    torus(1.05, .03, (0, -.5, 6.4), k, (90, 0, 0)); cyl(.16, .16, .9, (0, .3, 6.4), w, (90, 0, 0)); obj([(0, .3, 6.4), (0, 1.9, 7), (0, 1.9, 5.8)], [(0, 1, 2)], red); cyl(1.1, 1.2, .8, (1.9, -.5, 0), w); cyl(1, 1, .03, (1.9, -.5, .75), mat('#4FA3C8', .05))
def o_skull():
    b = mat('#F1E2C8', .7, bump=.4, bscale=6, var=.1); k = mat('#2A1712', .9)
    blend([ball(.62, (0, 0, 1.25), None, (1, .8, .85)), ball(.4, (0, -.35, .72), None, (.85, .9, 1.3))], b, .04)
    for s in (-1, 1): tube([(s*.45, 0, 1.45), (s*1.2, 0, 1.45), (s*1.65, -.1, 2.05)], .17, b, [1.2, .9, .15]); ball(.19, (s*.33, -.45, 1.2), k, (1, .6, 1.15)); ball(.08, (s*.13, -.72, .52), k, (1, .6, 1.5))
    s = strata(None); ball(1.1, (0, .5, 0), s, (1.5, 1, .55), .4, 3)
def gate():
    m = strata(None)
    ps = [mesa(1.15, 5.2, (-5.6, 0, 0), 2, None), mesa(1.2, 5.2, (5.6, 0, 0), 5, None)]
    t = tube([(-5.6, 0, 4.2), (-4, 0, 6), (-1.4, 0, 6.8), (1.5, 0, 6.7), (4.2, 0, 5.9), (5.6, 0, 4.2)], 1, None, [1.3, 1, .72, .75, 1, 1.35]); bpy.context.view_layer.update()
    o = blend(ps+[t], m, .09, 2); x = o.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('t', 'CLOUDS'); tx.noise_scale = .9; tx.noise_depth = 4; x.texture = tx; x.strength = .6
    for s in (-1, 1): ball(.8, (s*4.1, -.8, .1), m, rough=.5, seed=4+s)
OBJ = {'a': o_mesa, 'b': o_cactus, 'c': o_mill, 'd': o_prickly, 'e': o_wheel, 'f': o_skull}
LIGHT = dict(sun='#FFDDB4', power=3.6, angle=(48, 0, -45), sky='#D98AA8', sky_power=.75, rim='#FF7A4A', rim_power=1.5)
