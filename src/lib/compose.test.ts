import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildHits } from './practice.ts'
import { pitchedRows } from '../instruments/compose.ts'
import { clearBar, deleteBar, duplicateBar, flipHand, heldCells, holdTo, paintCell, rebar, regrid, reviewState, starterBeat, tapTempo, toggleCell, toSheetNotes, type Cell } from './compose.ts'

test('toggle adds, removes the same dynamic, replaces another one', () => {
  let n: Cell[] = []
  n = toggleCell(n, 4, 3, 96)
  n = toggleCell(n, 0, 8, 96)
  assert.deepEqual(n, [[0, 8, 96], [4, 3, 96]])
  assert.deepEqual(toggleCell(n, 4, 3, 100), [[0, 8, 96]])
  assert.deepEqual(toggleCell(n, 4, 3, 124), [[0, 8, 96], [4, 3, 124]])
})

test('paint never toggles', () => {
  const n: Cell[] = [[2, 1, 96]]
  assert.equal(paintCell(n, 2, 1, 96), n)
  assert.deepEqual(paintCell(n, 2, 1, 50), [[2, 1, 50]])
  assert.deepEqual(paintCell(n, 2, 1, null), [])
  assert.deepEqual(paintCell(n, 3, 1, null), n)
})

test('bar operations shift the following bars', () => {
  const n: Cell[] = [[0, 8, 96], [5, 3, 96], [17, 1, 80]]
  assert.deepEqual(duplicateBar(n, 0, 16), [[0, 8, 96], [5, 3, 96], [16, 8, 96], [21, 3, 96], [33, 1, 80]])
  assert.deepEqual(clearBar(n, 0, 16), [[17, 1, 80]])
  assert.deepEqual(deleteBar(n, 0, 16), [[1, 1, 80]])
})

test('regrid and rebar keep notes near their place', () => {
  assert.deepEqual(regrid([[0, 1, 90], [2, 1, 90], [5, 3, 90]], 4, 3), [[0, 1, 90], [2, 1, 90], [4, 3, 90]])
  assert.deepEqual(rebar([[0, 8, 90], [13, 3, 90], [16, 8, 90]], 4, 4, 3), [[0, 8, 90], [12, 8, 90]])
})

test('starter beat in 4/4 sixteenths', () => {
  const n = starterBeat({ beats_per_bar: 4, steps_per_beat: 4, bars: 1 })
  assert.deepEqual(n.filter(c => c[1] === 8).map(c => c[0]), [0, 8])
  assert.deepEqual(n.filter(c => c[1] === 3).map(c => c[0]), [4, 12])
  assert.equal(n.filter(c => c[1] === 1).length, 8)
})

test('tap tempo averages the recent gaps', () => {
  assert.equal(tapTempo([1000]), null)
  assert.equal(tapTempo([0, 500, 1000, 1500]), 120)
  assert.equal(tapTempo([0, 5000]), null)
})

test('composition plays like a song: times, limbs, sections', () => {
  const sheet = toSheetNotes({ title: 'G', bpm: 120, beats_per_bar: 4, steps_per_beat: 4, bars: 8, notes: [[0, 8, 100], [4, 3, 96], [6, 0, 80]] })
  assert.equal(sheet.duration, 16)
  assert.deepEqual(sheet.sections, [[0, 'Bars 1–4'], [8, 'Bars 5–8']])
  const hits = buildHits(sheet.notes)
  assert.deepEqual(hits.map(h => [h.t, h.lane, h.limb]), [[0, 8, 'RF'], [0.5, 3, 'LH'], [0.75, 0, 'LF']])
})

test('a forced hand survives edits and goes back to automatic when it matches the split', () => {
  let notes = flipHand([[0, 72, 90], [4, 48, 90]], 0, 72, 60)
  assert.deepEqual(notes[0], [0, 72, 90, 1])
  notes = duplicateBar(toggleCell(notes, 0, 72, 124), 0, 16)
  assert.deepEqual(notes.filter(c => c[1] === 72), [[0, 72, 124, 1], [16, 72, 124, 1]])
  assert.deepEqual(regrid(notes, 4, 3)[0], [0, 72, 124, 1])
  assert.deepEqual(flipHand(notes, 0, 72, 60)[0], [0, 72, 124])
  assert.deepEqual(pitchedRows([[0, 72, 90, 1], [0, 48, 90, 2]], { split: 60 }, 0.25, 16, 16).map(r => [r[2], r[4]]), [[48, 1], [72, 0]])
})

test('a held note lasts until the tapped cell, keeps its hand and goes back to automatic when tapped', () => {
  let notes = holdTo(flipHand([[0, 72, 90], [2, 72, 90]], 0, 72, 60), 9, 72)
  assert.deepEqual(notes, [[0, 72, 90, 1], [2, 72, 90, 0, 8]])
  notes = holdTo(notes, 7, 60)
  assert.equal(notes.length, 2)
  assert.deepEqual([...heldCells(notes)].slice(0, 2), ['3:72', '4:72'])
  assert.deepEqual(regrid(notes, 4, 3)[1], [2, 72, 90, 0, 6])
  assert.deepEqual(pitchedRows([[0, 72, 90, 0, 40]], { split: 60 }, 0.25, 16, 32)[0].slice(0, 2), [0, 8])
  assert.deepEqual(holdTo(notes, 2, 72)[1], [2, 72, 90])
})

test('l’auteur voit la vérification de sa proposition', () => {
  assert.equal(reviewState({ status: 'pending', reviewed_at: null }), 'review')
  assert.equal(reviewState({ status: 'pending', reviewed_at: '2026-12-20T03:00:00Z' }), 'accepted')
  assert.equal(reviewState({ status: 'declined', reviewed_at: '2026-12-20T03:00:00Z' }), 'removed')
  assert.equal(reviewState({ status: 'selected', reviewed_at: null }), 'selected')
})
