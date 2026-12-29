import { backingOf, trackBacking, type BackingTrack } from '../backing/model'
import { DrumPlayer } from '../lib/drums'
import type { Hit, SheetNotes } from '../lib/practice'
import { soundOf } from '../sounds/registry'
import type { Note } from './common/notes'
import { NotePlayer } from './common/player'
import type { SampleBank } from './common/sampler'
import { GUITAR_SOUNDS } from './guitar/sounds'
import { isInstrument, type PitchedKey } from './index'
import { soundingEnd } from './piano/model'
import { PIANO_SOUNDS } from './piano/sounds'
import { VIOLIN_SOUNDS } from './violin/sounds'

export type Player = DrumPlayer | NotePlayer

const SOUNDS: Record<PitchedKey, Record<string, SampleBank>> = { piano: PIANO_SOUNDS, guitare: GUITAR_SOUNDS, violon: VIOLIN_SOUNDS }

const bankOf = (key: PitchedKey, sound?: string | null) => SOUNDS[key][soundOf(key, sound)]

/** Ce qui accompagne une partition : ses propres voix de fond, et les autres pistes de sa composition. */
export function accompaniment(data: SheetNotes, others: SheetNotes[] = []): BackingTrack[] {
  return [...backingOf(data.notes), ...others.flatMap(s => (isInstrument(s.instrument) ? [trackBacking(s, soundOf(s.instrument, s.sound))] : []))]
}

/** Lecteur du bon instrument et du bon son, avec son accompagnement (`others` : les autres pistes de la composition). */
export function createPlayer(key: PitchedKey | null, data: SheetNotes, notes: Note[], hits: Hit[], beats: number[], others?: SheetNotes[]): Player {
  const backing = accompaniment(data, others)
  if (!key) return new DrumPlayer(hits, beats, soundOf('batterie', data.sound), backing)
  const pedals = key === 'piano' ? data.pedals ?? [] : []
  return new NotePlayer(notes, beats, bankOf(key, data.sound), backing, pedals.length ? n => soundingEnd(n, pedals) : undefined)
}

/** Lecteur d'une seule piste, sans accompagnement. */
export function trackPlayer(key: PitchedKey | null, notes: Note[], hits: Hit[], beats: number[], sound?: string | null): Player {
  if (!key) return new DrumPlayer(hits, beats, soundOf('batterie', sound))
  return new NotePlayer(notes, beats, bankOf(key, sound))
}

/** Lecteur vide de l'éditeur, nourri ensuite par `update`. */
export const editorPlayer = (key: PitchedKey | null, sound?: string | null): Player => trackPlayer(key, [], [], [], sound)

/** Change de son sans arrêter la lecture. */
export function changeSound(player: Player, key: PitchedKey | null, sound: string | null): Promise<void> {
  return player instanceof DrumPlayer ? player.setKit(soundOf('batterie', sound)) : player.setBank(bankOf(key ?? 'piano', sound))
}
