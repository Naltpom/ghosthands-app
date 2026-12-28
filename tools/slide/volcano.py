from kit import *
LAVA = '#FF5A14'
def rock(w=.06, g=9, s=1.4): return crackmat('#3A3240', LAVA, g, s, w)
def bas(): return mat('#75697E', .85, bump=.7, bscale=4, var=.2, top='#6B5E68', topat=.6)
def o_columns():
    m = bas()
    for i in range(16): a = i*2.4; r = .42*math.sqrt(i); h = max(.6, 5-r*1.9+R.uniform(-.5, .5)); cyl(.46, .46, h, (math.cos(a)*r*1.15, math.sin(a)*r*.9, 0), m, (0, 0, 15), n=6, bevel=.06, smooth=False)
    for x in (-1.6, 0, 1.7): ball(.35, (x, -1.6, .02), mat('#FF7A1E', emit=LAVA, glow=8), (1.7, .7, .3), .3, int(x*3)+4)
def o_rock(): ball(1.7, (0, 0, .7), rock(), (1.1, 1, .95), .45, 4); ball(.8, (1.9, -.3, .2), rock(), rough=.45, seed=6)
def o_spikes():
    m = mat('#2B2438', .18, .2, coat=.6, bump=.3, bscale=3); 
    for x, y, h, tx, r in ((0, 0, 4.6, 4, .75), (-1, .2, 3, -14, .55), (1.05, .1, 3.4, 16, .6), (.45, -.7, 1.9, 10, .42), (-.6, -.7, 1.5, -22, .36), (1.9, .1, 1.8, 28, .4)): cyl(r, .03, h, (x, y, -.1), m, (R.uniform(-6, 6), tx, R.random()*90), n=6, bevel=.03, smooth=False)
    ball(1.2, (0, 0, -.1), rock(), (1.8, 1.1, .4), .35, 3)
def o_cone():
    bpy.ops.mesh.primitive_cone_add(vertices=120, radius1=2.7, radius2=.75, depth=3.4, end_fill_type='NOTHING'); o = bpy.context.object
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z) > .1], cuts=30); bm.to_mesh(o.data); bm.free()
    for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); q = noise.fractal(Vector((math.cos(a)*2, math.sin(a)*2, v.co.z*.8)), .9, 2, 4); k = 1+.3*q-.05*math.sin(a*9); v.co.x *= k; v.co.y *= k; v.co.z += 1.7
    o.data.materials.append(rock(.05, 7, 1.1)); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; hot = mat('#FFB03A', emit='#FF7A1E', glow=11); ball(.72, (0, 0, 3.3), hot, (1, 1, .35))
    for a, l in ((-1.9, .8), (-1.35, 1), (-.8, .6)): tube([(math.cos(a)*(.7+1.95*t)*1.02, math.sin(a)*(.7+1.95*t)*1.06, 3.38-3.4*t) for t in np.linspace(0, l, 8)], .17, hot, [1, .8, .9, .7, .9, .8, 1, .7])
    for i in range(7): ball(R.uniform(.08, .2), (R.uniform(-1, 1), -.2, R.uniform(4, 5.6)), hot, rough=.3, seed=i, sub=2)
def o_dead():
    import haunted; m = crackmat('#2B2329', LAVA, 7, 2.6, .05); rr = random.Random(5); tube([(0, 0, 0), (.1, 0, 1.5), (0, 0, 2.6)], .34, m, [1.4, .9, .7])
    for d in ((-.7, 0, .7), (.7, 0, .8), (0, .1, 1)): haunted.bough(Vector((0, 0, 2.5)), Vector(d).normalized(), 1.3, .2, 2, m, rr)
def o_pool(): 
    ball(1.7, (0, 0, .05), mat('#FFA02E', emit=LAVA, glow=7), (1.1, .8, .34)); m = rock()
    for i in range(13): a = i/13*6.28; ball(.45+.15*(i % 3), (math.cos(a)*1.95, math.sin(a)*1.35, .1), m if i % 2 else bas(), rough=.45, seed=i)
def gate():
    m = bas(); l = rock(.07, 10, 1)
    for s in (-1, 1):
        for i in range(8): a = i*2.4; r = .36*math.sqrt(i); cyl(.44, .44, 6-r*2.4+R.uniform(-.3, .3), (s*5.6+math.cos(a)*r, math.sin(a)*r, 0), m, (0, 0, 10), n=6, bevel=.06, smooth=False)
        ball(1, (s*5.6, -1, .1), l, (1.4, 1, .7), .4, 3+s); box((.5, .3, .5), (s*5.5, -1.05, 3.4), mat('#FFB03A', emit='#FF7A1E', glow=11), (0, 45, 0), .08)
    t = tube([(-5.8, 0, 5), (-3.5, 0, 6.3), (0, 0, 6.9), (3.5, 0, 6.3), (5.8, 0, 5)], .75, None, [1.1, 1, .85, 1, 1.1]); upd(); o = blend([t], l, .08, 1); x = o.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('t', 'CLOUDS'); tx.noise_scale = .7; tx.noise_depth = 4; x.texture = tx; x.strength = .6
    hot = mat('#FFB03A', emit='#FF7A1E', glow=9)
    for x, q in ((-3, .8), (-1.4, .5), (.3, .9), (2, .6), (3.4, .7)): tube([(x, -.5, 6.2), (x, -.6, 5.9), (x, -.6, 5.8-q)], .11, hot, [1.2, .8, 1.1])
OBJ = {'a': o_columns, 'b': o_spikes, 'c': o_cone, 'd': o_dead, 'e': o_rock, 'f': o_pool}
LIGHT = dict(sun='#FFB08A', power=2.6, angle=(48, 0, -42), sky='#7A4A6A', sky_power=.7, rim='#FF5A24', rim_power=2.4)
