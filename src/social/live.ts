import { useMemo, useSyncExternalStore } from 'react'
import type { FeedCard } from '../feed/types.ts'
import { livePosts, NO_LIVE, postKey, touchOfCard, touchOfPost, withComments, withRename, withTouches, type Live, type Touch } from './liveModel.ts'
import type { Author, Post, Profile } from './types.ts'

/** Dernier état connu des morceaux et des comptes, lu par toutes les listes : un like, un commentaire, un blocage ou un
 * nouveau pseudo se voit partout aussitôt. */
let live: Live = NO_LIVE
let me: Profile | null = null
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
const emit = () => listeners.forEach(l => l())

function set(next: Live) {
  if (next === live) return
  live = next
  emit()
}

export const useLive = (): Live => useSyncExternalStore(subscribe, () => live)

export function useLivePosts(posts: Post[]): Post[] {
  const now = useLive()
  return useMemo(() => livePosts(posts, now), [posts, now])
}

export const touch = (key: string, patch: Partial<Touch>) => set(withTouches(live, [[key, patch]]))
export const seenPosts = (posts: Post[]) => set(withTouches(live, posts.map(p => [postKey(p.id), touchOfPost(p)])))
export const seenCards = (cards: FeedCard[]) => set(withTouches(live, cards.map(c => [c.key, touchOfCard(c)])))
export const commented = (key: string, delta: number) => set(withComments(live, key, delta))
export const posted = () => set({ ...live, posted: live.posted + 1 })
export const friendsChanged = () => set({ ...live, friends: live.friends + 1 })

export function setBlocked(handle: string, on: boolean) {
  const blocked = new Set(live.blocked)
  if (on) blocked.add(handle)
  else blocked.delete(handle)
  set({ ...live, blocked, friends: live.friends + 1 })
}

export const useMyProfile = (): Profile | null => useSyncExternalStore(subscribe, () => me)

export function setMyProfile(next: Profile | null) {
  const old = me
  me = next
  const changed = old && next && (old.handle !== next.handle || old.display_name !== next.display_name)
  if (changed) live = withRename(live, old.handle, next as Author)
  emit()
}

/** À la déconnexion : les likes, blocages et pseudos sont ceux d'un compte. */
export function clearLive() {
  me = null
  live = { ...NO_LIVE, posted: live.posted, friends: live.friends }
  emit()
}
