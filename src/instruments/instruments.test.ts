import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { NoteRow } from '../lib/practice.ts'
import { chords } from './common/notes.ts'
import { guitarNotes } from './guitar/model.ts'
import { cameraTrack, handId, handIndex, isBlack, keyPos, MIN_KEYS, pianistsOf, pianoModes, pianoNotes, pianoParts, soundingEnd } from './piano/model.ts'
import { fingerAt, heldDurations, stopAt } from './strings/model.ts'
import { violinNotes } from './violin/model.ts'

test('piano keys: whites are whole steps, blacks sit between', () => {
  assert.equal(keyPos(60), 35)
  assert.equal(keyPos(62), 36)
  assert.equal(keyPos(61), 35.5)
  assert.ok(isBlack(61) && !isBlack(64) && !isBlack(65))
})

test('piano notes: hand from the API, finger kept, backing flagged', () => {
  const rows: NoteRow[] = [[0, 0.5, 73, 68, 1, 1, [3]], [0, 1, 49, 60, 0, 1], [0.2, 0.5, 40, 50, 0, 0]]
  const notes = pianoNotes(rows)
  assert.deepEqual(notes.map(n => [n.pitch, n.part, n.place[0], n.backing]), [[49, 'LH', 0, false], [73, 'RH', 3, false], [40, 'LH', 0, true]])
})

test('piano with several pianists: one part per hand, a mode per pianist', () => {
  const rows: NoteRow[] = [[0, 1, 40, 60, 0, 1], [0, 1, 70, 60, 1, 1], [0, 1, 30, 60, 2, 1], [0, 1, 90, 60, 3, 1]]
  const notes = pianoNotes(rows)
  assert.deepEqual(notes.map(n => n.part), ['LH2', 'LH', 'RH', 'RH2'])
  assert.equal(pianistsOf(notes), 2)
  assert.equal(pianistsOf(pianoNotes(rows.slice(0, 2))), 1)
  assert.deepEqual(pianoParts(2).map(p => [p.id, p.label, p.params?.n]), [['LH', 'hand.LHn', 1], ['RH', 'hand.RHn', 1], ['LH2', 'hand.LHn', 2], ['RH2', 'hand.RHn', 2]])
  const modes = pianoModes(2)
  assert.deepEqual(modes.slice(0, 3).map(m => [m.id, m.parts]), [['all', ['LH', 'RH', 'LH2', 'RH2']], ['pianist1', ['LH', 'RH']], ['pianist2', ['LH2', 'RH2']]])
  assert.deepEqual(pianoModes(1).map(m => m.id), ['all', 'LH', 'RH'])
  assert.deepEqual([0, 1, 2, 5].map(handId), ['LH', 'RH', 'LH2', 'RH3'])
  assert.deepEqual(['LH', 'RH2', 'violin'].map(handIndex), [0, 3, -1])
})

test('piano pedal holds a note until it is lifted', () => {
  assert.equal(soundingEnd({ t: 1, d: 0.5 }, [[1, 3]]), 3)
  assert.equal(soundingEnd({ t: 1, d: 0.5 }, [[2, 3]]), 1.5)
})

test('piano camera frames the coming notes with at least 21 keys', () => {
  const notes = pianoNotes([[0, 0.5, 60, 80, 1, 1], [5, 0.5, 96, 80, 1, 1], [5, 0.5, 36, 80, 0, 1]])
  const cam = cameraTrack(notes, 6)
  const at = (t: number) => cam.find(c => c[0] >= t)!
  assert.ok(at(0)[2] - at(0)[1] >= MIN_KEYS - 0.01)
  assert.ok(at(0)[1] <= keyPos(60) && at(0)[2] >= keyPos(60) + 1)
  assert.ok(at(5)[1] <= keyPos(36) + 0.5 && at(5)[2] >= keyPos(96))
})

test('piano camera never crops a note it is about to play when hands jump', () => {
  const rows: [number, number, number, number, number, number][] = []
  for (let k = 0; k < 16; k++) rows.push([k * 0.5, 0.25, k % 4 < 2 ? 36 : 96, 80, k % 4 < 2 ? 0 : 1, 1])
  const notes = pianoNotes(rows)
  const cam = cameraTrack(notes, 8)
  for (const n of notes) {
    const [, lo, hi] = cam.find(c => c[0] >= n.t)!
    assert.ok(lo <= keyPos(n.pitch) && hi >= keyPos(n.pitch) + 1, `note ${n.pitch} at ${n.t}`)
  }
})

test('guitar: API placement kept, otherwise one string per chord note', () => {
  const notes = guitarNotes([
    [0, 1, 52, 54, 0, 1, [5, 7, 4, 0]],
    [1, 1, 64, 70, 1, 1], [1, 1, 59, 70, 1, 1], [1, 1, 55, 70, 0, 1],
  ])
  assert.deepEqual(notes[0].place, [4, 7, 4, 1])
  const chord = notes.slice(1)
  assert.equal(new Set(chord.map(n => n.place[0])).size, 3)
  for (const n of chord) assert.equal([64, 59, 55, 50, 45, 40][n.place[0]] + n.place[1], n.pitch)
})

test('violin: first-position fingers and alternating bows when missing', () => {
  const notes = violinNotes([[0, 0.5, 62, 70, 1, 1, [0, 7, 4, 1, 1]], [0.5, 0.5, 69, 70, 1, 1], [1, 0.5, 71, 70, 1, 1], [5, 0.5, 64, 70, 1, 1]])
  assert.deepEqual(notes[0].place, [3, 7, 4, 1])
  assert.deepEqual(notes.slice(1).map(n => [n.place[0], n.place[1], n.place[2], n.place[3]]), [[1, 0, 0, -1], [1, 2, 1, 1], [2, 2, 1, 1]])
})

test('strings geometry: the 12th fret is the middle, fingers sit behind the fret', () => {
  assert.ok(Math.abs(stopAt(12) - 0.5) < 1e-9)
  assert.ok(fingerAt(3, true) < stopAt(3) && fingerAt(3, true) > stopAt(2))
  assert.equal(fingerAt(3, false), stopAt(3))
  assert.equal(chords([{ t: 0 }, { t: 0.01 }, { t: 0.5 }]).length, 2)
})

test('a finger leaves the string when the next note on it starts', () => {
  const notes = guitarNotes([[0, 2.5, 64, 70, 1, 1, [1, 0, 0, 4]], [0.5, 2.5, 66, 70, 1, 1, [1, 2, 1, 4]], [0.5, 1, 52, 70, 0, 1, [5, 7, 4, 1]]])
  assert.deepEqual(heldDurations(notes), [0.5, 1, 2.5])
})

test('editor cells hold until the next note of the same hand, like the API export', async () => {
  const { pitchedRows, pitchWindow, noteName } = await import('./compose.ts')
  const rows = pitchedRows([[0, 60, 90], [4, 64, 90], [8, 48, 80]], { split: 60 }, 0.15625, 16, 32)
  assert.deepEqual(rows.map(r => [r[2], r[4], r[1]]), [[60, 1, 0.625], [64, 1, 2.5], [48, 0, 2.5]])
  assert.deepEqual(pitchWindow({ range: [55, 103] }, 100), [92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103])
  assert.equal(noteName(60), 'C4')
})
