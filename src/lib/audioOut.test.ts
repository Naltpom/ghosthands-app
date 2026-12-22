import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dropEnded, softClipCurve, tooLate, type Sounding } from './audioOut.ts'

test('soft clip keeps quiet notes, rounds loud chords, never goes past full scale', () => {
  const c = softClipCurve(1025)
  assert.equal(c[512], 0)
  assert.ok(Math.abs(c[1024] - 1) < 1e-6 && Math.abs(c[0] + 1) < 1e-6)
  for (let i = 1; i < c.length; i++) assert.ok(c[i] > c[i - 1])
  assert.ok(c[512 + 51] > 0.1)
})

test('a note due long before now is skipped, a note just due still plays', () => {
  assert.equal(tooLate(9.9, 10), true)
  assert.equal(tooLate(9.97, 10), false)
  assert.equal(tooLate(10.2, 10), false)
})

test('ended voices are unplugged, sounding ones stay', () => {
  const unplugged: string[] = []
  const voice = (name: string, end: number) => ({ name, end, gain: { disconnect: () => unplugged.push(name) } as unknown as Sounding['gain'] })
  const left = dropEnded([voice('old', 1), voice('just ended', 2), voice('sounding', 2.5), voice('scheduled', 9)], 2)
  assert.deepEqual(unplugged, ['old', 'just ended'])
  assert.deepEqual(left.map(v => v.name), ['sounding', 'scheduled'])
})
