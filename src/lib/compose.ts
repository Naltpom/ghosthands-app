import { pitchedRows } from '../instruments/compose.ts'
import { isPitched, PITCHED } from '../instruments/index.ts'
import { LANES, type Limb, type NoteRow, type SheetNotes } from './practice.ts'

/**
 * Case de la grille : [pas, piste (index de LANES) ou note MIDI (piano, guitare, violon), vélocité, main ?, durée ?].
 * Main : 1 gauche, 2 droite, 0 ou absente = selon la note de partage. Durée en pas ; absente = jusqu'à la note suivante.
 */
export type Cell = [number, number, number, number?, number?]

export interface Draft {
  /** Clé d'instrument de l'API ; batterie par défaut. */
  instrument?: string
  /** Son choisi par l'auteur (src/sounds/registry.ts) ; `null` ou absent = son par défaut. */
  sound?: string | null
  title: string
  bpm: number
  beats_per_bar: number
  steps_per_beat: 3 | 4
  bars: number
  notes: Cell[]
  /** Pistes en plus de la principale (mode orchestre, Créateur) : chacune son instrument, son son, sa grille. */
  tracks?: { instrument: string; sound: string | null; notes: Cell[] }[]
}

export type SubmissionStatus = 'pending' | 'selected' | 'declined'
export interface Submission {
  status: SubmissionStatus; credit_name: string; version: number; created_at: string; reviewed_at: string | null; level: number | null
  friends_only?: boolean
}

/** Ce que l'auteur voit : en ligne dès l'envoi, vérifiée sous 24 h (acceptée ou retirée), puis peut-être élue. */
export type ReviewState = 'review' | 'accepted' | 'removed' | 'selected'
export function reviewState(s: Pick<Submission, 'status' | 'reviewed_at'>): ReviewState {
  if (s.status === 'selected') return 'selected'
  if (s.status === 'declined') return 'removed'
  return s.reviewed_at ? 'accepted' : 'review'
}

export interface CompositionSummary extends Omit<Draft, 'notes' | 'instrument'> {
  id: number
  instrument: string
  note_count: number
  version: number
  updated_at: string
  submission: Submission | null
  /** Chemin de l'image sur l'API. */
  image: string | null
  /** Photo de fond verticale, montrée derrière les mains dans le feed. */
  background?: string | null
  /** Fond dans le feed choisi par un créateur : `basic`, `photo` ou un décor de Glisse ; null = décor choisi par l'app. */
  backdrop?: string | null
}

export interface Composition extends CompositionSummary {
  notes: Cell[]; share_url: string | null; remix_of_id: number | null; level_auto: number
  /** Morceau importé d'une photo, d'un PDF ou d'un audio : aperçu sans le forfait Créateur. */
  locked: boolean
}

/** Partages du mois (publier, proposer, lien) ; `limit` null = illimité. */
export interface Shares { used: number; limit: number | null }

/** Grille partagée par lien, ou proposée à la communauté. */
export interface SharedGroove extends Draft { instrument: string; token: string }
export interface CommunityGroove extends Omit<Draft, 'notes'> {
  id: number
  instrument: string
  status: 'pending' | 'selected'
  credit_name: string
  votes: number
  voted: boolean
  created_at: string
  note_count?: number
  notes?: Cell[]
  /** Début du morceau, pour l'écouter quand on ne peut pas encore le jouer. */
  preview_notes?: Cell[]
  image?: string | null
  background?: string | null
  level?: number | null
}

export const MAX_BARS = 128
export const MIN_BPM = 40
export const MAX_BPM = 240
export const TIME_SIGNATURES = [2, 3, 4, 5, 6, 7]
export const CONSENT_TERMS = '2026-12-15.2'

export const LANE_PITCH = [44, 42, 49, 38, 48, 47, 43, 51, 36]
const LANE_ELEMENT = ['charleston_pied', 'charleston', 'crash', 'caisse_claire', 'tom_aigu', 'tom_medium', 'tom_basse', 'ride', 'grosse_caisse']
export const LANE_LIMB: Limb[] = ['LF', 'RH', 'RH', 'LH', 'RH', 'RH', 'RH', 'RH', 'RF']

export type Dynamic = 'ghost' | 'normal' | 'accent'
export const DYNAMICS: { id: Dynamic; velocity: number }[] = [{ id: 'ghost', velocity: 50 }, { id: 'normal', velocity: 96 }, { id: 'accent', velocity: 124 }]
export const velocityOf = (d: Dynamic) => DYNAMICS.find(x => x.id === d)!.velocity
export const dynamicOf = (velocity: number): Dynamic => (velocity < 70 ? 'ghost' : velocity < 115 ? 'normal' : 'accent')

