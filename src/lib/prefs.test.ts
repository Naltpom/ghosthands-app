import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chosenInstruments, DEFAULT_PREFS, panelStyleOf, parsePrefs, styleOf } from './prefs.ts'

test('stored preferences, defaults for anything missing or unknown', () => {
  assert.deepEqual(parsePrefs(null), DEFAULT_PREFS)
  assert.deepEqual(parsePrefs('not json'), DEFAULT_PREFS)
  assert.deepEqual(parsePrefs('{"metronome":false,"tempo":75,"lang":"fr","styles":{"batterie":2,"piano":7},"instrument":"piano"}'), { metronome: false, tempo: 75, lang: 'fr', styles: { batterie: 2 }, instrument: 'piano', instruments: [], latencyMs: null, level: null, onboardingVersion: 0, countIn: true, colorBlind: false, backdrop: 'notes', violinLabels: 'fingers', gameScreen: 'portrait', backing: 30, mix: {} })
  assert.deepEqual(parsePrefs('{"instruments":["piano","violon","piano","<b>",3]}').instruments, ['piano', 'violon'])
  assert.deepEqual(parsePrefs('{"instruments":"piano"}').instruments, [])
  assert.deepEqual(chosenInstruments({ instrument: 'piano', instruments: [] }), ['piano'])
  assert.deepEqual(chosenInstruments({ instrument: 'piano', instruments: ['violon', 'batterie'] }), ['violon', 'batterie'])
  assert.equal(parsePrefs('{"level":3}').level, 3)
  assert.equal(parsePrefs('{"onboardingVersion":2}').onboardingVersion, 2)
  assert.equal(parsePrefs('{"onboardingVersion":"x"}').onboardingVersion, 0)
  assert.deepEqual(parsePrefs('{"backing":45,"mix":{"basse":0,"piano":300,"x":5}}').mix, { basse: 0 })
  assert.equal(parsePrefs('{"backing":"fort"}').backing, 30)
  assert.equal(parsePrefs('{"level":9}').level, null)
  assert.equal(parsePrefs('{"violinLabels":"notes"}').violinLabels, 'notes')
  assert.equal(parsePrefs('{"violinLabels":"x"}').violinLabels, 'fingers')
  assert.equal(parsePrefs('{"gameScreen":"landscape"}').gameScreen, 'landscape')
  assert.equal(parsePrefs('{"gameScreen":"x"}').gameScreen, 'portrait')
  assert.equal(parsePrefs('{"latencyMs":143.6}').latencyMs, 144)
  assert.equal(parsePrefs('{"latencyMs":900}').latencyMs, null)
  assert.deepEqual(parsePrefs('{"metronome":"no","tempo":42,"lang":"de","styles":"x","instrument":"<b>"}'), DEFAULT_PREFS)
})

test('visual style 1 for any instrument not chosen yet', () => {
  assert.equal(styleOf({ styles: {} }, 'batterie'), 1)
  assert.equal(styleOf({ styles: { batterie: 2 } }, 'batterie'), 2)
  assert.equal(styleOf({ styles: { batterie: 2 } }, 'piano'), 1)
  assert.deepEqual(parsePrefs('{"styles":{"piano":3}}').styles, { piano: 3 })
  assert.equal(panelStyleOf({ styles: { piano: 3 } }, 'piano'), 1)
  assert.equal(panelStyleOf({ styles: { piano: 2 } }, 'piano'), 2)
})
