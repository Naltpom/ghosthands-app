import assert from 'node:assert/strict'
import { test } from 'node:test'
import { abStep, nextTempo, wrapped } from './loop.ts'

test('A then B then clear, and a B too close moves A', () => {
  const a = abStep(null, 4)
  assert.deepEqual(a, { a: 4, b: null })
  assert.deepEqual(abStep(a, 4.2), { a: 4.2, b: null })
  const ab = abStep(a, 9)
  assert.deepEqual(ab, { a: 4, b: 9 })
  assert.equal(abStep(ab, 12), null)
})

test('a loop wrap is a jump back near its start', () => {
  assert.equal(wrapped(8.9, 4.1, 4), true)
  assert.equal(wrapped(8.9, 9.1, 4), false)
  assert.equal(wrapped(8.9, 6, 4), false)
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
