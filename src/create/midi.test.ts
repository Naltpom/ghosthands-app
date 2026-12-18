import { test } from 'node:test'
import assert from 'node:assert/strict'
import { writeMidi, type MidiEvent } from 'midi-file'
import { midiDraft, readMidi, suggest } from './midi.ts'

const PPQ = 480
type N = [number, number, number, number?]

/** Piste de notes `[début en noires, durée, note, canal]`. */
function track(name: string, notes: N[], program = 0, meta: MidiEvent[] = []): MidiEvent[] {
  const timed: [number, MidiEvent][] = []
  for (const [start, length, pitch, channel = 0] of notes) {
    timed.push([start * PPQ, { deltaTime: 0, type: 'noteOn', channel, noteNumber: pitch, velocity: 90 }])
    timed.push([(start + length) * PPQ, { deltaTime: 0, type: 'noteOff', channel, noteNumber: pitch, velocity: 0 }])
  }
  timed.sort((a, b) => a[0] - b[0] || (a[1].type === 'noteOff' ? -1 : 1))
  let last = 0
  const events: MidiEvent[] = [
    { deltaTime: 0, meta: true, type: 'trackName', text: name },
    ...meta,
    { deltaTime: 0, type: 'programChange', channel: notes[0]?.[3] ?? 0, programNumber: program },
  ]
  for (const [tick, e] of timed) { events.push({ ...e, deltaTime: Math.round(tick - last) }); last = tick }
  events.push({ deltaTime: 0, meta: true, type: 'endOfTrack' })
  return events
}

const tempo = (bpm: number, num = 4, den = 4): MidiEvent[] => [
  { deltaTime: 0, meta: true, type: 'setTempo', microsecondsPerBeat: Math.round(60_000_000 / bpm) },
  { deltaTime: 0, meta: true, type: 'timeSignature', numerator: num, denominator: den, metronome: 24, thirtyseconds: 8 },
]

const file = (tracks: MidiEvent[][], format: 0 | 1 = 1) =>
  writeMidi({ header: { format, numTracks: tracks.length, ticksPerBeat: PPQ }, tracks })

test('a two-track piano file gives one track per hand, with tempo, bar and held lengths', () => {
  const song = readMidi(file([
    track('Right', [[0, 1, 72], [1, 0.5, 74], [1.5, 0.5, 76]], 0, tempo(100, 3, 4)),
    track('Left', [[0, 3, 48], [3, 3, 55]]),
  ]))
  assert.equal(song.bpm, 100)
  assert.deepEqual(song.voices.map(v => [v.name, v.notes.length]), [['Right', 3], ['Left', 2]])
  const choice = suggest(song)!
  assert.deepEqual(choice, { instrument: 'piano', right: [0], left: [1] })
  const d = midiDraft(song, choice, 'Waltz')
  assert.equal(d.beats_per_bar, 3)
  assert.equal(d.steps_per_beat, 4)
  assert.equal(d.bars, 2)
  assert.deepEqual(d.notes, [[0, 48, 90, 0, 12], [0, 72, 90, 0, 4], [4, 74, 90, 0, 2], [6, 76, 90, 0, 2], [12, 55, 90, 0, 12]])
})

test('a hand crossing the split note keeps its hand; out-of-range notes move by octaves', () => {
  const song = readMidi(file([track('R', [[0, 1, 50]], 0, tempo(90)), track('L', [[0, 1, 64], [1, 1, 12]])]))
  const d = midiDraft(song, { instrument: 'piano', right: [0], left: [1] }, 'X')
  assert.deepEqual(d.notes, [[0, 50, 90, 2, 4], [0, 64, 90, 1, 4], [4, 24, 90, 0, 4]])
})

test('type 0 files split by channel; drums map to the grid lanes and leading empty bars are dropped', () => {
  const song = readMidi(file([track('All', [[8, 1, 36, 9], [8, 1, 42, 9], [9, 1, 38, 9], [9, 0.5, 81, 9], [8, 2, 60, 0]], 0, tempo(120))], 0))
  assert.deepEqual(song.voices.map(v => [v.drums, v.notes.length]), [[false, 1], [true, 4]])
  const d = midiDraft(song, { instrument: 'batterie', right: [1], left: [] }, 'Beat')
  assert.deepEqual(d.notes, [[0, 1, 90], [0, 8, 90], [4, 3, 90]])
  assert.equal(d.bars, 1)
})

test('triplets pick a three-step beat; guitar voices suggest the guitar', () => {
  const song = readMidi(file([track('Gtr', [[0, 1 / 3, 64], [1 / 3, 1 / 3, 67], [2 / 3, 1 / 3, 71]], 25, tempo(80))]))
  assert.deepEqual(suggest(song), { instrument: 'guitare', right: [0], left: [] })
  const d = midiDraft(song, suggest(song)!, 'Arp')
  assert.equal(d.steps_per_beat, 3)
  assert.deepEqual(d.notes.map(c => c[0]), [0, 1, 2])
})

test('track names win over pitch to tell the hands apart', () => {
  const song = readMidi(file([track('Piano Left', [[0, 1, 72]], 0, tempo(90)), track('Piano Right', [[0, 1, 60]])]))
  assert.deepEqual(suggest(song), { instrument: 'piano', right: [1], left: [0] })
})
