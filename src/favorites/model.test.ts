import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NO_FAVORITES, pickInOrder, withFavorite } from './model.ts'

test('a favorite is added or removed per kind, unchanged when already in that state', () => {
  const a = withFavorite(NO_FAVORITES, 'sheet', 3, true)
  assert.deepEqual([...a.sheet], [3])
  assert.equal(a.post.size, 0)
  assert.equal(withFavorite(a, 'sheet', 3, true), a)
  assert.equal(withFavorite(a, 'sheet', 3, false).sheet.size, 0)
  assert.equal(NO_FAVORITES.sheet.size, 0)
})

test('a new favorite comes first', () => {
  assert.deepEqual([...withFavorite(withFavorite(NO_FAVORITES, 'sheet', 3, true), 'sheet', 7, true).sheet], [7, 3])
})

test('favorites keep the API order and skip songs no longer in the catalog', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }]
  assert.deepEqual(pickInOrder([3, 9, 1], items).map(x => x.id), [3, 1])
})
