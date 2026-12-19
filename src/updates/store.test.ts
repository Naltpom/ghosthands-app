import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isOutdated, storeLinks } from './store.ts'

test('un build plus récent sur le store propose la mise à jour', () => {
  const r = { android: { build: 28, version: '0.2.0' }, ios: { build: 11, version: '0.2.0' } }
  assert.equal(isOutdated('27', 'android', r), true)
  assert.equal(isOutdated('28', 'android', r), false)
  assert.equal(isOutdated('12', 'ios', r), false)
  assert.equal(isOutdated(null, 'ios', r), false)
  assert.equal(isOutdated('5', 'ios', {}), false)
})

test('le lien ouvre le store de la plateforme', () => {
  assert.match(storeLinks('android')[0], /^market:\/\/details\?id=fr\.chapote\.ghosthands$/)
  assert.match(storeLinks('ios')[1], /apps\.apple\.com\/app\/id6847712422$/)
})
