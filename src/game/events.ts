import { isInstrument, isPitched, PITCHED, type PitchedKey } from '../instruments/index.ts'
import type { Note } from '../instruments/common/notes.ts'
import { buildHits, type Hit, type SheetNotes } from '../lib/practice.ts'
import { drumLane, drumWeight, type GameEvent, type Tap } from './model.ts'

/** Ce que le lecteur sait jouer d'un morceau : notes d'un instrument à hauteur, ou coups de batterie. */
export interface Score { pitched: PitchedKey | null; notes: Note[]; hits: Hit[] }

export function scoreOf(data: SheetNotes): Score {
  const key = isInstrument(data.instrument) ? data.instrument : 'batterie'
  if (isPitched(key)) return { pitched: key, notes: PITCHED[key].notes(data.notes), hits: [] }
  return { pitched: null, notes: [], hits: buildHits(data.notes) }
}

/** Notes à faire jouer : la partie de l'élève, jamais l'accompagnement ; la mélodie (le haut) pèse plus. */
export function gameEvents(score: Score): GameEvent[] {
  if (score.pitched) {
    return score.notes.flatMap((n, src) => (n.backing ? [] : [{ t: n.t, pitch: n.pitch, velocity: n.velocity, d: n.d, weight: n.pitch + n.velocity / 4, src }]))
  }
  return score.hits.map((h, src) => ({ t: h.t, pitch: h.pitch, velocity: h.velocity, d: 0.1, lane: drumLane(h.lane), weight: drumWeight(h.lane, h.velocity), src }))
}

/** Ce que l'app joue seule : tout ce qui n'est pas sur une tuile. */
export function autoPart(score: Score, taps: Tap[]): Score {
  const onTiles = new Set(taps.flatMap(t => t.notes.map(e => e.src)))
  return {
    pitched: score.pitched,
    notes: score.notes.filter((_, i) => !onTiles.has(i)),
    hits: score.hits.filter((_, i) => !onTiles.has(i)),
  }
}
