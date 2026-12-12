import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { paragraphs } from '../../src/lib/paragraphs'

test('the search index excludes article bodies, drafts and unpublished edits', async t => {
  const database = new URL(process.env.DATABASE_URL ?? '')
  assert.ok(['localhost', '127.0.0.1'].includes(database.hostname) && database.pathname === '/personal_site_test')
  const { getCMS } = await import('../../src/lib/public-content')
  const { GET } = await import('../../src/app/search.json/route')
  const cms = await getCMS()
  const slug = 'search-' + randomUUID()
  const category = await cms.create({ collection: 'categories', data: { name: slug, slug } })
  const postIDs: number[] = []
  t.after(async () => {
    try {
      for (const id of postIDs) await cms.delete({ collection: 'posts', id })
      await cms.delete({ collection: 'categories', id: category.id })
    } finally { await cms.destroy() }
  })
  const draft = await cms.create({
    collection: 'posts', draft: true, data: { title: slug + '-draft', slug: slug + '-draft', _status: 'draft' },
  })
  postIDs.push(draft.id)
  const post = await cms.create({ collection: 'posts', data: {
    title: slug, slug, category: category.id, summary: slug + '-published',
    body: paragraphs(slug + '-body'), _status: 'published',
  } })
  postIDs.push(post.id)
  await cms.update({
    collection: 'posts', id: post.id, draft: true, data: { summary: slug + '-edited', _status: 'draft' },
  })
  const response = await GET()
  const json = await response.text()
  assert.ok(json.includes(slug + '-published'))
  for (const hidden of ['-body', '-draft', '-edited']) assert.ok(!json.includes(slug + hidden))
})
