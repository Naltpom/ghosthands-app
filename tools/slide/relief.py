"""python relief.py <décor> : le relief lointain, détouré, 610 x 350 unités (330 au-dessus de l'horizon), même focale que l'app."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from themes import T
import importlib
name = sys.argv[1]; t = T[name]; D = importlib.import_module(name); out = os.environ.get('OUT', '/tmp/slide')+'/'+name; os.makedirs(out, exist_ok=True); K = 2.4
def fr(x, y, s, o=5, h=.9): return noise.fractal(Vector((x*s+7.3, y*s+2.1, .5)), h, 2.1, o)
def ridge(x, y, s, o=5): return noise.ridged_multi_fractal(Vector((x*s+3.3, y*s+9.1, .5)), 1, 2.1, o, 1, 2)/2.2
def smooth(a, b, x): x = min(1, max(0, (x-a)/(b-a))); return x*x*(3-2*x)
def cone(x, y, cx, cy, r, h, crater=0):
    d = math.hypot(x-cx, y-cy)/r; z = h*max(0, 1-d)**1.7*1; return min(z, h*(1-crater)**1.7) if crater else z
def height(kind, x, y):
    n = smooth(60, 330, y); valley = .35+.65*smooth(.0, .55, abs(x)/y)
    if kind == 'alps': return n*(26+150*ridge(x, y, .0075)**1.5)*(.55+.45*valley)+4*fr(x, y, .03)
    if kind == 'spooky': return n*(20+80*ridge(x, y, .011)**1.3)*valley+5*fr(x, y, .03)
    if kind == 'bumps': c = lambda s, a: abs(math.sin(x*s+a+y*.004)*math.cos(y*.018+a)); return n*(14+75*c(.019, .4)**.6*(.6+.4*valley))+smooth(60, 160, y)*14*c(.05, 1)
    if kind == 'mesa': q = fr(x, y*.6, .0095, 4)+.25*valley; s = smooth(.12, .2, q)*62+smooth(.42, .5, q)*52; return n*(s+10+5*fr(x, y, .05))+2*fr(x, y, .03)
    if kind == 'jungle': return n*(22+95*ridge(x, y, .0085, 3)**1.6)*valley+smooth(60, 150, y)*(9+9*fr(x, y, .09, 3))
    if kind == 'reef': return n*(24+105*ridge(x, y, .013, 4)**1.4)*valley+8*fr(x, y, .05)
    if kind == 'volcano': return max(cone(x, y, 60, 330, 210, 270, .2), n*(12+55*ridge(x, y, .012)**1.2)*(.5+.5*valley))+3*fr(x, y, .05)
    if kind == 'moon': return n*(16+62*ridge(x, y, .008, 3)**1.4)*valley+4*fr(x, y, .04)
    if kind == 'lake': return smooth(110, 300, y)*(24+125*ridge(x, y, .0095, 4)**1.4)*(.4+.6*valley)-1
    if kind == 'fuji': return max(cone(x, y, 45, 350, 250, 250, .13), n*(14+34*abs(fr(x, y, .012, 3)))*valley)+2*fr(x, y, .06)
    return 0
s = reset(); L = dict(D.LIGHT); L['angle'] = (56, 0, -58); L['rim_power'] = L.get('rim_power', 0)*.5; light(**L)
def fogged(color, top=None, topz=None, emit=None, far=430, low=20):
    """Matière qui se fond dans la brume avec la distance et près du sol."""
    m = mat(color, .95, top=top, topat=topz if topz is not None else .5, emit=emit, glow=.9 if emit else 0, var=.12, vscale=.05); n = m.node_tree.nodes; k = m.node_tree.links
    cd = n.new('ShaderNodeCameraData'); r = n.new('ShaderNodeMapRange'); k.new(cd.outputs['View Distance'], r.inputs[0]); r.inputs[1].default_value = 30; r.inputs[2].default_value = far; r.inputs[4].default_value = .4
    geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); k.new(geo.outputs['Position'], sep.inputs[0]); z = n.new('ShaderNodeMapRange'); k.new(sep.outputs[2], z.inputs[0]); z.inputs[1].default_value = 0; z.inputs[2].default_value = low; z.inputs[3].default_value = .85; z.inputs[4].default_value = 0
    mx = n.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; k.new(r.outputs[0], mx.inputs[0]); k.new(z.outputs[0], mx.inputs[1])
    e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(t['fog']); q = n.new('ShaderNodeMixShader'); k.new(mx.outputs[0], q.inputs[0]); k.new(n['Principled BSDF'].outputs[0], q.inputs[1]); k.new(e.outputs[0], q.inputs[2]); k.new(q.outputs[0], n['Material Output'].inputs[0]); return m
kind = t['relief']
if kind == 'city':
    rr = random.Random(4)
    for ring, (d, w, h) in enumerate(((120, 9, 34), (190, 15, 74), (280, 22, 120))):
        m = fogged(['#1C1648', '#251A5C', '#31206E'][ring], low=8); W = [fogged('#111111', emit=c, low=8) for c in ('#FFD98A', '#5FE4FF', '#FF7AC0')]; x = -d*1.05
        while x < d*1.05:
            ww = w*rr.uniform(.6, 1.2); hh = h*rr.uniform(.35, 1)*(1 if abs(x) > d*.16 else .3); box((ww, ww, hh), (x+ww/2, d, hh/2), m, bevel=0)
            for i in range(int(hh/w*3.2)):
                for j in range(4):
                    if rr.random() < .34: box((ww*.13, .1, w*.13), (x+ww*(.17+.22*j), d-ww/2-.1, w*(.3+i*.3)), W[rr.randrange(3)], bevel=0)
            if rr.random() < .4: box((ww, .3, w*.05), (x+ww/2, d-ww/2-.1, hh), W[1+rr.randrange(2)], bevel=0)
            x += ww*rr.uniform(1, 1.25)
else:
    na, nd = 420, 130; V = []; F = []
    for j in range(nd+1):
        y = 34*(420/34)**(j/nd)
        for i in range(na+1): x = y*1.02*(2*i/na-1); V.append((x, y, height(kind, x, y)-1.5))
    for j in range(nd):
        for i in range(na): a = j*(na+1)+i; F.append((a, a+1, a+na+2, a+na+1))
    snowy = kind in ('alps', 'fuji'); m = fogged(t['rock'], t['top'], .38 if kind == 'alps' else .52); o = obj(V, F, m, kind in ('bumps', 'reef', 'moon', 'fuji', 'jungle'))
    if kind in ('fuji', 'volcano'):
        n = m.node_tree.nodes; k = m.node_tree.links; b = n['Principled BSDF']; geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); k.new(geo.outputs['Position'], sep.inputs[0]); ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = .06; k.new(geo.outputs['Position'], ns.inputs['Vector'])
        a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; k.new(ns.outputs[0], a.inputs[0]); a.inputs[1].default_value = 110; k.new(sep.outputs[2], a.inputs[2]); r = n.new('ShaderNodeMapRange'); k.new(a.outputs[0], r.inputs[0])
        if kind == 'fuji':
            r.inputs[1].default_value = 172; r.inputs[2].default_value = 180; x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[6].default_value = lin(t['rock']); x.inputs[7].default_value = lin('#FFFFFF'); k.new(r.outputs[0], x.inputs[0]); k.new(x.outputs[2], b.inputs['Base Color'])
if kind == 'volcano':
    hot = fogged('#FF7A1E', emit='#FF7A1E', far=900, low=1)
    # Départ, arrivée (part du rayon), largeur : des coulées fines qui zigzaguent et se ramifient, jamais sur la silhouette.
    for a0, q0, q1, w in ((-1.62, .2, .74, 1.7), (-1.9, .2, .5, 1.2), (-1.27, .2, .58, 1.3), (-1.5, .36, .6, .9), (-2.02, .36, .66, .8), (-1.36, .42, .72, .8)):
        P = []; n = 44
        for q in np.linspace(q0, q1, n):
            a = a0+.05*math.sin(q*31+a0*7)+.03*math.sin(q*67+a0*13)+(q-.2)*.25*(a0+1.6); x = 60+math.cos(a)*q*210; y = 330+math.sin(a)*q*210; P.append((x, y, height(kind, x, y)+.1))
        tube(P, w, hot, [(1-.75*u)*(1+.3*math.sin(u*23+a0*9)) for u in np.linspace(0, 1, n)])
    tube([(60+math.cos(a)*.2*210, 330+math.sin(a)*.2*210, height(kind, 60+math.cos(a)*42, 330+math.sin(a)*42)+.3) for a in np.linspace(-2.6, -.55, 30)], 1.5, hot)
if kind == 'spooky':
    k = fogged('#1C1538', far=600, low=6); y0 = fogged('#111111', emit='#FFD25A', far=900, low=1); bx, by = -78, 190; bz = height(kind, bx, by)-3
    for x, w, h in ((0, 16, 34), (-13, 9, 48), (12, 10, 42), (3, 7, 62)): cyl(w/2, w/2, h, (bx+x, by, bz), k, n=12, bevel=0); cyl(w*.68, .1, w*1.5, (bx+x, by, bz+h), k, n=12, bevel=0); [box((1.6, .4, 3), (bx+x, by-w/2-.2, bz+h*q), y0, bevel=0) for q in (.82, .5)]
if kind == 'lake':
    st = fogged('#8088CC', top='#B4B4EC', topz=.6, far=560, low=7); k = fogged('#4A3F96', far=560, low=3); y0 = fogged('#111111', emit='#FFCF7A', far=1200, low=1); bx, by = 66, 210
    ball(1, (bx, by, -4), fogged('#3E6E8C', low=10), (62, 24, 13), .25, 3, 3); box((58, 12, 24), (bx, by, 18), st, bevel=.6)
    for i in range(12): box((3, 2, 4), (bx-27+i*4.9, by-6, 31.5), st, bevel=.3)
    for x, w, h in ((0, 15, 66), (-17, 11, 45), (18, 12, 50), (-31, 9, 31), (32, 9, 34), (8, 9, 82)):
        cyl(w/2, w/2, h, (bx+x, by-4, 6), st, n=20, bevel=0); cyl(w*.62, w*.55, 3, (bx+x, by-4, 6+h), st, n=20, bevel=0); cyl(w*.68, .1, w*1.9, (bx+x, by-4, 9+h), k, n=20, bevel=0)
        for q in np.arange(16, h, 11): box((1.9, .5, 4), (bx+x+(1.2 if int(q) % 2 else -1.4), by-4-w/2-.1, 6+q), y0, bevel=0)
    for i in range(7): box((1.8, .5, 3.6), (bx-22+i*7.4, by-6.2, 17), y0, bevel=0)
if kind == 'jungle':
    st = fogged('#9A9C80', top='#6FA53A', topz=.7, low=8); bx, by = 62, 200; bz = height(kind, bx, by)-6
    for i in range(6): w = 78-i*12; box((w, w, 11), (bx, by, bz+5+i*10.5), st, bevel=.8)
    box((13, 13, 13), (bx, by, bz+73), st, bevel=.8); box((15, 5, 74), (bx, by-22, bz+32), st, (-30, 0, 0), bevel=.5); box((5, 1, 8), (bx, by-7, bz+72), fogged('#111111', emit='#3DF2A0', far=900, low=1), bevel=0)
cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); s.collection.objects.link(o); s.camera = o; o.location = (0, 0, 2.3); o.rotation_euler = (math.pi/2, 0, 0); cam.clip_end = 2000; cam.sensor_width = 36; cam.lens = 400/610*36; cam.shift_y = (175-20)/610
s.render.resolution_x = round(610*K); s.render.resolution_y = round(350*K); s.cycles.samples = int(os.environ.get('SPP', 40)); s.cycles.adaptive_threshold = .04; s.render.filepath = f'{out}/relief.png'
bpy.ops.render.render(write_still=True); glow_pass(f'{out}/relief.png')
