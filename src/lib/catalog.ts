import { call } from './api'
import { API_URL } from './config'
import type { SheetNotes } from './practice'
import { readCatalog, readSong, saveCatalog, saveSong } from '../offline/store'
import { isFavorite } from '../favorites/store'

export interface SheetSummary {
  id: number
  piece_slug: string
  title: string
  composer: string | null
  instrument: string
  instrument_label: string
  free: boolean
  likes: number | null
  /** Chemin de l'image du morceau sur l'API, versionné. */
  cover: string | null
  /** Niveau 1 (débutant) à 5 (expert), calculé par l'API. */
  level: number | null
  /** Extrait du son de la vidéo (chemin sur l'API), ou rien. */
  preview_audio: string | null
  /** Tempo de départ, ou rien s'il est inconnu. */
  bpm?: number | null
  /** Morceau offert du jour : entier pour tous aujourd'hui. */
  free_today?: boolean
}

const notesCache = new Map<string, SheetNotes>()
const covers = new Map<number, string>()

/** Image du morceau en URL complète, connue dès que le catalogue a été chargé. */
export function coverUri(id: number): string | null {
  return covers.get(id) ?? null
}

/** Tout le catalogue en une requête : l'onglet d'instrument filtre sur place. */
/** Le dernier catalogue reçu reste sur le téléphone : la liste s'affiche sans réseau. */
export async function fetchCatalog(): Promise<SheetSummary[]> {
  let out: { sheets: SheetSummary[] }
  try {
    out = await call<{ sheets: SheetSummary[] }>('/api/music/app/catalog')
    saveCatalog(JSON.stringify(out))
  } catch (e) {
    const saved = await readCatalog()
    if (!saved) throw e
    out = JSON.parse(saved) as { sheets: SheetSummary[] }
  }
  covers.clear()
  rememberCovers(out.sheets)
  recent = Promise.resolve(out.sheets)
  return out.sheets
}

export function rememberCovers(sheets: Pick<SheetSummary, 'id' | 'cover'>[]): void {
  for (const s of sheets) if (s.cover) covers.set(s.id, API_URL + s.cover)
}

let recent: Promise<SheetSummary[]> | null = null

/** Le catalogue déjà reçu pendant cette ouverture de l'app, sinon une requête : pour les écrans qui n'ont pas à le
 * rafraîchir. */
export function cachedCatalog(): Promise<SheetSummary[]> {
  recent ??= fetchCatalog().catch(e => { recent = null; throw e })
  return recent
}

/** Notes d'un morceau ; la clé suit le droit Pro pour ne pas garder l'aperçu après l'abonnement. */
/** Relit les notes du morceau sans le cache : après une pub, l'API rend le morceau entier. */
export async function refetchNotes(id: number, pro: boolean): Promise<SheetNotes> {
  notesCache.delete(`${id}:${pro}`)
  return fetchNotes(id, pro)
}

export async function fetchNotes(id: number, pro: boolean): Promise<SheetNotes> {
  const key = `${id}:${pro}`
  const cached = notesCache.get(key)
  if (cached) return cached
  let data: SheetNotes
  try {
    data = await call<SheetNotes>(`/api/music/app/sheets/${id}/notes`)
    if (isFavorite('sheet', id) && !data.ad_until) saveSong(data)
  } catch (e) {
    const saved = await readSong(id)
    if (!saved) throw e
    return saved
  }
  notesCache.set(key, data)
  return data
}
