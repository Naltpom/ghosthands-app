import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emailError, emailOk } from './emailForm.ts'

test('email address: a local part, an @ and a domain with a dot', () => {
  assert.ok(emailOk('ana@chapote.fr'))
  assert.ok(emailOk(' ana@chapote.fr '))
  assert.ok(!emailOk('ana@chapote'))
  assert.ok(!emailOk('ana chapote.fr'))
  assert.ok(!emailOk(''))
})

test('API refusals map to a message', () => {
  assert.equal(emailError(400, 'wrong_credentials'), 'wrongCredentials')
  assert.equal(emailError(403, 'account_blocked'), 'blocked')
  assert.equal(emailError(400, 'wrong_code'), 'wrongCode')
  assert.equal(emailError(400, 'code_expired'), 'expired')
  assert.equal(emailError(429, 'too_many_attempts'), 'tooMany')
  assert.equal(emailError(409, 'email_taken'), 'taken')
  assert.equal(emailError(422, 'At least 8 characters.'), 'short')
  assert.equal(emailError(500, 'HTTP 500'), 'error')
})
