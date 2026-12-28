from kit import *
RED = '#D8432E'
def o_tree(sc=1, seed=2):
    t = mat('#5B3F3A', .9, bump=1, bscale=5, var=.2); tube([(0, 0, 0), (.35, 0, 1.2), (.05, 0, 2.4), (.3, 0, 3.2)], .34, t, [1.35, .95, .8, .6])
    for P in ([(.1, 0, 2.2), (-.8, 0, 3.1), (-1.7, 0, 3.6)], [(.2, 0, 2.7), (1.2, 0, 3.4), (2, 0, 3.7)]): tube(P, .2, t, [1, .8, .5])
    rr = random.Random(seed); C = ['#FFB3CF', '#FF9CC0', '#FFD0E2', '#FF8AB4']
    for i, (x, y, z, r) in enumerate(((0, .3, 5, 1.5), (-1.7, .1, 4.2, 1.15), (1.8, .1, 4.4, 1.2), (.6, -.7, 4.2, 1), (-.7, -.6, 4.7, 1.05), (1, .2, 5.4, .95), (-1, .3, 5.4, .9), (2.6, 0, 3.8, .7), (-2.5, 0, 3.7, .65))):
        m = mat(C[i % 4], .8, bump=1, bscale=9, var=.14, sss=.2); ball(r, (x, y, z), m, (1, .9, .78), .35, i, 3)
        for j in range(26): a = Vector((rr.gauss(0, 1), rr.gauss(0, 1)-.6, rr.gauss(0, 1))).normalized(); ball(.13, (x+a.x*r*1.04, y+a.y*r*.95, z+a.z*r*.84), m if j % 3 else mat('#FFF0F6', .7), (1, 1, .6), .3, j, sub=2)
def o_pagoda():
    w = mat('#F4E8D8', .8); r = mat(RED, .5, var=.1); t = mat('#3E4A63', .6, bump=.8, bscale=10, var=.15); y = mat('#FFE2A0', emit='#FFBE5A', glow=4); g = mat('#F2B84A', .3, .8)
    box((4, 4, .4), (0, 0, .2), mat('#A8A49C', .9, bump=.6))
    for i in range(3):
        s = 1-.2*i; z = .4+i*1.95; box((2.4*s, 2.4*s, 1.3), (0, 0, z+.65), w, bevel=.02)
        for x in (-1, -.33, .33, 1): box((.14, .14, 1.3), (x*1.2*s, -1.22*s, z+.65), r, bevel=.02)
        for x in (-.66, .66): box((.55*s, .06, .8), (x*1.2*s, -1.21*s, z+.62), y, bevel=.01)
        V = []; N = 8
        for f in np.linspace(0, 1, 7):
            hw = (2.15*(1-f)+1.05*f)*s; zz = z+1.28+.75*f**1.0-.28*math.sin(math.pi*f)*.9
            for side in range(4):
                for q in np.linspace(-1, 1, N, endpoint=False): a = math.pi/2*side; lx, ly = q*hw, -hw; V.append((lx*math.cos(a)-ly*math.sin(a), lx*math.sin(a)+ly*math.cos(a), zz+.34*abs(q)**4*(1-f)))
        n = 4*N; F = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(6) for i in range(n)]; o = obj(V, F, t, True); o.modifiers.new('s', 'SOLIDIFY').thickness = .12
        box((2.6*s, 2.6*s, .1), (0, 0, z+1.3), r)
    cyl(.06, .03, 1.5, (0, 0, 6.2), g); [torus(.2-.02*j, .04, (0, 0, 6.5+j*.22), g) for j in range(4)]; ball(.12, (0, 0, 7.7), g)
def o_lantern():
    s = mat('#A8A9A0', .9, bump=.9, bscale=5, var=.18, top='#7E9A5A', topat=.7); y = mat('#FFE2A0', emit='#FFB545', glow=6); cyl(.8, .7, .35, (0, 0, 0), s, n=6); cyl(.3, .26, 1.4, (0, 0, .3), s); cyl(.42, .75, .3, (0, 0, 1.65), s, n=6); box((.7, .7, .65), (0, 0, 2.25), y)
    for x in (-.36, .36): [box((.14, .14, .7), (x, q, 2.25), s) for q in (-.36, .36)]
    cyl(1.05, .25, .5, (0, 0, 2.6), s, n=6, bevel=.06); ball(.2, (0, 0, 3.25), s, (1, 1, 1.3)); ball(.5, (1.2, -.2, .1), s, rough=.4, seed=3)
def o_bamboo():
    import jungle; m = mat('#6FA84A', .45, var=.2); l = mat('#8CC65A', .5, var=.2)
    for i in range(7):
        x = -1.2+i*.42; y = .4*math.sin(i*2.5); h = 5+1.2*math.sin(i*1.7); b = .15*math.sin(i*3)
        cyl(.12, .1, h, (x, y, 0), m, (0, b*18, 0))
        for j in range(int(h/.8)): z = j*.8+.6; torus(.12, .025, (x+math.sin(math.radians(b*18))*z, y, z), m)
        for j in range(6): z = h*(.5+.09*j); a = j*2.4+i; o = (x+math.sin(math.radians(b*18))*z, y, z); [jungle.leaf([(o[0]+math.cos(a+d)*.95*t, o[1]+math.sin(a+d)*.6*t, o[2]+.25*t-.7*t*t) for t in np.linspace(0, 1, 6)], .1, l) for d in (0, .5, -.5)]
