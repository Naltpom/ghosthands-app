"""python fonds.py <décor> : compose le fond (ciel + relief) et peint la texture de piste."""
import sys, os; import numpy as np; from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from themes import T
name = sys.argv[1]; t = T[name]; out = os.environ.get('OUT', '/tmp/slide')+'/'+name; rng = np.random.default_rng(sum(map(ord, name)))
col = lambda c: np.array([int(c[i:i+2], 16)/255 for i in (1, 3, 5)], np.float32)
mix = lambda a, b, f: a*(1-f[..., None])+b*f[..., None]
ss = lambda a, b, x: (lambda q: q*q*(3-2*q))(np.clip((x-a)/(b-a), 0, 1))
def noise(h, w, lo, power=2., aniso=1.):
    """Bruit fractal qui se raccorde sur les deux bords ; `lo` : nombre de vagues des plus grandes formes."""
    fy = np.fft.fftfreq(h)[:, None]*h; fx = np.fft.rfftfreq(w)[None]*w*aniso*h/w; f = np.hypot(fy, fx); a = np.where(f < lo, 0, 1/np.maximum(f, 1)**power)
    n = np.fft.irfft2(a*np.exp(2j*np.pi*rng.random(a.shape)), (h, w)); return ((n-n.mean())/n.std()).astype(np.float32)
def blur(a, r): return np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 1)*255)).filter(ImageFilter.GaussianBlur(r)), np.float32)/255

rel = Image.open(f'{out}/relief.png'); W, H = rel.size; K = W/610; y, x = np.mgrid[0:H, 0:W].astype(np.float32); u, v = x/W, y/(330*K)
stops = [col(c) for c in t['sky']]; q = np.clip(v, 0, .999)*(len(stops)-1); i = q.astype(int); sky = np.stack([np.stack(stops)[i, c]*(1-(q-i))+np.stack(stops)[i+1, c]*(q-i) for c in range(3)], -1)
def disc(cx, cy, r, c, halo=5, power=.5):
    global sky
    d = np.hypot(x-cx*W, y-cy*330*K)/K; sky = mix(sky, c, np.exp(-(d/(r*halo*.6))**2)*power); sky = mix(sky, c, np.exp(-(d/(r*1.7))**2)*power); sky = mix(sky, c, ss(r+.8, r-.8, d)); return d
if 'nebula' in t:
    n = noise(H, W, 1.5, 1.7); n2 = noise(H, W, 1.5, 1.7); b = np.exp(-((v-.42-.35*(u-.5))/.3)**2); sky = mix(sky, col('#C04CC8'), ss(-.2, 2.4, n)*b*.6); sky = mix(sky, col('#3FA8F0'), ss(0, 2.4, n2)*b*.55)
for _ in range(t.get('stars', 0)):
    sx, sy = rng.integers(3, W-3), int(rng.random()**1.3*280*K)+2; r = rng.choice([.7, 1, 1.5], p=[.5, .35, .15])*K/2.4; a = rng.uniform(.45, 1)
    y0, x0 = np.mgrid[-4:5, -4:5]; g = np.exp(-(x0**2+y0**2)/(2*r*r))*a; p = sky[max(0, sy-4):sy+5, max(0, sx-4):sx+5]; g = g[:p.shape[0], :p.shape[1]]; p[:] = np.clip(p+g[..., None]*np.array([1, .97, .9]), 0, 1)
if 'moon' in t:
    cx, cy, r, c = t['moon']; d = disc(cx, cy, r, col(c), 4.5, .38); n = noise(H, W, 14, 1.6); sky = mix(sky, col(c)*.82, ss(.3, 1.2, n)*ss(r, r-2, d)*.6)
if 'sun' in t: cx, cy, r, c = t['sun']; disc(cx, cy, r, col(c), 6, .6)
if 'synth' in t:
    cx, cy, r = t['synth']; d = np.hypot(x-cx*W, y-cy*330*K)/K; f = np.clip((y/K-(cy*330-r))/(2*r), 0, 1); s = mix(np.broadcast_to(col('#FFE45A'), sky.shape), col('#FF2E9A'), f); sky = mix(sky, col('#FF4FA8'), np.exp(-(d/(r*1.7))**2)*.55)
    bars = 1-ss(.42, .5, f)*(np.sin(f*64) > .75-1.5*f); sky = mix(sky, s, ss(r+.8, r-.8, d)*bars)
