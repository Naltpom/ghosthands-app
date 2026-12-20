import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { SheetSummary } from '../lib/catalog.ts'
import { activeCount, filterOffline, NO_FILTERS, query, toggleLevel, type Filters } from './filters.ts'

const base: Filters = NO_FILTERS
const sheet = (id: number, over: Partial<SheetSummary>) => ({ id, title: 'Song', composer: null, instrument: 'piano', level: 2, bpm: 100, ...over }) as SheetSummary

test('le bouton Filtres compte ce qui s’écarte du défaut', () => {
  assert.equal(activeCount(base), 0)
  assert.equal(activeCount({ ...base, instrument: 'piano', levels: [1, 2], tempo: 'fast', style: 'jazz', saved: true }), 6)
})

test('les niveaux s’ajoutent et se retirent, triés', () => {
  assert.deepEqual(toggleLevel([3], 1), [1, 3])
  assert.deepEqual(toggleLevel([1, 3], 3), [1])
})

test('la requête ne garde que les filtres posés', () => {
  assert.equal(query(base, ' ', 0), 'source=all&sort=new&offset=0')
  assert.equal(query({ ...base, instrument: 'violon', levels: [2, 4], tempo: 'slow', style: 'rock', saved: true }, 'a&b', 30),
    'source=all&sort=new&offset=30&instrument=violon&level=2&level=4&tempo=slow&style=rock&saved=true&q=a%26b')
})

test('hors connexion, le catalogue se filtre comme l’API', () => {
  const list = [sheet(1, { title: 'Swan Lake' }), sheet(2, { instrument: 'batterie', bpm: 150 }), sheet(3, { level: 5, bpm: null })]
  assert.deepEqual(filterOffline(list, { ...base, instrument: 'piano' }, 'swan').map(s => s.id), [1])
  assert.deepEqual(filterOffline(list, { ...base, tempo: 'fast' }, '').map(s => s.id), [2])
  assert.deepEqual(filterOffline(list, { ...base, levels: [5] }, '').map(s => s.id), [3])
  assert.deepEqual(filterOffline(list, { ...base, source: 'community' }, ''), [])
})
