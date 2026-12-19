import assert from 'node:assert/strict'
import test from 'node:test'
import { localDay, PracticeMeter } from './meter.ts'

test('local day of the phone', () => {
  assert.equal(localDay(new Date(2026, 0, 5, 23, 30)), '2026-01-05')
})

test('only playing time counts, with the best tempo', () => {
  const m = new PracticeMeter(60)
  m.start(10, 0.75, false, 0)
  m.stop(25, 20_000)
  m.start(25, 1, false, 50_000)
  m.stop(30, 55_000)
  assert.deepEqual(m.take(30, 99_000), { seconds: 25, tempo: 100, fullPass: false })
  assert.deepEqual(m.take(30, 99_000), { seconds: 0, tempo: 100, fullPass: false })
})

test('a full pass is the whole song from the start, without a loop, at full tempo', () => {
  const m = new PracticeMeter(60)
  m.start(0, 1, false, 0)
  m.stop(59.6, 60_000)
  assert.equal(m.take(59.6).fullPass, true)
  m.start(0, 0.5, false, 0)
  m.stop(60, 120_000)
  assert.equal(m.take(60).fullPass, false)
  m.start(0, 1, true, 0)
  m.stop(60, 60_000)
  assert.equal(m.take(60).fullPass, false)
})

test('a running session is split at each take and keeps counting', () => {
  const m = new PracticeMeter(60)
  m.start(0, 1, false, 0)
  assert.equal(m.take(10, 10_000).seconds, 10)
  m.stop(20, 20_000)
  assert.equal(m.take(20, 30_000).seconds, 10)
})
