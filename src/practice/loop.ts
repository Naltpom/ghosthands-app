/** Boucle A-B choisie par l'élève ; elle joue dès que B est posé. */
export interface AB { a: number; b: number | null }
export interface Span { start: number; end: number; loop: boolean }

export const MIN_LOOP = 0.5
export const AUTO_STEP = 5
export const AUTO_MAX = 100

/** Pose A ou B à `t`. Un B posé avant A échange les deux ; un point à moins de `MIN_LOOP` de l'autre ne change rien. */
export function setPoint(ab: AB | null, point: 'a' | 'b', t: number): AB | null {
  const other = point === 'a' ? ab?.b : ab?.a
  if (other == null) return point === 'a' ? { a: t, b: null } : ab
  if (Math.abs(t - other) < MIN_LOOP) return ab
  return { a: Math.min(t, other), b: Math.max(t, other) }
}

/** Tempo auto : chaque tour de boucle joué sans arrêt du mode attente monte le tempo, un tour avec arrêts le baisse. */
export function nextTempo(pct: number, stops: number): number {
  if (stops === 0) return pct >= AUTO_MAX ? pct : Math.min(AUTO_MAX, pct + AUTO_STEP)
  return stops > 2 ? Math.max(10, pct - AUTO_STEP) : pct
}
