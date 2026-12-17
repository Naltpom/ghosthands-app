import type { Key } from '../lib/i18n.ts'
import type { NoteRow } from '../lib/practice.ts'
import type { Note, Part, PartMode } from './common/notes.ts'
import { GUITAR_MODES, guitarNotes } from './guitar/model.ts'
import { pianistsOf, pianoModes, pianoParts, pianoNotes } from './piano/model.ts'
import { VIOLIN_MODES, violinNotes } from './violin/model.ts'

/** Clés d'instrument de l'API (catalogue, partitions, préférences). */
export type InstrumentKey = 'batterie' | 'piano' | 'guitare' | 'violon'
export const INSTRUMENT_KEYS: InstrumentKey[] = ['batterie', 'piano', 'guitare', 'violon']

export interface InstrumentInfo {
  label: Key
  /** Noms des deux styles visuels (1 réaliste, 2 épuré) dans les préférences. */
  styles: [Key, Key]
}

export const INSTRUMENTS: Record<InstrumentKey, InstrumentInfo> = {
  batterie: { label: 'instrument.batterie', styles: ['settings.style.kit', 'settings.style.pads'] },
  piano: { label: 'instrument.piano', styles: ['settings.style.grand', 'settings.style.flat'] },
  guitare: { label: 'instrument.guitare', styles: ['settings.style.wood', 'settings.style.flat'] },
  violon: { label: 'instrument.violon', styles: ['settings.style.wood', 'settings.style.flat'] },
}

export function isInstrument(key: string): key is InstrumentKey {
  return (INSTRUMENT_KEYS as string[]).includes(key)
}

export type { Part }

/**
 * Instruments à hauteur : lecture des notes, parties (qui joue quoi), ce qu'on peut travailler, et pour l'éditeur la
 * tessiture et la note à partir de laquelle une case va à la main droite (ou à la mélodie) — même règle que l'API.
 */
export interface PitchedModel {
  notes: (rows: NoteRow[]) => Note[]
  parts: Part[]
  modes: PartMode[]
  range: [number, number]
  split: number
  /** Partie d'une case sous la note de partage, puis au-dessus. */
  hands: [string, string]
  /** Première note de la fenêtre de l'éditeur à l'ouverture. */
  start: number
  /** Parties et choix propres à un morceau (piano à plusieurs pianistes) ; sinon `parts` et `modes`. */
  partsOf?: (notes: Note[]) => { parts: Part[]; modes: PartMode[] }
}
export type PitchedKey = Exclude<InstrumentKey, 'batterie'>

export const PITCHED: Record<PitchedKey, PitchedModel> = {
  piano: {
    notes: pianoNotes, modes: pianoModes(1), range: [21, 108], split: 60, start: 60, hands: ['LH', 'RH'], parts: pianoParts(1),
    partsOf: notes => { const n = pianistsOf(notes); return { parts: pianoParts(n), modes: pianoModes(n) } },
  },
  guitare: {
    notes: guitarNotes, modes: GUITAR_MODES, range: [40, 88], split: 52, start: 52, hands: ['bass', 'melody'],
    parts: [{ id: 'melody', label: 'part.melody', color: '#F472B6' }, { id: 'bass', label: 'part.bass', color: '#FB923C' }],
  },
  violon: {
    notes: violinNotes, modes: VIOLIN_MODES, range: [55, 103], split: 0, start: 67, hands: ['violin', 'violin'],
    parts: [{ id: 'violin', label: 'part.violin', color: '#38BDF8' }],
  },
}

export function partsFor(model: PitchedModel, notes: Note[]): { parts: Part[]; modes: PartMode[] } {
  return model.partsOf?.(notes) ?? { parts: model.parts, modes: model.modes }
}

export function isPitched(key: string): key is PitchedKey {
  return key in PITCHED
}

/** Nombre de notes jouées par partie. */
export function countByPart(notes: Note[], parts: Part[]): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(parts.map(p => [p.id, 0]))
  for (const n of notes) if (!n.backing && n.part in out) out[n.part]++
  return out
}
