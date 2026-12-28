/** Piste de la glissade : géométrie pure, partagée par le dessin (fil de l'interface) et les tests. Longueurs en mètres,
 * écran en unités de 1/390 de la largeur du parcours. `s` : distance parcourue, `z` : distance devant l'œil. */

/** Vitesse de la luge : un palet parcourt la piste à cette allure, donc arrive sur sa cible à l'heure de la note. */
export const SPEED = 14
export const FOCAL = 400
export const EYE = 2.27
/** Cibles : distance devant l'œil et écart au milieu de la piste. */
export const HIT_Z = 4.77
export const LANE_X = 1.3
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
export function dropAt(z: number, h: number): number {
  'worklet'
  return FOCAL * ((EYE - h) / z - VALLEY * z)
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

/** Mise en page : l'échelle suit la largeur, bornée par la hauteur sur une tablette ; la luge touche toujours le bas. */
export function frameOf(width: number, height: number): { unit: number; w: number; h: number; horizon: number } {
  'worklet'
  const unit = Math.min(width / 390, height / 680)
  const h = height / unit
  return { unit, w: width / unit, h, horizon: Math.max(h * 0.37, h - 555) }
}
