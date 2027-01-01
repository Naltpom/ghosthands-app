"""Tout le film sur un PC avec une carte graphique : salle floue, puis images nettes, puis film.bin et poster.webp.
Variables : SORTIE (dossier de travail, avec hdr/theater_01.hdr), MAINS (left.glb et right.glb), GPU=1. Reprend où il s'est arrêté."""
import io, os, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); B = os.environ['SORTIE']; W, H = 720, 1558
LU = 640  # largeur des images de l'app : plus larges, un téléphone moyen ne les décode pas à 60 par seconde
FIXE, FIN = 393, 513  # la caméra ne bouge plus à partir de 393 ; l'app répète le rythme 393-512 (`LOOP`, src/members/show.ts)

def couche(nom, largeur, ech, pas, n):
    def un(a):
        with open(f'{B}/{nom}{a}.log', 'w') as log:
            subprocess.run([sys.executable, f'{ICI}/film.py', 'seq', nom, str(largeur), str(ech), '0', str(FIN), str(pas), f'{a}/{n}'], check=True, stdout=log, stderr=subprocess.STDOUT)
    with ThreadPoolExecutor(n) as ex: list(ex.map(un, range(n)))

def paquet(images, sortie):
    """Nombre d'images, taille de chacune (entiers de 32 bits, petit-boutistes), puis les images WebP bout à bout."""
    def un(image):
        o = io.BytesIO(); image.resize((LU, round(LU * H / W)), Image.LANCZOS).save(o, 'WEBP', quality=60, method=6); return o.getvalue()
    with ThreadPoolExecutor() as ex: lots = list(ex.map(un, images))
    with open(sortie, 'wb') as f: f.write(struct.pack(f'<{len(lots) + 1}I', len(lots), *map(len, lots))); f.write(b''.join(lots))

def monte(sortie):
    bas = (1 - .72 * np.clip((np.linspace(0, 1, H)[:, None, None] - .8) / .2, 0, 1) ** 1.3)
    image = lambda f: Image.fromarray((np.array(Image.open(f'{B}/net/{f:04d}.png').convert('RGB')) * bas).astype(np.uint8))
    image(FIXE).save(f'{sortie}/poster.webp', quality=86, method=6)
    paquet((image(n) for n in range(FIN)), f'{sortie}/film.bin')

if __name__ == '__main__':
    couche('flou', 180, 48, 2, 2)
    couche('net', W, 24, 1, 2)
    monte(sys.argv[1])
