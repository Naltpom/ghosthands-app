from kit import *
W = '#FFF6F0'
def choc(): return mat('#7A3E22', .35, coat=.5, var=.1)
def icing(c=W): return mat(c, .4, sss=.2, coat=.3)
def swirl(c, at, r, th=.32):
    """Sucette : spirale de deux couleurs."""
    m1, m2 = mat(W, .15, coat=1), mat(c, .15, coat=1); x, y, z = at
    cyl(r, r, th, (x, y+th/2, z), m1, (90, 0, 0), 64, .12)
    P = [(x+math.cos(a)*r*a/18.9, y-th/2-.0, z+math.sin(a)*r*a/18.9) for a in np.linspace(.6, 17.6, 90)]
    tube(P, r*.1, m2)
def o_lolly():
    s = mat(W, .3); cyl(.13, .13, 3.6, (0, 0, 0), s); swirl('#FF4F8B', (0, 0, 4.5), 1.35); cyl(.1, .1, 2, (1.5, .3, 0), s); swirl('#37C8E8', (1.5, .3, 2.5), .8, .26)
    bow = mat('#FFD23F', .4); ball(.34, (-.35, -.2, 3.05), bow, (1.2, .5, .8)); ball(.34, (.35, -.2, 3.05), bow, (1.2, .5, .8)); ball(.16, (0, -.3, 3.05), bow)
def o_house():
    g = mat('#B9692F', .8, bump=.4, bscale=8, var=.12); i = icing(); y = mat('#FFE9A8', emit='#FFC85A', glow=3.5)
    box((3.8, 3, 2.8), (0, 0, 1.4), g, bevel=.15); obj([(-1.95, -1.5, 2.75), (1.95, -1.5, 2.75), (0, -1.5, 5), (-1.95, 1.5, 2.75), (1.95, 1.5, 2.75), (0, 1.5, 5)], [(0, 1, 2), (3, 5, 4)], g)
    for s in (-1, 1):
        box((3.4, 3.8, .3), (s*1.2, 0, 4), i, (0, s*49, 0), .14)
        for j in range(8): ball(.17, (s*(.2+j*.31), -1.9, 5.05-j*.355), mat(['#FF5C8A', '#4FD1E8', '#FFD23F', '#8BE36B'][j % 4], .2, coat=1), sub=3)
    for x in (-1.15, 1.15): box((.85, .1, .85), (x, -1.52, 1.6), y); torus(.55, .09, (x, -1.56, 1.6), i, (90, 0, 0)); box((.85, .16, .08), (x, -1.55, 1.6), i); box((.08, .16, .85), (x, -1.55, 1.6), i)
    box((.95, .16, 1.7), (0, -1.52, .85), choc(), bevel=.08); torus(.3, .1, (0, -1.6, 3.4), mat('#FF5C8A', .2, coat=1), (90, 0, 0)); ball(.09, (.3, -1.64, .9), mat('#FFD23F', .2, coat=1), sub=2)
    for x in (-2.05, 2.05): cyl(.2, .2, 2.7, (x, -1.55, 0), mat(W, .2, coat=1, stripes=('#F0334E', 8, 1)))
def o_cane():
    m = mat(W, .15, coat=1, stripes=('#F0334E', 5, 1)); 
    tube([(0, 0, 0), (0, 0, 1.6), (0, 0, 3.3), (.35, 0, 4.15), (1, 0, 4.4), (1.65, 0, 4.1), (1.9, 0, 3.4)], .32, m); tube([(-.9, .5, 0), (-.9, .5, 1.2), (-.9, .5, 2.1), (-1.15, .5, 2.65), (-1.6, .5, 2.8), (-2, .5, 2.6), (-2.15, .5, 2.1)], .2, mat(W, .15, coat=1, stripes=('#35B36B', 8, 1)))
