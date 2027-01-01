import assert from 'node:assert/strict'
import { test } from 'node:test'
import { routeOf } from './route.ts'

test('routeOf ne garde que les écrans connus', () => {
  assert.equal(routeOf({ url: '/community/12' }), '/community/12')
  assert.equal(routeOf({ url: '/inbox/ana.drums' }), '/inbox/ana.drums')
  assert.equal(routeOf({ url: '/u/bob_1' }), '/u/bob_1')
  assert.equal(routeOf({ url: '/pro' }), '/pro')
  assert.equal(routeOf({ url: '/me' }), '/settings')
  assert.equal(routeOf({ url: '/' }), '/')
  assert.equal(routeOf({ url: '/game/7?level=hard' }), '/game/7?level=hard')
  assert.equal(routeOf({ url: '/game/7?source=community&level=hard' }), '/game/7?source=community&level=hard')
  assert.equal(routeOf({ url: '/settings/moderation' }), '/settings/moderation')
  assert.equal(routeOf({ url: '/feedback' }), '/feedback?mine=1')
  assert.equal(routeOf({ url: '/feedbacks' }), '/feedbacks')
  assert.equal(routeOf({ url: '/game/7?level=hard&x=1' }), null)
  assert.equal(routeOf({ url: '/pro/x' }), null)
  assert.equal(routeOf({ url: 'https://evil.example/x' }), null)
  assert.equal(routeOf({ url: '/settings' }), null)
  assert.equal(routeOf(null), null)
})
