import type { Key } from '../lib/i18n.ts'
import { soundingEnd } from '../instruments/piano/model.ts'
import type { SheetNotes } from '../lib/practice.ts'

/** Instruments d'accompagnement, un volume chacun ; les quatre premiers sont aussi ceux des pistes d'une composition. */
export const BACKING_KEYS = ['batterie', 'piano', 'guitare', 'violon', 'basse', 'vents', 'synthe'] as const
export type BackingKey = (typeof BACKING_KEYS)[number]

export const BACKING_LABELS: Record<BackingKey, Key> = {
  batterie: 'instrument.batterie', piano: 'instrument.piano', guitare: 'instrument.guitare', violon: 'backing.strings',
  basse: 'backing.bass', vents: 'backing.winds', synthe: 'backing.synth',
}

export interface BackingNote { t: number; d: number; pitch: number; velocity: number }
/** Notes d'un instrument sur un même son (`src/backing/sounds.ts`). */
export interface BackingTrack { key: BackingKey; sound: string; notes: BackingNote[] }

/** Réglage de l'élève, en pour cent : `backing` pour tous, `mix` pour les instruments réglés à part (0 = coupé). */
export interface Mix { backing: number; mix: Partial<Record<BackingKey, number>> }

export const DEFAULT_BACKING = 30
export const VOLUME_STEP = 5
export const SILENT: Mix = { backing: 0, mix: {} }
export const FULL: Mix = { backing: 100, mix: {} }

export function volumeOf(m: Mix, key: string): number {
  return m.mix[key as BackingKey] ?? m.backing
}

/** Le curseur commun reprend la main sur tous les instruments, sauf ceux que l'élève a coupés. */
export function setAll(m: Mix, backing: number): Mix {
  return { backing, mix: Object.fromEntries(Object.entries(m.mix).filter(([, v]) => v === 0)) }
}

export function setOne(m: Mix, key: BackingKey, volume: number): Mix {
  return { ...m, mix: { ...m.mix, [key]: volume } }
}

export function readMix(backing: unknown, mix: unknown): Mix {
  const ok = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 100
  const entries = Object.entries(typeof mix === 'object' && mix ? mix : {})
  return {
    backing: ok(backing) ? backing : DEFAULT_BACKING,
    mix: Object.fromEntries(entries.filter(([k, v]) => (BACKING_KEYS as readonly string[]).includes(k) && ok(v))),
  }
}

/** Programme donné par l'API aux percussions (canal 10 du MIDI). */
const PERCUSSION = 128

/** Programme General MIDI → instrument et son ; les bruitages (112 et plus) ne se jouent pas. */
const PROGRAMS: [upTo: number, key: BackingKey, sound: string][] = [
  [3, 'piano', 'grand'], [5, 'piano', 'electric'], [7, 'piano', 'harpsichord'], [15, 'piano', 'electric'],
  [23, 'synthe', 'organ'], [24, 'guitare', 'nylon'], [25, 'guitare', 'steel'], [31, 'guitare', 'electric'], [39, 'basse', 'bass'],
  [44, 'violon', 'strings'], [45, 'violon', 'pizzicato'], [46, 'violon', 'nylon'], [47, 'violon', 'bass'], [55, 'violon', 'strings'],
  [63, 'vents', 'brass'], [71, 'vents', 'reed'], [79, 'vents', 'flute'], [87, 'synthe', 'lead'], [103, 'violon', 'strings'],
  [111, 'guitare', 'steel'],
]

export function voiceOf(program: number): { key: BackingKey; sound: string } | null {
  if (program === PERCUSSION) return { key: 'batterie', sound: 'standard' }
  const hit = PROGRAMS.find(([upTo]) => program <= upTo)
  return hit ? { key: hit[1], sound: hit[2] } : null
}

const DOUBLE = 0.03
const LOUD = 100
const MAX_BOOST = 2.5

/** Même note doublée par plusieurs voix : une seule suffit (la plus forte, tenue jusqu'à la plus longue). */
function merged(notes: BackingNote[]): BackingNote[] {
  const last = new Map<number, BackingNote>()
  const out: BackingNote[] = []
  for (const n of notes) {
    const twin = last.get(n.pitch)
    if (twin && n.t - twin.t < DOUBLE) {
      twin.velocity = Math.max(twin.velocity, n.velocity)
      twin.d = Math.max(twin.d, n.d)
      continue
    }
    const copy = { ...n }
    last.set(n.pitch, copy)
    out.push(copy)
  }
  return out
}

/** Une piste enregistrée tout bas est remontée : à 100 %, elle s'entend autant que l'instrument de l'élève. */
function leveled(notes: BackingNote[]): BackingNote[] {
  const sorted = notes.map(n => n.velocity).sort((a, b) => a - b)
  const gain = Math.min(MAX_BOOST, LOUD / Math.max(1, sorted[Math.floor(sorted.length * 0.9)]))
  return notes.map(n => ({ ...n, velocity: Math.min(127, n.velocity * gain) }))
}

const track = (key: BackingKey, sound: string, notes: BackingNote[]): BackingTrack =>
  ({ key, sound, notes: leveled(merged(notes.sort((a, b) => a.t - b.t))) })

/**
 * Accompagnement d'une partition : ses notes hors de la partie de l'élève, un son par groupe. Une note sans programme
 * (partition gardée hors ligne) se joue au piano, sauf à la batterie où elle peut n'être qu'un repère de tempo muet.
 */
export function backingOf({ instrument, notes, pedals }: Pick<SheetNotes, 'instrument' | 'notes' | 'pedals'>): BackingTrack[] {
  const groups = new Map<string, BackingTrack>()
  for (const [t, d, pitch, velocity, , role, program] of notes) {
    if (role === 1 || (instrument === 'batterie' && typeof program !== 'number')) continue
    const voice = voiceOf(typeof program === 'number' ? program : 0)
    if (!voice) continue
    const id = `${voice.key}-${voice.sound}`
    const group = groups.get(id) ?? { ...voice, notes: [] }
    groups.set(id, group)
    group.notes.push({ t, d: voice.key === 'piano' && pedals ? soundingEnd({ t, d }, pedals) - t : d, pitch, velocity })
  }
  return [...groups.values()].map(g => track(g.key, g.sound, g.notes))
}

/** Une autre piste d'une composition, en accompagnement de celle de l'élève. `sound` : son de l'instrument. */
export function trackBacking(sheet: SheetNotes, sound: string): BackingTrack {
  return track(sheet.instrument as BackingKey, sound, sheet.notes.map(([t, d, pitch, velocity]) => ({ t, d, pitch, velocity })))
}

/** Instruments présents, dans l'ordre d'affichage. */
export function keysOf(tracks: { key: string }[]): BackingKey[] {
  return BACKING_KEYS.filter(k => tracks.some(t => t.key === k))
}
