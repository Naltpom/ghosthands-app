"""python rig.py <décor> : luge et cibles (rig), main gauche et main droite (handl, handr), vues du joueur.
Repère de l'app : 390 unités de large, focale 400, œil à EYE m de haut et ZHIT + BACK m des cibles ; l'image couvre TOP à TOP + H unités sous l'horizon."""
import sys, os, importlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
ORANGE, TEAL, EYE, ZHIT, BACK, LANE = '#F2742B', '#1FC8A9', 4., 4.77, 2.23, 1.3
PX, TOP, H = 2.6, 120, 370
def view(path, samples=40):
    s = bpy.context.scene; cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); s.collection.objects.link(o); s.camera = o
    o.location = (0, -BACK, EYE); o.rotation_euler = (math.pi/2, 0, 0); cam.clip_start = .05; w, h = 390, H
    cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; cam.lens = 400/h*36; cam.shift_y = -(TOP+h/2)/h
    s.render.resolution_x = round(w*PX); s.render.resolution_y = round(h*PX); s.cycles.samples = int(os.environ.get('SPP', samples)); s.cycles.adaptive_threshold = .04; s.render.filepath = path
    bpy.ops.render.render(write_still=True); glow_pass(path)
def group(fn, at, sc, r=(0, 0, 0)):
    a = set(bpy.data.objects); fn(); g = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(g)
    for o in set(bpy.data.objects)-a-{g}: o.parent = o.parent or g
    g.location = at; g.scale = (sc,)*3; rot(g, r); return g
def pads():
    for s, c in ((-1, ORANGE), (1, TEAL)):
        w = mat('#FFF8EE', .35, coat=.4); cyl(.98, .94, .1, (s*LANE, ZHIT, 0), w, n=96, bevel=.03); cyl(.8, .8, .04, (s*LANE, ZHIT, .085), mat(c, .35, coat=.5), n=96, bevel=.015)
def sled(T):
    deck = mat(T['deck'], .6, bump=.35, bscale=5, var=.16, coat=.25); rail = mat(T['rail'], .4, coat=.6, stripes=T.get('stripes')); metal = mat(T['metal'], .22, .85)
    for i, x in enumerate((-.36, -.18, 0, .18, .36)): box((.165, 3.7, .07), (x, 2.05, .42), deck, bevel=.02)
    for y in (.5, 1.55, 2.6, 3.55): box((1.06, .14, .1), (0, y, .35), rail, bevel=.03)
    for s in (-1, 1):
        tube([(s*.56, .1, .5), (s*.56, 2.4, .5), (s*.56, 3.7, .5), (s*.56, 4.15, .62), (s*.54, 4.3, .86), (s*.5, 4.12, 1.0)], .07, rail)
        tube([(s*.56, .1, .06), (s*.56, 3.4, .06), (s*.56, 4.2, .16), (s*.56, 4.55, .5), (s*.55, 4.42, .8)], .045, metal)
        for y in (2.2, 3.4): cyl(.04, .04, .42, (s*.56, y, .06), metal)
        ball(.095, (s*.5, 4.08, 1.02), metal)
    tube([(-.52, 4.2, .9), (0, 4.36, .92), (.52, 4.2, .9)], .06, rail); tube([(-.3, 4.3, .9), (-.32, 3.3, .72), (-.3, 2.2, .62)], .02, mat('#F4E2C0', .8)); tube([(.3, 4.3, .9), (.32, 3.3, .72), (.3, 2.2, .62)], .02, mat('#F4E2C0', .8))
    g = mat(T['metal'], .25, .8); 
    for x in (-.17, .17): ball(.12, (x, 2.2, .47), g, (1.2, .9, .25), sub=3); box((.045, .5, .03), (x+.1, 2.45, .475), g, bevel=.01)
    box((.385, .11, .03), (.1, 2.69, .475), g, bevel=.01)
    if T.get('orn'): group(*T['orn'])