if 'planet' in t:
    cx, cy, r = .73*W/K, 92, 62; X, Y = x/K-cx, y/K-cy; d = np.hypot(X, Y); a = -.35; xr, yr = X*np.cos(a)-Y*np.sin(a), X*np.sin(a)+Y*np.cos(a); ring = np.hypot(xr, yr/.24); band = ss(1.32*r, 1.36*r, ring)*ss(2.05*r, 2*r, ring)*(.55+.45*np.sin(ring*.55)); rc = mix(np.broadcast_to(col('#FFD9A0'), sky.shape), col('#D88AE0'), ss(1.4*r, 2*r, ring))
    sky = mix(sky, rc, band*(yr < 0)*.85); n = noise(H, W, 3, 2.2, 4); b = mix(np.broadcast_to(col('#FF9A6A'), sky.shape), col('#FFD9A0'), .5+.5*np.sin(yr*.22+n*.6)); b = b*np.clip(.18+1.05*(-(X*.62+Y*.5)/r*.9+.45), .14, 1.1)[..., None]; sky = mix(sky, col('#FF9A6A'), np.exp(-((d-r)/14)**2)*(d > r)*.35); sky = mix(sky, b, ss(r+.6, r-.6, d)); sky = mix(sky, rc, band*(yr >= 0)*.9)
if 'clouds' in t:
    c, k = t['clouds']; n = noise(H, W, 2.2, 1.9, 2.4); f = ss(.2, 1.9, n+.5*np.exp(-((v-.5)/.3)**2))*ss(1.05, .7, v)*k; under = ss(-1, 1.4, np.roll(n, int(7*K), 0)); sky = mix(sky, col(c)*(1-.13*under[..., None])+.02, f)
if 'rays' in t:
    n = noise(8, W, 5, .9)[0]; sh = np.clip(x+(y*.42).astype(np.float32)*(u-.5)*1.6, 0, W-1).astype(int); r = ss(.1, 1.8, np.convolve(np.r_[n, n, n], np.ones(15)/15, 'same')[W:2*W][sh]); sky = np.clip(sky+(r*ss(1, .0, v)*.3)[..., None]*np.array([.8, 1, 1]), 0, 1)
R = np.asarray(rel, np.float32)/255; G = np.asarray(Image.open(f'{out}/relief.glow.png').convert('RGBA'), np.float32)/255; g = G[..., :3]*G[..., 3:]
img = sky*(1-R[..., 3:])+R[..., :3]*R[..., 3:]
if 'rays' in t: img = mix(img, col(t['fog']), R[..., 3]*.35)
halo = blur(g, 3*K)*.7+blur(g, 10*K)*.7; img = 1-(1-img)*(1-np.clip(halo, 0, .85)); img = mix(img, col(t['fog']), ss(.86, 1.0, v)*.85)
Image.fromarray(np.uint8(np.clip(img, 0, 1)*255)).save(f'{out}/back.png')

# Piste : coupe de 60 m de large sur 24 m de long. Le centre a plus de pixels que les bords (voir ROAD dans track.ts).
PM = 40; w, h = 60*PM, 24*PM; X = (np.arange(w)/PM-30).astype(np.float32); ax = np.abs(X)[None]
n0, n1, n2 = noise(h, w, 2, 1.9), noise(h, w, 12, 1.5), noise(h, w, 60, .8)
prof = .55*ss(2.7, 3.45, ax)-.3*ss(3.6, 5, ax)+.02*(ax/2.7)**2*(ax < 2.7); side = ss(2.9, 3.8, ax); k = t['kind']
Z = prof+side*(n0*.12+n1*.022)+(1-side)*(n1*.006+n2*.003)
if k in ('sand', 'caustic'): Z = Z+side*.035*np.sin((np.arange(h)[:, None]/PM*2*np.pi/24*36)+n0*1.6+X[None]*.7)
if k == 'water':
    # Des vagues allongées en travers de la piste, sans talus : l'eau reste plate au pied du ponton.
    rip = noise(h, w, 7, 1.5, 3.2); Z = prof*(ax < 3.5)+side*rip*.02
gy, gx = np.gradient(Z, 1/PM); nz = 1/np.sqrt(1+gx**2+gy**2); lit = np.clip((-gx*-.55+gy*.25+.8)*nz, 0, 1.4); sh = .62+.46*lit; img = np.broadcast_to(col(t['ground']), (h, w, 3)).copy()
img = mix(img, col(t['edge']), ss(3, 3.4, ax)*ss(5.4, 3.7, ax)*np.ones((h, 1))*.8); tr = ss(3.05, 2.65, ax)*np.ones((h, 1), np.float32); img = mix(img, col(t['track']), tr)
img *= (1+side*.06*n1+side*.05*n2+(1-side)*.018*n2)[..., None]
V = np.arange(h)[:, None]/PM; every = lambda p, a, s: ss(a+s, a, np.abs((V+p/2) % p-p/2))
img = mix(img, col(t['groove']), tr*every(2, .05, .1)*.5*ss(2.6, 2.3, ax)); img = mix(img, col(t['groove']), tr*ss(.09, .05, ax)*(V % 2 < 1.15)*.95)
for e in (2.55,): img = mix(img, col(t['groove']), np.exp(-((ax-e)/.09)**2)*np.ones((h, 1))*.6)
def dots(num, rad, cols, inside=False):
    for _ in range(num):
        cx, cy = rng.uniform(-14, 14), rng.uniform(1, 23)
        if (abs(cx) < 3.1) != inside: continue
        r = rng.uniform(*rad); xs = slice(max(0, int((cx+30-r*2)*PM)), int((cx+30+r*2)*PM)); ys = slice(int((cy-r*2)*PM), int((cy+r*2)*PM)); Y0, X0 = np.mgrid[ys, xs]; d = np.hypot(X0/PM-30-cx, Y0/PM-cy); img[ys, xs] = mix(img[ys, xs], col(rng.choice(cols)), ss(r, r*.75, d))
