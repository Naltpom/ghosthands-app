from kit import *
BARK = '#4A3F5C'
def bough(p, d, l, r, depth, m, rr):
    q = p+d*l; mid = p+d*l*.5+Vector((rr.uniform(-.2, .2), rr.uniform(-.1, .1), rr.uniform(-.1, .2)))*l*.4
    tube([p, mid, q], r, m, [1, .8, .55])
    if depth:
        for i in range(3 if depth > 1 else 2):
            nd = (d+Vector((rr.uniform(-1, 1), rr.uniform(-.5, .5), rr.uniform(-.25, .6)))).normalized(); bough(q if i else mid, nd, l*.66, r*.55, depth-1, m, rr)
def o_tree():
    m = mat(BARK, .9, bump=1, bscale=5, var=.2, top='#6D7F6A', topat=.6); rr = random.Random(11)
    tube([(0, 0, 0), (.25, 0, 1.3), (-.1, 0, 2.4)], .42, m, [1.3, .8, .7])
    for a in (0, 1.4, 2.6, 4, 5.2): tube([(0, 0, .5), (math.cos(a)*.5, math.sin(a)*.4, .18), (math.cos(a)*1.1, math.sin(a)*.8, -.05)], .2, m, [1, .7, .2])
    for d in ((-.8, 0, .6), (.75, .1, .7), (.05, .1, 1), (-.4, .1, .9)): bough(Vector((-.1, 0, 2.3)), Vector(d).normalized(), 1.7, .26, 2, m, rr)
    k = mat('#120E1C', .6); y = mat('#FFE36A', emit='#FFD02E', glow=9)
    for x in (-.17, .2): ball(.12, (x+.15, -.4, 1.45), y, (1, .4, 1.4), sub=3)
    ball(.24, (.17, -.36, 1), k, (1, .4, 1.3), sub=3)
def stone(x, y, h, m, r):
    cyl(.5, .5, .24, (x, y+.12, h), m, (90, 0, 0)); box((1, .24, h), (x, y, h/2), m, (0, 0, 0)); 
def o_graves():
    m = mat('#7C8098', .9, bump=.9, bscale=5, var=.2, top='#55735C', topat=.65); d = mat('#3B3D52', .9); e = mat('#4B3E50', .95, bump=1, bscale=4)
    stone(-1.2, 0, 1.2, m, 0); stone(.7, .5, 1.6, m, 0); box((.28, .22, 1.8), (1.9, -.2, .85), m, (0, 6, 0)); box((1.1, .22, .28), (1.93, -.2, 1.25), m, (0, 6, 0))
    for x, z in ((-1.2, 1.25), (.7, 1.6)): box((.5, .1, .07), (x, -.12 if x < 0 else .38, z), d); box((.34, .1, .07), (x, -.12 if x < 0 else .38, z-.2), d)
    for x in (-1.2, .7, 1.9): ball(.75, (x, -.2, -.05), e, (1.2, 1, .32), .15, int(x*3))
def pumpkin(at, r, lit=True, seed=0):
    m = mat('#F07A1E', .5, bump=.2, coat=.3); g = mat('#4E6B2A', .8)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=80, ring_count=40, radius=r, location=(0, 0, 0)); o = bpy.context.object
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x); k = 1-.1*abs(math.sin(a*5))**.6*0-.09*(1-abs(math.sin(a*5)))**2; v.co.x *= k; v.co.y *= k; v.co.z *= .8*(1-.16*math.exp(-(v.co.x**2+v.co.y**2)/(r*r*.12)))
    o.location = (at[0], at[1], at[2]+r*.72); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    tube([(at[0], at[1], at[2]+r*1.35), (at[0]+.05, at[1], at[2]+r*1.65), (at[0]+r*.3, at[1], at[2]+r*1.8)], r*.12, g, [1.4, 1, .8])
    if lit:
        y = mat('#FFE27A', emit='#FFC22E', glow=12); c = at[2]+r*.72
        for s in (-1, 1): obj([(s*r*.2+at[0], at[1]-r*1.02, c+r*.1), (s*r*.55+at[0], at[1]-r*.95, c+r*.1), (s*r*.42+at[0], at[1]-r*.98, c+r*.42)], [(0, 1, 2)], y)
        t = [(-.6, .0, .9), (-.35, -.2, .99), (-.2, -.12, 1.02), (0, -.26, 1.03), (.2, -.12, 1.02), (.35, -.2, .99), (.6, 0, .9), (.35, -.38, .97), (.15, -.33, 1.0), (0, -.46, 1.0), (-.15, -.33, 1.0), (-.35, -.38, .97)]
        obj([(at[0]+a*r, at[1]-q*r-.01, c+b*r-.05*r) for a, b, q in t], [(0, 1, 11), (1, 2, 10, 11), (2, 3, 9, 10), (3, 4, 8, 9), (4, 5, 7, 8), (5, 6, 7)], y)
