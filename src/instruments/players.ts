import { DrumPlayer } from '../lib/drums'
import type { Hit, SheetNotes } from '../lib/practice'
import { soundOf } from '../sounds/registry'
import type { Note } from './common/notes'
import { NotePlayer, type SampleBank } from './common/player'
import { GUITAR_SOUNDS } from './guitar/sounds'
import type { PitchedKey } from './index'
import { soundingEnd } from './piano/model'
import { PIANO_SOUNDS } from './piano/sounds'
import { VIOLIN_SOUNDS } from './violin/sounds'

export type Player = DrumPlayer | NotePlayer

const SOUNDS: Record<PitchedKey, Record<string, SampleBank>> = { piano: PIANO_SOUNDS, guitare: GUITAR_SOUNDS, violon: VIOLIN_SOUNDS }
const BACKING = PIANO_SOUNDS.grand

const bankOf = (key: PitchedKey, sound?: string | null) => SOUNDS[key][soundOf(key, sound)]

/** Lecteur du bon instrument et du bon son ; l'accompagnement des instruments à hauteur est joué au piano. */
export function createPlayer(key: PitchedKey | null, data: SheetNotes, notes: Note[], hits: Hit[], beats: number[], sound?: string | null): Player {
  if (!key) return new DrumPlayer(hits, beats, soundOf('batterie', sound))
  const pedals = key === 'piano' ? data.pedals ?? [] : []
  return new NotePlayer(notes, beats, bankOf(key, sound), BACKING, pedals.length ? n => soundingEnd(n, pedals) : undefined)
}

/** Lecteur d'une piste de composition : pas d'accompagnement à décoder, chaque piste a le sien. */
export function trackPlayer(key: PitchedKey | null, notes: Note[], hits: Hit[], beats: number[], sound?: string | null): Player {
  if (!key) return new DrumPlayer(hits, beats, soundOf('batterie', sound))
  const bank = bankOf(key, sound)
  return new NotePlayer(notes, beats, bank, bank)
}

/** Lecteur vide de l'éditeur, nourri ensuite par `update`. */
export const editorPlayer = (key: PitchedKey | null, sound?: string | null): Player => trackPlayer(key, [], [], [], sound)

/** Change de son sans arrêter la lecture. */
export function changeSound(player: Player, key: PitchedKey | null, sound: string | null): Promise<void> {
  return player instanceof DrumPlayer ? player.setKit(soundOf('batterie', sound)) : player.setBank(bankOf(key ?? 'piano', sound))
}
