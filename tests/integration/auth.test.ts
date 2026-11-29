import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { getPayload } from 'payload'

test('administrator can log in and anonymous callers cannot list or create users', async () => {
  const url = new URL(process.env.DATABASE_URL ?? '')
  assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && url.pathname === '/personal_site_test', 'use the local personal_site_test database')
  const { default: config } = await import('../../src/payload.config')
  const payload = await getPayload({ config })
  const email = randomUUID() + '@example.test'
  const password = randomUUID()
  try {
    const user = await payload.create({ collection: 'users', data: { email, password } })
    try {
      const login = await payload.login({ collection: 'users', data: { email, password } })
      assert.ok(login.user)
      assert.equal(login.user.id, user.id)
      assert.ok(login.token)
      await assert.rejects(payload.find({ collection: 'users', overrideAccess: false }), { status: 403 })
      await assert.rejects(payload.create({ collection: 'users', overrideAccess: false, data: { email: randomUUID() + '@example.test', password } }), { status: 403 })
    } finally { await payload.delete({ collection: 'users', id: user.id }) }
  } finally { await payload.destroy() }
})