def o_pumpkins(): pumpkin((0, 0, 0), 1); pumpkin((1.45, -.2, 0), .62); pumpkin((-1.25, .3, 0), .5, False); pumpkin((.75, -.9, 0), .36, False)
def o_house():
    w = mat('#5B4E78', .9, bump=.4, bscale=3, var=.2); r = mat('#2E2744', .8, bump=.8, bscale=8); y = mat('#FFDD7A', emit='#FFB92E', glow=8); t = mat('#2A2338', .8)
    box((3.4, 2.6, 3.2), (0, 0, 1.6), w); box((1.7, 1.8, 6), (1.15, -.5, 3), w, (0, 2.5, 0)); 
    obj([(-2, -1.6, 3.1), (2, -1.6, 3.1), (2, 1.6, 3.1), (-2, 1.6, 3.1), (-.5, 0, 5)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], r)
    obj([(.05, -1.6, 5.9), (2.5, -1.6, 6), (2.5, .6, 6), (.05, .6, 5.9), (1.5, -.5, 8.6)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], r)
    for i in range(9): box((3.5, .06, .05), (0, -1.33, .35+i*.34), t)
    for x, z, s in ((-1, 2.2, .75), (1.1, 1.9, .7), (1.2, 4.4, .7)):
        yy = -1.36 if x < 0 else -1.44; box((s, .1, s*1.35), (x, yy, z), y, (0, 3, 0)); box((.07, .14, s*1.35), (x, yy, z), t); box((s, .14, .07), (x, yy, z+.1), t); box((s*1.3, .2, .1), (x, yy, z-s*.72), t)
    box((.95, .14, 1.7), (-.15, -1.36, .85), t); box((1.8, .9, .12), (-.1, -1.7, .1), t)
def o_ghost():
    m = mat('#E6F2FF', .4, sss=.4, emit='#9FD0FF', glow=.45); k = mat('#1B1A2E', .3)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=60, radius=1, location=(0, 0, 0)); o = bpy.context.object
    for v in o.data.vertices:
        if v.co.z < 0:
            a = math.atan2(v.co.y, v.co.x); d = -v.co.z; rr = max(1e-3, math.hypot(v.co.x, v.co.y)); w = 1+.12*d+.09*d*math.sin(a*7); v.co.x *= w/rr; v.co.y *= w/rr; v.co.z = -d*1.7-(.22*math.sin(a*7+1)*d)
    o.location = (0, 0, 2.6); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    for x in (-.33, .33): ball(.15, (x, -.93, 2.85), k, (1, .4, 1.5), sub=3)
    ball(.17, (0, -1, 2.35), k, (1, .4, 1.3), sub=3)
    for s in (-1, 1): ball(.3, (s*1.08, -.35, 2.1), m, (1.5, .9, .8))
def o_fence():
    m = mat('#23202F', .5, .7)
    for i in range(9): x = -2+i*.5; cyl(.05, .05, 1.8, (x, 0, 0), m); cyl(.12, .0, .3, (x, 0, 1.8), m, n=4)
    for z in (.4, 1.5): box((4.6, .08, .08), (0, 0, z), m)
    pumpkin((-2.3, -.3, 0), .5)
def gate():
    s = mat('#6E7089', .9, bump=1, bscale=4, var=.25, top='#4F6E5C', topat=.65); i = mat('#1E1B2A', .45, .8); y = mat('#FFE27A', emit='#FFB92E', glow=12)
    for x in (-5.2, 5.2):
        box((1.3, 1.3, 4.6), (x, 0, 2.3), s, bevel=.1); box((1.7, 1.7, .4), (x, 0, 4.7), s, bevel=.12); box((1.7, 1.7, .6), (x, 0, .3), s, bevel=.12); pumpkin((x, 0, 4.9), .75)
    for r, z in ((5.2, 4.6), (4.7, 4.6)): tube([(math.cos(a)*r, 0, z+math.sin(a)*r*.52) for a in [math.pi*j/16 for j in range(17)]], .09, i)
    for j in range(2, 15):
        a = math.pi*j/16; tube([(math.cos(a)*4.7, 0, 4.6+math.sin(a)*2.44), (math.cos(a)*5.2, 0, 4.6+math.sin(a)*2.7), (math.cos(a)*5.5, 0, 4.6+math.sin(a)*2.95)], .045, i)
    tube([(-.9, 0, 7), (-.4, 0, 7.6), (0, 0, 7.25), (.4, 0, 7.6), (.9, 0, 7)], .16, i, [.1, .8, 1.6, .8, .1])
    for s2 in (-1, 1): tube([(s2*3.2, 0, 5.8), (s2*3.2, 0, 5.2)], .03, i); box((.4, .4, .6), (s2*3.2, 0, 4.9), y); box((.5, .5, .1), (s2*3.2, 0, 5.25), i)
OBJ = {'a': o_tree, 'b': o_graves, 'c': o_house, 'd': o_pumpkins, 'e': o_ghost, 'f': o_fence}
LIGHT = dict(sun='#B4F0D8', power=3.4, angle=(40, 0, -40), sky='#6B5BB0', sky_power=1.05, rim='#C77BFF', rim_power=1.8)