export const stepsPerBar = (d: Pick<Draft, 'beats_per_bar' | 'steps_per_beat'>) => d.beats_per_bar * d.steps_per_beat
export const stepSeconds = (d: Pick<Draft, 'bpm' | 'steps_per_beat'>) => 60 / d.bpm / d.steps_per_beat

const sorted = (cells: Cell[]) => cells.sort((a, b) => a[0] - b[0] || a[1] - b[1])
export const cellOf = (step: number, lane: number, v: number, hand = 0, len = 0): Cell =>
  (len ? [step, lane, v, hand, len] : hand ? [step, lane, v, hand] : [step, lane, v])
const moved = (c: Cell, step: number): Cell => cellOf(step, c[1], c[2], c[3], c[4])
const withVelocity = (c: Cell, v: number): Cell => cellOf(c[0], c[1], v, c[3], c[4])

/** Pose la case, ou la retire si la même nuance y est déjà ; une autre nuance la remplace. */
export function toggleCell(notes: Cell[], step: number, lane: number, velocity: number): Cell[] {
  const i = notes.findIndex(c => c[0] === step && c[1] === lane)
  if (i < 0) return sorted([...notes, [step, lane, velocity]])
  if (dynamicOf(notes[i][2]) === dynamicOf(velocity)) return notes.filter((_, j) => j !== i)
  return notes.map((c, j) => (j === i ? withVelocity(c, velocity) : c))
}

/** Pinceau : pose (velocity) ou efface (null) sans jamais commuter. */
export function paintCell(notes: Cell[], step: number, lane: number, velocity: number | null): Cell[] {
  const i = notes.findIndex(c => c[0] === step && c[1] === lane)
  if (velocity === null) return i < 0 ? notes : notes.filter((_, j) => j !== i)
  if (i >= 0 && notes[i][2] === velocity) return notes
  return sorted([...notes.filter((_, j) => j !== i), i >= 0 ? withVelocity(notes[i], velocity) : [step, lane, velocity]])
}

/** Change la main d'une note ; revenir à la main de la note de partage retire le choix. */
export function flipHand(notes: Cell[], step: number, lane: number, split: number): Cell[] {
  const i = notes.findIndex(c => c[0] === step && c[1] === lane)
  if (i < 0) return notes
  const c = notes[i]
  const auto = lane >= split ? 2 : 1
  const next = (c[3] || auto) === 2 ? 1 : 2
  return notes.map((x, j) => (j === i ? cellOf(c[0], c[1], c[2], next === auto ? 0 : next, c[4]) : x))
}

/**
 * Tenue : la note précédente de la colonne dure jusqu'à la case touchée comprise ; toucher une note tenue lui rend sa durée
 * automatique.
 */
export function holdTo(notes: Cell[], step: number, lane: number): Cell[] {
  const at = notes.findIndex(c => c[0] === step && c[1] === lane)
  if (at >= 0) return notes[at][4] ? notes.map((c, j) => (j === at ? cellOf(c[0], c[1], c[2], c[3]) : c)) : notes
  let i = -1
  notes.forEach((c, j) => { if (c[1] === lane && c[0] < step && (i < 0 || c[0] > notes[i][0])) i = j })
  if (i < 0) return notes
  const c = notes[i]
  return notes.map((x, j) => (j === i ? cellOf(c[0], c[1], c[2], c[3], step - c[0] + 1) : x))
}

/** Cases recouvertes par les notes tenues, clés `pas:colonne`. */
export function heldCells(notes: Cell[]): Set<string> {
  const out = new Set<string>()
  for (const [s, lane, , , len] of notes) for (let k = 1; k < (len ?? 0); k++) out.add(`${s + k}:${lane}`)
  return out
}

export function cellsOfBar(notes: Cell[], bar: number, perBar: number): Cell[] {
  const from = bar * perBar
  return notes.filter(c => c[0] >= from && c[0] < from + perBar)
}

/** Insère une copie de la mesure `bar` juste après elle. */
export function duplicateBar(notes: Cell[], bar: number, perBar: number): Cell[] {
  const end = (bar + 1) * perBar
  const shifted = notes.map(c => (c[0] >= end ? moved(c, c[0] + perBar) : c))
  return sorted([...shifted, ...cellsOfBar(notes, bar, perBar).map(c => moved(c, c[0] + perBar))])
}

