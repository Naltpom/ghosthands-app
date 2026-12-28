// Guitare classique posée sur le chariot, tête vers la piste ; mêmes repères que les instruments des vidéos parcours.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { PI, V, alea, toile } from "/moteur3d/outils.js";

/** Cordes : rang 0 = mi aigu (à droite). Du sillet (z 2.5) au chevalet (z 8.1). */
export const SILLET = { e: .27, h: 1.06, z: 2.5 }, CHEVALET = { e: .34, h: 1.3, z: 8.1 }, CASES = 19;
const COULEURS = ["#F472B6", "#FBBF24", "#34D399", "#38BDF8", "#A78BFA", "#FB923C"];

export default ({ CH, std, ajoute, OR, env, large }) => {
  const LV = large / 6;
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.set((2.5 - i) * LV, .1, .1); CH.add(g); ajoute(new RoundedBoxGeometry(LV * .95, .16, .95, 4, .08), std({ color: "#d9d0c4" }), null, g); const c = new THREE.Color(COULEURS[i]); ajoute(new RoundedBoxGeometry(LV * .8, .16, .74, 4, .08), std({ color: c.clone().multiplyScalar(.5), emissive: c, emissiveIntensity: .05 }), [0, .05, 0], g); }
  const G = new THREE.Group(); CH.add(G);
  const E = 1.55, ZB = 5.75, contour = [[0, 0], [.9, .02], [1.5, .35], [1.72, 1.0], [1.6, 1.6], [1.36, 2.1], [1.4, 2.6], [1.85, 3.3], [2.1, 4.1], [1.8, 5.0], [1.0, 5.5], [0, 5.6]].map(([a, b]) => [a * E, b * E]);
  const forme = new THREE.Shape(); forme.moveTo(0, 0); forme.splineThru([...contour.slice(1).map(([a, b]) => new THREE.Vector2(a, -b)), ...contour.slice(1, -1).reverse().map(([a, b]) => new THREE.Vector2(-a, -b)), new THREE.Vector2(0, 0)]);
  const W = 1024, H = 1400, L = 6.8, R = 1.6;
  const table = toile(W, H, (g) => { const d = g.createLinearGradient(0, 0, W, 0); d.addColorStop(0, "#c67a2c"); d.addColorStop(.3, "#eab063"); d.addColorStop(.7, "#eab063"); d.addColorStop(1, "#c67a2c"); g.fillStyle = d; g.fillRect(0, 0, W, H); for (let i = 0; i < 220; i++) { const a = alea(i) * W; g.strokeStyle = `rgba(${alea(i + 5) > .5 ? "110,50,10" : "255,225,160"},${.06 + alea(i + 9) * .12})`; g.lineWidth = 1 + alea(i + 2) * 2; g.beginPath(); g.moveTo(a, 0); g.lineTo(a + 4, H); g.stroke(); } });
  const caisse = new THREE.ExtrudeGeometry(forme, { depth: .7, bevelEnabled: true, bevelThickness: .08, bevelSize: .07, bevelSegments: 4, curveSegments: 24 }); { const P = caisse.attributes.position, U = caisse.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / L + .5, 1 + P.getY(i) / (5.6 * E)); }
  const VERNIS = new THREE.MeshPhysicalMaterial({ map: table, roughness: .4, clearcoat: .7, clearcoatRoughness: .2, envMap: env, envMapIntensity: .45 }), COTE = new THREE.MeshPhysicalMaterial({ color: "#5b2411", roughness: .4, clearcoat: .8, envMap: env, envMapIntensity: .5 }), EBENE = std({ color: "#2b1a14", roughness: .45, envMapIntensity: .4 }), OS = std({ color: "#e6dcc4", roughness: .5 });
  const c = ajoute(caisse, [VERNIS, COTE], [0, .2, ZB], G); c.rotation.x = -PI / 2;
  const plat = (r0, r1, m, h) => { const o = ajoute(new THREE.RingGeometry(r0, r1, 64), m, [0, h, ZB + 1.75], G); o.rotation.x = -PI / 2; };
  plat(0, .98, std({ color: "#120a08", roughness: 1, envMapIntensity: 0 }), .992); [["#3a1d10", .98, 1.05], ["#e0b26a", 1.05, 1.1], ["#7a2a18", 1.1, 1.22], ["#e0b26a", 1.22, 1.27], ["#3a1d10", 1.27, 1.32]].forEach(([k, a, b]) => plat(a, b, std({ color: k, side: 2 }), .994));
  // manche : la touche s'élargit vers la caisse
  const larg = (z) => 1.5 + (z - SILLET.z) * .06, haut = (z) => .96 + (z - SILLET.z) * .012, zf = 7.0;
  const touche = (dessus, dessous, m, z0, z1, k = 1) => { const a = larg(z0) / 2 * k, b = larg(z1) / 2 * k, P = [[-a, haut(z0) + dessus, z0], [a, haut(z0) + dessus, z0], [b, haut(z1) + dessus, z1], [-b, haut(z1) + dessus, z1], [-a, haut(z0) + dessous, z0], [a, haut(z0) + dessous, z0], [b, haut(z1) + dessous, z1], [-b, haut(z1) + dessous, z1]], F = [[0, 3, 2, 1], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], T = F.flatMap(([p, q, r, s]) => [p, q, r, p, r, s]).flatMap((i) => P[i]), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(T, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(T.length / 3 * 2), 2)); g.computeVertexNormals(); return ajoute(g, m, null, G); };
  touche(-.1, -.42, COTE, SILLET.z, ZB + .2, .94); touche(.02, -.1, EBENE, SILLET.z, zf);
  const zc = (n) => SILLET.z + (CHEVALET.z - SILLET.z) * (1 - 2 ** (-n / 12)), LAITON = std({ color: "#dcd6c4", metalness: .85, roughness: .3, envMapIntensity: .9 });
  for (let n = 1; n <= CASES; n++) { const z = zc(n); if (z > zf) break; const f = ajoute(new THREE.CylinderGeometry(.022, .022, larg(z), 8), LAITON, [0, haut(z) + .025, z], G); f.rotation.z = PI / 2; }
  for (const n of [3, 5, 7, 9, 12]) { const z = (zc(n) + zc(n - 1)) / 2; for (const x of n === 12 ? [-.42, .42] : [0]) { const p = ajoute(new THREE.CylinderGeometry(.075, .075, .01, 24), std({ color: "#efe8dc", roughness: .25 }), [x, haut(z) + .022, z], G); p.castShadow = false; } }
  ajoute(new RoundedBoxGeometry(1.52, .16, .1, 2, .03), OS, [0, .99, SILLET.z - .03], G);
  // tête, inclinée vers la piste, et mécaniques
  const T = new THREE.Group(); T.position.set(0, .93, SILLET.z - .06); T.rotation.x = -.42; G.add(T);
  ajoute(new RoundedBoxGeometry(1.62, .2, 1.3, 4, .08), COTE, [0, -.1, -.68], T); for (const e of [-1, 1]) ajoute(new RoundedBoxGeometry(.2, .02, .95, 2, .01), std({ color: "#160c08" }), [e * .4, .003, -.66], T);
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -.3 - i * .36, a = ajoute(new THREE.CylinderGeometry(.035, .035, .34, 10), OR, [e * .95, -.1, z], T); a.rotation.z = PI / 2; ajoute(new RoundedBoxGeometry(.14, .2, .24, 3, .05), OS, [e * 1.13, -.1, z], T); const r = ajoute(new THREE.CylinderGeometry(.06, .06, .5, 12), OS, [e * .4, .02, z], T); r.rotation.z = PI / 2; }
  ajoute(new RoundedBoxGeometry(2.7, .14, .42, 3, .05), EBENE, [0, 1.05, CHEVALET.z + .05], G); ajoute(new RoundedBoxGeometry(1.95, .1, .06, 2, .02), OS, [0, 1.17, CHEVALET.z - .05], G);
  for (let i = 0; i < 6; i++) { const a = V((2.5 - i) * SILLET.e, SILLET.h, SILLET.z), b = V((2.5 - i) * CHEVALET.e, CHEVALET.h, CHEVALET.z), d = b.clone().sub(a), o = ajoute(new THREE.CylinderGeometry(.011 + i * .0035, .011 + i * .0035, d.length(), 8), std(i > 2 ? { color: "#d6b98a", metalness: .7, roughness: .35 } : { color: "#efe9dc", roughness: .3 }), null, G); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); }
};
