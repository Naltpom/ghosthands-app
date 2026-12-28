import assert from 'node:assert/strict'
import { test } from 'node:test'
import { density, MIN_LOOP, nextTempo, passage, snapPoints, snapTo, stepTo } from './loop.ts'

const points = [0, 2, 4, 6, 8, 9]

test('a passage over the whole song is no loop', () => {
  assert.equal(passage(0, 9, 9), null)
  assert.deepEqual(passage(2, 9, 9), { a: 2, b: 9 })
  assert.deepEqual(passage(0, 4, 9), { a: 0, b: 4 })
})

test('points are the bars, the sections and both ends of the song', () => {
  const sections = [{ name: 'Intro', start: 0, end: 5 }, { name: 'Verse', start: 5, end: 9 }]
  assert.deepEqual(snapPoints([0, 1, 2, 3, 4, 5, 6, 7, 8], 4, sections, 9), [0, 4, 5, 8, 9])
})

test('a handle snaps to the nearest point and never crosses the other one', () => {
  assert.equal(snapTo(points, 4.8, 0, 9), 4)
  assert.equal(snapTo(points, 8, 0, 6 - MIN_LOOP), 4)
  assert.equal(snapTo(points, 1, 2 + MIN_LOOP, 9), 4)
  assert.equal(snapTo([0, 9], 5, 2, 6), 5)
})

test('the step buttons move to the next bar and stop at the bounds', () => {
  assert.equal(stepTo(points, 4, 1, 0, 9), 6)
  assert.equal(stepTo(points, 4, -1, 0, 9), 2)
  assert.equal(stepTo(points, 4, 1, 0, 6 - MIN_LOOP), 4)
  assert.equal(stepTo(points, 0, -1, 0, 9), 0)
})

test('density is scaled to the busiest slice', () => {
  assert.deepEqual(density([0, 1, 5, 9, 10], 10, 2), [1, 1])
  assert.deepEqual(density([0, 1, 5], 10, 2), [1, 0.5])
  assert.deepEqual(density([], 10, 2), [0, 0])
})

test('auto tempo goes up on a clean pass, down after many stops, within bounds', () => {
  assert.equal(nextTempo(60, 0), 65)
  assert.equal(nextTempo(60, 1), 60)
  assert.equal(nextTempo(60, 3), 55)
  assert.equal(nextTempo(100, 0), 100)
  assert.equal(nextTempo(10, 5), 10)
  assert.equal(nextTempo(130, 0), 130)
  assert.equal(nextTempo(130, 3), 125)
})
