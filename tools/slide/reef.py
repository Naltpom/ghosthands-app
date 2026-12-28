from kit import *
def coral(c, seed, n=3, l=1.1, r=.2, at=(0, 0, 0), w=.7):
    m = mat(c, .55, bump=.6, bscale=16, sss=.25, var=.12); rr = random.Random(seed)
    def go(p, d, l, r, k):
        q = p+d*l; tube([p, p+d*l*.5+Vector((rr.uniform(-.1, .1), 0, 0)), q], r, m, [1, .9, .75]); ball(r*.8, q, m, sub=2)
        if k:
            for s in (-1, 1): go(q, (d+Vector((s*rr.uniform(.4, .9)*w, rr.uniform(-.4, .4), rr.uniform(.1, .5)))).normalized(), l*.78, r*.76, k-1)
    for a in range(4): go(Vector(at), Vector((math.sin(a*1.7)*.6, math.cos(a*2)*.3, 1)).normalized(), l, r, n)
def o_branch(): coral('#FF5F6D', 4, 3, 1.25, .23); 
def o_fan():
    m = mat('#A45CE0', .6, bump=.4, bscale=14, sss=.2); rr = random.Random(3)
    def go(p, a, l, r, k):
        q = (p[0]+math.sin(a)*l, p[1], p[2]+math.cos(a)*l); tube([p, q], r, m, [1, .75])
        if k: go(q, a+rr.uniform(.2, .5), l*.82, r*.75, k-1); go(q, a-rr.uniform(.2, .5), l*.82, r*.75, k-1)
    for a in (-.7, -.25, .2, .65): go((0, 0, .2), a, 1.05, .14, 5)
    ball(.7, (0, 0, 0), mat('#5E7FA8', .9, bump=1), (1.5, 1, .6), .4, 2)
def o_sponge():
    for x, y, h, r, c in ((0, 0, 3.1, .5, '#FFB13B'), (1, .3, 2.2, .42, '#FF8A3B'), (-.95, .2, 1.8, .4, '#FFD15A'), (.45, -.6, 1.2, .3, '#FF8A3B')):
        m = mat(c, .7, bump=1, bscale=11, sss=.3); cyl(r*.7, r, h, (x, y, 0), m); torus(r*.88, r*.22, (x, y, h), m); cyl(r*.72, r*.72, .05, (x, y, h+.02), mat('#5A2A1C', .9))
    ball(.8, (.1, 0, 0), mat('#5E7FA8', .9, bump=1), (1.9, 1, .5), .4, 5)
def o_kelp():
    m = [mat('#2FA06A', .5, sss=.2, var=.2), mat('#6CC24A', .5, sss=.2, var=.2)]; 
    for i in range(7):
        x = -1.2+i*.4; h = 3.5+1.6*math.sin(i*2.1); P = [(x+.32*math.sin(t*5+i), .3*math.cos(i*3), h*t) for t in np.linspace(0, 1, 14)]; tube(P, .05, m[i % 2])
        for j in range(2, 13): p = P[j]; s = 1 if j % 2 else -1; rot(ball(.36, (p[0]+s*.27, p[1]-.1, p[2]+.12), m[i % 2], (1, .16, .34), sub=3), (0, -s*32, 0))
