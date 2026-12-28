import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COLOR_SAFE, STANDARD } from './palettes.ts'

test('la palette daltonien a autant de couleurs, toutes différentes', () => {
  for (const k of ['lanes', 'drums', 'hands', 'guitar', 'violin'] as const) {
    assert.equal(COLOR_SAFE[k].length, STANDARD[k].length, k)
    assert.equal(new Set(COLOR_SAFE[k]).size, COLOR_SAFE[k].length, k)
  }
  assert.equal(new Set(Object.values(COLOR_SAFE.limbs)).size, 4)
})
