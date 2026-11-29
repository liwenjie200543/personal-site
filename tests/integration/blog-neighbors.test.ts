import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'
import { adjacentPosts } from '../../src/lib/blog-queries'
import { paragraphs } from '../../src/lib/paragraphs'

test('bounded article neighbors match the published archive across ties, legacy nulls and both edges', async t => {
  const database = new URL(process.env.DATABASE_URL ?? '')
  assert.ok(['localhost', '127.0.0.1'].includes(database.hostname) && database.pathname === '/personal_site_test')
  process.env.DISABLE_PAYLOAD_HMR = 'true'
  const { default: config } = await import('../../src/payload.config')
  const cms = await getPayload({ config })
  const prefix = 'neighbors-' + randomUUID()
  const category = await cms.create({ collection: 'categories', data: { name: prefix, slug: prefix } })
  const ids: number[] = []
  try {
    // Each non-null year repeats; later IDs win ties. Three legacy nulls
    // exercise ordering within the null group and across its boundary.
    const years = [null, 1990, 2030, 2030, 2020, null, 1990, 2020, null, 2040, 2030, 2020]
    for (const [i, year] of years.entries()) {
      const post = await cms.create({ collection: 'posts', data: {
        title: 'Fixture ' + i, slug: prefix + '-' + i, summary: prefix, category: category.id,
        body: paragraphs(prefix), _status: 'published', publishedAt: (year ?? 2000) + '-06-01T12:00:00.000Z',
      } })
      ids.push(post.id)
      // The publication hook backfills empty dates. Model an existing row
      // from before that hook without changing application validation.
      if (!year) await cms.db.drizzle.execute(sql`UPDATE posts SET published_at = NULL WHERE id = ${post.id}`)
    }
    const draft = await cms.create({ collection: 'posts', draft: true, data: {
      slug: prefix + '-draft', title: 'Draft', publishedAt: '2030-06-01T12:00:00.000Z', _status: 'draft',
    } })
    ids.push(draft.id)
    const reference = await cms.find({
      collection: 'posts', draft: false, overrideAccess: false, pagination: false, depth: 0,
      where: { _status: { equals: 'published' } }, sort: ['-publishedAt', '-id'],
      select: { slug: true, title: true, publishedAt: true, _status: true },
    })
    const fixture = reference.docs.filter(p => p.slug.startsWith(prefix))
    assert.equal(fixture.length, years.length)
    assert.equal(fixture.filter(p => !p.publishedAt).length, 3)

    const reads = t.mock.method(cms.db, 'find')
    let neighborRows = 0
    for (const [i, post] of reference.docs.entries()) {
      reads.mock.resetCalls()
      const { older, newer } = await adjacentPosts(cms, post)
      assert.equal(older?.id, reference.docs[i + 1]?.id)
      assert.equal(newer?.id, reference.docs[i - 1]?.id)
      assert.equal(reads.mock.calls.length, 2)
      for (const call of reads.mock.calls) {
        assert.equal(call.arguments[0].limit, 1)
        assert.equal(call.arguments[0].pagination, false)
        const result = await call.result
        assert.ok(result)
        assert.ok(result.docs.length <= 1)
        neighborRows += result.docs.length
      }
    }
    reads.mock.resetCalls()
    assert.deepEqual(await adjacentPosts(cms, draft), { older: undefined, newer: undefined })
    assert.equal(reads.mock.calls.length, 0)
    reads.mock.restore()
    t.diagnostic(`Compared ${reference.docs.length} public articles; baseline returned ${reference.docs.length} rows per lookup; bounded lookups returned ${neighborRows} rows in total.`)
  } finally {
    try {
      for (const id of ids) await cms.delete({ collection: 'posts', id })
      await cms.delete({ collection: 'categories', id: category.id })
    } finally { await cms.destroy() }
  }
})
