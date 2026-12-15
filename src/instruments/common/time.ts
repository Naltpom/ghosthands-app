/** Index du premier élément de `ts` (trié) à `t` ou après. */
export function lowerBound(ts: number[], t: number): number {
  'worklet'
  let lo = 0
  let hi = ts.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (ts[mid] < t) lo = mid + 1
    else hi = mid
  }
  return lo
}
