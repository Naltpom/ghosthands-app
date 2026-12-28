"""python puck.py : les deux palets de note, vus à 20 degrés, communs à tous les décors."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
out = os.environ.get('OUT', '/tmp/slide')+'/common'; os.makedirs(out, exist_ok=True)
for k, c in (('puckl', '#F2742B'), ('puckr', '#1FC8A9')):
    s = reset(); light('#FFF6E8', 2.1, (35, 0, -35), '#FFFFFF', .6); m = mat(c, .35, coat=.6); w = mat('#FFF8EE', .3, coat=.5)
    cyl(1, 1, .34, (0, 0, 0), m, n=96, bevel=.09); cyl(.86, .86, .03, (0, 0, .33), w, n=96, bevel=.01); cyl(.72, .72, .03, (0, 0, .345), m, n=96, bevel=.01)
    cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); s.collection.objects.link(o); s.camera = o; a = math.radians(20); o.location = (0, -math.cos(a)*14, math.sin(a)*14+.15); o.rotation_euler = (math.pi/2-a, 0, 0)
    cam.sensor_width = 36; cam.lens = 36*14/2.2; s.render.resolution_x = 384; s.render.resolution_y = 192; s.cycles.samples = 64; s.render.filepath = f'{out}/{k}.png'; bpy.ops.render.render(write_still=True)
