from kit import *
STONE = '#4A5688'
def islet(r=1.8, seed=3, sy=.7): ball(r, (0, .1, -.12), mat('#4B5B8C', .9, bump=1, bscale=4, var=.25, top='#4F8F86', topat=.2), (1.1, sy, .3), .3, seed)
def fir(x, y, s, m, seed):
    rr = random.Random(seed); cyl(.2*s, .14*s, 1.2*s, (x, y, .1), mat('#4A3552', .9))
    for i in range(6):
        z = (.8+i*.82)*s; r = (1.55-.23*i)*s; n = 13-i; V, F = [], []
        for j in range(n*2): a = j/(n*2)*6.283+i*.4; q = r*(1 if j % 2 else .72)*rr.uniform(.93, 1.07); V.append((x+math.cos(a)*q, y+math.sin(a)*q, z-(.16*s if j % 2 else 0)))
        V += [(x, y, z+1.5*s), (x, y, z+.2*s)]; k = n*2; F = [(j, (j+1) % k, k) for j in range(k)]+[((j+1) % k, j, k+1) for j in range(k)]; obj(V, F, m)
def o_fir():
    m = mat('#2F8088', .8, bump=.7, bscale=9, var=.22, top='#7FC4C8', topat=.55); islet(); fir(0, 0, 1.05, m, 2); fir(1.25, .3, .62, m, 5)
def o_willow():
    t = mat('#5A4470', .9, bump=1, bscale=5, var=.2); islet(1.9, 6); tube([(0, 0, 0), (.22, 0, 1.3), (-.05, 0, 2.6), (.1, 0, 3.6)], .36, t, [1.4, .9, .8, .5]); rr = random.Random(4)
    C = [mat(c, .75, bump=.5, bscale=9, var=.16, sss=.2) for c in ('#5C9CC8', '#74B4DA', '#4C86BA', '#8CC6E2')]
    for x, z, r in ((0, 4.5, 1.35), (-1.1, 4.1, 1.05), (1.15, 4.15, 1.05)): ball(r, (x, 0, z), C[0], (1.1, .9, .66), .3, int(x*3)+4)
    for i in range(74):
        a = i*2.39996; q = 2.05*math.sqrt(rr.uniform(.35, 1)); x, y = math.cos(a)*q, math.sin(a)*q*.75; z = 4.75-.3*q*q*.5; l = rr.uniform(1.7, 3)*(1.1 if y < 0 else .8); P = [(x*(1+.14*f), y*(1+.14*f), z-l*f+.12*math.sin(f*6+i)*f) for f in np.linspace(0, 1, 6)]
        tube(P, .1, C[i % 4], [1, 1.15, 1.1, .95, .7, .25], res=3)
def swan(x, y, s, f, deg=0):
    w = mat('#FFFFFF', .55, bump=.12, bscale=12, sss=.25, emit='#8F9BE0', glow=.16); g = []; e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e)
    g.append(ball(1, (0, 0, .42), None, (1.05, .56, .5))); g.append(ball(.5, (.95, 0, .66), None, (1.1, .6, .45)))
    N = [(-.72, 0, .5), (-1.08, 0, 1.0), (-.98, 0, 1.62), (-.72, 0, 2.05), (-.86, 0, 2.4), (-1.12, 0, 2.36)]
    for i in range(len(N)-1):
        for t in np.linspace(0, 1, 7, endpoint=False): g.append(ball(.2-.02*i, [N[i][k]*(1-t)+N[i+1][k]*t for k in range(3)], None, sub=2))
    g.append(ball(.2, (-1.1, 0, 2.38), None, (1.15, .85, .9), sub=3)); upd(); body = blend(g, w, .04, 8); P = [body]
    for q in (-1, 1):
        for i in range(5): P.append(rot(ball(.62-.05*i, (.12+.2*i, q*(.5-.02*i), .72+.13*i), w, (1.3, .2, .42), sub=3), (0, -18-7*i, q*6)))
    P.append(rot(ball(.13, (-1.4, 0, 2.32), mat('#FF8A3A', .4), (1.6, .7, .5), sub=3), (0, -14, 0))); P.append(ball(.09, (-1.24, 0, 2.4), mat('#1B1730', .4), (1, 1.5, .7), sub=2))
    for q in (-1, 1): P.append(ball(.035, (-1.17, q*.17, 2.46), mat('#1B1730', .3), sub=2))
    r = mat('#DCE4FF', .3, alpha=.55); P += [torus(a, .025, (.05, 0, .03), r) for a in (1.25, 1.6)]; P[-1].scale = P[-2].scale = (1, .62, 1)
    for o in P: o.parent = e
    e.location = (x, y, 0); e.scale = (s*f, s, s); rot(e, (0, 0, deg))
def o_swans(): swan(-.5, 0, 1.15, 1, 8); swan(1.75, .9, .85, -1, -6)
def lamp(z, x=0, y=0, c='#FFC25A', s=1): ball(.21*s, (x, y, z), mat('#FFE9B8', emit=c, glow=8), sub=3)
def o_post():
    w = mat('#D9CDEE', .7, bump=.5, bscale=6, var=.12); v = mat('#7A5FB0', .5, coat=.3); cyl(.2, .16, 2.9, (0, 0, -.1), w); box((.62, .62, .1), (0, 0, 2.85), v); lamp(3.18, s=1.25); cyl(.5, .02, .55, (0, 0, 3.45), v, (0, 0, 45), n=4, smooth=False); ball(.07, (0, 0, 4.03), mat('#F2D28A', .3, .8), sub=2)
    cyl(.17, .15, 1.5, (2.3, .2, -.1), w); ball(.2, (2.3, .2, 1.42), v, (1, 1, .7)); tube([(0, 0, 2), (1.1, .1, 1.15), (2.3, .2, 1.25)], .05, mat('#F4ECFF', .8))
    for x, z in ((.55, 1.5), (1.15, 1.13), (1.75, 1.13)): lamp(z-.18, x, 0, ('#FF8FC8', '#FFC25A', '#8FD0FF')[int(x*1.6) % 3], .62)
