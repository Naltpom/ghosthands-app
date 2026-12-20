import assert from 'node:assert/strict'
import test from 'node:test'
import { firstSongs } from './picks.ts'

const s = (id: number, instrument: string, level: number | null, free = false, likes = 0) => ({ id, instrument, level, free, likes })

test('first songs: the chosen instrument, nearest level, free then liked first', () => {
  const sheets = [s(1, 'piano', 5), s(2, 'piano', 2, false, 9), s(3, 'piano', 2, true), s(4, 'batterie', 2, true),
    s(5, 'piano', null, true, 99), s(6, 'piano', 3)]
  assert.deepEqual(firstSongs(sheets, ['piano'], 2).map(x => x.id), [3, 2, 6])
  assert.deepEqual(firstSongs(sheets, ['piano'], null).map(x => x.id), [3, 2, 6])
  assert.deepEqual(firstSongs(sheets, ['violon'], 2), [])
})

test('first songs: several instruments take turns, an empty one gives its place', () => {
  const sheets = [s(1, 'piano', 2), s(2, 'piano', 2), s(3, 'violon', 2), s(4, 'piano', 2), s(5, 'violon', 2)]
  assert.deepEqual(firstSongs(sheets, ['piano', 'violon'], 2).map(x => x.id), [1, 3, 2])
  assert.deepEqual(firstSongs(sheets, ['guitare', 'violon'], 2).map(x => x.id), [3, 5])
})
