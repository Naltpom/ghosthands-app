"""python sprites.py <décor> [clés] : rend chaque objet du décor dans out/<décor>/<clé>.png (origine au sol, 60 px/m)."""
import sys, os, importlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
name = sys.argv[1]; D = importlib.import_module(name); out = os.environ.get('OUT', '/tmp/slide')+'/'+name; os.makedirs(out, exist_ok=True)
keys = sys.argv[2].split(',') if len(sys.argv) > 2 else [*D.OBJ, 'gate']
for k in keys:
    R.seed(7); reset(); light(**D.LIGHT)
    (D.gate if k == 'gate' else D.OBJ[k])()
    if k == 'gate': shoot(f'{out}/gate.png', 1024, 640, ppm=64, base=.1)
    else: shoot(f'{out}/{k}.png', 640, 640, ppm=64, base=.1)
