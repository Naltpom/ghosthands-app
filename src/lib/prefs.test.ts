import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_PREFS, parsePrefs, styleOf } from './prefs.ts'

test('stored preferences, defaults for anything missing or unknown', () => {
  assert.deepEqual(parsePrefs(null), DEFAULT_PREFS)
  assert.deepEqual(parsePrefs('not json'), DEFAULT_PREFS)
  assert.deepEqual(parsePrefs('{"metronome":false,"tempo":75,"lang":"fr","styles":{"batterie":2,"piano":7},"instrument":"piano"}'), { metronome: false, tempo: 75, lang: 'fr', styles: { batterie: 2 }, instrument: 'piano', latencyMs: null, level: null, onboarded: true, countIn: true, colorBlind: false })
  assert.equal(parsePrefs('{"level":3,"onboarded":false}').level, 3)
  assert.equal(parsePrefs('{"level":9}').level, null)
  assert.equal(parsePrefs('{"latencyMs":143.6}').latencyMs, 144)
  assert.equal(parsePrefs('{"latencyMs":900}').latencyMs, null)
  assert.deepEqual(parsePrefs('{"metronome":"no","tempo":42,"lang":"de","styles":"x","instrument":"<b>"}'), { ...DEFAULT_PREFS, onboarded: true })
})

test('visual style 1 for any instrument not chosen yet', () => {
  assert.equal(styleOf({ styles: {} }, 'batterie'), 1)
  assert.equal(styleOf({ styles: { batterie: 2 } }, 'batterie'), 2)
  assert.equal(styleOf({ styles: { batterie: 2 } }, 'piano'), 1)
})
