import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isLive, leftOf, type Offer } from './offer.ts'

const now = Date.parse('2026-12-17T10:00:00Z')
const at = (h: number) => new Date(now + h * 3_600_000).toISOString()

test('the end date shows beyond 24 h, then hours, then minutes, never seconds', () => {
  assert.deepEqual(leftOf(at(47.5), now), { until: new Date(at(47.5)) })
  assert.deepEqual(leftOf(at(24), now), { hours: 24 })
  assert.deepEqual(leftOf(at(5.9), now), { hours: 5 })
  assert.deepEqual(leftOf(at(0.7), now), { minutes: 42 })
  assert.deepEqual(leftOf(at(0.001), now), { minutes: 1 })
  assert.equal(leftOf(at(0), now), null)
  assert.equal(leftOf(at(-1), now), null)
})

test('an offer is live until its end', () => {
  const offer: Offer = { kind: 'winback', tier: 'creator', ends_at: at(1), dismissed: false }
  assert.equal(isLive(offer, now), true)
  assert.equal(isLive({ ...offer, ends_at: at(-0.01) }, now), false)
  assert.equal(isLive(null, now), false)
})
