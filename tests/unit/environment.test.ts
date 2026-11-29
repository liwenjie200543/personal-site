import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getEnvironment } from '../../src/lib/environment'

const valid = { PAYLOAD_SECRET: 'x'.repeat(32), DATABASE_URL: 'postgres://localhost/personal_site_test', SITE_URL: 'http://localhost:3000/' }
test('normalizes a valid site origin', () => {
  assert.equal(getEnvironment(valid).siteURL, 'http://localhost:3000')
})
test('rejects missing secrets, other database schemes and path-based site URLs', () => {
  for (const invalid of [{PAYLOAD_SECRET: ''}, {DATABASE_URL: 'https://db/site'}, {SITE_URL: 'https://site.example/blog'}]) {
    assert.throws(() => getEnvironment({ ...valid, ...invalid }))
  }
})
