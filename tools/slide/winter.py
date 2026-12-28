from kit import *
SNOW = '#EEF3FF'
def pine(h=6, m=None, seed=0, lights=False):
    rr = random.Random(seed); g = mat('#1F5A4C', .8, bump=.6, bscale=9, var=.25, top=SNOW, topat=.42); tr = mat('#5A3A2A', .9, bump=.5)
    cyl(.22, .16, h*.3, (0, 0, 0), tr)
    n = 5
    for i in range(n):
        f = i/(n-1); r = (1.75-1.25*f)*h/6; z = h*(.16+.62*f); hh = h*.3
        bpy.ops.mesh.primitive_cone_add(vertices=44, radius1=r, radius2=.03, depth=hh, location=(0, 0, 0)); o = bpy.context.object
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z) > .1], cuts=5); bm.to_mesh(o.data); bm.free()
        ph = rr.random()*6
        for v in o.data.vertices:
            k = .5-v.co.z/hh; a = math.atan2(v.co.y, v.co.x)
            s = 1+.16*k*math.sin(a*9+ph)+.07*k*math.sin(a*17+ph*2); v.co.x *= s; v.co.y *= s; v.co.z += hh/2 - .13*k*k*(1+math.sin(a*9+ph))*h/6*1.6 + .12*k*k
        o.location = (0, 0, z); o.rotation_euler = (rr.uniform(-.05, .05), rr.uniform(-.05, .05), rr.random()*6); o.data.materials.append(g)
        for p in o.data.polygons: p.use_smooth = True
        if lights:
            cols = ['#FFC247', '#FF5A5A', '#4FE3C1', '#7AB8FF']
            for j in range(9):
                a = j/9*6.28+i; ball(.075, (math.cos(a)*r*.98, math.sin(a)*r*.98, z-.02), mat(cols[j % 4], emit=cols[j % 4], glow=5), sub=2)
    if lights: ball(.26, (0, 0, h*1.1), mat('#FFD45A', emit='#FFC247', glow=5), sub=2, smooth=False)
def o_pine(): pine(6.4, seed=1)
def o_pinelit(): pine(5.4, seed=3, lights=True)
def o_cabin():
    w = mat('#7A4128', .85, bump=.7, bscale=4, var=.25); roof = mat(SNOW, .7, bump=.25, bscale=2, sss=.2); win = mat('#FFD27A', emit='#FFB545', glow=5); tr = mat('#4A2519', .8)
    for i in range(8):
        z = .22+i*.36
        rot(cyl(.2, .2, 5, (-2.5, -1.7, z), w), (0, 90, 0)); 
        for x in (-2.2, 2.2): rot(cyl(.2, .2, 3.8, (x, -1.9, z+.1), w), (-90, 0, 0))
    box((4.6, 3.2, 2.9), (0, 0, 1.45), w)
    obj([(-2.45, -1.75, 2.9), (2.45, -1.75, 2.9), (0, -1.75, 5), (-2.45, 1.75, 2.9), (2.45, 1.75, 2.9), (0, 1.75, 5)], [(0, 1, 2), (3, 5, 4)], w)
    for s in (-1, 1): box((3.7, 4.6, .42), (s*1.42, 0, 4.05), roof, (0, s*42, 0), .18)
    for x in (-1.35, 1.35):
        box((1, .12, 1), (x, -1.95, 1.6), win); box((1.2, .16, .12), (x, -2, 2.15), tr); box((1.2, .16, .12), (x, -2, 1.05), tr); box((.08, .16, 1), (x, -2, 1.6), tr); box((1, .16, .08), (x, -2, 1.6), tr)
        box((1.3, .4, .16), (x, -2.02, .98), roof, bevel=.08)
    box((.95, .12, 1.8), (0, -1.95, .95), mat('#B23A2E', .6)); torus(.26, .08, (0, -2.05, 1.35), mat('#2E7D4F', .8), (90, 0, 0)); ball(.35, (0, -1.8, 3.8), win, (1, .3, 1), sub=3)
    box((.7, .7, 1.6), (1.3, .6, 4.7), mat('#8C5A4A', .9, bump=.8)); box((.85, .85, .25), (1.3, .6, 5.55), roof, bevel=.1)
