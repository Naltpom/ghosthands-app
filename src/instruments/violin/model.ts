import { STANDARD } from '../../lib/palettes.ts'
import type { NoteRow } from '../../lib/practice.ts'
import { chords, readNotes, type Note, type PartMode } from '../common/notes.ts'
import { assignStrings, FINGER, GESTURE, maxStopOf, STOP, type StringsSpec } from '../strings/model.ts'

/** De la plus aiguë à la plus grave : mi, la, ré, sol. */
export const VIOLIN_OPEN = [76, 69, 62, 55]
export const VIOLIN_MODES: PartMode[] = [{ id: 'all', label: 'part.violin', parts: ['violin'] }]
const MAX_STOP = 19
export const VIOLIN_COLORS = [...STANDARD.violin]
// Première position : demi-tons au-dessus de la corde à vide -> doigt.
const FIRST_POSITION = [0, 1, 1, 2, 2, 3, 4, 4]

export function violinSpec(notes: Note[]): StringsSpec {
  return {
    open: VIOLIN_OPEN,
    span: Math.max(9, Math.min(MAX_STOP, maxStopOf(notes) + 1)),
    frets: false,
    colors: VIOLIN_COLORS,
    names: ['E', 'A', 'D', 'G'],
  }
}

/** API : [corde 0-3 (0 = sol), demi-tons, doigt, position, archet ±1]. */
export function violinNotes(rows: NoteRow[]): Note[] {
  const notes = readNotes(rows, () => 'violin').map(n => {
    const [string, semis, finger, , bow] = n.place
    const row = 3 - string
    const ok = string >= 0 && string <= 3 && semis >= 0 && VIOLIN_OPEN[row] + semis === n.pitch
    return { ...n, place: ok ? [row, semis, finger ?? -1, bow === 1 || bow === -1 ? bow : 0] : [] }
  })
  assignStrings(notes, VIOLIN_OPEN, MAX_STOP, n => n.place.length > 0)
  let bow = -1
  let lastEnd = -Infinity
  for (const group of chords(notes.filter(n => !n.backing && n.place.length))) {
    const fresh = group[0].t - lastEnd > 1
    bow = fresh ? 1 : -bow
    for (const n of group) {
      if (n.place[FINGER] === -1 && n.place[STOP] < FIRST_POSITION.length) n.place[FINGER] = FIRST_POSITION[n.place[STOP]]
      if (n.place[GESTURE] === 0) n.place[GESTURE] = bow
      else bow = n.place[GESTURE]
      lastEnd = Math.max(lastEnd, n.t + n.d)
    }
  }
  return notes
}
