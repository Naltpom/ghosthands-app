export interface Pickable { id: number; instrument: string; level: number | null; free: boolean; likes: number | null }

export const FIRST_SONGS = 3

/** Premiers morceaux proposés, pris à tour de rôle dans chaque instrument choisi : du niveau le plus proche, ouverts à
 * tous d'abord, puis les plus aimés. Un morceau sans niveau passe après ceux qui en ont un. */
export function firstSongs<T extends Pickable>(sheets: T[], instruments: string[], level: number | null): T[] {
  const target = level ?? 1
  const gap = (s: T) => (s.level === null ? 9 : Math.abs(s.level - target))
  const queues = instruments.map(i => sheets.filter(s => s.instrument === i)
    .sort((a, b) => gap(a) - gap(b) || Number(b.free) - Number(a.free) || (b.likes ?? 0) - (a.likes ?? 0) || a.id - b.id))
  const out: T[] = []
  for (let round = 0; out.length < FIRST_SONGS && queues.some(q => q.length > round); round++)
    for (const q of queues) if (q[round] && out.length < FIRST_SONGS) out.push(q[round])
  return out
}
