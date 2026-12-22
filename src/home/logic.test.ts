import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayState, minutesLeft, momentShown, newest, takeMoment } from './logic.ts'

test('dayState : joué, gelé, aujourd’hui, manqué', () => {
  const p = { streak_seconds: 60, frozen: ['2026-12-18'] }
  assert.equal(dayState(p, { day: '2026-12-17', seconds: 90 }, false), 'played')
  assert.equal(dayState(p, { day: '2026-12-18', seconds: 0 }, false), 'frozen')
  assert.equal(dayState(p, { day: '2026-12-19', seconds: 10 }, false), 'missed')
  assert.equal(dayState(p, { day: '2026-12-20', seconds: 10 }, true), 'today')
  assert.equal(dayState(p, { day: '2026-12-20', seconds: 60 }, true), 'played')
})

test('minutesLeft arrondit à la minute supérieure', () => {
  assert.equal(minutesLeft({ streak_seconds: 60, today_seconds: 0 }), 1)
  assert.equal(minutesLeft({ streak_seconds: 60, today_seconds: 61 }), 0)
})

test('takeMoment ne montre un moment qu’une fois', () => {
  assert.equal(takeMoment(undefined), false)
  assert.equal(momentShown(), false)
  assert.equal(takeMoment(7), true)
  assert.equal(takeMoment(7), false)
  assert.equal(momentShown(), true)
})

test('newest garde les plus récents', () => {
  assert.deepEqual(newest([{ id: 1 }, { id: 3 }, { id: 2 }], 2).map(x => x.id), [3, 2])
})
