import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compactCount, feedQuery, isMounted, mergeCards, pageIndex, skipParam, viewAction, withLike } from './logic.ts'
import type { FeedCard } from './types.ts'

const card = (key: string, likes = 0, liked = false) => ({ key, likes, liked }) as FeedCard

test('feed query carries the loaded cards and the onboarding choice on For you only', () => {
  assert.equal(feedQuery('foryou', [card('s1'), card('p2')], 'inst', ['piano', 'violon'], 2), 'tab=foryou&install_id=inst&skip=s1%2Cp2&instrument=piano%2Cviolon&level=2')
  assert.equal(feedQuery('top', [], 'inst', ['piano'], 2), 'tab=top&install_id=inst')
  assert.equal(skipParam(Array.from({ length: 305 }, (_, i) => card(`s${i}`))).split(',').length, 300)
})

test('pages merge without duplicates', () => {
  assert.deepEqual(mergeCards([card('s1')], [card('s1'), card('p2')]).map(c => c.key), ['s1', 'p2'])
})

test('likes flip once and never go negative', () => {
  assert.deepEqual(withLike(card('s1', 3), true), { key: 's1', likes: 4, liked: true })
  assert.equal(withLike(card('s1', 3, true), true).likes, 3)
  assert.equal(withLike(card('s1', 0, true), false).likes, 0)
})

test('counts, views and paging', () => {
  assert.deepEqual([999, 1200, 12_400, 2_500_000].map(compactCount), ['999', '1.2k', '12k', '2.5M'])
  assert.deepEqual(viewAction(1234.6), { action: 'view', ms: 1235 })
  assert.equal(pageIndex(1450, 700, 5), 2)
  assert.equal(pageIndex(99999, 700, 5), 4)
  assert.equal(pageIndex(0, 0, 5), 0)
  assert.deepEqual([0, 1, 2, 3].map(i => isMounted(i, 1)), [true, true, true, false])
})
