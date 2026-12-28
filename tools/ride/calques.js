// Chaque instrument des vidéos parcours, rendu calque par calque, vu par la caméra de la vue parcours (src/ride/view.ts).
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { PI, mesh } from "/moteur3d/outils.js";

const nom = new URLSearchParams(location.search).get("instrument");
/** Vue : œil à 4,75 au-dessus et 9,5 derrière la ligne de jeu, focale 400 ; image en unités d'écran autour de l'axe, sous l'horizon. */
const OEIL = [4.75, 9.5], F = 400, VUE = { x: 430, haut: 130, bas: 480 }, PPU = 3.2;
const w = VUE.x * 2 * PPU, h = (VUE.bas - VUE.haut) * PPU;
const rd = new THREE.WebGLRenderer({ canvas: document.getElementById("c"), alpha: true, antialias: true, preserveDrawingBuffer: true });
rd.setSize(w, h, false); rd.setClearColor(0, 0); rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = .82; rd.localClippingEnabled = true;
const sc = new THREE.Scene(), env = new THREE.PMREMGenerator(rd).fromScene(new RoomEnvironment(), .04).texture, cam = new THREE.PerspectiveCamera(), n = .3, k = n / F;
cam.position.set(0, ...OEIL); cam.updateMatrixWorld(); cam.updateProjectionMatrix = () => {};
cam.projectionMatrix.makePerspective(-VUE.x * k, VUE.x * k, -VUE.haut * k, -VUE.bas * k, n, 60); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
sc.add(new THREE.HemisphereLight("#fff1e6", "#6a5a88", 1.5)); { const s = new THREE.DirectionalLight("#fff0dc", 2.9); s.position.set(-6, 13, 9); s.target.position.set(0, 0, 4); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.radius = 5; s.shadow.bias = -.0006; Object.assign(s.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); sc.add(s, s.target); }

const std = (o) => new THREE.MeshStandardMaterial({ roughness: .42, envMap: env, envMapIntensity: .35, ...o }), CH = new THREE.Group(); sc.add(CH);
const OR = std({ color: "#c98a2a", metalness: .75, roughness: .32, envMapIntensity: 1 }), CHR = std({ color: "#cfd4e6", metalness: .9, roughness: .3, envMapIntensity: .7 });
const ajoute = (g, m, p, par = CH) => { const o = mesh(g, m, p, par); o.castShadow = o.receiveShadow = true; return o; };
// Planches claires : l'app les teinte de la couleur du chariot du décor.
const PONT = new THREE.Group(); CH.add(PONT); for (let i = 0; i < 9; i++) ajoute(new RoundedBoxGeometry(.62, .16, 6.2, 2, .04), std({ color: i % 2 ? "#ffffff" : "#c9c9c9", roughness: .85 }), [(i - 4) * .65, .32, 4.35], PONT);
for (const e of [-1, 1]) { const r = ajoute(new THREE.TorusGeometry(.62, .15, 10, 28), std({ color: "#c9c9c9", roughness: .85 }), [e * 3.4, .55, 2.3], PONT); r.rotation.y = PI / 2; }
const CADRE = new THREE.Group(); CH.add(CADRE); ajoute(new RoundedBoxGeometry(6.2, .3, .3, 3, .1), OR, [0, .42, 1.22], CADRE); for (const e of [-1, 1]) { ajoute(new RoundedBoxGeometry(.26, .42, 6.2, 3, .1), OR, [e * 3.02, .46, 4.35], CADRE); ajoute(new THREE.SphereGeometry(.2, 12, 10), OR, [e * 3.45, .55, 2.3], CADRE); }

