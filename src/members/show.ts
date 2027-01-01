/** Mise en scène de l'annonce : quatre temps de décompte, le numéro tombe sur le cinquième, puis la salle continue de
 * vivre en rythme. Chaque valeur ne dépend que de l'heure `t`, en secondes. */
export const BEAT = 0.5
export const FIRST_BEAT = 0.5
export const DROP = FIRST_BEAT + 4 * BEAT
/** Heure où tout est posé, pour un téléphone qui demande moins d'animations. */
export const STILL = DROP + 15.5 * BEAT
const ENCORE = 8 * BEAT

export const clamp = (v: number) => {
  'worklet'
  return Math.min(1, Math.max(0, v))
}

/** De 0 à 1 entre `from` et `from + length`, en ralentissant. */
export const ease = (t: number, from: number, length: number) => {
  'worklet'
  return 1 - Math.pow(1 - clamp((t - from) / length), 3)
}

/** Secousse de 1 à 0 après `at`. */
export const hit = (t: number, at: number, fall: number) => {
  'worklet'
  return t < at ? 0 : Math.exp(-(t - at) * fall)
}

/** Coup de grosse caisse : 1 sur chaque temps, retombe avant le suivant. */
export const kick = (t: number) => {
  'worklet'
  return t < FIRST_BEAT ? 0 : Math.exp(-((t - FIRST_BEAT) % BEAT) * 9)
}

/** Part du numéro déjà comptée : un palier par temps, l'arrivée juste avant la chute. */
export const counted = (t: number) => {
  'worklet'
  return clamp((t - FIRST_BEAT) / (DROP - FIRST_BEAT))
}

/** Taille du numéro : petit et vif pendant le décompte, il tombe de haut puis rebondit sur `DROP`. */
export const numberScale = (t: number) => {
  'worklet'
  if (t < DROP) return 0.55 + 0.1 * kick(t)
  const s = t - DROP
  return 1 + 1.5 * Math.exp(-s * 13) - 0.16 * Math.exp(-s * 5) * Math.sin(s * 17) + 0.018 * kick(t)
}

/** Caméra : avance pendant le décompte, recule d'un coup sur la chute. */
export const zoom = (t: number) => {
  'worklet'
  return t < DROP ? 1.02 + 0.1 * Math.pow(counted(t), 2) + 0.012 * kick(t) : 1.02 + 0.16 * hit(t, DROP, 3.5) + 0.004 * kick(t)
}

/** Point visé par un faisceau sur l'horizon : il fouille la salle, se cale sur le compte à la chute, puis balance. */
export const beamAim = (t: number, i: number, center: number) => {
  'worklet'
  const search = center + 210 * Math.sin(t * 2.6 + i * 1.9)
  const swing = center + 75 * Math.sin((t - DROP) * 1.1 + i * 1.57) * ease(t, DROP + 0.8, 2.5)
  const locked = Math.pow(clamp((t - DROP + 0.5) / 0.5), 3)
  return search + (swing - search) * locked
}

export const beamGlow = (t: number, i: number) => {
  'worklet'
  const on = FIRST_BEAT + i * BEAT
  if (t < on) return 0
  return Math.min(1, 0.5 + 0.5 * hit(t, on, 5) + 0.5 * hit(t, DROP, 1.5) + 0.14 * kick(t))
}

/** Rayon de l'onde qui part du compte à la chute et revient toutes les huit mesures de temps. */
export const waveRadius = (t: number) => {
  'worklet'
  return t < DROP ? -1 : ((t - DROP) % ENCORE) * 420
}

/** Éclat d'une lumière : s'allume d'un coup sur son temps, scintille, et flambe quand l'onde passe à `distance`. */
export const lightGlow = (t: number, i: number, distance: number) => {
  'worklet'
  const on = FIRST_BEAT + (i % 4) * BEAT + ((i * 37) % 50) / 250
  if (t < on) return 0
  const r = waveRadius(t)
  const pass = r < 0 ? 0 : Math.exp(-Math.pow((r - distance) / 34, 2))
  return ease(t, on, 0.15) * (1 + 1.3 * hit(t, on, 8) + 1.7 * pass + 0.16 * Math.sin(t * 3 + i * 2.4))
}

/** Saut du public, en unités de dessin ; les deux rangs sautent à contretemps. */
export const jump = (t: number, rank: number) => {
  'worklet'
  const power = 3 * ease(t, FIRST_BEAT, 2) + 8 * ease(t, DROP, 0.2)
  return -power * Math.abs(Math.sin(((t - FIRST_BEAT) / BEAT + rank * 0.5) * Math.PI))
}

export const CONFETTI = 130
/** Un confetti tiré des deux côtés de la scène à la chute, freiné par l'air, qui retombe en voletant. */
export const confetti = (t: number, i: number) => {
  'worklet'
  const s = t - DROP - (i % 5) * 0.03
  const a = (i * 0.618) % 1
  const b = (i * 0.377) % 1
  const side = i % 2 ? 1 : -1
  const reach = 1 - Math.exp(-Math.max(0, s) * 2.6)
  return {
    x: 195 + side * (215 - reach * (60 + 330 * a)) + 9 * Math.sin(s * (2 + 3 * b) + i),
    y: 640 - reach * (330 + 430 * b) + Math.max(0, s) * Math.max(0, s) * (22 + 26 * a) + Math.max(0, s) * 50,
    angle: s * (3 + 7 * a) * side + i,
    size: s < 0 ? 0 : (0.55 + 0.45 * b) * (0.45 + 0.55 * Math.abs(Math.sin(s * (4 + 4 * a) + i))),
  }
}
