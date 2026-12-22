import assert from 'node:assert/strict'
import { test } from 'node:test'
import { launchChecked, launchQuiet } from './launch.ts'

test('launchQuiet attend les deux et retient la première réponse de chacun', async () => {
  let quiet: boolean | null = null
  void launchQuiet().then(q => { quiet = q })
  launchChecked('gates', false)
  await Promise.resolve()
  assert.equal(quiet, null)
  launchChecked('store', true)
  launchChecked('store', false)
  assert.equal(await launchQuiet(), false)
})
