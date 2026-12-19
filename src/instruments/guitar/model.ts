import { STANDARD } from '../../lib/palettes.ts'
import type { NoteRow } from '../../lib/practice.ts'
import { readNotes, type Note, type PartMode } from '../common/notes.ts'
import { assignStrings, maxStopOf, type StringsSpec } from '../strings/model.ts'

export const GUITAR_OPEN = [64, 59, 55, 50, 45, 40]
export const GUITAR_MODES: PartMode[] = [
  { id: 'all', label: 'mode.all', parts: ['melody', 'bass'] },
  { id: 'melody', label: 'part.melody', parts: ['melody'] },
  { id: 'bass', label: 'part.bass', parts: ['bass'] },
]
const MAX_FRET = 19
export const GUITAR_COLORS = [...STANDARD.guitar]

export function guitarSpec(notes: Note[]): StringsSpec {
  return {
    open: GUITAR_OPEN,
    span: Math.max(12, Math.min(MAX_FRET, maxStopOf(notes) + 1)),
    frets: true,
    colors: GUITAR_COLORS,
    names: ['E', 'B', 'G', 'D', 'A', 'E'],
  }
}

/** API : [corde 1-6 (1 = mi aigu), case, doigt, pince]. La voix de l'ABC donne la partie : mélodie (D) ou basse (G). */
export function guitarNotes(rows: NoteRow[]): Note[] {
  const notes = readNotes(rows, row => (row[4] === 1 ? 'melody' : 'bass')).map(n => {
    const [string, fret, finger, pluck] = n.place
    const ok = string >= 1 && string <= 6 && fret >= 0 && GUITAR_OPEN[string - 1] + fret === n.pitch
    return { ...n, place: ok ? [string - 1, fret, finger ?? -1, pluck >= 0 ? pluck + 1 : 0] : [] }
  })
  return assignStrings(notes, GUITAR_OPEN, MAX_FRET, n => n.place.length > 0)
}
