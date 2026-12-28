import type { Tap } from '../model.ts'

export type CallKey = 'left' | 'right' | 'both' | 'quick'
/** Annonce affichée de `from` à `to` (secondes du morceau). */
export interface Call { from: number; to: number; key: CallKey }

const AHEAD = 1.3
const QUICK_GAP = 0.36
const QUICK_COUNT = 6
const MIN_SHOWN = 0.9

/** Annonces d'un parcours : note à tenir, deux mains ensemble, suite rapide. Une annonce en cours n'est pas coupée. */
export function buildCalls(taps: Tap[]): Call[] {
  const out: Call[] = []
  const add = (key: CallKey, at: number, to: number) => {
    const from = Math.max(at - AHEAD, out[out.length - 1]?.to ?? -Infinity)
    if (to - from >= MIN_SHOWN) out.push({ key, from, to })
  }
  for (let i = 0; i < taps.length; i++) {
    const tap = taps[i]
    const before = taps[i - 1]
    if (before && before.t === tap.t) continue
    const starts = !before || tap.t - before.t > QUICK_GAP
    if (tap.d > 0) add(tap.lane ? 'right' : 'left', tap.t, tap.t + tap.d)
    else if (taps[i + 1]?.t === tap.t) add('both', tap.t, tap.t + 0.2)
    else if (starts && fast(taps, i)) add('quick', tap.t, taps[i + QUICK_COUNT - 1].t)
  }
  return out
}

const fast = (taps: Tap[], from: number) => {
  const run = taps.slice(from, from + QUICK_COUNT)
  return run.length === QUICK_COUNT && run.every((t, i) => !i || t.t - run[i - 1].t <= QUICK_GAP)
}

/** Annonce en cours à cet instant, ou null. */
export const callAt = (calls: Call[], now: number): CallKey | null => calls.find(c => now >= c.from && now < c.to)?.key ?? null
