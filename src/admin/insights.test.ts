import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byDay, duration, level, matches, peak, percent, sortMembers } from './insights.ts'

const now = Date.parse('2026-12-21T12:00:00Z')
const at = (days: number) => new Date(now - days * 86_400_000).toISOString()
const member = (o: Partial<{ plan: 'player' | 'creator'; beta: boolean; status: 'active' | 'blocked'; days: number | null }>) => ({
  plan: o.plan ?? null, beta: o.beta ?? false, status: o.status ?? 'active',
  activity: o.days == null ? [] : [{ app: 'ghosthands', platform: 'android', last_seen_at: at(o.days) }],
})

test('duration : minutes puis heures', () => {
  assert.equal(duration(0), '0 min')
  assert.equal(duration(47 * 60), '47 min')
  assert.equal(duration(3600), '1 h')
  assert.equal(duration(11 * 3600 + 5 * 60), '11 h 05')
})

test('peak : premier maximum, rien si tout est à zéro', () => {
  assert.equal(peak([0.2, 3, 3]), 1)
  assert.equal(peak([0, 0]), -1)
  assert.equal(peak([]), -1)
})

test('percent : groupe vide à 0', () => {
  assert.equal(percent(3, 0), 0)
  assert.equal(percent(15, 24), 63)
})

test('matches : bêta, déjà venus sur l’app, inactifs de l’app, bloqués', () => {
  assert.ok(matches(member({ beta: true }), 'beta', 'any', 'any', now))
  assert.ok(matches(member({ days: 30 }), 'app', 'any', 'any', now))
  assert.ok(!matches(member({ days: null }), 'app', 'any', 'any', now))
  assert.ok(!matches(member({ days: 2 }), 'idle', 'any', 'any', now))
  assert.ok(matches(member({ days: 9 }), 'idle', 'any', 'any', now))
  assert.ok(!matches(member({ days: null }), 'idle', 'any', 'any', now))
  assert.ok(matches(member({ status: 'blocked' }), 'blocked', 'any', 'any', now))
})

test('matches : le forfait se combine avec le filtre', () => {
  assert.ok(matches(member({ days: 2 }), 'app', 'free', 'any', now))
  assert.ok(!matches(member({ days: 2, plan: 'creator' }), 'app', 'free', 'any', now))
  assert.ok(matches(member({ days: 2, plan: 'creator' }), 'app', 'creator', 'any', now))
  assert.ok(!matches(member({ days: null, plan: 'creator' }), 'app', 'creator', 'any', now))
})

test('matches : iPhone ou Android selon la dernière app utilisée, le site ne compte pas', () => {
  const ios = { ...member({}), activity: [{ app: 'ghosthands', platform: 'web', last_seen_at: at(0) }, { app: 'ghosthands', platform: 'ios', last_seen_at: at(1) },
    { app: 'ghosthands', platform: 'android', last_seen_at: at(5) }] }
  assert.ok(matches(ios, 'all', 'any', 'ios', now))
  assert.ok(!matches(ios, 'all', 'any', 'android', now))
  assert.ok(matches(member({ days: 1 }), 'app', 'any', 'android', now))
  assert.ok(!matches(member({ days: null }), 'all', 'any', 'android', now))
})

test('sortMembers : dernière visite d’abord, jamais venus à la fin dans l’ordre reçu', () => {
  const items = [null, 3, 0, null, 1].map((days, id) => ({ ...member({ days }), id }))
  assert.deepEqual(sortMembers(items, 'seen').map(m => m.id), [2, 4, 1, 0, 3])
  assert.deepEqual(sortMembers(items, 'signup').map(m => m.id), [0, 1, 2, 3, 4])
})

test('level : actif sans entraînement compte pour 1', () => {
  assert.deepEqual([level(0, false), level(0, true), level(600, true), level(1500, true)], [0, 1, 2, 3])
})

test('byDay : regroupe à la suite', () => {
  const items = [{ at: 'a1' }, { at: 'a2' }, { at: 'b1' }]
  assert.deepEqual(byDay(items, s => s[0]).map(g => [g.day, g.items.length]), [['a', 2], ['b', 1]])
})
