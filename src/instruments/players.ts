import { DrumPlayer } from '../lib/drums'
import type { Hit, SheetNotes } from '../lib/practice'
import type { Note } from './common/notes'
import { NotePlayer, type SampleBank } from './common/player'
import { GUITAR_BANK } from './guitar/sounds'
import type { PitchedKey } from './index'
import { soundingEnd } from './piano/model'
import { PIANO_BANK } from './piano/sounds'
import { VIOLIN_BANK } from './violin/sounds'

export type Player = DrumPlayer | NotePlayer

const BANKS: Record<PitchedKey, SampleBank> = { piano: PIANO_BANK, guitare: GUITAR_BANK, violon: VIOLIN_BANK }

/** Lecteur du bon instrument ; l'accompagnement des instruments à hauteur est joué au piano. */
export function createPlayer(key: PitchedKey | null, data: SheetNotes, notes: Note[], hits: Hit[], beats: number[]): Player {
  if (!key) return new DrumPlayer(hits, beats)
  const pedals = key === 'piano' ? data.pedals ?? [] : []
  return new NotePlayer(notes, beats, BANKS[key], PIANO_BANK, pedals.length ? n => soundingEnd(n, pedals) : undefined)
}

/** Lecteur vide de l'éditeur, nourri ensuite par `update`. */
export function editorPlayer(key: PitchedKey | null): Player {
  return key ? new NotePlayer([], [], BANKS[key], PIANO_BANK) : new DrumPlayer([], [])
}
