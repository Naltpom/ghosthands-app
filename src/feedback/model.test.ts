import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceName } from './model.ts'

test('deviceName : modèle sur Android, famille sur iOS', () => {
  assert.equal(deviceName('android', 35, { Manufacturer: 'samsung', Model: 'SM-S911B', Release: '15' }), 'Samsung SM-S911B · Android 15')
  assert.equal(deviceName('ios', '26.1', { interfaceIdiom: 'phone' }), 'iPhone · iOS 26.1')
  assert.equal(deviceName('ios', '26.1', { interfaceIdiom: 'pad' }), 'iPad · iOS 26.1')
})
