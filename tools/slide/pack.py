"""python pack.py <dossier de sortie> [décors] : halo, détourage, planche d'images par décor (webp) et leurs repères (sheets.ts, 3e argument)."""
import sys, os, json, colorsys; import numpy as np; from PIL import Image, ImageFilter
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
def hue(a, src_c, dst_c):
    """Repeint une teinte vive en une autre ; la fourrure, la brume et les reflets, peu saturés, restent tels quels."""
    rgb = a[..., :3]; hi, lo = rgb.max(-1), rgb.min(-1); c = hi-lo; sat = c/np.maximum(hi, 1e-4); q = np.clip((sat-.3)/.25, 0, 1); q = (q*q*(3-2*q))[..., None]
    (h0, s0, v0), (h1, s1, v1) = [colorsys.rgb_to_hsv(*(int(x[i:i+2], 16)/255 for i in (1, 3, 5))) for x in (src_c, dst_c)]
    k = np.maximum(c, 1e-6); r, g, b = np.moveaxis(rgb, -1, 0); h = np.where(hi == r, (g-b)/k % 6, np.where(hi == g, (b-r)/k+2, (r-g)/k+4))/6; h = (h+h1-h0) % 1; S = np.clip(sat*s1/s0, 0, 1); V = np.clip(hi*v1/v0, 0, 1)
    f = lambda n: V-V*S*np.clip(np.minimum((n+h*6) % 6, 4-(n+h*6) % 6), 0, 1); return np.dstack([rgb*(1-q)+np.dstack([f(5), f(3), f(1)])*q, a[..., 3]])
ORANGE, YELLOW, VIOLET, TEAL = '#F2742B', '#F7C52E', '#8B5CF6', '#1FC8A9'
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
        if k == 'rig': it[k], *pv[k] = crop(a, 0, 0, .8); continue
        # Ancrée sur sa cible : 74,3 unités du milieu, 102 sous le haut de la vue (2,6 px par unité).
        at = ((195+(-74.3 if k == 'handl' else 74.3))*2.6, 102*2.6)
        for key, b in ((('orange', a), ('yellow', hue(a, ORANGE, YELLOW))) if k == 'handl' else (('violet', hue(a, TEAL, VIOLET)), ('teal', a))): it[key], *pv[key] = crop(b, *at, .8)
    rig = sheet(it, pv, f'{dst}/{d}-rig.webp', 1400, 86)
    Image.open(f'{src}/{d}/back.png').convert('RGB').save(f'{dst}/{d}-back.webp', 'WEBP', quality=82, method=6); Image.open(f'{src}/{d}/road.png').convert('RGB').save(f'{dst}/{d}-road.webp', 'WEBP', quality=74, method=6)
    info[d] = dict(objects=objs, rig=rig)
it, pv = {}, {}
for name, ox, oy in (('puck', 192, 96), ('pad', 208, 130)):
    l, r = (np.asarray(Image.open(f'{src}/common/{name}{q}.png').convert('RGBA'), np.float32)/255 for q in 'lr')
    for key, b in (('orange', l), ('yellow', hue(l, ORANGE, YELLOW)), ('violet', hue(r, TEAL, VIOLET)), ('teal', r)): it[name+key], *pv[name+key] = crop(b, ox, oy, .8)
common = sheet(it, pv, f'{dst}/common.webp', 640, 90); info['common'] = {n+'s': {k[len(n):]: v for k, v in common.items() if k.startswith(n)} for n in ('puck', 'pad')}
json.dump(info, open(f'{src}/sheets.json', 'w'), default=float)
num = lambda x: str(int(x)) if float(x).is_integer() else str(round(float(x), 1))
row = lambda o: '{ ' + ', '.join(f"{k}: [{', '.join(map(num, v))}]" for k, v in o.items()) + ' }'
code = '''import type { DecorKey, Hue, ObjectKey, Piece, RigKey } from './decors'

interface Sheet { pieces: Record<ObjectKey, Piece>; hands: Record<RigKey, Piece> }

/** Repères des planches d'images, écrits par tools/slide/pack.py : ne pas les modifier à la main. */
export const SHEETS: Record<DecorKey, Sheet> & { common: { pucks: Record<Hue, Piece>; pads: Record<Hue, Piece> } } = {
''' + f"  common: {{ pucks: {row(info['common']['pucks'])}, pads: {row(info['common']['pads'])} }},\n" + ''.join(f"  {d}: {{\n    pieces: {row(info[d]['objects'])},\n    hands: {row(info[d]['rig'])},\n  }},\n" for d in names) + '}\n'
open(sys.argv[3] if len(sys.argv) > 3 else f'{dst}/sheets.ts', 'w').write(code)
print(sum(os.path.getsize(f'{dst}/{f}') for f in os.listdir(dst))//1024, 'Ko')
