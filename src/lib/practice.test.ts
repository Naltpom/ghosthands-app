import { test } from 'node:test'
import assert from 'node:assert/strict'
import { beatsPerBar, beatTimes, buildHits, bpmAt, clampPct, firstAt, stepAt, limbOf, limbsFor, scrollTime, sectionsOf, seekTime, type NoteRow } from './practice.ts'

test('limb from the API, else from the element and the hand', () => {
  assert.equal(limbOf([0, 0.1, 36, 90, 1, 1, 'grosse_caisse', 'LF']), 'LF')
  assert.equal(limbOf([0, 0.1, 36, 90, 1, 1, 'grosse_caisse']), 'RF')
  assert.equal(limbOf([0, 0.1, 44, 90, 0, 1, 'charleston_pied']), 'LF')
  assert.equal(limbOf([0, 0.1, 38, 90, 0, 1, 'caisse_claire']), 'LH')
  assert.equal(limbOf([0, 0.1, 42, 90, 1, 1]), 'RH')
})

test('hits keep drum notes only, sorted, on their lane', () => {
  const rows: NoteRow[] = [[1, 0.1, 38, 90, 0, 1, 'caisse_claire', 'LH'], [0.5, 0.2, 60, 80, 0, 0], [0, 0.1, 42, 90, 1, 1, 'charleston', 'RH'], [2, 0.1, 99, 90, 1, 1]]
  const hits = buildHits(rows)
  assert.deepEqual(hits.map(h => [h.t, h.lane, h.limb]), [[0, 1, 'RH'], [1, 3, 'LH']])
  assert.equal(firstAt(hits, 0.5), 1)
  assert.equal(firstAt(hits, 5), 2)
})

test('modes, beats, sections, tempo bounds', () => {
  assert.deepEqual(limbsFor('feet'), ['LF', 'RF'])
  assert.deepEqual(beatTimes({ bpm: 120, tempos: [[0, 120], [2, 60]], duration: 4 }), [0, 0.5, 1, 1.5, 2, 3])
  assert.deepEqual(sectionsOf({ sections: [[10, 'Verse']], duration: 30 }).map(s => [s.name, s.start, s.end]), [['Intro', 0, 10], ['Verse', 10, 30]])
  assert.deepEqual(sectionsOf({ sections: [[2, 'Intro'], [10, 'Verse']], duration: 30 }).map(s => [s.name, s.start, s.end]), [['Intro', 0, 10], ['Verse', 10, 30]])
  assert.equal(clampPct(3), 10)
  assert.equal(clampPct(250), 190)
  assert.equal(clampPct(132.6), 133)
  assert.equal(bpmAt(168, 150), 252)
  assert.deepEqual([-1, 0.5, 1, 2].map(f => stepAt(f, 10, 190, 5)), [10, 100, 190, 190])
})

test('seeking on the bar stays inside the playable part (preview limit)', () => {
  assert.equal(seekTime(0.5, 0, 25, 200), 25)
  assert.equal(seekTime(0.1, 0, 25, 200), 20)
  assert.equal(seekTime(-1, 10, 30, 30), 10)
  assert.equal(seekTime(0.5, 10, 30, 30), 15)
  assert.equal(seekTime(2, 10, 30, 30), 30)
  assert.equal(seekTime(0.1, 40, 60, 200), 40)
  assert.equal(seekTime(0.25, 40, 60, 200), 50)
})

test('bar length from the time signature, 4 by default', () => {
  assert.equal(beatsPerBar('3/4'), 3)
  assert.equal(beatsPerBar('6/8'), 6)
  assert.equal(beatsPerBar(undefined), 4)
  assert.equal(beatsPerBar('x'), 4)
})

test('scrolling the score follows the finger and stays in the playable part', () => {
  assert.equal(scrollTime(10, 400, 800, 1, 0, 60), 11.25)
  assert.equal(scrollTime(10, -400, 800, 0.5, 0, 60), 9.375)
  assert.equal(scrollTime(1, -800, 800, 1, 0, 60), 0)
  assert.equal(scrollTime(59, 800, 800, 1, 0, 59.75), 59.75)
})
