import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextSlot, slotIndex, withAds, type FeedAdPlan } from './feed.ts'

const plan: FeedAdPlan = { first: 3, every: 8, test: true, android: null, ios: null }
const cards = Array.from({ length: 20 }, (_, i) => ({ key: `s${i}` }))

test('une pub après 3 cartes puis toutes les 8, seulement celles chargées', () => {
  const keys = withAds(cards, plan, new Set([0, 1])).map(c => c.key)
  assert.equal(keys[3], 'ad0')
  assert.equal(keys[12], 'ad1')
  assert.equal(keys.length, 22)
  assert.deepEqual(withAds(cards, plan, new Set([1])).map(c => c.key).indexOf('ad1'), 11)
  assert.equal(withAds(cards, null, new Set([0])).length, 20)
})

test('la place suivante et son rang suivent les pubs montrées', () => {
  assert.equal(nextSlot(new Set([0, 1, 3])), 2)
  assert.equal(slotIndex(plan, 0, new Set()), 3)
  assert.equal(slotIndex(plan, 1, new Set([0])), 12)
  assert.equal(slotIndex(plan, 1, new Set()), 11)
})
