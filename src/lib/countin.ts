export interface CountIn { clicks: number; gap: number }

const DEFAULT_GAP = 0.5

/** Une mesure de clics avant la reprise : autant de clics que de temps dans la mesure (4 par défaut), espacés comme
 * les temps du morceau autour de `from`. */
export function countInFor(beats: number[], from: number, signature?: string): CountIn {
  const top = Number(/^(\d+)\//.exec(signature ?? '')?.[1])
  const clicks = top >= 2 && top <= 7 ? top : 4
  let i = beats.findIndex(b => b >= from)
  if (i < 0) i = beats.length - 1
  i = Math.max(0, Math.min(i, beats.length - 2))
  const gap = beats.length >= 2 ? beats[i + 1] - beats[i] : DEFAULT_GAP
  return { clicks, gap: gap > 0.15 && gap < 2 ? gap : DEFAULT_GAP }
}

/** Durée du décompte sur l'horloge audio, et l'heure de chaque clic, la reprise tombant au clic suivant le dernier. */
export function countInTimes(c: CountIn | undefined, start: number, rate: number): { lead: number; clicks: number[] } {
  if (!c) return { lead: 0, clicks: [] }
  const step = c.gap / rate
  return { lead: c.clicks * step, clicks: Array.from({ length: c.clicks }, (_, k) => start + k * step) }
}
