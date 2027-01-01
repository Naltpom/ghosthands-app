/** Piste de la glissade : géométrie pure, partagée par le dessin (fil de l'interface) et les tests. Longueurs en mètres,
 * écran en unités de 1/390 de la largeur du parcours. `s` : distance parcourue, `z` : distance devant l'œil. */

/** Vitesse de la luge : un palet parcourt la piste à cette allure, donc arrive sur sa cible à l'heure de la note. */
export const SPEED = 14
export const FOCAL = 400
export const EYE = 4
/** Distance des cibles devant l'œil. */
export const HIT_Z = 7

export type LaneCount = 2 | 3 | 4
/** Couloirs : écart de chacun au milieu de la piste, demi-largeur, teintes (rang dans HUES) et recul de la luge à l'écran. */
export interface Lanes { x: number[]; half: number; hues: number[]; sled: number }
/** À 3 et 4 mains, la luge recule : son nez cacherait les cibles du milieu. */
export const LANES: Record<LaneCount, Lanes> = {
  2: { x: [-1.3, 1.3], half: 0.84, hues: [0, 3], sled: 0 },
  3: { x: [-1.9, 0, 1.9], half: 0.84, hues: [0, 2, 3], sled: 105 },
  4: { x: [-2.4, -0.8, 0.8, 2.4], half: 0.74, hues: [0, 1, 2, 3], sled: 105 },
}
export const FAR = 115
/** Remontée du sol au loin : le relief passe derrière la piste, jamais l'inverse. */
export const VALLEY = 0.00028
/** Virages : somme de deux sinus (amplitude, longueur). */
export const BENDS = [6, 41, 26, 97] as const

/** Écart latéral de la piste à `z` mètres, vu depuis la luge qui suit sa tangente. */
export function bendAt(s: number, z: number): number {
  'worklet'
  const [a1, l1, a2, l2] = BENDS
  const p1 = s / l1
  const p2 = s / l2
  return a1 * (Math.sin(p1 + z / l1) - Math.sin(p1) - (Math.cos(p1) * z) / l1)
    + a2 * (Math.sin(p2 + z / l2) - Math.sin(p2) - (Math.cos(p2) * z) / l2)
}

/** Cap de la luge (pente de la piste) : fait glisser le fond à l'opposé du virage. */
export function heading(s: number): number {
  'worklet'
  const [a1, l1, a2, l2] = BENDS
  return (a1 / l1) * Math.cos(s / l1) + (a2 / l2) * Math.cos(s / l2)
}

/** Unités sous l'horizon d'un point à `z` mètres et `h` mètres au-dessus du sol. */
export function dropAt(z: number, h: number, eye: number): number {
  'worklet'
  return FOCAL * ((eye - h) / z - VALLEY * z)
}

/** Distance d'un palet : pile sur la cible à l'heure de sa note. */
export function noteZ(t: number, now: number): number {
  'worklet'
  return HIT_Z + (t - now) * SPEED
}

/** Tirage stable entre 0 et 1 : le même parcours à chaque partie. */
export function pick(n: number, salt: number): number {
  'worklet'
  const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** Hauteur de l'œil et horizon (unités), puis échelle et taille de la vue. */
export interface SlideFrame { unit: number; w: number; h: number; horizon: number; eye: number }

/**
 * Mise en page : l'échelle suit la largeur, bornée par la hauteur sur une tablette ; la luge touche toujours le bas.
 * En paysage, les couloirs gardent toute la largeur, chacun au-dessus de sa bande de toucher : c'est l'œil qui descend.
 */
export function frameOf(width: number, height: number): SlideFrame {
  'worklet'
  if (width > height) {
    const unit = width / 390
    const h = height / unit
    return { unit, w: 390, h, horizon: h * 0.3, eye: Math.min(EYE, (h * 0.48 * HIT_Z) / FOCAL) }
  }
  const unit = Math.min(width / 390, height / 680)
  const h = height / unit
  return { unit, w: width / unit, h, horizon: Math.max(h * 0.42, h - 490), eye: EYE }
}
