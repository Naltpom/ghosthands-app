/** Logique pure de l'écoute et du tri par difficulté, testée par `node --test`. */

export const CARD_SECONDS = 15
export const LEVELS = [1, 2, 3, 4, 5] as const
export type DifficultySort = 'none' | 'easy' | 'hard'
export const DIFFICULTY_SORTS: DifficultySort[] = ['none', 'easy', 'hard']

/** Début de l'aperçu d'une carte : la 2e section (souvent le thème) si l'aperçu y tient, sinon le début. */
export function previewStart(sections: { start: number }[], duration: number, len = CARD_SECONDS): number {
  const second = sections[1]?.start
  return second !== undefined && second + len <= duration ? second : 0
}

/** Fin de l'écoute : la fenêtre demandée, jamais après la fin du morceau. */
export function windowEnd(from: number, duration: number, len?: number): number {
  return len === undefined ? duration : Math.min(duration, from + len)
}

/** Position lue depuis un doigt posé sur la barre, bornée au morceau. */
export function seekAt(x: number, width: number, duration: number): number {
  if (width <= 0 || duration <= 0) return 0
  return Math.min(duration, Math.max(0, (x / width) * duration))
}

export function nextSort(sort: DifficultySort): DifficultySort {
  return DIFFICULTY_SORTS[(DIFFICULTY_SORTS.indexOf(sort) + 1) % DIFFICULTY_SORTS.length]
}

/** Filtre et tri du catalogue par niveau ; sans tri, l'ordre reçu (le plus récent d'abord) est gardé. */
export function byDifficulty<T extends { level: number | null }>(items: T[], level: number | null, sort: DifficultySort): T[] {
  const kept = level ? items.filter(i => i.level === level) : items
  if (sort === 'none') return kept
  const sign = sort === 'easy' ? 1 : -1
  return kept.map((item, i) => ({ item, i }))
    .sort((a, b) => sign * ((a.item.level ?? 3) - (b.item.level ?? 3)) || a.i - b.i)
    .map(x => x.item)
}

/** Niveaux que le créateur peut choisir : le calcul, ou un cran de part et d'autre. */
export function creatorLevels(auto: number): number[] {
  return LEVELS.filter(l => Math.abs(l - auto) <= 1)
}
