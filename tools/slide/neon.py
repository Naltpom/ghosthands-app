from kit import *
CY, MG, YE, VI = '#25E6FF', '#FF2E9A', '#FFD23F', '#8A4DFF'
def em(c, g=7): return mat(c, .4, emit=c, glow=g)
def dark(c='#1B1D3A'): return mat(c, .25, .5, bump=.1, var=.15)
def tower(w, d, h, at, seed, edge):
    rr = random.Random(seed); x, y = at; box((w, d, h), (x, y, h/2), dark(), bevel=.05); cols = [em(c, 3.5) for c in ('#FFD98A', '#7FE9FF', '#FF9AD0')]; off = mat('#2B2F5C', .3)
    nx = int(w/.42)
    for i in range(nx):
        for j in range(int(h/.55)-1):
            q = rr.random(); box((.24, .05, .32), (x-w/2+.25+i*(w-.4)/max(1, nx-1)*.98, y-d/2-.01, .6+j*.55), cols[int(q*9) % 3] if q < .55 else off, bevel=.005)
    for s in (-1, 1): box((.07, .07, h), (x+s*w/2, y-d/2, h/2), em(edge, 6), bevel=.02)
    box((w+.1, .07, .07), (x, y-d/2, h), em(edge, 6), bevel=.02); cyl(.04, .02, 1.1, (x, y, h), dark()); ball(.08, (x, y, h+1.1), em('#FF3344', 12), sub=2)
def o_towerA(): tower(2.2, 2, 6.6, (0, .5), 1, CY); tower(1.5, 1.5, 4.2, (1.7, 0), 5, MG)
def o_towerB(): 
    tower(2.6, 2, 5, (0, .4), 9, MG); tower(1.6, 1.5, 6.4, (-.4, .9), 12, VI); box((1.7, .1, .75), (.1, -.72, 3.9), mat('#0E1030', .4), bevel=.05)
    for i, c in enumerate((CY, MG, YE)): torus(.2, .045, (-.45+i*.55, -.8, 3.9), em(c, 9), (90, 0, 0))
def o_palm():
    k = em(MG, 6); g = em('#2EF2B0', 6); tube([(0, 0, 0), (.2, 0, 1.8), (.7, 0, 3.6)], .09, k); tube([(.22, 0, 0), (.42, 0, 1.8), (.82, 0, 3.6)], .05, em('#FF9AD0', 4))
    for a in (-2.7, -2, -1.3, -.6, .1, .75): tube([(.75, 0, 3.65), (.75+math.cos(a+1.6)*1*.9*(1 if a > -1.3 else 1), 0, 4.15+math.sin(a+1.6)*.55), (.75+math.cos(a+1.6)*1.75, 0, 3.6+math.sin(a+1.6)*.9)], .065, g)
    box((1.2, .8, .3), (.1, 0, .15), dark())
def o_sign():
    k = dark(); cyl(.12, .12, 2.6, (0, .1, 0), k); box((2.5, .25, 1.9), (0, 0, 3.4), mat('#12143A', .3), bevel=.12)
    P = [(-1.2, -.17, 2.5), (1.2, -.17, 2.5), (1.2, -.17, 4.3), (-1.2, -.17, 4.3), (-1.2, -.17, 2.5)]
    for a, b in zip(P, P[1:]): tube([a, b], .045, em(CY, 9))
    n = em(YE, 9)
    for x in (-.5, .35): ball(.23, (x, -.2, 3), n, (1.2, .5, .9), sub=3); tube([(x+.22, -.2, 3), (x+.22, -.2, 3.95)], .05, n)
    tube([(-.28, -.2, 3.95), (.57, -.2, 3.95)], .09, n)
def o_lamp():
    k = dark('#2A2D55'); tube([(0, 0, 0), (0, 0, 3.2), (.3, 0, 4.2), (1.3, 0, 4.4)], .09, k); box((.9, .3, .1), (1.2, 0, 4.33), em('#9FF4FF', 14)); torus(.32, .04, (0, 0, 1), em(CY, 8)); torus(.28, .04, (0, 0, 1.3), em(MG, 8)); cyl(.4, .3, .3, (0, 0, 0), k)
def o_holo():
    k = dark(); cyl(1, .8, .4, (0, 0, 0), k, n=8); torus(.8, .05, (0, 0, .42), em(CY, 9)); m = mat('#8A4DFF', .1, emit='#A46BFF', glow=1.6, alpha=.75); o = ball(.95, (0, 0, 2.2), m, sub=1, smooth=False)
    w = ball(1, (0, 0, 2.2), em(CY, 7), sub=1, smooth=False); x = w.modifiers.new('w', 'WIREFRAME'); x.thickness = .05; torus(1.4, .04, (0, 0, 2.2), em(MG, 9), (70, 20, 0))
def gate():
    k = dark()
    for s in (-1, 1): box((.9, .9, 6.4), (s*5.4, 0, 3.2), k, bevel=.1); box((1.4, 1.4, .5), (s*5.4, 0, .25), k, bevel=.1)
    box((12, .9, .9), (0, 0, 6.4), k, bevel=.1)
    for s in (-1, 1):
        tube([(s*4.88, -.5, .5), (s*4.88, -.5, 3.4), (s*4.88, -.5, 5.9)], .07, em(MG, 10)); tube([(s*5.85, -.5, .5), (s*5.85, -.5, 6.8)], .05, em(VI, 8))
        for i in range(5): z = 1+i*1.05; tube([(s*5.15, -.5, z), (s*5.38, -.5, z+.25), (s*5.6, -.5, z)], .045, em(CY, 9))
    tube([(-4.88, -.5, 5.9), (4.88, -.5, 5.9)], .07, em(MG, 10)); tube([(-5.85, -.5, 6.8), (5.85, -.5, 6.8)], .05, em(VI, 8))
    for i in range(9): x = -4+i; tube([(x-.18, -.5, 6.55), (x+.12, -.5, 6.35), (x-.18, -.5, 6.15)], .045, em(CY, 9))
    obj([(-1.3, -.3, 6.8), (1.3, -.3, 6.8), (0, -.3, 8.8)], [(0, 1, 2)], k)
    for a, b in (((-1.2, -.4, 6.85), (0, -.4, 8.7)), ((0, -.4, 8.7), (1.2, -.4, 6.85)), ((-1.2, -.4, 6.85), (1.2, -.4, 6.85))): tube([a, b], .07, em(YE, 10))
OBJ = {'a': o_towerA, 'b': o_towerB, 'c': o_sign, 'd': o_palm, 'e': o_lamp, 'f': o_holo}
LIGHT = dict(sun='#9A8CFF', power=1.4, angle=(45, 0, -40), sky='#5A3FC0', sky_power=.6, rim='#FF4FB0', rim_power=1.6)
