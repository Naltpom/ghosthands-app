import type { Key } from './i18n.ts'
import { STANDARD } from './palettes.ts'

export type Limb = 'LH' | 'RH' | 'LF' | 'RF'
/** [t, d, hauteur, vélocité, main, rôle, élément de batterie ou placement (autres instruments), membre].
 * Accompagnement (rôle 0) : la 7e case est son programme General MIDI, 128 pour les percussions. */
export type NoteRow = [number, number, number, number, number, number, (string | number | number[])?, string?]

export interface SheetNotes {
  id: number
  piece_slug?: string
  title: string
  composer: string | null
  instrument: string
  duration: number
  full_duration?: number
  /** Morceau offert du jour : entier pour tous aujourd'hui. */
  free_today?: boolean
  ad_until?: string | null
  bpm: number | null
  time_signature?: string
  sections?: [number, string][]
  tempos?: [number, number][]
  notes: NoteRow[]
  full: boolean
  /** Image carrée et photo de fond d'une composition (chemins de l'API). */
  image?: string | null
  background?: string | null
  /** Piano : {RH, LH: [[t, lo, hi]]} ; guitare et violon : [[t, position]]. */
  hands?: Record<string, [number, number, number][]> | [number, number][]
  strings?: number[]
  /** Piano : pédale de résonance [[t0, t1]]. */
  pedals?: [number, number][]
  level?: number | null
  /** Son de la vidéo (chemin sur l'API) : complet si `full`, sinon l'extrait. */
  audio?: string | null
  videos?: Video[]
  /** Décor de la vidéo parcours du morceau, repris par la glissade. */
  decor?: string | null
  /** Son choisi par l'auteur d'une composition (src/sounds/registry.ts) ; absent = son par défaut. */
  sound?: string | null
}

export interface Video { platform: 'instagram' | 'youtube' | 'tiktok' | 'facebook' | 'other'; url: string }

export interface Hit { t: number; lane: number; limb: Limb; pitch: number; velocity: number }

export const LIMBS: Limb[] = ['LH', 'RH', 'LF', 'RF']
export const LIMB_COLORS: Record<Limb, string> = { ...STANDARD.limbs }

export const LANES = ['HH pedal', 'Hi-hat', 'Crash', 'Snare', 'Tom 1', 'Tom 2', 'Floor', 'Ride', 'Kick'] as const

const ELEMENT_LANE: Record<string, number> = {
  charleston_pied: 0, charleston: 1, charleston_ouvert: 1, charleston_mi_ouvert: 1, crash: 2, caisse_claire: 3,
  tom_aigu: 4, tom_medium: 5, tom_basse: 6, ride: 7, grosse_caisse: 8,
}
const PITCH_LANE: Record<number, number> = {
  44: 0, 42: 1, 46: 1, 49: 2, 57: 2, 38: 3, 40: 3, 37: 3, 48: 4, 50: 4, 47: 5, 45: 5, 43: 6, 41: 6, 51: 7, 59: 7,
  36: 8, 35: 8,
}

export function laneOf(row: NoteRow): number | null {
  const element = row[6]
  if (typeof element === 'string' && element in ELEMENT_LANE) return ELEMENT_LANE[element]
  return PITCH_LANE[row[2]] ?? null
}

export function limbOf(row: NoteRow): Limb {
  const limb = row[7]
  if (limb === 'LH' || limb === 'RH' || limb === 'LF' || limb === 'RF') return limb
  const lane = laneOf(row)
  if (lane === 8) return 'RF'
  if (lane === 0) return 'LF'
  return row[4] === 1 ? 'RH' : 'LH'
}

export function buildHits(notes: NoteRow[]): Hit[] {
  const hits: Hit[] = []
  for (const row of notes) {
    if (row[5] !== 1) continue
    const lane = laneOf(row)
    if (lane === null) continue
    hits.push({ t: row[0], lane, limb: limbOf(row), pitch: row[2], velocity: row[3] })
  }
  return hits.sort((a, b) => a.t - b.t)
}

export type Mode = 'all' | 'hands' | 'feet' | Limb
export const MODES: { id: Mode; label: Key }[] = [
  { id: 'all', label: 'mode.all' }, { id: 'hands', label: 'mode.hands' }, { id: 'feet', label: 'mode.feet' },
  { id: 'LH', label: 'limb.LH' }, { id: 'RH', label: 'limb.RH' }, { id: 'LF', label: 'limb.LF' }, { id: 'RF', label: 'limb.RF' },
]