const base = CH.children.length, loin = { t: 1e3, d: 1, v: 90 };
const ligne = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), monde = { sc: new THREE.Scene(), CH, std, ajoute, env, OR, CHR, ligne, FIN: 1010, mesureS: 1005 };
const CALQUES = { pont: [PONT], cadre: [CADRE] };
/** Éléments que l'app teinte à la couleur de leur note : rendus en gris, à part, avec les caches de leur calque. */
const TEINTES = {}, teinte = (c, o) => o.traverse((m) => { if (!m.isMesh || !((m.material.emissive?.getHex() && m.material.emissiveIntensity) || m.geometry.parameters?.openEnded)) return; const v = Math.max(...m.material.color.toArray()); m.material = m.material.clone(); m.material.color.setScalar(v); m.material.emissive.set("#ffffff"); TEINTES[c] = m; });
if (nom === "batterie") {
  const E = ["charleston", "crash", "ride", "caisse_claire", "tom_basse", "tom_aigu", "tom_medium", "grosse_caisse"], TOUT = E.map((element) => ({ ...loin, element, membre: "D" }));
  const I = (await import("/parcours/instruments/batterie.js")).default({ ...monde, TOUT }); I.dessine(0);
  const L = CH.children.slice(base), p = [...L.slice(0, 7)], r = L.slice(8);
  CALQUES.pads = p; CALQUES.hihat = [r[0], r[1]]; CALQUES.crash = [r[2], r[3]]; CALQUES.ride = [r[4], r[5]]; CALQUES.snare = [r[6]]; CALQUES.floor = [r[7]]; CALQUES.tom1 = [r[8]]; CALQUES.tom2 = [r[9]]; CALQUES.kick = [r[10]];
  p.forEach((o, i) => teinte("top" + i, o)); ["snare", "floor", "tom1", "tom2", "kick"].forEach((c) => teinte(c + "Shell", CALQUES[c][0]));
  r.slice(11).forEach((o) => (o.visible = false));
} else if (nom === "violon") {
  const I = (await import("/parcours/instruments/violon.js")).default({ ...monde, TOUT: [{ ...loin, corde: 1, demi: 0, p: 62, archet: 1 }] }); I.dessine(0);
  const L = CH.children.slice(base), VI = L[4], AR = VI.children.find((o) => o.type === "Group"); AR.position.x = .3; AR.rotation.set(0, .06, 0);
  CALQUES.pads = L.slice(0, 4); CALQUES.pads.forEach((o, i) => teinte("top" + i, o)); CALQUES.body = VI.children.filter((o) => o !== AR); CALQUES.bow = [AR];
  // cordes du violon dans le repère du chariot, pour src/ride/view.ts
  CH.updateMatrixWorld(true); const f = VI.children.filter((o) => o.geometry?.type === "CylinderGeometry" && Math.abs(o.geometry.parameters.radiusTop - .02) < .006); window.cordes = f.map((o) => [-.5, .5].map((y) => o.localToWorld(new THREE.Vector3(0, y, 0)).toArray().map((v) => +v.toFixed(3))));
} else if (nom === "piano") {
  const n = CH.children.length; (await import("/parcours/instruments/piano.js")).default({ ...monde, TOUT: [{ ...loin, p: 60, main: "D" }] });
  // Meuble descendu au ras de la piste : son clavier, dessiné par l'app, ne cache pas l'arrivée des notes.
  CALQUES.body = CH.children.slice(n).filter((o) => o.isMesh); for (const o of CALQUES.body) { o.position.y -= .62; o.position.z -= .6; }
} else {
  (await import("/ride/guitare.js")).default({ ...monde, large: 6.9 }); const L = CH.children.slice(base);
  CALQUES.pads = L.slice(0, 6); CALQUES.pads.forEach((o, i) => teinte("top" + (5 - i), o)); CALQUES.body = [L[6]];
}

// Les autres calques ne s'écrivent pas mais gardent leur ombre ; reflets additifs et traits lumineux sont dessinés par l'app.
const MAILLES = new Map();
for (const [c, L] of Object.entries(CALQUES)) for (const o of L) o.traverse((m) => { if (!m.isMesh && !m.isSprite) return; const mat = [m.material].flat()[0]; if (m.isSprite || (mat.transparent)) { m.visible = false; return; } if (c === "bow") m.castShadow = false; m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone(); MAILLES.set(m, c); });
CH.traverse((m) => { if (m.isMesh && !MAILLES.has(m)) m.visible = false; });
window.calques = [...Object.keys(CALQUES), ...Object.keys(TEINTES)]; window.vue = { ...VUE, ppu: PPU };
window.rend = (c) => { const seule = TEINTES[c], calque = seule ? MAILLES.get(seule) : c; for (const [m, k] of MAILLES) for (const x of [m.material].flat()) { x.depthWrite = !c || k === calque; x.colorWrite = seule ? m === seule : x.depthWrite; } rd.render(sc, cam); return rd.domElement.toDataURL("image/png"); };
window.pret = true;