export function clearBar(notes: Cell[], bar: number, perBar: number): Cell[] {
  return notes.filter(c => c[0] < bar * perBar || c[0] >= (bar + 1) * perBar)
}

export function deleteBar(notes: Cell[], bar: number, perBar: number): Cell[] {
  return clearBar(notes, bar, perBar).map(c => (c[0] >= (bar + 1) * perBar ? moved(c, c[0] - perBar) : c))
}

/** Change la grille (doubles croches ou triolets) en gardant chaque note au plus près de sa place. */
export function regrid(notes: Cell[], from: number, to: number): Cell[] {
  const out = new Map<string, Cell>()
  for (const c of notes) {
    const step = Math.floor(c[0] / from) * to + Math.round(((c[0] % from) * to) / from)
    out.set(`${step}:${c[1]}`, cellOf(step, c[1], c[2], c[3], c[4] && Math.max(1, Math.round((c[4] * to) / from))))
  }
  return sorted([...out.values()])
}

/** Nouvelle mesure de temps : chaque mesure garde ses premiers temps, les notes au-delà sont retirées. */
export function rebar(notes: Cell[], spb: number, fromBeats: number, toBeats: number): Cell[] {
  const out: Cell[] = []
  for (const c of notes) {
    const bar = Math.floor(c[0] / (fromBeats * spb))
    const inBar = c[0] % (fromBeats * spb)
    if (inBar < toBeats * spb) out.push(moved(c, bar * toBeats * spb + inBar))
  }
  return sorted(out)
}

/** Rythme de départ : charley sur chaque croche, grosse caisse sur 1 (et 3), caisse claire sur les temps pairs. */
export function starterBeat(d: Pick<Draft, 'beats_per_bar' | 'steps_per_beat' | 'bars'>): Cell[] {
  const cells: Cell[] = []
  const perBar = stepsPerBar(d)
  const half = d.steps_per_beat === 4 ? 2 : d.steps_per_beat
  for (let bar = 0; bar < d.bars; bar++) {
    for (let beat = 0; beat < d.beats_per_bar; beat++) {
      const s = bar * perBar + beat * d.steps_per_beat
      cells.push([s, 1, beat === 0 ? 110 : 90])
      if (half < d.steps_per_beat) cells.push([s + half, 1, 80])
      if (beat % 2 === 1) cells.push([s, 3, 110])
      else if (beat === 0 || (beat === 2 && d.beats_per_bar >= 4)) cells.push([s, 8, 110])
    }
  }
  return sorted(cells)
}

/** Tempo tapé : moyenne des derniers intervalles, null tant qu'il n'y a pas deux appuis récents. */
export function tapTempo(taps: number[]): number | null {
  const recent = taps.slice(-5)
  if (recent.length < 2) return null
  const gaps = recent.slice(1).map((t, i) => t - recent[i]).filter(g => g > 150 && g < 2000)
  if (!gaps.length) return null
  const bpm = 60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)
  return Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, bpm)))
}

/** La composition au format du lecteur : mêmes pistes, membres, sections de 4 mesures. */
export function toSheetNotes(d: Draft & { id?: number }, barsLabel = (a: number, b: number) => `Bars ${a}–${b}`): SheetNotes {
  const step = stepSeconds(d)
  const perBar = stepsPerBar(d)
  const duration = d.bars * perBar * step
  const instrument = d.instrument && isPitched(d.instrument) ? d.instrument : 'batterie'
  const notes: NoteRow[] = instrument !== 'batterie'
    ? pitchedRows(d.notes, PITCHED[instrument], step, perBar, d.bars * perBar)
    : d.notes
      .filter(([, lane]) => lane >= 0 && lane < LANES.length)
      .map(([s, lane, v]) => [Math.round(s * step * 1000) / 1000, 0.1, LANE_PITCH[lane], v, LANE_LIMB[lane] === 'RH' || LANE_LIMB[lane] === 'RF' ? 1 : 0, 1,
        LANE_ELEMENT[lane], LANE_LIMB[lane]])
  const sections: [number, string][] = []
  if (d.bars > 4) {
    for (let bar = 0; bar < d.bars; bar += 4) {
      sections.push([Math.round(bar * perBar * step * 1000) / 1000, barsLabel(bar + 1, Math.min(d.bars, bar + 4))])
    }
  }
  return {
    id: d.id ?? 0, title: d.title, composer: null, instrument, duration, bpm: d.bpm,
    time_signature: `${d.beats_per_bar}/4`, sections, tempos: [[0, d.bpm]], notes, full: true, sound: d.sound ?? null,
  }
}
