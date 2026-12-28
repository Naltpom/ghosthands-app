# Images de la glissade

Les décors du mode Slide (`src/game/slide/`) sont modélisés et rendus par script avec Blender (`pip install bpy pillow numpy`,
Python de la version demandée par `bpy`). Un fichier par décor (`winter.py`, `haunted.py`…) décrit six objets de bord de
piste, une arche et la lumière ; `themes.py` donne ses couleurs, son relief et sa luge.

Pour un décor (`OUT` : dossier des rendus, `/tmp/slide` par défaut ; `SPP` : échantillons par pixel, 18 pour le rendu final) :

```
for f in relief rig sprites fonds; do SPP=18 python tools/slide/$f.py winter; done
```

`puck.py` rend les palets et les cibles communs. Puis, avec tous les décors rendus, `pack.py` ajoute les halos, tire les mains jaune et violette des deux autres, range les planches et
écrit leurs repères :

```
python tools/slide/pack.py assets/slide "" src/game/slide/sheets.ts
```

`<décor>-thumb.webp` (208 × 256) est une image du jeu dans ce décor. Un nouveau décor s'ajoute aussi à `themes.py` et à
`src/game/slide/decors.ts`.
