import { test } from 'node:test'
import assert from 'node:assert/strict'
import { langOf, resolveLang, STRINGS, translator } from './i18n.ts'

test('phone language when supported, else English; a chosen language wins', () => {
  assert.equal(langOf('fr-FR'), 'fr')
  assert.equal(langOf('fr_CA'), 'fr')
  assert.equal(langOf('de-DE'), 'en')
  assert.equal(langOf(undefined), 'en')
  assert.equal(resolveLang('system', 'fr-BE'), 'fr')
  assert.equal(resolveLang('en', 'fr-FR'), 'en')
})

test('placeholders are filled and every translation keeps the same ones', () => {
  assert.equal(translator('fr')('loop.on', { a: '0:12', b: '0:24' }), 'En boucle de 0:12 à 0:24')
  assert.equal(translator('en')('settings.renews', { day: '1 May' }), 'Renews on 1 May')
  const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join()
  for (const [key, text] of Object.entries(STRINGS.en)) {
    assert.ok(STRINGS.fr[key as keyof typeof STRINGS.fr], key)
    assert.equal(holes(STRINGS.fr[key as keyof typeof STRINGS.fr]), holes(text), key)
  }
})
