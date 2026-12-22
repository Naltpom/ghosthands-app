import { useSyncExternalStore } from 'react'
import { call } from '../lib/api'
import { seenPosts } from '../social/live'
import type { Post } from '../social/types'
import { dropSong } from '../offline/store'
import { NO_FAVORITES, withFavorite, type FavoriteIds, type FavoriteKind } from './model'

export interface Favorites { sheets: number[]; posts: Post[] }

const PATH = '/api/music/app/favorites'
let ids: FavoriteIds = NO_FAVORITES
let toggles = 0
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
  const before = toggles
  const out = await call<Favorites>(PATH)
  seenPosts(out.posts)
  // Une réponse partie avant un signet touché entre-temps le remettrait dans son ancien état.
  if (before === toggles) set({ sheet: new Set(out.sheets), post: new Set(out.posts.map(p => p.id)) })
  return out
}

export const isFavorite = (kind: FavoriteKind, id: number) => ids[kind].has(id)

export function clearFavorites() {
  toggles++
  set(NO_FAVORITES)
}

/** Mis à jour tout de suite, rétabli si l'API refuse. */
export async function toggleFavorite(kind: FavoriteKind, id: number): Promise<void> {
  const on = !ids[kind].has(id)
  toggles++
  set(withFavorite(ids, kind, id, on))
  try {
    await call<void>(`${PATH}/${kind}/${id}`, { method: on ? 'PUT' : 'DELETE' })
  } catch (e) {
    set(withFavorite(ids, kind, id, !on))
    throw e
  }
  if (kind === 'sheet' && !on) dropSong(id)
}
