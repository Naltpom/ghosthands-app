import type { InstrumentKey } from '../instruments/index.ts'
import { qs } from '../lib/qs.ts'
import type { SheetSummary } from '../lib/catalog.ts'
import type { Sort } from '../social/api.ts'

export type Source = 'all' | 'official' | 'community'
export type Tempo = 'slow' | 'medium' | 'fast'

export const SOURCES: Source[] = ['all', 'official', 'community']
export const SORTS: Sort[] = ['new', 'top', 'easy', 'hard']
export const TEMPOS: Tempo[] = ['slow', 'medium', 'fast']
/** Les clés de `STYLES` de l'API (feed/models.py), les plus courantes d'abord. */
export const STYLES = ['classical', 'pop', 'rock', 'film', 'game', 'anime', 'jazz', 'electro', 'hiphop', 'christmas', 'folk',
  'kids', 'baroque', 'romantic', 'opera', 'musical', 'metal', 'punk', 'indie', 'house', 'techno', 'lofi', 'ambient', 'rnb',
  'soul', 'funk', 'disco', 'blues', 'ragtime', 'gospel', 'hymn', 'country', 'celtic', 'latin', 'reggae', 'kpop', 'jpop',
  'chanson', 'world'] as const
export type Style = (typeof STYLES)[number]
const TEMPO_BPM: Record<Tempo, [number, number]> = { slow: [0, 89], medium: [90, 130], fast: [131, 999] }

export interface Filters {
  instrument: InstrumentKey | null
  source: Source
  levels: number[]
  tempo: Tempo | null
  style: Style | null
  sort: Sort
  saved: boolean
}

export const NO_FILTERS: Filters = { instrument: null, source: 'all', levels: [], tempo: null, style: null, sort: 'new', saved: false }

/** Ce qui s'écarte du réglage par défaut, compté sur le bouton Filtres. L'instrument compte toujours : c'est celui
 * de l'élève, on le voit et on le retire comme les autres. */
export function activeCount(f: Filters): number {
  return Number(f.instrument !== null) + Number(f.source !== 'all') + f.levels.length + Number(f.tempo !== null) + Number(f.style !== null)
    + Number(f.sort !== 'new') + Number(f.saved)
}

export function toggleLevel(levels: number[], level: number): number[] {
  return levels.includes(level) ? levels.filter(l => l !== level) : [...levels, level].sort()
}

export function query(f: Filters, q: string, offset: number): string {
  return qs({ source: f.source, sort: f.sort, offset, instrument: f.instrument ?? undefined, level: f.levels, tempo: f.tempo ?? undefined,
    style: f.style ?? undefined,     saved: f.saved ? 'true' : undefined, q: q.trim() })
}

/** Hors connexion : le catalogue gardé sur l'appareil, filtré ici comme l'API le ferait ; il ne porte pas le style. */
export function filterOffline(sheets: SheetSummary[], f: Filters, q: string): SheetSummary[] {
  if (f.source === 'community' || f.saved || f.style) return []
  const text = q.trim().toLowerCase()
  const range = f.tempo ? TEMPO_BPM[f.tempo] : null
  return sheets.filter(s => (!f.instrument || s.instrument === f.instrument)
    && (!f.levels.length || (s.level !== null && f.levels.includes(s.level)))
    && (!range || (s.bpm != null && s.bpm >= range[0] && s.bpm <= range[1]))
    && (!text || `${s.title} ${s.composer ?? ''}`.toLowerCase().includes(text)))
}
