"""Range les calques de calques.mjs en planches webp et écrit leurs repères : python tools/ride/pack.py <calques> assets/ride src/ride/sheets.ts"""
import sys
from pathlib import Path
from PIL import Image

SRC, OUT, TS = map(Path, sys.argv[1:4])
PPU, X, TOP, LARGE = 3.2, 430, 130, 2048
# Bois et cadre sans détail : moitié moins de pixels ; la guitare, coupée par le bord d'un écran couché, tient dans la planche.
FIN = {'pont': .5, 'cadre': .5, 'guitare-body': .7}
TOPS = lambda n: ''.join(f' top{i}' for i in range(n))
LAYERS = {
    'batterie': 'pont cadre pads hihat crash ride snare floor tom1 tom2 kick snareShell floorShell tom1Shell tom2Shell kickShell' + TOPS(7),
    'piano': 'pont cadre body', 'guitare': 'pont cadre pads body' + TOPS(6), 'violon': 'pont cadre pads body bow' + TOPS(4),
}
OUT.mkdir(parents=True, exist_ok=True)
lines = []
for name, layers in LAYERS.items():
    crops = []
    for key in layers.split():
        k = FIN.get(f'{name}-{key}', FIN.get(key, 1))
        img = Image.open(SRC / f'{name}-{key}.png').convert('RGBA')
        img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
        box = img.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox()
        crops.append((key, img.crop(box), X * PPU * k - box[0], -TOP * PPU * k - box[1], PPU * k))
    sheet, x, y, row, spots = Image.new('RGBA', (LARGE, 4096)), 0, 0, 0, {}
    for key, img, ax, ay, ppu in sorted(crops, key=lambda c: -c[1].height):
        if x + img.width > LARGE:
            x, y, row = 0, y + row + 4, 0
        sheet.paste(img, (x, y))
        spots[key] = [x, y, img.width, img.height, round(ax, 1), round(ay, 1), ppu]
        x, row = x + img.width + 4, max(row, img.height)
    sheet.crop(sheet.getbbox()).save(OUT / f'{name}.webp', quality=88, method=6)
    lines.append(f"  {name}: {{ " + ', '.join(f'{k}: {spots[k]}' for k in layers.split()) + ' },')
TS.write_text("""/** Calque d'un instrument : x, y, largeur, hauteur dans la planche, point de l'horizon sur l'axe, puis pixels par unité. */
export type Layer = readonly [number, number, number, number, number, number, number]

/** Repères des planches, écrits par tools/ride/pack.py : ne pas les modifier à la main. */
export const SHEETS = {
""" + '\n'.join(lines) + "\n} satisfies Record<string, Record<string, Layer>>\n")
