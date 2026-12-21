import { writeMidi, type MidiEvent } from 'midi-file'
import { toSheetNotes, type Draft } from '../lib/compose.ts'

const PPQ = 480
const DRUM_CHANNEL = 9

/** Fichier MIDI (type 0) d'un morceau de l'éditeur : tempo, mesure, une note par case, batterie sur le canal 10. */
export function compositionMidi(d: Draft): Uint8Array {
  const sheet = toSheetNotes(d)
  const channel = sheet.instrument === 'batterie' ? DRUM_CHANNEL : 0
  const tick = (s: number) => Math.round((s * d.bpm / 60) * PPQ)
  const timed: { at: number; on: boolean; pitch: number; velocity: number }[] = []
  for (const [t, len, pitch, velocity] of sheet.notes) {
    timed.push({ at: tick(t), on: true, pitch, velocity: Math.max(1, Math.min(127, velocity)) })
    timed.push({ at: tick(t) + Math.max(1, tick(len)), on: false, pitch, velocity: 0 })
  }
  timed.sort((a, b) => a.at - b.at || Number(a.on) - Number(b.on))
  const events: MidiEvent[] = [
    { deltaTime: 0, meta: true, type: 'trackName', text: d.title },
    { deltaTime: 0, meta: true, type: 'setTempo', microsecondsPerBeat: Math.round(60_000_000 / d.bpm) },
    { deltaTime: 0, meta: true, type: 'timeSignature', numerator: d.beats_per_bar, denominator: 4, metronome: 24, thirtyseconds: 8 },
  ]
  let last = 0
  for (const e of timed) {
    events.push({ deltaTime: e.at - last, channel, type: e.on ? 'noteOn' : 'noteOff', noteNumber: e.pitch, velocity: e.velocity })
    last = e.at
  }
  events.push({ deltaTime: 0, meta: true, type: 'endOfTrack' })
  return new Uint8Array(writeMidi({ header: { format: 0, numTracks: 1, ticksPerBeat: PPQ }, tracks: [events] }))
}
