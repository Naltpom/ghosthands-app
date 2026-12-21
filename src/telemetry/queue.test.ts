import assert from 'node:assert/strict'
import test from 'node:test'
import { crashOf, keepCrashes, playSong, screenName, take } from './queue.ts'

test('a batch never carries more than the API accepts', () => {
  assert.deepEqual(take([1, 2, 3], 2), [[1, 2], [3]])
  assert.deepEqual(take([1], 2), [[1], []])
})

test('a crash keeps its type, message and stack, and only the last ones are kept', () => {
  const c = crashOf(new TypeError('x is undefined'), true)
  assert.equal(c.message, 'TypeError: x is undefined')
  assert.ok(c.stack.length > 0 && c.fatal)
  assert.equal(crashOf('boom', false).message, 'Error: boom')
  let list = [] as ReturnType<typeof crashOf>[]
  for (let i = 0; i < 8; i++) list = keepCrashes(list, crashOf(String(i), false))
  assert.deepEqual(list.map(x => x.message), ['Error: 3', 'Error: 4', 'Error: 5', 'Error: 6', 'Error: 7'])
})

test('screenName : sans groupe ni écran admin', () => {
  assert.equal(screenName(['(tabs)', 'library']), 'library')
  assert.equal(screenName(['(tabs)']), 'home')
  assert.equal(screenName(['play', '[id]']), 'play/[id]')
  assert.equal(screenName(['(admin)', 'members']), null)
})

test('playSong : catalogue, communauté, privé', () => {
  assert.equal(playSong('12'), 's12')
  assert.equal(playSong('7', 'community'), 'p7')
  assert.equal(playSong('7', 'mine'), undefined)
})
