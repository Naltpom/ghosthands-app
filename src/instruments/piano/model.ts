import type { NoteRow } from '../../lib/practice.ts'
import { readNotes, type Note, type PartMode } from '../common/notes.ts'

export const PIANO_LOW = 21
export const PIANO_HIGH = 108
export const HAND_COLORS: Record<string, string> = { LH: '#22D3EE', RH: '#FBBF24' }
export const PIANO_MODES: PartMode[] = [
  { id: 'all', label: 'mode.bothHands', parts: ['LH', 'RH'] },
  { id: 'LH', label: 'hand.LH', parts: ['LH'] },
  { id: 'RH', label: 'hand.RH', parts: ['RH'] },
]

const RANK = [0, 0.5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6]

export function isBlack(pitch: number): boolean {
  'worklet'
  return RANK[pitch % 12] % 1 !== 0
}

/** Abscisse d'une touche en largeurs de touche blanche : une noire est à cheval entre deux blanches. */
export function keyPos(pitch: number): number {
  'worklet'
  return Math.floor(pitch / 12) * 7 + RANK[pitch % 12]
}

/** `place` = [doigt 1-5, 0 si inconnu]. Main d'après l'API (0 gauche, 1 droite). */
export function pianoNotes(rows: NoteRow[]): Note[] {
  return readNotes(rows, row => (row[4] === 1 ? 'RH' : 'LH')).map(n => ({ ...n, place: [n.place[0] > 0 ? n.place[0] : 0] }))
}

/** Fin réelle du son : la pédale de résonance tient la note jusqu'à son relevé. */
export function soundingEnd(note: Pick<Note, 't' | 'd'>, pedals: [number, number][]): number {
  const end = note.t + note.d
  for (const [t0, t1] of pedals) if (t0 <= end && end < t1) return Math.min(t1, note.t + 8)
  return end
}

export const MIN_KEYS = 15
const LOOK_AHEAD = 2.6
const STEP = 0.25
const SMOOTH = 0.82

/**
 * Cadrage du clavier au fil du morceau : [t, première touche, dernière touche] (largeurs de blanches), toutes les
 * 0,25 s, sur les notes jouées des 2,6 s qui viennent, au moins 15 blanches, lissé dans les deux sens pour zoomer sans à-coups.
 */
export function cameraTrack(notes: Note[], duration: number): [number, number, number][] {
  const played = notes.filter(n => !n.backing)
  const all = played.length ? played : notes
  const fullLo = all.length ? Math.min(...all.map(n => Math.floor(keyPos(n.pitch)))) : keyPos(48)
  const fullHi = all.length ? Math.max(...all.map(n => Math.floor(keyPos(n.pitch)) + 1)) : keyPos(72)
  const raw: [number, number, number][] = []
  let lo = fullLo
  let hi = fullHi
  let i = 0
  for (let t = 0; t <= duration + STEP; t += STEP) {
    while (i < all.length && all[i].t + all[i].d < t) i++
    let wLo = Infinity
    let wHi = -Infinity
    for (let j = i; j < all.length && all[j].t <= t + LOOK_AHEAD; j++) {
      if (all[j].t + all[j].d < t) continue
      const k = keyPos(all[j].pitch)
      wLo = Math.min(wLo, Math.floor(k))
      wHi = Math.max(wHi, Math.floor(k) + 1)
    }
    if (wLo !== Infinity) { lo = wLo - 1; hi = wHi + 1 }
    raw.push([Math.round(t * 100) / 100, lo, hi])
  }
  const smooth = (rows: [number, number, number][]) => {
    for (let k = 1; k < rows.length; k++) {
      rows[k][1] = SMOOTH * rows[k - 1][1] + (1 - SMOOTH) * rows[k][1]
      rows[k][2] = SMOOTH * rows[k - 1][2] + (1 - SMOOTH) * rows[k][2]
    }
  }
  smooth(raw)
  raw.reverse()
  smooth(raw)
  raw.reverse()
  const min = keyPos(PIANO_LOW)
  const max = keyPos(PIANO_HIGH) + 1
  return raw.map(([t, a, b]) => {
    let l = Math.min(a, b - 1)
    let h = Math.max(b, l + 1)
    if (h - l < MIN_KEYS) { const c = (l + h) / 2; l = c - MIN_KEYS / 2; h = c + MIN_KEYS / 2 }
    if (l < min) { h += min - l; l = min }
    if (h > max) { l -= h - max; h = max }
    return [t, Math.round(Math.max(min, l) * 100) / 100, Math.round(h * 100) / 100]
  })
}
