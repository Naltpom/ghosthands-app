import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addMiss, barAt, weakest, type Miss } from './passages.ts'

test('barAt counts bars from 1', () => {
  const beats = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]
  assert.equal(barAt(beats, 4, 0), 1)
  assert.equal(barAt(beats, 4, 1.9), 1)
  assert.equal(barAt(beats, 4, 2), 2)
  assert.equal(barAt(beats, 4, 4.2), 3)
})

test('misses add up per passage and the window filters old days', () => {
  let list: Miss[] = []
  list = addMiss(list, { song: 1, title: 'A', bar: 3, day: '2026-12-01' })
  list = addMiss(list, { song: 1, title: 'A', bar: 3, day: '2026-12-20' })
  list = addMiss(list, { song: 1, title: 'A', bar: 3, day: '2026-12-20' })
  list = addMiss(list, { song: 2, title: 'B', bar: 1, day: '2026-12-19' })
  assert.equal(list.length, 3)
  assert.deepEqual(weakest(list, null), [{ song: 1, title: 'A', bar: 3, misses: 3 }, { song: 2, title: 'B', bar: 1, misses: 1 }])
  assert.deepEqual(weakest(list, '2026-12-15', 1), [{ song: 1, title: 'A', bar: 3, misses: 2 }])
})

test('history groups into weeks past four weeks', async () => {
  const { buckets } = await import('./history.ts')
  const days = Array.from({ length: 30 }, (_, i) => ({ day: `d${i}`, seconds: 10 }))
  assert.equal(buckets(days.slice(0, 7)).length, 7)
  const weeks = buckets(days)
  assert.equal(weeks.length, 5)
  assert.deepEqual(weeks[0], { day: 'd0', seconds: 20 })
  assert.deepEqual(weeks[4], { day: 'd23', seconds: 70 })
})
