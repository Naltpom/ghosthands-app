export type FavoriteKind = 'sheet' | 'post'

export interface FavoriteIds { sheet: ReadonlySet<number>; post: ReadonlySet<number> }

export const NO_FAVORITES: FavoriteIds = { sheet: new Set(), post: new Set() }

export function withFavorite(ids: FavoriteIds, kind: FavoriteKind, id: number, on: boolean): FavoriteIds {
  if (ids[kind].has(id) === on) return ids
  const next = new Set(on ? [id, ...ids[kind]] : ids[kind])
  if (!on) next.delete(id)
  return { ...ids, [kind]: next }
}

/** Ordre de la page Favoris : celui de l'API (du plus récent), en ne gardant que les morceaux encore au catalogue. */
export function pickInOrder<T extends { id: number }>(ids: number[], items: T[]): T[] {
  const byId = new Map(items.map(x => [x.id, x]))
  return ids.flatMap(id => byId.get(id) ?? [])
}
