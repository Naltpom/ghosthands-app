import { useSyncExternalStore } from 'react'
import { call } from '../lib/api'
import type { Post } from '../social/types'
import { NO_FAVORITES, withFavorite, type FavoriteIds, type FavoriteKind } from './model'

export interface Favorites { sheets: number[]; posts: Post[] }

const PATH = '/api/music/app/favorites'
let ids: FavoriteIds = NO_FAVORITES
const listeners = new Set<() => void>()

function set(next: FavoriteIds) {
  if (next === ids) return
  ids = next
  for (const l of listeners) l()
}

export function useFavoriteIds(): FavoriteIds {
  return useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => ids)
}

export async function loadFavorites(): Promise<Favorites> {
  const out = await call<Favorites>(PATH)
  set({ sheet: new Set(out.sheets), post: new Set(out.posts.map(p => p.id)) })
  return out
}

export function clearFavorites() {
  set(NO_FAVORITES)
}

/** Mis à jour tout de suite, rétabli si l'API refuse. */
export async function toggleFavorite(kind: FavoriteKind, id: number): Promise<void> {
  const on = !ids[kind].has(id)
  set(withFavorite(ids, kind, id, on))
  try {
    await call<void>(`${PATH}/${kind}/${id}`, { method: on ? 'PUT' : 'DELETE' })
  } catch (e) {
    set(withFavorite(ids, kind, id, !on))
    throw e
  }
}
