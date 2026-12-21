import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byDay, duration, level, matches, percent } from './insights.ts'

const now = Date.parse('2026-12-21T12:00:00Z')
const at = (days: number) => new Date(now - days * 86_400_000).toISOString()
const member = (o: Partial<{ beta: boolean; status: 'active' | 'blocked'; days: number | null }>) => ({
  beta: o.beta ?? false, status: o.status ?? 'active',
  activity: o.days == null ? [] : [{ app: 'ghosthands', platform: 'android', last_seen_at: at(o.days) }],
})

test('duration : minutes puis heures', () => {
  assert.equal(duration(0), '0 min')
  assert.equal(duration(47 * 60), '47 min')
  assert.equal(duration(3600), '1 h')
  assert.equal(duration(11 * 3600 + 5 * 60), '11 h 05')
})

test('percent : groupe vide à 0', () => {
  assert.equal(percent(3, 0), 0)
  assert.equal(percent(15, 24), 63)
})

test('matches : bêta, déjà venus sur l’app, inactifs de l’app, bloqués', () => {
  assert.ok(matches(member({ beta: true }), 'beta', now))
  assert.ok(matches(member({ days: 30 }), 'app', now))
  assert.ok(!matches(member({ days: null }), 'app', now))
  assert.ok(!matches(member({ days: 2 }), 'idle', now))
  assert.ok(matches(member({ days: 9 }), 'idle', now))
  assert.ok(!matches(member({ days: null }), 'idle', now))
  assert.ok(matches(member({ status: 'blocked' }), 'blocked', now))
})

test('level : actif sans entraînement compte pour 1', () => {
  assert.deepEqual([level(0, false), level(0, true), level(600, true), level(1500, true)], [0, 1, 2, 3])
})

test('byDay : regroupe à la suite', () => {
  const items = [{ at: 'a1' }, { at: 'a2' }, { at: 'b1' }]
  assert.deepEqual(byDay(items, s => s[0]).map(g => [g.day, g.items.length]), [['a', 2], ['b', 1]])
})
