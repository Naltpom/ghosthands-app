from kit import *
def em(c, g=7): return mat(c, .4, emit=c, glow=g)
def moon(): return mat('#A79BC8', .95, bump=.8, bscale=3, var=.18)
def crater(o, n, seed, rr):
    q = random.Random(seed)
    for _ in range(n):
        d = Vector((q.uniform(-1, 1), q.uniform(-1, .2), q.uniform(-.4, 1))).normalized(); w = q.uniform(.12, .32)
        for v in o.data.vertices:
            a = (v.co.normalized()-d).length/w
            if a < 1.3: v.co -= d*rr*w*(.55*(1-a*a) if a < .9 else -.18*(1-abs(a-1.08)/.22))
def o_rock(): o = ball(1.6, (0, 0, .8), moon(), (1.15, 1, .95), .28, 3, sub=6); crater(o, 9, 2, 1.6); o = ball(.7, (1.9, -.4, .3), moon(), rough=.3, seed=8, sub=5); crater(o, 5, 5, .7)
def o_crystal():
    for x, y, h, t, r, c in ((0, 0, 4, 3, .6, '#6FE8FF'), (-.9, .1, 2.7, -16, .45, '#B07CFF'), (.95, .1, 3, 15, .48, '#B07CFF'), (.5, -.6, 1.6, 12, .32, '#6FE8FF'), (-.5, -.6, 1.3, -20, .28, '#FF8AE0')):
        m = mat(c, .08, coat=1, sss=.3, emit=c, glow=.9); cyl(r*.75, r, h*.7, (x, y, -.1), m, (0, t, 20), n=6, bevel=.03, smooth=False); a = math.radians(t); cyl(r, .02, h*.3, (x+math.sin(a)*h*.7, y, -.1+math.cos(a)*h*.7), m, (0, t, 20), n=6, bevel=.03, smooth=False)
    ball(1.1, (0, 0, -.1), moon(), (1.7, 1.1, .4), .3, 4)
def o_rocket():
    w = mat('#F2F3FA', .25, coat=.8); r = mat('#F0453E', .3, coat=.6); k = mat('#4A4F6E', .4, .7); o = ball(1, (0, 0, 3), w, (1, 1, 2.3), sub=5)
    for v in o.data.vertices: v.co.z = max(v.co.z, -1.7)
    n = ball(1.012, (0, 0, 3), r, (1, 1, 2.3), sub=5)
    for v in n.data.vertices: v.co.z = max(v.co.z, 1.15) if v.co.z < 1.15 else v.co.z
    torus(.42, .1, (0, -.93, 3.5), k, (90, 0, 0)); ball(.4, (0, -.86, 3.5), mat('#6FD8FF', .05, coat=1, emit='#3FB8FF', glow=.8), (1, .35, 1)); torus(.94, .07, (0, 0, 2.2), k); cyl(.5, .75, .5, (0, 0, .85), k)
    for a in (-90, 30, 150):
        q = math.radians(a); d = Vector((math.cos(q), math.sin(q), 0)); s = Vector((-d.y, d.x, 0))*.09; P = [d*.75+Vector((0, 0, 2.3)), d*1.75+Vector((0, 0, 1)), d*1.8+Vector((0, 0, 0)), d*1.25+Vector((0, 0, .55)), d*.7+Vector((0, 0, 1.2))]
        o = obj([tuple(p+s) for p in P]+[tuple(p-s) for p in P], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)]+[(i, i+5, (i+1) % 5+5, (i+1) % 5) for i in range(5)], r); x = o.modifiers.new('b', 'BEVEL'); x.width = .05; x.segments = 2