def hand(side):
    """Main fantôme : gant de couleur, manchette de fourrure, avant-bras de brume."""
    c = ORANGE if side < 0 else TEAL; inn = -side
    P = []
    P.append(ball(.36, (0, 0, 0), None, (.98, 1.12, .52)))
    for i, (x, l, a) in enumerate(((-.27, .5, -10), (-.095, .62, -3), (.09, .6, 4), (.265, .46, 12))):
        d = Vector((math.sin(math.radians(a)), math.cos(math.radians(a)), 0)); b = Vector((x, .22, .03))
        q = [b, b+d*l*.5+Vector((0, 0, .06)), b+d*l+Vector((0, 0, -.07))]
        for t in np.linspace(0, 1, 9): p = q[0]*(1-t)**2+q[1]*2*t*(1-t)+q[2]*t*t; P.append(ball(.108-.012*t, p, None, sub=3))
    for t in np.linspace(0, 1, 8): P.append(ball(.115-.01*t, (inn*(.24+.3*t), -.12+.36*t, -.02+.02*math.sin(t*3)), None, sub=3))
    P.append(ball(.27, (0, -.32, .0), None, (1, 1.1, .72)))
    upd(); g = blend(P, mat(c, .5, coat=.25, bump=.12, bscale=14, var=.05), .022, 5)
    st = mat('#FFF8EE', .5)
    parts = [g]+[tube([(x, -.12, .2), (x*1.02, .06, .215), (x*1.05, .2, .19)], .018, st) for x in (-.16, 0, .16)]
    fur = mat('#FFFFFF', .9, bump=.5, bscale=20); F = []
    for i in range(15):
        a = i/15*6.28
        for k in range(2): F.append(ball(.125+.02*math.sin(i*5+k), (math.cos(a+k*.2)*.29, -.56-.13*k, math.sin(a+k*.2)*.235), None, sub=3))
    upd(); parts.append(blend(F, fur, .025, 3))
    gm = mat('#CFE6FF', .5, emit='#A9CFFF', glow=.55)
    parts.append(tube([(0, -.55, 0), (inn*-.02, -.95, .0), (inn*.03, -1.4, -.02), (inn*-.02, -1.9, -.02)], .2, gm, [1.05, .95, 1, .8]))
    e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e)
    for o in parts: o.parent = e
    e.location = (side*1.1, ZHIT-1.42, .5); e.scale = (1.02,)*3; e.rotation_euler = (math.radians(40), math.radians(side*6), math.radians(side*-9)); return e
import haunted, candy, canyon, jungle, reef, neon, volcano, space, sakura
def bell():
    g = mat('#F2B84A', .2, .9)
    cyl(.2, .1, .2, (0, 0, .02), g); ball(.11, (0, 0, .21), g); ball(.05, (0, 0, 0), g)
    r = mat('#2E9A5A', .6); [ball(.13, (q*.15, 0, .33), r, (1.35, .4, .5)) for q in (-1, 1)]; ball(.055, (0, -.07, .33), mat('#D8353F', .4)); ball(.055, (.07, -.07, .29), mat('#D8353F', .4))
F = (0, 4.3, .95)
THEME = {
 'winter': dict(deck='#B83A4A', rail='#F4EAD8', metal='#F2B84A', orn=(bell, F, 1.1)),
 'haunted': dict(deck='#4B3A6E', rail='#6E6A8A', metal='#8FE0B0', orn=(lambda: haunted.pumpkin((0, 0, 0), 1), F, .27, (0, 0, 180))),
 'candy': dict(deck='#7A3E22', rail='#FFF6F0', metal='#FFD23F', stripes=('#F0334E', 9, 3), orn=(lambda: ball(1, (0, 0, .7), mat('#FF5C8A', .5, bump=.6, bscale=40, sss=.5)), F, .2)),
 'canyon': dict(deck='#8A5A34', rail='#5A3A2A', metal='#9A9AA8', orn=(canyon.o_skull, (0, 4.3, .8), .27, (0, 0, 0))),
 'jungle': dict(deck='#7A6238', rail='#4E8A3A', metal='#D9A83E', orn=(jungle.o_head, F, .12)),
 'reef': dict(deck='#2E6FA8', rail='#FF9FB8', metal='#F4E8D0', orn=(reef.o_clam, F, .24)),
 'neon': dict(deck='#23265A', rail='#FF2E9A', metal='#25E6FF', orn=(neon.o_holo, F, .17)),
 'volcano': dict(deck='#4A3B46', rail='#8A3A24', metal='#FF8A3A', orn=(volcano.o_cone, F, .11)),
 'space': dict(deck='#E4E7F5', rail='#6C5CE0', metal='#5CE1FF', orn=(space.o_rocket, F, .12)),
 'sakura': dict(deck='#B8493A', rail='#2B2A36', metal='#F2B84A', orn=(sakura.o_lantern, F, .2)),
}
if __name__ == '__main__':
    name = sys.argv[1]; D = importlib.import_module(name); out = os.environ.get('OUT', '/tmp/slide')+'/'+name; os.makedirs(out, exist_ok=True)
    # Lumière du décor adoucie vers le blanc : l'orange et le turquoise du jeu restent les mêmes partout.
    white = lambda c, k=.72: '#%02x%02x%02x' % tuple(round(int(c[i:i+2], 16)*(1-k)+255*k) for i in (1, 3, 5))
    L = dict(D.LIGHT, sky_power=.8, power=2.8, angle=(42, 0, -28)); L['sun'] = white(L['sun']); L['sky'] = white(L['sky']); L['rim_power'] = L['rim_power']*.7
    for part in (sys.argv[2].split(',') if len(sys.argv) > 2 else ('rig', 'handl', 'handr')):
        R.seed(7); reset(); light(**L)
        if part == 'rig': shadow_floor(); pads(); sled(THEME[name])
        else: hand(-1 if part == 'handl' else 1)
        view(f'{out}/{part}.png')
