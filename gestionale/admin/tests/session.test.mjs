import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession, verifySession } from '../lib/session.ts'

test('a signed session is accepted and another secret is rejected', async () => {
  const token = await createSession('test-secret')
  assert.equal(await verifySession(token, 'test-secret'), true)
  assert.equal(await verifySession(token, 'different-secret'), false)
})
test('forged, missing, malformed and altered tokens are rejected', async () => {
  for (const token of [undefined, '', 'authenticated', 'anything', 'v1.123.abc.zz']) {
    assert.equal(await verifySession(token, 'test-secret'), false)
  }
  const token = await createSession('test-secret')
  const parts = token.split('.')
  parts[1] = String(Number(parts[1]) + 3600)
  assert.equal(await verifySession(parts.join('.'), 'test-secret'), false)
  assert.equal(await verifySession(token, undefined), false)
})
test('an expired signed session is rejected', async () => {
  const original = Date.now
  let token
  try { Date.now = () => 0; token = await createSession('test-secret') }
  finally { Date.now = original }
  assert.equal(await verifySession(token, 'test-secret'), false)
})