def o_snowman():
    s = mat(SNOW, .75, bump=.25, bscale=5, sss=.3); k = mat('#22242E', .5); red = mat('#D8353F', .8, bump=.4, bscale=20)
    ball(1.05, (0, 0, .85), s); ball(.76, (0, 0, 2.15), s); ball(.56, (0, 0, 3.15), s)
    for x in (-.2, .2): ball(.075, (x, -.51, 3.28), k)
    for z in (1.9, 2.2, 2.5): ball(.08, (0, -.77+abs(z-2.2)*.12, z), k)
    cyl(.1, .01, .6, (0, -.5, 3.1), mat('#FF8A2B', .6), (95, 0, 0)); torus(.5, .15, (0, 0, 2.7), red); box((.28, .14, .9), (.35, -.62, 2.3), red, (8, 0, -8))
    cyl(.72, .72, .08, (0, 0, 3.55), k); cyl(.46, .5, .7, (0, 0, 3.6), k); cyl(.475, .475, .16, (0, 0, 3.66), red)
    for x in (-1, 1): tube([(x*.6, 0, 2.3), (x*1.2, -.1, 2.7), (x*1.6, -.1, 3.1)], .05, mat('#4A2F22'))
def o_lamp():
    k = mat('#2B2E40', .5, .6); g = mat('#FFE0A0', emit='#FFB545', glow=9)
    cyl(.22, .14, .4, (0, 0, 0), k); cyl(.08, .07, 3.4, (0, 0, .3), k); box((.5, .5, .7), (0, 0, 4), g)
    for x in (-.25, .25):
        for y in (-.25, .25): box((.07, .07, .8), (x, y, 4), k)
    cyl(.5, .05, .4, (0, 0, 4.4), mat(SNOW, .7), n=4, r=(0, 0, 45)); box((.62, .62, .1), (0, 0, 3.6), k)
def o_rock():
    m = mat('#5B6687', .9, bump=1, bscale=3, var=.2, top=SNOW, topat=.25)
    ball(1.4, (0, 0, .5), m, (1.2, 1, .8), .5, 3); ball(.7, (1.6, -.3, .2), m, rough=.5, seed=5)
def gate():
    w = mat('#C4622D', .75, bump=.6, bscale=3, var=.2); s = mat(SNOW, .7, bump=.2); warm = mat('#FFE0A0', emit='#FFB545', glow=9); k = mat('#33241E')
    for x in (-5.2, 5.2):
        cyl(.3, .26, 6, (x, 0, 0), w); ball(.95, (x, 0, 0), s, (1.2, 1, .5)); g = -1 if x > 0 else 1
        box((.24, .24, 2), (x+g*.75, 0, 5), w, (0, g*45, 0)); box((.42, .42, .62), (x, -.45, 3.4), warm); box((.55, .55, .1), (x, -.45, 3.76), k)
    box((12, .55, .55), (0, 0, 6), w, bevel=.08); box((12.1, .6, .22), (0, 0, 6.34), s, bevel=.1)
    P = [(-5+i*10/16, -.3, 5.6-.75*(1-((i-8)/8)**2)) for i in range(17)]; tube(P, .025, k)
    for i, p in enumerate(P[1:-1]): ball(.13, (p[0], p[1], p[2]-.14), mat(['#FFD27A', '#FF8A5A', '#FFF0C8'][i % 3], emit=['#FFB545', '#FF6A3A', '#FFD890'][i % 3], glow=6), sub=2)
OBJ = {'a': o_pine, 'b': o_pinelit, 'c': o_cabin, 'd': o_snowman, 'e': o_lamp, 'f': o_rock}
LIGHT = dict(sun='#B9C4FF', power=2.6, angle=(38, 0, -40), sky='#7C86D8', sky_power=.75, rim='#FF9E7A', rim_power=1.6)
