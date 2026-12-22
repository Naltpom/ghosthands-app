import assert from 'node:assert/strict'
import { test } from 'node:test'
import { appVersion, seen, usesMobileApp } from './activity.ts'

const now = Date.parse('2026-12-21T12:00:00Z')
const ago = (min: number) => new Date(now - min * 60_000).toISOString()

test('seen : en ligne, minutes, heures, jours puis date', () => {
  assert.deepEqual(seen(ago(3), now), { kind: 'online' })
  assert.deepEqual(seen(ago(20), now), { kind: 'minutes', n: 20 })
  assert.deepEqual(seen(ago(150), now), { kind: 'hours', n: 2 })
  assert.deepEqual(seen(ago(3 * 1440), now), { kind: 'days', n: 3 })
  assert.equal(seen(ago(8 * 1440), now).kind, 'date')
})

test('usesMobileApp : seul un téléphone Ghost Hands compte', () => {
  assert.equal(usesMobileApp([{ app: 'cm', platform: 'ios', last_seen_at: ago(1) }]), false)
  assert.equal(usesMobileApp([{ app: 'ghosthands', platform: 'android', last_seen_at: ago(1) }]), true)
})

test('appVersion : version et build', () => {
  assert.equal(appVersion('0.2.0+31'), '0.2.0 (31)')
  assert.equal(appVersion('0.2.0+0'), '0.2.0')
  assert.equal(appVersion(undefined), null)
})
