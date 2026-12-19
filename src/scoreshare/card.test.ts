import assert from 'node:assert/strict'
import { test } from 'node:test'
import { songUrl, starPoints, wrapTitle } from './card.ts'

test('le lien mène à la fiche du morceau', () => {
  assert.equal(songUrl('https://music.chapote.fr', 'swan-lake'), 'https://music.chapote.fr/s/swan-lake')
  assert.equal(songUrl('https://music.chapote.fr', undefined), 'https://music.chapote.fr')
})

test('un titre long tient en deux lignes', () => {
  assert.deepEqual(wrapTitle('Swan Lake', 20), ['Swan Lake'])
  assert.deepEqual(wrapTitle('The Very Long Title Of A Song That Never Ends', 16), ['The Very Long', 'Title Of A Song…'])
  assert.deepEqual(wrapTitle('Supercalifragilisticexpialidocious', 10), ['Supercali…'])
})

test('une étoile a dix sommets', () => {
  const p = starPoints(0, 0, 10)
  assert.equal(p.length, 10)
  assert.ok(Math.abs(p[0][1] + 10) < 1e-9)
})
