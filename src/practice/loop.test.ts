import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextTempo, setPoint } from './loop.ts'

test('A then B makes a loop, and either point can be moved', () => {
  const a = setPoint(null, 'a', 4)
  assert.deepEqual(a, { a: 4, b: null })
  assert.deepEqual(setPoint(a, 'a', 5), { a: 5, b: null })
  const ab = setPoint(a, 'b', 9)
  assert.deepEqual(ab, { a: 4, b: 9 })
  assert.deepEqual(setPoint(ab, 'b', 7), { a: 4, b: 7 })
  assert.deepEqual(setPoint(ab, 'a', 6), { a: 6, b: 9 })
})

test('B needs A, a B before A swaps them, and a loop is never too short', () => {
  assert.equal(setPoint(null, 'b', 3), null)
  const a = setPoint(null, 'a', 4)
  assert.deepEqual(setPoint(a, 'b', 1), { a: 1, b: 4 })
  assert.equal(setPoint(a, 'b', 4.2), a)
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
