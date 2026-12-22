import { useMemo, useSyncExternalStore } from 'react'
import type { CompositionSummary, Shares, Submission } from './compose.ts'

/** « My songs » partagé par la liste, l'éditeur et la proposition : un titre changé, une suppression ou un envoi s'y
 * voit aussitôt, sans attendre l'API. */
interface MySongs { songs: ReadonlyMap<number, CompositionSummary>; loaded: boolean; shares: Shares | null }

const EMPTY: MySongs = { songs: new Map(), loaded: false, shares: null }
let state = EMPTY
let writes: Promise<unknown> = Promise.resolve()
const listeners = new Set<() => void>()

function set(next: MySongs) {
  state = next
  listeners.forEach(l => l())
}

const useStore = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => state)

export function useMySongs() {
  const now = useStore()
  const songs = useMemo(() => [...now.songs.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at)), [now])
  return { songs, loaded: now.loaded, shares: now.shares }
}

export const useSubmission = (id: number): Submission | null => useStore().songs.get(id)?.submission ?? null

/** Écriture en cours : la liste l'attend avant de se relire, sinon elle rendrait l'état d'avant. */
export function writing<T>(write: Promise<T>): Promise<T> {
  writes = Promise.allSettled([writes, write])
  return write
}
export const settled = () => writes

export const putSong = (song: CompositionSummary) => set({ ...state, songs: new Map(state.songs).set(song.id, song) })

export function patchSong(id: number, patch: Partial<CompositionSummary>) {
  const song = state.songs.get(id)
  if (song) putSong({ ...song, ...patch })
}

export function dropSong(id: number) {
  const songs = new Map(state.songs)
  songs.delete(id)
  set({ ...state, songs })
}

export const setSongs = (list: CompositionSummary[], shares: Shares) => set({ songs: new Map(list.map(s => [s.id, s])), loaded: true, shares })
export const clearSongs = () => set(EMPTY)