def o_clam():
    rk = mat('#5E7FA8', .9, bump=1, bscale=4, var=.2); ball(1.1, (0, .4, -.1), rk, (1.7, 1, .55), .4, 5); m = mat('#E9A0D6', .4, coat=.5, sss=.2); inn = mat('#FFE6F2', .3, coat=.6)
    for ang, z in ((-8, .75), (52, .95)):
        V, F = [(0, 0, 0)], []; N = 45
        for i in range(N+1): a = math.pi*(i/N); k = 1.45*(1+.07*math.cos(i/N*math.pi*2*7)); 
        rows = 12
        V = []; 
        for j in range(rows+1):
            for i in range(N+1): a = math.pi*i/N; f = j/rows; k = 1.5*f*(1+.05*f*math.cos(a*14)); V.append((math.cos(a)*k*1.1, -math.sin(a)*k, .42*(1-f*f)*(-1 if ang < 0 else 1)+.09*f*math.cos(a*14)))
        for j in range(rows):
            for i in range(N): b = j*(N+1)+i; F.append((b, b+1, b+N+2, b+N+1))
        o = obj(V, F, m if ang > 0 else inn, True, (0, .9, z)); rot(o, (-ang, 0, 0)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .1
    ball(.3, (0, -.05, 1.12), mat('#FFFFFF', .08, .1, coat=1, emit='#FFE9F6', glow=.6))
def o_jelly():
    m = mat('#FF9AD5', .25, sss=.6, emit='#FF6FC0', glow=.55, alpha=.9); o = ball(1.1, (0, 0, 4), m, (1, 1, .85))
    for v in o.data.vertices:
        if v.co.z < -.05: a = math.atan2(v.co.y, v.co.x); v.co.z = -.05-.12*(1+math.sin(a*8)); v.co.x *= 1.03; v.co.y *= 1.03
    for i in range(9): a = i/9*6.28; tube([(math.cos(a)*.75+.18*math.sin(t*7+i), math.sin(a)*.6, 3.9-2.6*t*(1+.2*math.sin(i*3))) for t in np.linspace(0, 1, 9)], .055, m, list(np.linspace(1, .3, 9)))
    for i in range(4): a = i*1.57+.5; tube([(math.cos(a)*.3+.2*math.sin(t*9+i), math.sin(a)*.3, 3.9-1.9*t) for t in np.linspace(0, 1, 9)], .15, m, list(np.linspace(1, .3, 9)))
def gate():
    rk = mat('#4F78A8', .9, bump=1, bscale=3, var=.25, top='#8FD0C0', topat=.7)
    t = tube([(-5.6, 0, -.3), (-5.5, 0, 2.6), (-4.2, 0, 5.2), (-1.6, 0, 6.6), (1.6, 0, 6.6), (4.2, 0, 5.2), (5.5, 0, 2.6), (5.6, 0, -.3)], .85, None, [1.6, 1.1, .95, .8, .8, .95, 1.1, 1.6]); upd(); o = blend([t], rk, .09, 1)
    x = o.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('t', 'CLOUDS'); tx.noise_scale = .8; tx.noise_depth = 4; x.texture = tx; x.strength = .7
    C = ['#FF5F6D', '#FFB13B', '#A45CE0', '#FF7FC0', '#3FD0C0']
    for i, (px, pz) in enumerate(((-5.4, 1), (-5, 3.6), (-3.6, 5.9), (-1.6, 7), (.4, 7.1), (2.4, 6.7), (4.3, 5.4), (5.3, 3), (5.5, .8))):
        if i % 2 == 0: coral(C[i % 5], i, 2, .62, .13, (px, -.5, pz))
        else:
            for j in range(4): a = j*1.6; q = mat(C[(i+1) % 5], .6, bump=1, bscale=11, sss=.3); h = .6+.15*j; cyl(.12, .19, h, (px+math.cos(a)*.3, -.6+math.sin(a)*.2, pz), q); torus(.17, .05, (px+math.cos(a)*.3, -.6+math.sin(a)*.2, pz+h), q)
    for i in range(14): a = R.random()*3.14; m = mat('#FFE0F0', .5, emit='#FF9AD5', glow=1.5); ball(.13, (math.cos(a)*5.2, -.95, .5+math.sin(a)*5.6), m, sub=2)
OBJ = {'a': o_branch, 'b': o_kelp, 'c': o_fan, 'd': o_sponge, 'e': o_jelly, 'f': o_clam}
LIGHT = dict(sun='#C8F4FF', power=3, angle=(30, 0, -30), sky='#3F9AD8', sky_power=.85, rim='#6FF0E0', rim_power=1.2)
