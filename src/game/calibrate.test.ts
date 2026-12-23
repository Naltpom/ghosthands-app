import assert from 'node:assert/strict'
import test from 'node:test'
import { offsetFrom, TILE_LEAD, tileTime, touchLag } from './calibrate.ts'
import { PERFECT } from './model.ts'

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

test('the tiles run slightly ahead of the audio clock, minus the delay the player set', () => {
  assert.equal(tileTime(10, null), 10 + TILE_LEAD)
  assert.equal(tileTime(10, 200), 9.8 + TILE_LEAD)
})

test('touchLag is the JS thread delay, ignored when the clocks disagree', () => {
  assert.equal(touchLag(1000, 1030), 0.03)
  assert.equal(touchLag(1000, 990), 0)
  assert.equal(touchLag(1000, 5000), 0)
  assert.equal(touchLag(undefined, 5000), 0)
})

test('the latest Perfect sounds at most 40 ms after its note', () => {
  assert.ok(PERFECT - TILE_LEAD <= 0.04)
})