glow = np.zeros((h, w), np.float32)
if k == 'snow': img += ((n2 > 2.6)*side*.25)[..., None]
if k == 'sprinkles': dots(1100, (.05, .11), ['#FF5C8A', '#4FD1E8', '#FFD23F', '#8BE36B', '#A98BFF']); dots(500, (.03, .06), ['#FF9CC2', '#9FE0F0', '#FFE08A'], True)
if k == 'grass': img *= (1-side*.22*ss(-.5, 1.5, n1))[..., None]; dots(200, (.05, .12), ['#8A5A3A', '#C47A34'])
if k == 'stone':
    j = np.minimum(np.abs((V+1) % 2-1), 9)*np.ones((1, w)); img = mix(img, col(t['groove']), tr*ss(.09, .03, j)); img *= (1-side*.25*ss(-.5, 1.5, n1))[..., None]; dots(170, (.07, .14), ['#FF6A7A', '#FFD23F', '#FFFFFF'])
if k == 'petals': dots(1300, (.05, .1), ['#FFB3CF', '#FF8AB4', '#FFE0EC']); dots(260, (.04, .08), ['#FFB3CF', '#FFD0E2'], True)
if k == 'caustic': c = np.exp(-(noise(h, w, 9, 2.4)/.16)**2)+np.exp(-(noise(h, w, 12, 2.4)/.14)**2); img = np.clip(img*.86+(np.clip(c, 0, 1)*.2)[..., None]*np.array([.8, 1, 1]), 0, 1)
if k == 'water':
    eau = ss(3.45, 3.6, ax); img = mix(img, col('#26327C'), eau*ss(-.4, 1.6, n0)*.6); img = mix(img, col('#8E9CF0'), eau*ss(.7, 1.9, rip)*.5); img = mix(img, col('#FFF3E0'), eau*ss(1.9, 2.7, rip)*.75); img = mix(img, col('#1C2560'), eau*ss(4.4, 3.6, ax)*np.ones((h, 1))*.6); img = mix(img, col('#EFE8FF'), ss(2.95, 3.05, ax)*(1-eau)*np.ones((h, 1))*.8)
if k == 'dust':
    for _ in range(46):
        cx, cy, r = rng.uniform(-22, 22), rng.uniform(3, 21), rng.uniform(.25, 1.3)
        if abs(cx) < 4.2+r: continue
        d = np.hypot(X[None]-cx, V-cy)/r; sh = sh*(1-.42*ss(1, .75, d)*(.6+.4*np.clip((cx-X[None])/r, -1, 1)))+.22*np.exp(-((d-1.06)/.1)**2)
img *= sh[..., None]
if k == 'grid':
    g = np.maximum(np.exp(-(((X[None]+.8) % 1.6-.8)/.035)**2)*np.ones((h, 1)), np.exp(-(((V+.8) % 1.6-.8)/.035)**2))*ss(3.4, 3.8, ax); g2 = np.exp(-((ax-3)/.06)**2)*np.ones((h, 1)); s = lambda a, r: blur(np.dstack([a]*3), r)[..., 0]
    img = np.clip(img+(np.clip(g*.8+s(g, 5)*1.6, 0, 1))[..., None]*col('#C02ED0')+(np.clip(g2+s(g2, 9)*2.2, 0, 1))[..., None]*col('#25E6FF'), 0, 1)
if k == 'lava':
    a = noise(h, w, 5, 2.2); g = np.exp(-(a/.07)**2)*ss(3.3, 4.2, ax)*ss(-.6, .6, n0+.5); hot = blur(np.dstack([g]*3), 9)[..., 0]*1.7; img = mix(img, col('#FF5A14'), np.clip(hot, 0, .8)); img = mix(img, col('#FFC04A'), np.clip(g*1.1, 0, 1))
XN, UN = [-30, -8, -3.6, 0, 3.6, 8, 30], [0, .1, .24, .5, .76, .9, 1]; TW, TH = 1024, 1024; cols = np.interp((np.arange(TW)+.5)/TW, UN, XN); a = np.uint8(np.clip(img, 0, 1)*255)
idx = np.clip(((cols+30)*PM), 0, w-1).astype(int); a = np.asarray(Image.fromarray(a).filter(ImageFilter.GaussianBlur(.6)))[:, idx]
Image.fromarray(a).resize((TW, TH), Image.LANCZOS).save(f'{out}/road.png')
