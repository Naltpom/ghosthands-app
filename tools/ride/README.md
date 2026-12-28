# Instruments de la vue parcours

Les instruments de `src/ride/` viennent des vidéos parcours (dépôt claude-cloud, `src/comptes/ghost-hands/parcours/`), sauf la
guitare, modélisée ici (`guitare.js`). `calques.js` les rend calque par calque avec three.js, sous la caméra de
`src/ride/view.ts`, sans leurs lueurs que l'app dessine ; `pack.py` (Pillow) range les calques en planches et écrit leurs repères.

```
npm i three@0.171.0 --prefix /tmp/three
node tools/ride/calques.mjs <clone de claude-cloud> /tmp/three/node_modules/three /tmp/calques
python3 tools/ride/pack.py /tmp/calques assets/ride src/ride/sheets.ts
```

Compter 20 secondes. Le bois du chariot est rendu en blanc : l'app le teinte aux couleurs du décor (`ROADS` de `src/ride/art.ts`).
Un nouveau décor de la Glissade doit y avoir sa piste.
