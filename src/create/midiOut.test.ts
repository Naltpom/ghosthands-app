import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compositionMidi } from './midiOut.ts'
import { readMidi } from './midi.ts'

test('an editor song exports to a MIDI file that reads back', () => {
  const bytes = compositionMidi({ title: 'Groove', bpm: 100, beats_per_bar: 4, steps_per_beat: 4, bars: 1,
    notes: [[0, 8, 96], [4, 3, 124], [8, 8, 96]] })
  const song = readMidi(bytes)
  assert.equal(song.bpm, 100)
  assert.equal(song.voices.length, 1)
  assert.ok(song.voices[0].drums)
  assert.deepEqual(song.voices[0].notes.map(n => [n.start, n.pitch]), [[0, 36], [1, 38], [2, 36]])
})

test('pitched songs keep their notes on channel 1', () => {
  const song = readMidi(compositionMidi({ instrument: 'piano', title: 'Tune', bpm: 120, beats_per_bar: 4, steps_per_beat: 4,
    bars: 1, notes: [[0, 60, 96], [4, 64, 96]] }))
  assert.ok(!song.voices[0].drums)
  assert.deepEqual(song.voices[0].notes.map(n => n.pitch), [60, 64])
})
