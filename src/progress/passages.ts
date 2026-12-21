export interface Miss { song: number; title: string; bar: number; day: string; misses: number }
export interface Weak { song: number; title: string; bar: number; misses: number }

const KEEP = 500

/** Mesure (à partir de 1) qui contient l'instant `t`. */
export function barAt(beats: number[], perBar: number, t: number): number {
  let n = 0
  while (n < beats.length && beats[n] <= t + 1e-3) n++
  return Math.max(1, Math.ceil(n / perBar))
}

/** Ajoute une faute ; les plus vieux jours partent au-delà de `KEEP` lignes. */
export function addMiss(list: Miss[], m: Omit<Miss, 'misses'>): Miss[] {
  const i = list.findIndex(x => x.song === m.song && x.bar === m.bar && x.day === m.day)
  const next = i < 0 ? [...list, { ...m, misses: 1 }] : list.map((x, j) => (j === i ? { ...x, misses: x.misses + 1 } : x))
  return next.length > KEEP ? [...next].sort((a, b) => b.day.localeCompare(a.day)).slice(0, KEEP) : next
}

/** Passages les plus ratés depuis `since` (AAAA-MM-JJ, inclus ; null pour tout l'historique). */
export function weakest(list: Miss[], since: string | null, n = 5): Weak[] {
  const by = new Map<string, Weak>()
  for (const m of list) {
    if (since !== null && m.day < since) continue
    const k = `${m.song}:${m.bar}`
    const w = by.get(k)
    if (w) w.misses += m.misses
    else by.set(k, { song: m.song, title: m.title, bar: m.bar, misses: m.misses })
  }
  return [...by.values()].sort((a, b) => b.misses - a.misses || a.song - b.song || a.bar - b.bar).slice(0, n)
}
