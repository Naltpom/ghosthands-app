export interface Pickable { id: number; instrument: string; level: number | null; free: boolean; likes: number | null }

export const FIRST_SONGS = 3

/** Premiers morceaux proposés : l'instrument choisi, du niveau le plus proche, ouverts à tous d'abord, puis les plus
 * aimés. Un morceau sans niveau passe après ceux qui en ont un. */
export function firstSongs<T extends Pickable>(sheets: T[], instrument: string, level: number | null): T[] {
  const target = level ?? 1
  const gap = (s: T) => (s.level === null ? 9 : Math.abs(s.level - target))
  return sheets.filter(s => s.instrument === instrument)
    .sort((a, b) => gap(a) - gap(b) || Number(b.free) - Number(a.free) || (b.likes ?? 0) - (a.likes ?? 0) || a.id - b.id)
    .slice(0, FIRST_SONGS)
}
