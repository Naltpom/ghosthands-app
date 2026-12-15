import type { NoteRow } from '../lib/practice.ts'
import type { PitchedModel } from './index.ts'

/** Grille de l'éditeur : [pas, note MIDI, vélocité, main imposée ? (1 gauche, 2 droite), durée en pas ?]. */
type Cell = [number, number, number, number?, number?]

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

export const noteName = (pitch: number): string => `${NAMES[pitch % 12]}${Math.floor(pitch / 12) - 1}`
export const isSharp = (pitch: number): boolean => NAMES[pitch % 12].length > 1

/** Main droite (1) ou gauche (0) d'une case : la main imposée, sinon au-dessus ou au-dessous de la note de partage. */
export const handOf = (model: Pick<PitchedModel, 'split'>, pitch: number, forced?: number): 0 | 1 =>
  (forced === 1 ? 0 : forced === 2 ? 1 : pitch >= model.split ? 1 : 0)

/**
 * Cases -> notes du lecteur. Une note tient sa durée si elle en a une, sinon jusqu'à la suivante de la même main, une
 * mesure au plus ; jamais au-delà de la fin (même règle que l'export de l'API).
 */
export function pitchedRows(cells: Cell[], model: Pick<PitchedModel, 'split'>, step: number, perBar: number, totalSteps: number): NoteRow[] {
  const sorted = [...cells].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const onsets: number[][] = [[], []]
  for (const [s, p, , f] of sorted) onsets[handOf(model, p, f)].push(s)
  return sorted.map(([s, p, v, f, len]) => {
    const hand = handOf(model, p, f)
    const next = onsets[hand].find(o => o > s) ?? totalSteps
    const length = Math.max(1, len ? Math.min(len, totalSteps - s) : Math.min(next, totalSteps, s + perBar) - s)
    return [Math.round(s * step * 1000) / 1000, Math.round(length * step * 1000) / 1000, p, v, hand, 1]
  })
}

/** Fenêtre d'une octave affichée par l'éditeur, gardée dans la tessiture. */
export function pitchWindow(model: Pick<PitchedModel, 'range'>, low: number): number[] {
  const lo = Math.max(model.range[0], Math.min(low, model.range[1] - 11))
  return Array.from({ length: 12 }, (_, i) => lo + i).filter(p => p <= model.range[1])
}
