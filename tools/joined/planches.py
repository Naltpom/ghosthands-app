# $SORTIE/spr/{chiffre}_{00..13}.png (digits.py) -> assets/joined/digits/{chiffre}.webp, quatre par rangée
import os
from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__));B=os.environ['SORTIE']
for d in range(10):
    s=Image.new('RGBA',(1680,2080))
    for c in range(14):s.paste(Image.open(f'{B}/spr/{d}_{c:02d}.png').convert('RGBA'),(c%4*420,c//4*520))
    s.save(f'{ICI}/../../assets/joined/digits/{d}.webp',quality=78,method=6,alpha_quality=90)