def o_gums():
    for x, y, r, c in ((-1.3, 0, .85, '#FF5C8A'), (.3, .5, 1.1, '#7ADB6A'), (1.7, -.1, .75, '#FFC22E'), (.2, -.9, .5, '#4FC3F0')):
        m = mat(c, .55, bump=.6, bscale=40, sss=.5); o = ball(r, (x, y, r*.35), m, (1, 1, 1.15)); 
        for v in o.data.vertices: v.co.z = max(v.co.z, -r*.35)
def o_cone():
    w = mat('#E2A052', .7, bump=.5, bscale=9); cyl(.18, .95, 2.8, (0, 0, 0), w, n=40)
    for j in range(8):
        for s in (-1, 1): a = j/8*6.28; tube([(math.cos(a+s*.9*t)*(.2+.76*t), math.sin(a+s*.9*t)*(.2+.76*t), 2.75*t) for t in np.linspace(0, 1, 7)], .035, w)
    ps = [ball(1.05, (0, 0, 3.2), None)]+[ball(.3, (math.cos(a)*.95, math.sin(a)*.95, 2.85), None) for a in np.linspace(0, 6, 11)]; blend(ps, mat('#FF9CC2', .5, bump=.4, bscale=7, sss=.3), .05)
    blend([ball(.85, (.1, 0, 4.4), None)]+[ball(.25, (.1+math.cos(a)*.75, math.sin(a)*.75, 4.1), None) for a in np.linspace(0, 6, 9)], mat('#FFF3D6', .5, bump=.4, bscale=7, sss=.3), .05)
    ball(.28, (.1, 0, 5.4), mat('#E0203F', .1, coat=1)); tube([(.1, 0, 5.6), (.2, 0, 6), (.45, 0, 6.2)], .03, mat('#4E7A2A'))
    for i in range(26):
        a, b = R.random()*6.28, R.uniform(.1, 1.2); ball(.05, (math.cos(a)*math.cos(b)*1.06, math.sin(a)*math.cos(b)*1.06, 3.2+math.sin(b)*1.06), mat(R.choice(['#4FD1E8', '#FFD23F', '#8BE36B', '#ffffff']), .3), (1, 1, 2), sub=2)
def o_cup():
    c = mat('#FF7FB0', .6, stripes=('#FFFFFF', 0, 14)); cyl(.95, 1.3, 1.5, (0, 0, 0), c, n=40)
    ps = [torus(1.05-.25*i, .38-.03*i, (0, 0, 1.75+.42*i), None) for i in range(4)]+[ball(.8, (0, 0, 1.9), None), ball(.42, (0, 0, 2.9), None), cyl(.3, .02, .7, (0, 0, 3.1), None)]
    blend(ps, icing('#C9F2EC'), .05); ball(.32, (0, 0, 3.75), mat('#E0203F', .1, coat=1))
def gate():
    m = mat(W, .15, coat=1, stripes=('#F0334E', 3.2, 1))
    for s in (-1, 1): tube([(s*5.2, 0, 0), (s*5.2, 0, 2), (s*5.2, 0, 4), (s*4.6, 0, 5.6), (s*3, 0, 6.5), (s*1.2, 0, 6.5), (s*.3, 0, 5.7)], .4, m); ball(1, (s*5.2, 0, 0), icing(), (1.3, 1.1, .5))
    for i in range(13): x = -5+i*10/12; ball(.2, (x, -.3, 5.2-.6*(1-(x/5)**2)), mat(['#FF5C8A', '#4FD1E8', '#FFD23F', '#8BE36B'][i % 4], .2, coat=1, emit=['#FF5C8A', '#4FD1E8', '#FFD23F', '#8BE36B'][i % 4], glow=.7), sub=3)
    tube([(-5+i, -.3, 5.4-.6*(1-((i-5)/5)**2)) for i in range(11)], .03, choc()); swirl('#FF4F8B', (0, -.3, 6.9), 1.15)
OBJ = {'a': o_lolly, 'b': o_cane, 'c': o_house, 'd': o_cone, 'e': o_cup, 'f': o_gums}
LIGHT = dict(sun='#FFF0DC', power=3.4, angle=(42, 0, -40), sky='#FFC4E6', sky_power=.95, rim='#BFA0FF', rim_power=1)
