import assert from 'node:assert/strict'
import test from 'node:test'
import { matches, targetsOf, WaitMode } from './wait.ts'

test('notes struck together form one chord to play', () => {
  assert.deepEqual(targetsOf([{ t: 1, pitch: 64 }, { t: 0, pitch: 60 }, { t: 1.02, pitch: 67 }, { t: 2, pitch: null }]),
    [{ t: 0, pitches: [60] }, { t: 1, pitches: [64, 67] }, { t: 2, pitches: [] }])
})

test('the microphone accepts the right note at any octave, MIDI only the exact key', () => {
  const t = { t: 0, pitches: [60, 64] }
  assert.ok(matches(t, { pitch: 72 }))
  assert.ok(!matches(t, { pitch: 72, exact: true }))
  assert.ok(matches(t, { pitch: 64, exact: true }))
  assert.ok(!matches(t, { pitch: 62 }))
  assert.ok(matches({ t: 0, pitches: [] }, { hit: true }))
  assert.ok(!matches({ t: 0, pitches: [] }, { pitch: 60 }))
})

test('waiting advances only on the expected note and restarts after a seek', () => {
  const w = new WaitMode(targetsOf([{ t: 0, pitch: 60 }, { t: 1, pitch: 62 }, { t: 2, pitch: 64 }]))
  assert.equal(w.hear({ pitch: 62 }), false)
  assert.equal(w.hear({ pitch: 60 }), true)
  assert.equal(w.next?.t, 1)
  w.seek(1.5)
  assert.equal(w.next?.t, 2)
  assert.equal(w.hear({ pitch: 64 }), true)
  assert.ok(w.done && w.right === 2)
})

test('note names', async () => {
  const { noteName } = await import('./wait.ts')
  assert.deepEqual([60, 61, 69, 40].map(noteName), ['C4', 'C♯4', 'A4', 'E2'])
})
