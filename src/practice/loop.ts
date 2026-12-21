/** Boucle A-B choisie par l'élève : un appui pose A, le suivant pose B (au moins `MIN_LOOP` plus loin), le troisième
 * l'efface. */
export interface AB { a: number; b: number | null }
export interface Span { start: number; end: number; loop: boolean }

export const MIN_LOOP = 0.5
export const AUTO_STEP = 5
export const AUTO_MAX = 100

export function abStep(ab: AB | null, t: number): AB | null {
  if (!ab) return { a: t, b: null }
  if (ab.b === null) return t >= ab.a + MIN_LOOP ? { a: ab.a, b: t } : { a: t, b: null }
  return null
}

/** Le lecteur est revenu au début de la boucle entre deux relevés de son temps. */
export const wrapped = (before: number, now: number, start: number): boolean => now < before - MIN_LOOP && now < start + 1

/** Tempo auto : chaque tour de boucle joué sans arrêt du mode attente monte le tempo, un tour avec arrêts le baisse. */
export function nextTempo(pct: number, stops: number): number {
  if (stops === 0) return pct >= AUTO_MAX ? pct : Math.min(AUTO_MAX, pct + AUTO_STEP)
  return stops > 2 ? Math.max(10, pct - AUTO_STEP) : pct
}
