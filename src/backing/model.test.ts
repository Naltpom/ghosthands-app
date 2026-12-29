import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { NoteRow, SheetNotes } from '../lib/practice.ts'
import { backingOf, keysOf, readMix, setAll, setOne, trackBacking, voiceOf, volumeOf } from './model.ts'

const fond = (t: number, pitch: number, velocity: number, program?: number, d = 1): NoteRow =>
  (program === undefined ? [t, d, pitch, velocity, 0, 0] : [t, d, pitch, velocity, 0, 0, program])

const violin = (notes: NoteRow[]) => backingOf({ instrument: 'violon', notes })

test('the student part is never in the backing, each program gets its instrument', () => {
  const rows: NoteRow[] = [[0, 0.1, 38, 90, 1, 1, 'caisse_claire', 'LH'], fond(1, 60, 100, 81), fond(0, 40, 100, 33), fond(0, 36, 100, 128), fond(0, 60, 100, 122)]
  const tracks = backingOf({ instrument: 'batterie', notes: rows })
  assert.deepEqual(tracks.map(t => `${t.key}/${t.sound}`), ['synthe/lead', 'basse/bass', 'batterie/standard'])
  assert.deepEqual(keysOf(tracks.map(t => t.key)), ['batterie', 'basse', 'synthe'])
})

test('without a program the backing plays on the piano, except for drums', () => {
  assert.deepEqual(violin([fond(0, 60, 100)]).map(t => t.key), ['piano'])
  assert.deepEqual(backingOf({ instrument: 'batterie', notes: [fond(0, 60, 100)] }), [])
})

test('the pedal holds the piano backing', () => {
  assert.equal(backingOf({ instrument: 'piano', notes: [fond(0, 60, 100, 0)], pedals: [[0.5, 4]] })[0].notes[0].d, 4)
})

test('doubled notes are merged and a quiet track is raised, within limits', () => {
  const [strings] = violin([fond(0, 60, 50, 48), fond(0.01, 60, 40, 49, 3), fond(1, 60, 50, 48)])
  assert.deepEqual(strings.notes, [{ t: 0, d: 3, pitch: 60, velocity: 100 }, { t: 1, d: 1, pitch: 60, velocity: 100 }])
  assert.equal(violin([fond(0, 60, 10, 48)])[0].notes[0].velocity, 25)
})

test('every program below the sound effects has a voice', () => {
  for (let p = 0; p < 112; p++) assert.ok(voiceOf(p), String(p))
  assert.equal(voiceOf(127), null)
})

test('another track of a composition', () => {
  const t = trackBacking({ instrument: 'piano', notes: [[0, 1, 60, 100, 1, 1]] } as unknown as SheetNotes, 'grand')
  assert.deepEqual([t.key, t.sound, t.notes.length], ['piano', 'grand', 1])
})

test('volumes: 30 by default, the common slider keeps muted instruments muted', () => {
  const m = setOne(setOne(readMix(undefined, undefined), 'basse', 0), 'piano', 80)
  assert.deepEqual(['piano', 'basse', 'violon'].map(k => volumeOf(m, k)), [80, 0, 30])
  const all = setAll(m, 50)
  assert.deepEqual(['piano', 'basse', 'violon'].map(k => volumeOf(all, k)), [50, 0, 50])
})