def o_sat():
    k = mat('#D5D8E8', .3, .7); g = mat('#F2B84A', .3, .8, bump=.6, bscale=8); b = mat('#2A4FC0', .15, .4, coat=1); cyl(.5, .35, .5, (0, 0, 0), k); cyl(.09, .09, 2.2, (0, 0, .4), k); box((1, .9, 1.2), (0, 0, 3.1), g, bevel=.08)
    for s in (-1, 1):
        box((.4, .08, .08), (s*.68, 0, 3.1), k)
        for i in range(2): box((.95, .07, 1.35), (s*(1.35+i*1.02), 0, 3.1), b, bevel=.02); [box((.03, .09, 1.35), (s*(1.35+i*1.02)+d, 0, 3.1), k, bevel=.005) for d in (-.24, 0, .24)]; [box((.95, .09, .03), (s*(1.35+i*1.02), 0, 3.1+d), k, bevel=.005) for d in (-.33, 0, .33)]
    o = ball(.75, (0, -.1, 4.5), mat('#F2F3FA', .3), (1, 1, 1)); 
    for v in o.data.vertices: v.co.y = max(v.co.y, .25)
    tube([(0, .1, 4.5), (0, -.7, 4.6)], .04, k); ball(.1, (0, -.7, 4.6), em('#FF4A5E', 10), sub=2)
def o_dome():
    k = mat('#D5D8E8', .35, .4); cyl(1.9, 1.7, .6, (0, 0, 0), k); torus(1.72, .1, (0, 0, .62), em('#FFB84A', 6)); g = mat('#8FE4FF', .05, coat=1, alpha=.28); o = ball(1.65, (0, 0, .6), g, sub=5)
    for v in o.data.vertices: v.co.z = max(v.co.z, 0)
    w = ball(1.66, (0, 0, .6), k, sub=2, smooth=False); 
    for v in w.data.vertices: v.co.z = max(v.co.z, 0)
    x = w.modifiers.new('w', 'WIREFRAME'); x.thickness = .06; import jungle; l = mat('#4FD070', .5, var=.2); [jungle.frond((0, 0, .7), i*1.05, 1, l, .9, .7, .24) for i in range(6)]; box((.7, .3, .8), (0, -1.75, .4), k, bevel=.06)
def o_flag():
    k = mat('#D5D8E8', .3, .7); cyl(.06, .06, 3.6, (0, 0, 0), k); V = [(x*2.1, .16*math.sin(x*7), 2.2+z*1.3+.05*math.sin(x*5)) for x in np.linspace(0, 1, 16) for z in np.linspace(0, 1, 6)]; F = [(i*6+j, i*6+j+1, i*6+j+7, i*6+j+6) for i in range(15) for j in range(5)]; o = obj(V, F, mat('#7D5CFF', .7), True); o.modifiers.new('s', 'SOLIDIFY').thickness = .03
    n = em('#FFFFFF', 1.2); ball(.17, (.8, -.12, 2.6), n, (1.2, .4, .9), sub=3); box((.06, .06, .75), (.96, -.12, 2.98), n); ball(.75, (0, 0, 0), moon(), (1.4, 1, .4), .3, 1)
def gate():
    k = mat('#C9CDE4', .3, .6, var=.1); c = em('#5CE1FF', 9); p = em('#B07CFF', 8)
    A = [math.radians(a) for a in np.linspace(-38, 218, 40)]; R0 = 5.6; z0 = 3.1
    tube([(math.cos(a)*R0, 0, z0+math.sin(a)*R0*.86) for a in A], .5, k); tube([(math.cos(a)*(R0-.5), -.2, z0+math.sin(a)*(R0-.5)*.86) for a in A], .09, c); tube([(math.cos(a)*(R0+.1), -.5, z0+math.sin(a)*(R0+.1)*.86) for a in A], .06, p)
    for a in np.linspace(-20, 200, 9): a = math.radians(a); box((1.3, 1.25, .9), (math.cos(a)*R0, 0, z0+math.sin(a)*R0*.86), mat('#7E86B0', .35, .6), (0, -math.degrees(a), 0), .12); ball(.17, (math.cos(a)*R0, -.66, z0+math.sin(a)*R0*.86), c, sub=3)
    for s in (-1, 1): box((2.4, 1.6, .8), (s*4.9, 0, .2), k, bevel=.15)
OBJ = {'a': o_rock, 'b': o_crystal, 'c': o_rocket, 'd': o_sat, 'e': o_dome, 'f': o_flag}
LIGHT = dict(sun='#FFF0E0', power=3.6, angle=(46, 0, -42), sky='#5648A8', sky_power=.6, rim='#4FC8FF', rim_power=1.6)
