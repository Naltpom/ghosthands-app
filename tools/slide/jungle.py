from kit import *
MOSS = '#6FA53A'
def stone(): return mat('#8B8F7E', .9, bump=1, bscale=3.5, var=.22, top=MOSS, topat=.5)
def leaf(P, w, m, droop=0):
    """Feuille large pliée le long d'une nervure."""
    V, F = [], []; n = len(P)
    for i, p in enumerate(P):
        t = i/(n-1); ww = w*math.sin(math.pi*min(1, t*.93+.07))**.75; d = (Vector(P[min(n-1, i+1)])-Vector(P[max(0, i-1)])).normalized(); s = d.cross(Vector((0, 0, 1))); s = s.normalized() if s.length > .01 else Vector((1, 0, 0)); p = Vector(p)
        V += [p-s*ww-Vector((0, 0, ww*.35)), p, p+s*ww-Vector((0, 0, ww*.35))]
        if i: a = 3*(i-1); b = 3*i; F += [(a, a+1, b+1, b), (a+1, a+2, b+2, b+1)]
    return obj([tuple(v) for v in V], F, m, True)
def frond(o0, a, l, m, up=.8, drop=1.6, w=.4, notch=True):
    o0 = Vector(o0); P = [o0+Vector((math.cos(a)*l*t, math.sin(a)*l*t, up*t*1.6-drop*1.5*t*t)) for t in np.linspace(0, 1, 12)]; leaf(P, w, m)
    if notch: tube([tuple(p+Vector((0, 0, .03))) for p in P], .035, m)
def o_palm():
    t = mat('#8A6A44', .9, bump=1, bscale=5, var=.2); g = [mat('#3E9A3C', .5, var=.2), mat('#5BB545', .5, var=.2)]
    P = [(0, 0, 0), (.15, 0, 1.7), (.6, 0, 3.4), (1.15, 0, 5)]; tube(P, .27, t, [1.25, 1, .85, .8])
    for i in range(14): f = i/14; z = 5*f; x = 1.15*f**1.7; torus(.28-.05*f, .05, (x, 0, z), t)
    for i in range(13): frond((1.15, 0, 5.05), i/13*6.28+.2, 2.5+.3*(i % 3), g[i % 2], .9+.5*(i % 2), 1.3+.25*(i % 3), .36)
    for a in (0, 2.1, 4.2): ball(.21, (1.15+math.cos(a)*.27, math.sin(a)*.27, 4.85), mat('#6B4226', .7))
def o_fern():
    g = [mat('#2F8A4A', .45, var=.2), mat('#66BE4A', .45, var=.2)]
    for i in range(11): frond((0, 0, .1), i/11*6.28, 2+.5*(i % 2), g[i % 2], 1.5+.4*(i % 3), 1.3, .42)
    for x, c in ((-.7, '#FF5C6E'), (.8, '#FFB22E')):
        tube([(x*.3, -.3, .2), (x, -.6, 1.8)], .05, g[0])
        for j in range(6): a = j/6*6.28; ball(.24, (x+math.cos(a)*.26, -.66, 1.95+math.sin(a)*.26), mat(c, .5, sss=.3), (1, .5, 1), sub=3)
        ball(.15, (x, -.78, 1.95), mat('#FFE27A', .5), sub=3)
def o_head():
    s = stone(); d = mat('#2F3A2C', 1); y = mat('#7CFFC4', emit='#3DF2A0', glow=5)
    box((3, 2.4, 3.6), (0, 0, 1.9), s, bevel=.3); box((3.5, 2.7, .6), (0, -.05, 3.9), s, bevel=.15); box((2.6, 2.3, .6), (0, 0, 4.45), s, bevel=.15); box((3.5, 2.8, .4), (0, 0, .2), s, bevel=.12)
    box((2.5, .5, .4), (0, -1.3, 3.1), s, bevel=.14); box((.62, .7, 1.1), (0, -1.35, 2.35), s, bevel=.18)
    for x in (-.8, .8): box((.75, .3, .42), (x, -1.15, 2.65), d, bevel=.1); ball(.17, (x, -1.28, 2.65), y, sub=3); torus(.5, .16, (x*2.2, 0, 2.2), s, (0, 90, 0))
    box((1.7, .4, .5), (0, -1.12, 1.25), d, bevel=.08)
    for i in range(5): box((.27, .22, .28), (-.64+i*.32, -1.26, 1.36), s, bevel=.05)
