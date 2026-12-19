import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextStep, ONBOARDING_VERSION as V } from './version.ts'

test('pseudo d’abord, puis l’accueil une fois par version et par compte', () => {
  assert.equal(nextStep(0, null, false), 'onboarding')
  assert.equal(nextStep(V, null, false), null)
  assert.equal(nextStep(V, null, true), 'handle')
  assert.equal(nextStep(0, { onboarding_version: 0 }, true), 'onboarding')
  assert.equal(nextStep(V, { onboarding_version: 0 }, true), 'onboarding')
  assert.equal(nextStep(0, { onboarding_version: V }, true), null)
  assert.equal(nextStep(V, {}, true), 'onboarding')
})
