import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countInFor, countInTimes } from './countin.ts'

test('une mesure de clics au tempo du morceau', () => {
  const beats = [0, 0.5, 1, 1.5, 2, 2.5]
  assert.deepEqual(countInFor(beats, 1.2, '3/4'), { clicks: 3, gap: 0.5 })
  assert.deepEqual(countInFor(beats, 9, undefined), { clicks: 4, gap: 0.5 })
  assert.deepEqual(countInFor([], 0, '12/8'), { clicks: 4, gap: 0.5 })
})

test('les clics précèdent la reprise, ralentis avec le tempo', () => {
  const t = countInTimes({ clicks: 4, gap: 0.5 }, 10, 0.5)
  assert.equal(t.lead, 4)
  assert.deepEqual(t.clicks, [10, 11, 12, 13])
  assert.deepEqual(countInTimes(undefined, 10, 1), { lead: 0, clicks: [] })
})