def o_column():
    s = stone()
    for x, h, y in ((-1, 3.6, 0), (1.1, 1.9, .3)):
        box((1.4, 1.4, .4), (x, y, .2), s, bevel=.1)
        for i in range(int(h/.8)): cyl(.5, .5, .76, (x+R.uniform(-.05, .05), y, .4+i*.8), s, (0, 0, i*40), n=14, bevel=.07)
    box((1.4, 1.4, .4), (-1, 0, 3.85), s, bevel=.1); box((1.2, 1, .5), (.3, -1, .2), s, (10, 14, 30), .1); g = mat('#3E9A3C', .6, var=.2)
    tube([(-1.6, -.5, 3.9), (-1.55, -.62, 2.8), (-1.2, -.66, 1.6), (-1.3, -.7, .4)], .05, g)
    for i in range(10): z = 3.7-i*.35; ball(.15, (-1.5+.1*math.sin(i*2), -.66, z), g, (1.2, .3, .9), sub=2)
def o_tree():
    t = mat('#6B4E34', .95, bump=1, bscale=4, var=.2, top=MOSS, topat=.75); 
    tube([(0, 0, 0), (.1, 0, 2), (0, 0, 4)], .5, t, [1.35, .9, .8])
    for a in range(6): a *= 1.05; tube([(0, 0, 1.1), (math.cos(a)*.6, math.sin(a)*.5, .45), (math.cos(a)*1.3, math.sin(a)*1, -.05)], .22, t, [1, .8, .3])
    for d in (-1, 1): tube([(0, 0, 3.4), (d*.9, 0, 4.4), (d*1.7, 0, 4.9)], .24, t, [1, .8, .5])
    for x, y, z, r, c in ((0, .3, 5.9, 1.6, '#3C9444'), (-1.7, 0, 5.1, 1.2, '#2F8040'), (1.7, .1, 5.2, 1.25, '#57AC45'), (.5, -.9, 5, 1, '#6CBF4C'), (-.7, -.7, 5.6, 1, '#4AA046')): 
        o = ball(r, (x, y, z), mat(c, .8, bump=1, bscale=6, var=.25), (1, 1, .72), .32, int(x*7+z), 2.6)
    for x in (-1.6, -.4, 1.3, 2): tube([(x, -.5, 4.7), (x+.1, -.5, 3.6), (x-.05, -.5, 2.6)], .035, mat('#4E8A3A'))
def o_mush():
    s = mat('#F3E6CC', .6, sss=.3); 
    for x, y, h, r, c in ((0, 0, 2.2, 1.2, '#E0483A'), (1.5, -.3, 1.2, .7, '#F08A2E'), (-1.3, -.2, .9, .6, '#C43CA8')):
        cyl(r*.27, r*.2, h, (x, y, 0), s); m = mat(c, .35, coat=.5, sss=.2); o = ball(r, (x, y, h), m, (1, 1, .75))
        for v in o.data.vertices: v.co.z = max(v.co.z, -.06)
        for i in range(9): a = i*2.4; b = .35+.13*i % .9; q = Vector((math.cos(a)*math.cos(b), math.sin(a)*math.cos(b), math.sin(b)*.75))*r; ball(r*.1, (x+q.x, y+q.y, h+q.z), mat('#FFF6E0', .6), sub=2)
def gate():
    s = stone(); g = mat('#3E9A3C', .6, var=.2); y = mat('#7CFFC4', emit='#3DF2A0', glow=5)
    for x in (-5.4, 5.4):
        for i in range(5): box((1.5+R.uniform(-.1, .15), 1.4, 1.08), (x+R.uniform(-.06, .06), 0, .54+i*1.1), s, (0, 0, R.uniform(-3, 3)), .12)
        box((.6, .2, .6), (x, -.75, 3.8), y, (0, 45, 0), .05); box((.95, .16, .95), (x, -.7, 3.8), s, (0, 45, 0), .1)
    box((13.6, 1.6, 1), (0, 0, 6), s, bevel=.16); box((9, 1.4, .8), (0, 0, 6.85), s, bevel=.14); box((4.6, 1.3, .8), (0, 0, 7.6), s, bevel=.14); ball(.42, (0, -.7, 6.85), y); torus(.6, .13, (0, -.7, 6.85), s, (90, 0, 0))
    for i in range(15):
        x = -4.5+i*.64; l = .5+1*abs(math.sin(i*2.3)); tube([(x, -.75, 6), (x+.06, -.8, 6-l*.6), (x-.03, -.8, 5.7-l)], .035, g)
        for j in range(int(l*4)): ball(.13, (x+.07*math.sin(j*2), -.84, 5.8-j*.27), g, (1.2, .3, .9), sub=2)
OBJ = {'a': o_palm, 'b': o_tree, 'c': o_head, 'd': o_fern, 'e': o_column, 'f': o_mush}
LIGHT = dict(sun='#FFF3C4', power=3.8, angle=(38, 0, -40), sky='#A8E0C8', sky_power=.75, rim='#FFE08A', rim_power=1)