def o_koi():
    k = mat('#8A5A3A', .8); cyl(.08, .07, 6, (0, 0, 0), k); ball(.18, (0, 0, 6.05), mat('#F2B84A', .3, .8))
    for z, c, l in ((5.3, '#2B3A67', 2.6), (4.2, RED, 2.3), (3.2, '#3E8FD0', 1.9)):
        V, F = [], []; n = 20; q = 24
        for i in range(n+1):
            f = i/n; r = .42*(1-.55*f)*(1 if f < .82 else 1+(f-.82)*4); 
            for j in range(q): a = j/q*6.28; V.append((.15+f*l, math.sin(a)*r*.55, z-.35*f*f+.1*math.sin(f*6)+math.cos(a)*r))
        F = [(i*q+j, i*q+(j+1) % q, (i+1)*q+(j+1) % q, (i+1)*q+j) for i in range(n) for j in range(q)]; m = mat(c, .7, stripes=None, var=.1); o = obj(V, F, m, True); o.modifiers.new('s', 'SOLIDIFY').thickness = .02
        ball(.13, (.5, -.24, z+.1), mat('#FFFFFF', .6), (1, .3, 1), sub=3); ball(.07, (.5, -.28, z+.1), mat('#15151F', .4), (1, .3, 1), sub=2); torus(.42, .05, (.15, 0, z), mat('#FFFFFF', .6), (0, 90, 0)).scale = (1, .55, 1)
        for i in range(3): torus(.3-.04*i, .035, (.95+i*.4, 0, z-.06*i), mat('#FFF1E0', .7), (0, 90, 0)).scale = (1, .6, 1)
def o_bush():
    for x, y, r, c in ((0, 0, 1, '#5FA04A'), (1.2, .2, .75, '#7AB84F'), (-1.1, .1, .8, '#4C8C44')):
        ball(r, (x, y, r*.45), mat(c, .85, bump=1, bscale=8, var=.25), (1.1, 1, .8), .22, int(x*3)+5, 3)
        for j in range(12): a = Vector((R.gauss(0, 1), -abs(R.gauss(0, 1)), abs(R.gauss(0, 1)))).normalized(); ball(.12, (x+a.x*r*1.1, y+a.y*r, r*.45+a.z*r*.8), mat(R.choice(['#FF7FA8', '#FFF0F6', '#FFB3CF']), .6), (1, 1, .7), sub=2)
def gate():
    r = mat(RED, .45, coat=.3, bump=.15, var=.1); k = mat('#26242E', .5); s = mat('#A8A9A0', .9, bump=.8, bscale=5); g = mat('#F2B84A', .3, .8); ro = mat('#EAD9A8', .9, bump=1, bscale=20); w = mat('#FFFFFF', .7)
    for q in (-1, 1): cyl(.5, .42, 6.6, (q*5.2, 0, 0), r, (0, -q*2.2, 0)); cyl(.56, .55, .9, (q*5.2, 0, 0), k, (0, -q*2.2, 0)); cyl(.95, .85, .3, (q*5.2, 0, 0), s)
    box((11.6, .5, .6), (0, 0, 5.2), r, bevel=.06); box((.6, .45, .9), (0, 0, 5.9), r)
    for z, d, h, m in ((6.75, .75, .5, r), (7.2, 1, .38, k)):
        V, F = [], []; N = 24
        for i in range(N+1): x = -7+i*14/N; u = .55*abs(x/7)**2.6; V += [(x, -d/2, z-h/2+u), (x, d/2, z-h/2+u), (x, d/2, z+h/2+u), (x, -d/2, z+h/2+u)]
        F = [(4*i+j, 4*i+4+j, 4*i+4+(j+1) % 4, 4*i+(j+1) % 4) for i in range(N) for j in range(4)]+[(3, 2, 1, 0), tuple(4*N+j for j in range(4))]; obj(V, F, m)
    tube([(-4.7, -.4, 5), (-2.3, -.5, 4.45), (0, -.5, 4.3), (2.3, -.5, 4.45), (4.7, -.4, 5)], .16, ro)
    for x, z in ((-3, 4.5), (-1, 4.3), (1, 4.3), (3, 4.5)): [box((.3, .04, .3), (x+(.12 if j % 2 else -.12), -.55, z-.25-j*.24), w, (0, 12, 0), .005) for j in range(4)]
    box((.9, .2, 1.1), (0, -.35, 5.9), k); box((.7, .1, .9), (0, -.47, 5.9), g)
OBJ = {'a': o_tree, 'b': o_bamboo, 'c': o_pagoda, 'd': o_lantern, 'e': o_koi, 'f': o_bush}
LIGHT = dict(sun='#FFF0DC', power=3.6, angle=(42, 0, -40), sky='#C4DCFF', sky_power=.85, rim='#FFB0C8', rim_power=1)
