import { getCheck } from '../admin/api'
import { fetchNotes } from './catalog'
import { getCommunity, getComposition, getShared } from './compositions'
import type { SheetNotes } from './practice'
import { trackSheets } from '../orchestra/tracks'

/** Où lire un morceau : le catalogue (sans source), ses morceaux, un lien partagé, une publication de la communauté,
 * ou une publication à vérifier par un admin. */
export type SongSource = 'mine' | 'shared' | 'community' | 'review'

/** Une partition par piste : une seule au catalogue, jusqu'à quatre pour une composition orchestre. */
export function loadTracks(id: string, source: SongSource | undefined, playAll: boolean,
  barsLabel: (a: number, b: number) => string): Promise<SheetNotes[]> {
  if (source === 'mine') return getComposition(Number(id)).then(c => trackSheets(c, barsLabel))
  if (source === 'shared') return getShared(id).then(c => trackSheets(c, barsLabel))
  if (source === 'community') return getCommunity(Number(id)).then(c => trackSheets(c, barsLabel))
  if (source === 'review') return getCheck(Number(id)).then(c => trackSheets(c, barsLabel))
  return fetchNotes(Number(id), playAll).then(s => [s])
}
