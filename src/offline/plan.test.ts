import assert from 'node:assert/strict'
import test from 'node:test'
import { syncPlan } from './plan.ts'

test('offline songs follow the favorites and get the full song once unlocked', () => {
  const saved = new Map([[1, true], [2, false], [9, true]])
  assert.deepEqual(syncPlan([1, 2, 3], saved, false), { fetch: [3], drop: [9] })
  assert.deepEqual(syncPlan([1, 2, 3], saved, true), { fetch: [2, 3], drop: [9] })
  assert.deepEqual(syncPlan([], new Map(), true), { fetch: [], drop: [] })
})
