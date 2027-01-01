"""Tout le film sur un PC avec une carte graphique : salle floue, puis images nettes, puis film.mp4 et poster.webp.
Variables : SORTIE (dossier de travail, avec hdr/theater_01.hdr), MAINS (left.glb et right.glb), GPU=1. Reprend où il s'est arrêté."""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import imageio_ffmpeg, numpy as np
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); B = os.environ['SORTIE']; W, H, T = 720, 1558, 1584
FIXE, FIN, FICHIER = 393, 513, 873  # la caméra ne bouge plus à partir de 393 ; le rythme 393-512 est répété quatre fois

def couche(nom, largeur, ech, pas, n):
    def un(a):
        with open(f'{B}/{nom}{a}.log', 'w') as log:
            subprocess.run([sys.executable, f'{ICI}/film.py', 'seq', nom, str(largeur), str(ech), '0', str(FIN), str(pas), f'{a}/{n}'], check=True, stdout=log, stderr=subprocess.STDOUT)
    with ThreadPoolExecutor(n) as ex: list(ex.map(un, range(n)))

def monte(sortie):
    bas = (1 - .72 * np.clip((np.linspace(0, 1, H)[:, None, None] - .8) / .2, 0, 1) ** 1.3)
    image = lambda f: (np.array(Image.open(f'{B}/net/{f:04d}.png').convert('RGB')) * bas).astype(np.uint8)
    Image.fromarray(image(FIXE)).save(f'{sortie}/poster.webp', quality=86, method=6)
    vf = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{T}', '-r', '60', '-i', '-', '-vf', vf, '-c:v', 'libx264',
           '-preset', 'veryslow', '-crf', '22', '-bf', '0', '-refs', '2', '-g', '60', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', f'{sortie}/film.mp4']
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for n in range(FICHIER):
        a = np.zeros((T, W, 3), np.uint8); a[:H] = image(n if n < FIXE else FIXE + (n - FIXE) % (FIN - FIXE))
        for b in range(10):  # numéro de l'image, relu par `frameOf` (src/members/show.ts)
            if n >> b & 1: a[H + 2:, b * 16:b * 16 + 16] = 255
        ff.stdin.write(a.tobytes())
    ff.stdin.close(); assert ff.wait() == 0

if __name__ == '__main__':
    couche('flou', 180, 48, 2, 2)
    couche('net', W, 24, 1, 2)
    monte(sys.argv[1])
