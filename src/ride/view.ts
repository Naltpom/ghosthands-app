/** Vue parcours : géométrie pure, partagée par le dessin (fil de l'interface) et les tests. Deux repères : la piste, en
 * mètres devant l'œil comme la glissade, et l'instrument, dans les unités de son modèle (`x` à droite, `h` en hauteur,
 * `z` vers l'élève, 0 sur la ligne de jeu). Écran en unités autour de l'axe et sous l'horizon. */
import { FOCAL } from '../game/slide/track.ts'

/** Œil de l'élève dans le repère de l'instrument : le même que tools/ride/calques.js, sinon les images se décalent. */
const EYE_H = 4.75
const EYE_Z = 9.5
/** Ligne de jeu devant l'œil (m), puis mètres par unité d'instrument et hauteur de l'œil sur la piste. */
export const HIT_Z = 7
export const SCALE = HIT_Z / EYE_Z
export const RIDE_EYE = EYE_H * SCALE
/** Demi-largeur de la piste et du clavier (m). */
export const HALF = 3.45 * SCALE
export const HALF_KEYS = 3.35 * SCALE
/** Vitesse des notes en mètres par seconde réelle : au ralenti elles s'espacent au lieu de ramper. */
const SPEED = 12

export interface Spot { x: number; y: number; /** Unités d'écran par unité d'instrument à cette distance. */ k: number }

/** Point de l'instrument à l'écran, compté depuis l'axe et l'horizon. */
export function spot(x: number, h: number, z: number): Spot {
  'worklet'
  const k = FOCAL / (EYE_Z - z)
  return { x: x * k, y: (EYE_H - h) * k, k }
}

/** Mètres parcourus par seconde de morceau, au tempo `rate`. */
export function pace(rate: number): number {
  'worklet'
  return SPEED / Math.max(rate, 0.3)
}

/** Mise en page : la piste tient la largeur d'un téléphone, l'instrument le bas de l'écran. */
export function rideFrame(width: number, height: number): { unit: number; w: number; h: number; horizon: number } {
  'worklet'
  const unit = Math.min(width / 320, height / 470)
  const h = height / unit
  return { unit, w: width / unit, h, horizon: Math.max(h * 0.27, h - 470) }
}

/** Milieu du couloir `lane` sur `count` (m). */
export function laneX(lane: number, count: number): number {
  'worklet'
  return ((lane + 0.5) / count * 2 - 1) * HALF
}

/** Milieu d'une touche sur la piste (m) : `pos` en largeurs de blanche, clavier cadré de `lo` à `hi`. */
export function keyX(pos: number, lo: number, hi: number): number {
  'worklet'
  return ((pos + 0.5 - lo) / (hi - lo) * 2 - 1) * HALF_KEYS
}

/** Cordes d'un instrument, du sillet au chevalet : écart à l'axe de deux cordes voisines, hauteur, distance. */
export interface Strings { nut: readonly [number, number, number]; bridge: readonly [number, number, number] }
export const VIOLIN_STRINGS: Strings = { nut: [0.155, 1.27, 2.06], bridge: [0.227, 1.4, 5.45] }
export const GUITAR_STRINGS: Strings = { nut: [0.27, 1.06, 2.5], bridge: [0.34, 1.3, 8.1] }

/** Point d'une corde (`row` 0 : la plus aiguë, à droite) à la part `f` de sa longueur, 0 au sillet. */
export function stringSpot(g: Strings, row: number, count: number, f: number): Spot {
  'worklet'
  const side = (count - 1) / 2 - row
  const at = (i: 0 | 1 | 2) => g.nut[i] + (g.bridge[i] - g.nut[i]) * f
  return spot(side * at(0), at(1), at(2))
}
