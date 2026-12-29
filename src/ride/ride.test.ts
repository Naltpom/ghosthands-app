import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Note } from '../instruments/common/notes.ts'
import type { Hit } from '../lib/practice.ts'
import { bowTravel, drumRide, KICK, pianoRide, rideLane, stringRide } from './model.ts'
import { GUITAR_STRINGS, HALF, HALF_KEYS, HIT_Z, keyX, laneX, pace, RIDE_EYE, rideFrame, SCALE, spot, stringSpot } from './view.ts'
import { FOCAL } from '../game/slide/track.ts'

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`)
const note = (t: number, d: number, pitch: number, place: number[], part = 'violin'): Note => ({ t, d, pitch, velocity: 80, part, backing: false, place })

test('the instrument and the road share the same hit line on screen', () => {
  const p = spot(3.45, 0, 0)
  near(p.x, (HALF * FOCAL) / HIT_Z)
  near(p.y, (RIDE_EYE * FOCAL) / HIT_Z)
  near(p.k, (SCALE * FOCAL) / HIT_Z)
})

test('lanes and keys fill the road, left to right', () => {
  near(laneX(3, 7), 0)
  near(laneX(0, 4) + laneX(3, 4), 0)
  assert.ok(laneX(0, 7) > -HALF && laneX(6, 7) < HALF)
  near(keyX(29.5, 30, 45), -HALF_KEYS)
  near(keyX(44.5, 30, 45), HALF_KEYS)
})

test('slow practice spreads the notes instead of slowing them down', () => {
  near(pace(0.5), pace(1) * 2)
  near(pace(0.1), pace(0.3))
})

test('the instrument reaches the bottom of a phone, a landscape screen and a tablet', () => {
  for (const [w, h] of [[358, 540], [390, 844], [844, 390], [820, 1100]]) {
    const f = rideFrame(w, h)
    assert.ok(f.h - f.horizon <= 470 + 1e-6)
    assert.ok(f.w >= 320 - 1e-6)
  }
})

test('the highest string is on the right, and frets come closer to the player', () => {
  assert.ok(stringSpot(GUITAR_STRINGS, 0, 6, 0).x > stringSpot(GUITAR_STRINGS, 5, 6, 0).x)
  assert.ok(stringSpot(GUITAR_STRINGS, 2, 6, 0.4).y > stringSpot(GUITAR_STRINGS, 2, 6, 0.1).y)
})

test('drums: the lanes of the videos, kick as a bar, one track per stick', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(rideLane), [0, 0, 1, 2, 3, 4, 5, 6, KICK])
  const hit = (t: number, lane: number, limb: Hit['limb']): Hit => ({ t, lane, limb, pitch: 40, velocity: 90 })
  const r = drumRide([hit(0, 1, 'RH'), hit(0, 8, 'RF'), hit(0.5, 3, 'LH'), hit(1, 0, 'LF')])
  assert.deepEqual(r.xs, [0, KICK, 2, 0])
  assert.deepEqual(r.parts, [1, 3, 0, 2])
  assert.deepEqual(r.sticks, [{ ts: [0.5], lanes: [2] }, { ts: [0], lanes: [0] }])
})

test('piano: fingers, black keys and hands; the accompaniment is left out', () => {
  const r = pianoRide([note(0, 1, 61, [2], 'RH'), note(0, 1, 48, [0], 'LH'), { ...note(0, 1, 50, [1], 'LH'), backing: true }])
  assert.deepEqual([r.pitches, r.stops, r.labels, r.hues], [[61, 48], [1, 0], ['2', ''], [1, 0]])
})

test('strings: fret on a guitar note, finger or note name on a violin note', () => {
  const notes = [note(0, 2, 66, [2, 11, 3, 1], 'melody'), note(1, 1, 55, [2, 0, 0, -1], 'melody'), note(2, 1, 88, [0, 12, -1, 1], 'melody')]
  assert.deepEqual(stringRide(notes, ['melody', 'bass'], true, true).labels, ['11', '0', '12'])
  const v = stringRide(notes, ['melody'], false, false)
  assert.deepEqual(v.labels, ['F#', 'G', 'E'])
  assert.deepEqual(stringRide(notes, ['melody'], false, true).labels, ['3', '0', 'E'])
  assert.deepEqual(v.ds, [1, 1, 1])
})

test('the bow goes back and forth without leaving its ends', () => {
  const travel = bowTravel([1, 1, 1, -1].map((dir, i) => note(i, 1, 60, [0, 0, 0, dir])), [1, 1, 1, 1])
  assert.deepEqual(travel, [[0, 0.75], [0.75, 1], [1, 1], [1, 0.25]])
})
