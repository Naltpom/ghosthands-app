import assert from 'node:assert/strict'
import test from 'node:test'
import { detectPitch, midiOf, OnsetDetector, rms } from './pitch.ts'

const RATE = 44100
const tone = (hz: number, n = 2048, amp = 0.4) => {
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) out[i] = amp * (Math.sin(2 * Math.PI * hz * i / RATE) + 0.3 * Math.sin(4 * Math.PI * hz * i / RATE))
  return out
}

test('YIN finds the note of a tone with harmonics', () => {
  for (const [hz, midi] of [[82.41, 40], [196, 55], [261.63, 60], [440, 69], [880, 81]] as const) {
    const f = detectPitch(tone(hz), RATE)
    assert.ok(f !== null && midiOf(f) === midi, `${hz} Hz → ${f}`)
  }
})

test('silence and noise have no pitch', () => {
  assert.equal(detectPitch(new Float32Array(2048), RATE), null)
  let seed = 1
  const noise = new Float32Array(2048).map(() => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 0.8 })
  assert.equal(detectPitch(noise, RATE), null)
})

test('an onset is a jump of energy, held off for a few blocks', () => {
  const o = new OnsetDetector()
  const quiet = rms(tone(200, 2048, 0.002))
  const loud = rms(tone(200, 2048, 0.5))
  assert.deepEqual([quiet, quiet, loud, loud * 0.9, loud * 0.8, quiet, quiet, quiet, quiet, loud].map(x => o.push(x)),
    [false, false, true, false, false, false, false, false, false, true])
})
