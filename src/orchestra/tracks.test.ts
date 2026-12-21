import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deleteBar, type Draft } from '../lib/compose.ts'
import { addTrack, mapTracks, MAX_TRACKS, removeTrack, setTrack, trackDraft, trackSheets, tracksOf } from './tracks.ts'

const song: Draft = { title: 'Duo', instrument: 'batterie', sound: null, bpm: 120, beats_per_bar: 4, steps_per_beat: 4, bars: 2, notes: [[0, 8, 96], [16, 3, 96]] }

test('the main track comes first and extra tracks follow', () => {
  const d = addTrack(song, 'piano')
  assert.deepEqual(tracksOf(d).map(t => t.instrument), ['batterie', 'piano'])
  const edited = setTrack(d, 1, { instrument: 'piano', sound: 'electric', notes: [[0, 60, 96]] })
  assert.deepEqual(edited.tracks, [{ instrument: 'piano', sound: 'electric', notes: [[0, 60, 96]] }])
  assert.deepEqual(edited.notes, song.notes)
  assert.equal(trackDraft(edited, 1).instrument, 'piano')
  assert.deepEqual(trackDraft(edited, 1).notes, [[0, 60, 96]])
})

test('removing the main track promotes the next one, never the last one', () => {
  const d = removeTrack(addTrack(song, 'violon'), 0)
  assert.equal(d.instrument, 'violon')
  assert.deepEqual(d.notes, [])
  assert.deepEqual(d.tracks, [])
  assert.equal(removeTrack(d, 0), d)
})

test('at most four tracks', () => {
  let d = song
  for (let i = 0; i < 6; i++) d = addTrack(d, 'piano')
  assert.equal(tracksOf(d).length, MAX_TRACKS)
})

test('bar edits apply to every track and each track gets its own sheet', () => {
  const d = mapTracks(setTrack(addTrack(song, 'piano'), 1, { instrument: 'piano', sound: null, notes: [[17, 60, 96]] }),
    n => deleteBar(n, 0, 16))
  assert.deepEqual(d.notes, [[0, 3, 96]])
  assert.deepEqual(d.tracks?.[0].notes, [[1, 60, 96]])
  const sheets = trackSheets({ ...d, bars: 1 })
  assert.deepEqual(sheets.map(s => s.instrument), ['batterie', 'piano'])
  assert.equal(sheets[0].duration, sheets[1].duration)
})
