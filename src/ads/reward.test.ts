import assert from 'node:assert/strict'
import { test } from 'node:test'
import { customData, waitFor } from './reward.ts'

test('le texte du rappel nomme le morceau ou la partie', () => {
  assert.equal(customData({ kind: 'song', sheetId: 12 }), 'song:12')
  assert.equal(customData({ kind: 'run' }), 'run')
})

test('relit jusqu’à voir la récompense, puis abandonne', async () => {
  let n = 0
  const sleep = async () => {}
  assert.equal(await waitFor(async () => (++n === 3 ? 'ok' : null), 8, 0, sleep), 'ok')
  assert.equal(n, 3)
  let calls = 0
  assert.equal(await waitFor(async () => { calls++; throw new Error('x') }, 4, 0, sleep), null)
  assert.equal(calls, 4)
})
