import { toSheetNotes, type Cell, type Draft } from '../lib/compose.ts'
import type { SheetNotes } from '../lib/practice.ts'

/** Une piste d'une composition : son instrument, son son et sa grille (même format que `Draft.notes`). */
export type Track = NonNullable<Draft['tracks']>[number]

/** Pistes d'une composition au plus, la principale comprise (même limite que l'API). */
export const MAX_TRACKS = 4

/** Toutes les pistes, la principale (champs de la composition) en premier. */
export function tracksOf(d: Draft): Track[] {
  return [{ instrument: d.instrument ?? 'batterie', sound: d.sound ?? null, notes: d.notes }, ...(d.tracks ?? [])]
}

/** La composition avec ces pistes : la première redevient la principale. */
export function withTracks(d: Draft, tracks: Track[]): Draft {
  const [main, ...extra] = tracks
  return { ...d, instrument: main.instrument, sound: main.sound, notes: main.notes, tracks: extra }
}

export function setTrack(d: Draft, i: number, track: Track): Draft {
  return withTracks(d, tracksOf(d).map((x, j) => (j === i ? track : x)))
}

export function addTrack(d: Draft, instrument: string): Draft {
  const all = tracksOf(d)
  return all.length >= MAX_TRACKS ? d : withTracks(d, [...all, { instrument, sound: null, notes: [] }])
}

export function removeTrack(d: Draft, i: number): Draft {
  const all = tracksOf(d)
  return all.length <= 1 ? d : withTracks(d, all.filter((_, j) => j !== i))
}

/** Même changement de grille sur toutes les pistes (mesure ajoutée, retirée, nouvelle mesure de temps…). */
export function mapTracks(d: Draft, f: (notes: Cell[]) => Cell[]): Draft {
  return withTracks(d, tracksOf(d).map(t => ({ ...t, notes: f(t.notes) })))
}

/** La piste `i` vue comme une composition à un instrument, pour l'éditeur et le lecteur. */
export function trackDraft(d: Draft, i: number): Draft {
  const t = tracksOf(d)[i] ?? tracksOf(d)[0]
  return { ...d, instrument: t.instrument, sound: t.sound, notes: t.notes, tracks: [] }
}

/** Une partition du lecteur par piste, toutes sur la même durée. */
export function trackSheets(d: Draft & { id?: number; image?: string | null; background?: string | null },
  barsLabel?: (a: number, b: number) => string): SheetNotes[] {
  return tracksOf(d).map((_, i) => ({ ...toSheetNotes({ ...trackDraft(d, i), id: d.id }, barsLabel), image: d.image, background: d.background }))
}
