import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_PREFS, parsePrefs } from './prefs.ts'

test('stored preferences, defaults for anything missing or unknown', () => {
  assert.deepEqual(parsePrefs(null), DEFAULT_PREFS)
  assert.deepEqual(parsePrefs('not json'), DEFAULT_PREFS)
  assert.deepEqual(parsePrefs('{"metronome":false,"tempo":75,"lang":"fr"}'), { metronome: false, tempo: 75, lang: 'fr' })
  assert.deepEqual(parsePrefs('{"metronome":"no","tempo":42,"lang":"de"}'), DEFAULT_PREFS)
})
