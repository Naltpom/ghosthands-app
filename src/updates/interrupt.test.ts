import assert from 'node:assert/strict'
import { test } from 'node:test'
import { screenName } from '../telemetry/queue.ts'
import { canInterrupt } from './interrupt.ts'

const at = (...segments: string[]) => canInterrupt(screenName(segments))

test('la fenêtre de rechargement s\'ouvre sur les écrans calmes', () => {
  assert.equal(at('(tabs)'), true)
  assert.equal(at('(tabs)', 'library'), true)
  assert.equal(at('song', '[id]'), true)
})

test('elle attend la fin d\'une partie, d\'un entraînement, d\'une saisie ou d\'un achat', () => {
  for (const s of [['game', '[id]'], ['play', '[id]'], ['compose', '[id]'], ['twofa'], ['pro'], ['onboarding'], ['(admin)', 'beta']])
    assert.equal(at(...s), false, s.join('/'))
})
