import { test } from 'node:test'
import assert from 'node:assert/strict'
import { codeFor, groupedSecret, recoveryCode, totpCode } from './twofaCode.ts'

test('authenticator code: six digits, spaces and dashes ignored', () => {
  assert.equal(totpCode('123456'), '123456')
  assert.equal(totpCode(' 123 456 '), '123456')
  assert.equal(totpCode('123-456'), '123456')
  assert.equal(totpCode('12345'), null)
  assert.equal(totpCode('12345a'), null)
  assert.equal(totpCode('1234567'), null)
})

test('recovery code: any case, with or without the dash', () => {
  assert.equal(recoveryCode('abcde-01234'), 'abcde-01234')
  assert.equal(recoveryCode('ABCDE01234'), 'abcde-01234')
  assert.equal(recoveryCode(' abcde 01234 '), 'abcde-01234')
  assert.equal(recoveryCode('abcde-0123'), null)
  assert.equal(recoveryCode('ghijk-01234'), null)
})

test('code by kind and readable secret', () => {
  assert.equal(codeFor('totp', '000 111'), '000111')
  assert.equal(codeFor('recovery', '000 111'), null)
  assert.equal(groupedSecret('ABCDEFGHIJ'), 'ABCD EFGH IJ')
})
