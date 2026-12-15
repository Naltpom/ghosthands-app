import { call } from './api'
import type { SheetNotes } from './practice'

export interface SheetSummary {
  id: number
  piece_slug: string
  title: string
  composer: string | null
  instrument: string
  instrument_label: string
  free: boolean
  likes: number | null
}

const notesCache = new Map<string, SheetNotes>()

/** Tout le catalogue en une requête : l'onglet d'instrument filtre sur place. */
export async function fetchCatalog(): Promise<SheetSummary[]> {
  const out = await call<{ sheets: SheetSummary[] }>('/api/music/app/catalog')
  return out.sheets
}

/** Notes d'un morceau ; la clé suit le droit Pro pour ne pas garder l'aperçu après l'abonnement. */
export async function fetchNotes(id: number, pro: boolean): Promise<SheetNotes> {
  const key = `${id}:${pro}`
  const cached = notesCache.get(key)
  if (cached) return cached
  const data = await call<SheetNotes>(`/api/music/app/sheets/${id}/notes`)
  notesCache.set(key, data)
  return data
}
