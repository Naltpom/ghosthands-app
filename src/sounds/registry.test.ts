import { test } from 'node:test'
import assert from 'node:assert/strict'
import { INSTRUMENT_KEYS } from '../instruments/index.ts'
import { STRINGS } from '../lib/i18n.ts'
import { SOUNDS, soundOf, storedSound } from './registry.ts'

test('an unknown or foreign sound falls back to the default; the default is stored as null', () => {
  assert.equal(soundOf('guitare', 'steel'), 'steel')
  assert.equal(soundOf('guitare', 'harpsichord'), 'nylon')
  assert.equal(soundOf('piano', null), 'grand')
  assert.equal(storedSound('piano', 'grand'), null)
  assert.equal(storedSound('violon', 'strings'), 'strings')
  assert.equal(storedSound('batterie', 'nope'), null)
})

test('every instrument offers three sounds, each with a label', () => {
  for (const key of INSTRUMENT_KEYS) {
    assert.equal(SOUNDS[key].length, 3, key)
    for (const s of SOUNDS[key]) assert.ok(`sound.${s}` in STRINGS.en, s)
  }
})
