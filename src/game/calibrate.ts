export const CLICKS = 12
export const INTERVAL = 0.6
/** Les premiers touchers servent à prendre le rythme : ils ne comptent pas. */
const WARMUP = 2
const MIN_PAIRS = 5
const SPREAD_MAX = 0.08

/** Décalage moyen (en ms) entre chaque clic et le toucher le plus proche, médiane des touchers après l'échauffement.
 * null si trop peu de touchers ou s'ils sont trop irréguliers pour en tirer un réglage fiable. */
export function offsetFrom(clicks: number[], taps: number[]): number | null {
  const deltas: number[] = []
  for (const tap of taps) {
    let best = Infinity
    for (const c of clicks) if (Math.abs(tap - c) < Math.abs(best)) best = tap - c
    if (Math.abs(best) <= INTERVAL / 2) deltas.push(best)
  }
  const kept = deltas.slice(WARMUP).sort((a, b) => a - b)
  if (kept.length < MIN_PAIRS) return null
  const mid = kept[Math.floor(kept.length / 2)]
  const spread = kept[Math.floor(kept.length * 0.75)] - kept[Math.floor(kept.length * 0.25)]
  return spread > SPREAD_MAX ? null : Math.round(mid * 1000)
}

/**
 * Avance (s) des tuiles sur l'horloge audio : l'image met deux à trois trames à s'afficher et le doigt autant à être lu.
 * Sans elle, un toucher pile sur la ligne sonnerait toujours après la musique.
 */
export const TILE_LEAD = 0.04

/** Temps de jeu vu par l'élève : la position de la musique, moins le retard qu'il a réglé, plus l'avance des tuiles. */
export const tileTime = (song: number, latencyMs: number | null) => song - (latencyMs ?? 0) / 1000 + TILE_LEAD

const MAX_LAG_MS = 250

/**
 * Retard (s) entre le toucher et son traitement par le fil JS, d'après l'horodatage de l'événement : le jugement se fait
 * à l'heure du doigt, pas à celle où le fil se libère. 0 si les deux horloges ne concordent pas.
 */
export function touchLag(eventMs: number | undefined, nowMs: number): number {
  if (!eventMs) return 0
  const lag = nowMs - eventMs
  return lag > 0 && lag < MAX_LAG_MS ? lag / 1000 : 0
}
