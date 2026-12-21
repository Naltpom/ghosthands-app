export interface Day { day: string; seconds: number }

/** Regroupe l'historique en semaines au-delà de 4 semaines, pour garder des barres lisibles. */
export function buckets(history: Day[]): Day[] {
  if (history.length <= 28) return history
  const out: Day[] = []
  for (let end = history.length; end > 0; end -= 7) {
    const week = history.slice(Math.max(0, end - 7), end)
    out.unshift({ day: week[0].day, seconds: week.reduce((s, d) => s + d.seconds, 0) })
  }
  return out
}
