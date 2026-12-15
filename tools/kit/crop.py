"""Découpe les calques rendus par layers.cjs et écrit assets/kit/*.webp ; affiche les positions à reporter dans src/ui/kit.ts."""
import json
from PIL import Image

S = 1.5
X0, Y0, W, H = round(237 * S), round(25 * S), round(1057 * S), round(842 * S)
ORDER = ['ground', 'hardware', 'crash', 'ride', 'kick', 'tom1', 'tom2', 'hihat', 'floor', 'snare', 'pedal']
proj = json.load(open('/tmp/kit/layers/proj.json'))
for n in ORDER:
    im = Image.open(f'/tmp/kit/layers/{n}.png').crop((X0, Y0, X0 + W, Y0 + H))
    bb = im.getbbox()
    im.crop(bb).save(f'assets/kit/{n}.webp', 'WEBP', quality=88, method=6)
    p = proj[n]
    print(n, dict(x=bb[0], y=bb[1], w=bb[2] - bb[0], h=bb[3] - bb[1], px=round(p['px'] - X0), py=round(p['py'] - Y0)))
print('image', W, H)
