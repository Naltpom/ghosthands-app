import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byDifficulty, creatorLevels, nextSort, previewStart, seekAt, windowEnd } from './logic.ts'

test('l’aperçu commence à la 2e section quand il y tient', () => {
  assert.equal(previewStart([{ start: 0 }, { start: 20 }], 60), 20)
  assert.equal(previewStart([{ start: 0 }, { start: 50 }], 60), 0)
  assert.equal(previewStart([], 60), 0)
  assert.equal(windowEnd(20, 60, 15), 35)
  assert.equal(windowEnd(50, 60, 15), 60)
  assert.equal(windowEnd(0, 60), 60)
})

test('la barre donne une position dans le morceau', () => {
  assert.equal(seekAt(50, 200, 120), 30)
  assert.equal(seekAt(-5, 200, 120), 0)
  assert.equal(seekAt(500, 200, 120), 120)
  assert.equal(seekAt(10, 0, 120), 0)
})

test('filtre et tri par difficulté, ordre reçu gardé à égalité', () => {
  const items = [{ id: 1, level: 3 }, { id: 2, level: 1 }, { id: 3, level: 5 }, { id: 4, level: 1 }, { id: 5, level: null }]
  assert.deepEqual(byDifficulty(items, null, 'none').map(i => i.id), [1, 2, 3, 4, 5])
  assert.deepEqual(byDifficulty(items, 1, 'none').map(i => i.id), [2, 4])
  assert.deepEqual(byDifficulty(items, null, 'easy').map(i => i.id), [2, 4, 1, 5, 3])
  assert.deepEqual(byDifficulty(items, null, 'hard').map(i => i.id), [3, 1, 5, 2, 4])
  assert.equal(nextSort('none'), 'easy')
  assert.equal(nextSort('hard'), 'none')
})

test('le créateur décale le niveau d’un cran au plus', () => {
  assert.deepEqual(creatorLevels(3), [2, 3, 4])
  assert.deepEqual(creatorLevels(1), [1, 2])
  assert.deepEqual(creatorLevels(5), [4, 5])
})
