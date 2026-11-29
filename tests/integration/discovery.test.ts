import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { paragraphs } from '../../src/lib/paragraphs'

test('RSS and sitemap update when a real post is published and withdrawn', async () => {
  const db = new URL(process.env.DATABASE_URL ?? '')
  assert.ok(['localhost','127.0.0.1'].includes(db.hostname) && db.pathname === '/personal_site_test')
  process.env.DISABLE_PAYLOAD_HMR = 'true'
  const { getCMS } = await import('../../src/lib/public-content')
  const { GET } = await import('../../src/app/rss.xml/route')
  const { default:sitemap } = await import('../../src/app/sitemap')
  const cms = await getCMS()
  const slug = randomUUID()
  try {
    const category = await cms.create({collection:'categories',data:{name:slug,slug}})
    const post = await cms.create({collection:'posts',draft:true,data:{
      title:'A & B',slug,summary:'<notes>',category:category.id,body:paragraphs('正文'),_status:'draft',
    }})
    async function entries() {
      const response = await GET(new Request('http://localhost/rss.xml'))
      const feed = await response.text()
      const map = await sitemap()
      return {feed,map,contains:[feed.includes(slug),map.some(entry=>entry.url.endsWith('/blog/'+slug))]}
    }
    try {
      assert.deepEqual((await entries()).contains,[false,false])
      await cms.update({collection:'posts',id:post.id,data:{_status:'published'}})
      const published = await entries()
      assert.deepEqual(published.contains,[true,true])
      assert.ok(published.feed.includes('A &amp; B'))
      assert.ok(published.map.some(entry=>entry.url.endsWith('/category/'+slug)))
      await cms.update({collection:'posts',id:post.id,data:{_status:'draft'}})
      assert.deepEqual((await entries()).contains,[false,false])
    } finally {
      await cms.delete({collection:'posts',id:post.id})
      await cms.delete({collection:'categories',id:category.id})
    }
  } finally { await cms.destroy() }
})
