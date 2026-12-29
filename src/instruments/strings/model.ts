import { chords, type Note } from '../common/notes.ts'

/**
 * Instrument à cordes vu de face, cordes couchées : rangée 0 = corde la plus aiguë (en haut, comme une tablature).
 * Placement normalisé d'une note : [rangée, demi-tons au-dessus de la corde à vide, doigt (0 à vide, 1-4, -1 inconnu), geste]
 * où geste = doigt de la main droite à la guitare (1 p, 2 i, 3 m, 4 a) ou sens de l'archet au violon (1 tiré, -1 poussé), 0 si inconnu.
 */
export interface StringsSpec {
  /** Notes à vide, de la plus aiguë à la plus grave. */
  open: number[]
  /** Demi-tons montrés sur le manche. */
  span: number
  frets: boolean
  colors: string[]
  names: string[]
}

export const ROW = 0
export const STOP = 1
export const FINGER = 2
export const GESTURE = 3

/** Position (0 au sillet, 1 au chevalet) d'un demi-ton sur la corde : la longueur vibrante est divisée par 2^(n/12). */
export function stopAt(semitones: number): number {
  'worklet'
  return 1 - Math.pow(2, -semitones / 12)
}

/** Où le doigt se pose : juste derrière la frette sur une guitare, à la hauteur exacte sur un violon. */
export function fingerAt(semitones: number, frets: boolean): number {
  'worklet'
  if (!frets) return stopAt(semitones)
  return stopAt(semitones - 1) + (stopAt(semitones) - stopAt(semitones - 1)) * 0.72
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** Texte écrit sur une note : la case à la guitare ; au violon le doigt, ou le nom de la note si on le préfère ou si le doigt est inconnu. */
export function labelOf(n: Note, frets: boolean, fingers: boolean): string {
  if (frets) return String(n.place[STOP])
  return fingers && n.place[FINGER] >= 0 ? String(n.place[FINGER]) : NAMES[n.pitch % 12]
}

/** Corde et doigt de secours quand la partition n'en donne pas : la position de main la plus proche, une corde par note d'un accord. */
export function assignStrings(notes: Note[], open: number[], maxStop: number, valid: (n: Note) => boolean): Note[] {
  let hand = 1
  for (const group of chords(notes.filter(n => !n.backing && !valid(n)))) {
    const used = new Set<number>()
    for (const n of [...group].sort((a, b) => b.pitch - a.pitch)) {
      let best = -1
      let bestCost = Infinity
      for (let row = 0; row < open.length; row++) {
        const stop = n.pitch - open[row]
        if (stop < 0 || stop > maxStop || used.has(row)) continue
        const cost = stop === 0 ? 1.5 : Math.abs(stop - hand - 1) + (stop < hand ? 0.5 : 0)
        if (cost < bestCost) { bestCost = cost; best = row }
      }
      if (best < 0) continue
      used.add(best)
      const stop = n.pitch - open[best]
      n.place = [best, stop, -1, 0]
      if (stop > 0) hand = 0.7 * hand + 0.3 * Math.max(1, stop - 1)
    }
  }
  return notes
}

/** Demi-ton le plus haut joué par l'élève : longueur de manche à montrer. */
export function maxStopOf(notes: Note[]): number {
  let m = 0
  for (const n of notes) if (!n.backing && n.place.length && n.place[STOP] > m) m = n.place[STOP]
  return m
}

/** Temps où le doigt reste posé : jusqu'à la fin de la note ou la note suivante sur la même corde. */
export function heldDurations(notes: Note[]): number[] {
  const next = new Map<number, number>()
  const out = new Array<number>(notes.length)
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i]
    const row = n.place[ROW]
    const after = next.get(row)
    out[i] = after !== undefined && after > n.t ? Math.min(n.d, after - n.t) : n.d
    next.set(row, n.t)
  }
  return out
}
