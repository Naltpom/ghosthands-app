"""python pack.py <dossier de sortie> [décors] : halo, détourage, planche d'images par décor (webp) et leurs repères (sheets.ts, 3e argument)."""
import sys, os, json; import numpy as np; from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from themes import T
src = os.environ.get('OUT', '/tmp/slide'); dst = sys.argv[1]; os.makedirs(dst, exist_ok=True); names = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else list(T)
S = .92
def load(d, k): return np.asarray(Image.open(f'{src}/{d}/{k}.png').convert('RGBA'), np.float32)/255
def blur(a, r):
    q = 4; im = Image.fromarray(np.uint8(np.clip(a, 0, 1)*255)); small = im.resize((im.width//q, im.height//q), Image.BOX).filter(ImageFilter.GaussianBlur(r/q)); return np.asarray(small.resize(im.size, Image.BILINEAR), np.float32)/255
def bloom(a, g, k=1.):
    """Ajoute le halo de ce qui brille ; sortie en alpha droit."""
    e = g[..., :3]*g[..., 3:]; h = (blur(e, 5)*.55+blur(e, 16)*.75+blur(e, 40)*.5)*k; rgb = a[..., :3]*a[..., 3:]; rgb = 1-(1-rgb)*(1-np.clip(h, 0, 1)); al = np.maximum(a[..., 3], np.clip(h.max(-1), 0, 1)); return np.dstack([rgb/np.maximum(al, 1e-3)[..., None], al])
def feather(a, m=70):
    h, w = a.shape[:2]; x = np.minimum(np.arange(w), np.arange(w)[::-1])/m; y = np.arange(h)[::-1]/(m*.55); f = np.clip(np.minimum(x[None], y[:, None]), 0, 1); a = a.copy(); a[..., 3] *= f*f*(3-2*f); return a
def crop(a, ox, oy, s):
    ys, xs = np.where(a[..., 3] > .02); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1; im = Image.fromarray(np.uint8(np.clip(a[y0:y1, x0:x1], 0, 1)*255)).convert('RGBa'); w, h = max(1, round(im.width*s)), max(1, round(im.height*s))
    return im.resize((w, h), Image.LANCZOS).convert('RGBA'), (ox-x0)*s, (oy-y0)*s
def shelf(items, W):
    """Rangement par étagères, du plus haut au plus bas."""
    pos = {}; x = y = 2; row = 0
    for k, im in sorted(items.items(), key=lambda q: -q[1].height):
        if x+im.width+2 > W: x = 2; y += row+4; row = 0
        pos[k] = (x, y); x += im.width+4; row = max(row, im.height)
    return pos, y+row+2
def sheet(items, piv, path, W, q=84):
    pos, H = shelf(items, W); im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); [im.paste(items[k], pos[k]) for k in items]; im.save(path, 'WEBP', quality=q, alpha_quality=88, method=6)
    return {k: [pos[k][0], pos[k][1], items[k].width, items[k].height, round(piv[k][0], 1), round(piv[k][1], 1)] for k in items}
info = {}
for d in names:
    it, pv = {}, {}
    for k in 'abcdef':
        a = feather(bloom(load(d, k), load(d, k+'.glow'))); it[k], *pv[k] = crop(a, 320, 640*.9, S)
    a = feather(bloom(load(d, 'gate'), load(d, 'gate.glow')), 40); it['gate'], *pv['gate'] = crop(a, 512, 640*.9, S)
    objs = sheet(it, pv, f'{dst}/{d}-objects.webp', 1600)
    it, pv = {}, {}
    for k in ('rig', 'handl', 'handr'):
        a = load(d, k)
        if k == 'rig': a = bloom(a, load(d, 'rig.glow'), .8)
        else: # l'avant-bras se dissout en brume vers le bas
            h = a.shape[0]; y = np.arange(h)[:, None]/h; f = np.clip((.93-y)/.42, 0, 1); a = bloom(a, load(d, k+'.glow'), .45); a[..., 3] *= f*(.62+.38*np.clip((.56-y)/.08, 0, 1))
        it[k], *pv[k] = crop(a, 0, 0, .8)
    rig = sheet(it, pv, f'{dst}/{d}-rig.webp', 1400, 86)
    Image.open(f'{src}/{d}/back.png').convert('RGB').save(f'{dst}/{d}-back.webp', 'WEBP', quality=82, method=6); Image.open(f'{src}/{d}/road.png').convert('RGB').save(f'{dst}/{d}-road.webp', 'WEBP', quality=74, method=6)
    info[d] = dict(objects=objs, rig=rig)
it = {k: Image.open(f'{src}/common/{k}.png') for k in ('puckl', 'puckr')}; r = {k: crop(np.asarray(v, np.float32)/255, 192, 96, .8) for k, v in it.items()}
info['common'] = sheet({k: v[0] for k, v in r.items()}, {k: v[1:] for k, v in r.items()}, f'{dst}/common.webp', 640, 90)
json.dump(info, open(f'{src}/sheets.json', 'w'), default=float)
num = lambda x: str(int(x)) if float(x).is_integer() else str(round(float(x), 1))
row = lambda o: '{ ' + ', '.join(f"{k}: [{', '.join(map(num, v))}]" for k, v in o.items()) + ' }'
code = '''import type { DecorKey, ObjectKey, Piece, RigKey } from './decors'

interface Sheet { pieces: Record<ObjectKey, Piece>; hands: Record<RigKey, Piece> }

/** Repères des planches d'images, écrits par tools/slide/pack.py : ne pas les modifier à la main. */
export const SHEETS: Record<DecorKey, Sheet> & { common: Record<'puckl' | 'puckr', Piece> } = {
''' + f"  common: {row(info['common'])},\n" + ''.join(f"  {d}: {{\n    pieces: {row(info[d]['objects'])},\n    hands: {row(info[d]['rig'])},\n  }},\n" for d in names) + '}\n'
open(sys.argv[3] if len(sys.argv) > 3 else f'{dst}/sheets.ts', 'w').write(code)
print(sum(os.path.getsize(f'{dst}/{f}') for f in os.listdir(dst))//1024, 'Ko')
