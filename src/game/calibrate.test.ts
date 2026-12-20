import assert from 'node:assert/strict'
import test from 'node:test'
import { heard, offsetFrom, touchLag } from './calibrate.ts'

const clicks = Array.from({ length: 12 }, (_, i) => 1 + i * 0.6)

test('the offset is the median lag of the taps after the warm-up', () => {
  const taps = clicks.map((c, i) => c + (i < 2 ? 0.25 : 0.15 + (i % 2 ? 0.01 : -0.01)))
  assert.equal(offsetFrom(clicks, taps), 160)
  assert.equal(offsetFrom(clicks, clicks.map(c => c - 0.03)), -30)
})

test('too few or too irregular taps give no setting', () => {
  assert.equal(offsetFrom(clicks, clicks.slice(0, 6)), null)
  assert.equal(offsetFrom(clicks, clicks.map((c, i) => c + (i % 2 ? 0.2 : -0.1))), null)
})

test('the heard time lags the played time by the setting', () => {
  assert.equal(heard(10, 200), 9.8)
  assert.equal(heard(10, null), 10)
})

test('touchLag is the JS thread delay, ignored when the clocks disagree', () => {
  assert.equal(touchLag(1000, 1030), 0.03)
  assert.equal(touchLag(1000, 990), 0)
  assert.equal(touchLag(1000, 5000), 0)
  assert.equal(touchLag(undefined, 5000), 0)
})
