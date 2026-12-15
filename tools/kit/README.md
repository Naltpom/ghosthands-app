# Batterie 3D

Scène three.js (`kit.html`) rendue en calques transparents, un par élément frappé, plus le sol (ombres) et les pieds.
Chaque calque ne garde que ce que la caméra voit de l'élément : les calques se superposent sans retouche.

1. Dans un dossier à part : `npm i three playwright`, puis servir `kit.html` à côté de `node_modules`
   (`python3 -m http.server 8765`).
2. `node layers.cjs "w=2160&h=1350&fov=36&ly=0.62"` écrit `/tmp/kit/layers/*.png` et `proj.json`.
3. Depuis la racine du dépôt : `python3 tools/kit/crop.py`, puis reporter les positions dans `src/ui/kit.ts`.