export function limbsFor(mode: Mode): Limb[] {
  if (mode === 'all') return LIMBS
  if (mode === 'hands') return ['LH', 'RH']
  if (mode === 'feet') return ['LF', 'RF']
  return [mode]
}

export function countByLimb(hits: Hit[]): Record<Limb, number> {
  const out: Record<Limb, number> = { LH: 0, RH: 0, LF: 0, RF: 0 }
  for (const h of hits) out[h.limb]++
  return out
}

/** Index du premier coup à t ou après (recherche dichotomique). */
export function firstAt(hits: { t: number }[], t: number): number {
  let lo = 0
  let hi = hits.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (hits[mid].t < t) lo = mid + 1
    else hi = mid
  }
  return lo
}

export function baseBpm(data: Pick<SheetNotes, 'bpm' | 'tempos'>): number {
  return data.bpm ?? data.tempos?.[0]?.[1] ?? 120
}

/** Temps des battements du morceau (secondes du morceau), d'après les changements de tempo. */
export function beatTimes(data: Pick<SheetNotes, 'bpm' | 'tempos' | 'duration'>): number[] {
  const tempos = data.tempos?.length ? data.tempos : [[0, baseBpm(data)] as [number, number]]
  const beats: number[] = []
  for (let i = 0; i < tempos.length; i++) {
    const [start, bpm] = tempos[i]
    const end = i + 1 < tempos.length ? tempos[i + 1][0] : data.duration
    const step = 60 / bpm
    for (let t = start; t < end - 1e-6 && beats.length < 20000; t += step) beats.push(Math.round(t * 1000) / 1000)
  }
  return beats
}

export interface Section { name: string; start: number; end: number }

export function sectionsOf(data: Pick<SheetNotes, 'sections' | 'duration'>): Section[] {
  const raw = (data.sections ?? []).filter(([t]) => t < data.duration)
  if (!raw.length) return [{ name: 'Whole song', start: 0, end: data.duration }]
  const intro: [number, string] = [0, 'Intro']
  const list = raw[0][0] <= 0.5 ? raw : raw[0][1] === 'Intro' ? [intro, ...raw.slice(1)] : [intro, ...raw]
  return list.map(([start, name], i) => ({ name: name || `Part ${i + 1}`, start, end: i + 1 < list.length ? list[i + 1][0] : data.duration }))
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export const MIN_PCT = 10
export const MAX_PCT = 190
export const PCT_STEP = 5

/** Pourcentage du tempo d'origine, entier entre MIN_PCT et MAX_PCT. */
export function clampPct(pct: number): number {
  return Math.round(Math.min(MAX_PCT, Math.max(MIN_PCT, pct)))
}

/** Valeur la plus proche d'une position sur une barre (0 à gauche, 1 à droite), par pas de `step`. */
export function stepAt(fraction: number, min: number, max: number, step: number): number {
  'worklet'
  const f = Math.min(1, Math.max(0, fraction))
  return Math.round((min + f * (max - min)) / step) * step
}

export function bpmAt(base: number, pct: number): number {
  return Math.round((base * pct) / 100)
}

/** Instant visé sur la barre d'un morceau de `total` secondes, borné à la partie jouable `start`–`end`. */
export function seekTime(fraction: number, start: number, end: number, total: number): number {
  'worklet'
  const t = Math.min(1, Math.max(0, fraction)) * total
  return Math.min(end, Math.max(start, t))
}

/** Secondes réelles visibles sur la hauteur de la vue (piste et notes qui tombent), à 100 %. */
const SCROLL_SPAN = 2.5

/** Position quand on fait glisser la partition : vers le bas avance, vers le haut recule, les notes suivent le doigt. */
export function scrollTime(origin: number, dy: number, height: number, viewRate: number, start: number, end: number): number {
  'worklet'
  const t = origin + (dy / Math.max(height, 1)) * SCROLL_SPAN * Math.max(viewRate, 0.3)
  return Math.min(end, Math.max(start, t))
}

export function beatsPerBar(timeSignature?: string): number {
  const n = Number(timeSignature?.split('/')[0])
  return Number.isInteger(n) && n > 0 && n <= 16 ? n : 4
}