def pad(x, y, r, a, flower=False):
    m = mat('#4FA88C', .5, var=.2, coat=.3); n = 26; V = [(x, y, .06)]+[(x+math.cos(a+.3+i/n*5.7)*r, y+math.sin(a+.3+i/n*5.7)*r*.9, .1) for i in range(n+1)]; o = obj(V, [(0, i, i+1) for i in range(1, n+1)], m); o.modifiers.new('s', 'SOLIDIFY').thickness = .07
    if flower:
        for k, (q, l, c) in enumerate(((9, .42, '#FF9CCB'), (7, .33, '#FFC4E0'), (5, .22, '#FFE6F2'))):
            for i in range(q): b = i/q*6.283+k*.4; rot(ball(l*.6, (x+math.cos(b)*l*.62, y+math.sin(b)*l*.62, .2+.13*k), mat(c, .5, sss=.3), (1, .42, .2), sub=3), (0, -34-16*k, math.degrees(b)))
        ball(.1, (x, y, .46), mat('#FFD23F', .5), sub=2)
def o_reeds():
    G = [mat(c, .6, var=.2) for c in ('#5FA6A0', '#7CC2A8', '#4A8A9A')]; b = mat('#A8684A', .85, bump=1, bscale=20); rr = random.Random(8)
    for i in range(22):
        x = rr.gauss(0, .55); y = rr.gauss(0, .3); h = rr.uniform(1.6, 3); d = rr.uniform(-.5, .5); P = [(x+d*f*f, y, h*f) for f in np.linspace(0, 1, 6)]
        if i % 3: tube(P, .075, G[i % 3], [1, 1, .9, .7, .45, .08], res=3)
        else: tube(P, .04, G[i % 2], res=3); q = P[-1]; ball(.13, (q[0], q[1], q[2]), b, (1, 1, 2.7), sub=3); cyl(.02, .01, .3, (q[0], q[1], q[2]+.33), G[1])
    pad(1.35, -.5, .62, 1, True); pad(-1.3, -.4, .5, 3)
def o_lilies(): pad(-.9, .2, .95, 2, True); pad(.75, -.45, .8, 4.3); pad(1.55, .7, .62, 1.2, True); pad(-.1, 1.1, .6, .5); pad(-1.9, -.5, .45, 5)
def gate():
    w = mat('#EFE6FF', .55, coat=.3, bump=.2); rr = random.Random(5); L = [mat(c, .75, var=.25) for c in ('#3E8F7E', '#55A98C')]; C = [mat(c, .55, sss=.3) for c in ('#FF7FB4', '#FFB3D4', '#FF5E98', '#FFE0EC')]
    arc = lambda u: (-5.2, u*11.5-.0) if u < .3 else (5.2, (1-u)*11.5) if u > .7 else (-5.2*math.cos((u-.3)/.4*math.pi), 3.45+3.1*math.sin((u-.3)/.4*math.pi))
    for y in (-.4, .4): tube([(arc(u)[0], y, arc(u)[1]) for u in np.linspace(0, 1, 41)], .13, w)
    for u in np.linspace(.03, .97, 22): x, z = arc(u); box((.1, .8, .1), (x, 0, z), w)
    for i in range(210):
        u = rr.random(); x, z = arc(u); d = Vector((rr.gauss(0, 1), rr.gauss(0, 1), rr.gauss(0, 1))).normalized(); rot(ball(rr.uniform(.2, .32), (x+d.x*.36, d.y*.5, z+d.z*.36), L[i % 2], (1, .7, .35), sub=2), (rr.uniform(0, 180), rr.uniform(0, 180), 0))
    for i in range(64):
        u = (i+.5)/64; x, z = arc(u); a = rr.uniform(0, 6.28); r = rr.uniform(.24, .38); p = (x+math.cos(a)*.4, -.5-rr.random()*.15, z+math.sin(a)*.4); m = C[i % 4]; ball(r*.62, p, m, sub=3)
        for k in range(6): b = k/6*6.28; rot(ball(r*.5, (p[0]+math.cos(b)*r*.6, p[1]+.05, p[2]+math.sin(b)*r*.6), m, (1, .42, .85), sub=2), (0, -math.degrees(b), 0))
    for i in range(7):
        x = -3.6+1.2*i; z = 3.45+3.1*math.sqrt(1-(x/5.2)**2); l = .75+.4*(i % 2); tube([(x, -.1, z), (x, -.1, z-l)], .025, w); lamp(z-l-.2, x, -.1, ('#FFC25A', '#FF8FC8', '#8FD0FF')[i % 3], 1.2)
OBJ = {'a': o_fir, 'b': o_willow, 'c': o_swans, 'd': o_post, 'e': o_reeds, 'f': o_lilies}
LIGHT = dict(sun='#DCE2FF', power=2.9, angle=(42, 0, -38), sky='#8A8CE0', sky_power=.85, rim='#FF9CC8', rim_power=1.3)
