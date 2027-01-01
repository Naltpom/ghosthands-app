import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beamAim, beamGlow, CONFETTI, confetti, counted, DROP, FIRST_BEAT, jump, lightGlow, numberScale, STILL } from './show.ts'

test('la salle est éteinte avant le premier temps, tout est allumé à la chute', () => {
  for (let i = 0; i < 4; i++) {
    assert.equal(beamGlow(FIRST_BEAT - 0.01, i), 0)
    assert.equal(lightGlow(FIRST_BEAT - 0.01, i, 50), 0)
    assert.ok(beamGlow(DROP, i) > 0.5 && lightGlow(DROP, i, 50) > 0.5)
    assert.equal(beamAim(DROP, i, 195), 195)
  }
  assert.equal(counted(0), 0)
  assert.equal(counted(DROP), 1)
})

test('état posé, sans animation : numéro à sa taille, public au sol, confettis tombés', () => {
  assert.ok(Math.abs(numberScale(STILL) - 1) < 0.01)
  assert.ok(Math.abs(jump(STILL, 1)) < 0.01)
  for (let i = 0; i < CONFETTI; i++) assert.ok(confetti(STILL, i).y > 844)
})
