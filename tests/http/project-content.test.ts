import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { getPayload } from 'payload'
import { paragraphs } from '../../src/lib/paragraphs'

test('a complete case renders its editorial fields and never links unpublished articles', async () => {
  const database = new URL(process.env.DATABASE_URL ?? '')
  const origin = new URL(process.env.SITE_URL ?? '')
  assert.ok(['localhost', '127.0.0.1'].includes(database.hostname) && database.pathname === '/personal_site_test')
  assert.ok(['localhost', '127.0.0.1'].includes(origin.hostname))
  // This one-shot fixture runs alongside Next.js and must not attach to its HMR socket.
  process.env.DISABLE_PAYLOAD_HMR = 'true'
  const { default: config } = await import('../../src/payload.config')
  const cms = await getPayload({ config })
  const slug = 'case-' + randomUUID()
  const category = await cms.create({ collection: 'categories', data: { name: slug, slug } })
  const postIDs: number[] = []
  let projectID: number | undefined
  try {
    for (const status of ['published', 'draft'] as const) {
      const post = await cms.create({ collection: 'posts', draft: status === 'draft', data: {
        title: status, slug: slug + '-' + status, category: category.id, summary: status,
        body: paragraphs(status), _status: status,
      } })
      postIDs.push(post.id)
    }
    const copy = {
      background: 'Case background fixture', features: 'Core feature fixture', architecture: 'Architecture fixture',
      implementation: 'Implementation fixture', challenges: 'Challenge fixture', results: 'Outcome fixture',
    }
    const project = await cms.create({ collection: 'projects', data: {
      title: slug, slug, summary: 'Case summary fixture', status: 'completed', ...copy,
      overview: paragraphs('Rich overview fixture'), stack: ['Stack fixture'], category: category.id,
      demoURL: 'https://example.org/demo', githubURL: 'https://github.com/example/fixture', relatedPosts: postIDs,
    } })
    projectID = project.id
    const response = await fetch(new URL('/projects/' + slug, origin))
    assert.equal(response.status, 200)
    const html = await response.text()
    for (const content of [...Object.values(copy), 'Rich overview fixture', '已完成', 'Stack fixture']) {
      assert.ok(html.includes(content), content)
    }
    for (const href of ['https://example.org/demo', 'https://github.com/example/fixture', '/blog/' + slug + '-published']) {
      assert.ok(html.includes('href="' + href + '"'), href)
    }
    assert.ok(!html.includes('href="/blog/' + slug + '-draft"'))
  } finally {
    try {
      if (projectID !== undefined) await cms.delete({ collection: 'projects', id: projectID })
      for (const id of postIDs) await cms.delete({ collection: 'posts', id })
      await cms.delete({ collection: 'categories', id: category.id })
    } finally { await cms.destroy() }
  }
})
