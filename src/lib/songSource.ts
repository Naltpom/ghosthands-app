import { fetchNotes } from './catalog'
import { toSheetNotes } from './compose'
import { getCommunity, getComposition, getShared } from './compositions'
import type { SheetNotes } from './practice'

/** Où lire un morceau : le catalogue (sans source), ses morceaux, un lien partagé, une publication de la communauté. */
export type SongSource = 'mine' | 'shared' | 'community'

export function loadSong(id: string, source: SongSource | undefined, playAll: boolean,
  barsLabel: (a: number, b: number) => string): Promise<SheetNotes> {
  if (source === 'mine') return getComposition(Number(id)).then(c => toSheetNotes(c, barsLabel))
  if (source === 'shared') return getShared(id).then(c => toSheetNotes(c, barsLabel))
  if (source === 'community') return getCommunity(Number(id)).then(c => toSheetNotes(c, barsLabel))
  return fetchNotes(Number(id), playAll)
}
