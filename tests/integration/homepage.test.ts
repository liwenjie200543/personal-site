import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { getPayload } from 'payload'
import sharp from 'sharp'
import { readHomePage } from '../../src/lib/homepage'
import { paragraphs } from '../../src/lib/paragraphs'
import { withHomeTransaction } from './home-transaction'

test('visible home cards preserve editorial order, publication boundaries and media without loading bodies', async t => {
  const database = new URL(process.env.DATABASE_URL ?? '')
  assert.ok(['localhost', '127.0.0.1'].includes(database.hostname))
  assert.ok(['/personal_site_test', '/personal_site_home_test'].includes(database.pathname))
  process.env.DISABLE_PAYLOAD_HMR = 'true'
  const { default: config } = await import('../../src/payload.config')
  const cms = await getPayload({ config })
  const slug = 'home-' + randomUUID()
  const postIDs: number[] = [], projectIDs: number[] = []
  const category = await cms.create({ collection: 'categories', data: { slug, name: slug } })
  const tag = await cms.create({ collection: 'tags', data: { slug, name: slug } })
  const file = await sharp({create:{width:6,height:5,channels:3,background:'#315e43'}}).png().toBuffer()
  const media = await cms.create({ collection:'media', data:{alt:'Card image fixture'},
    file:{data:file,name:slug+'.png',size:file.length,mimetype:'image/png'} })
  try {
    const body = paragraphs('技术笔记'.repeat(7000))
    for (let i = 0; i < 5; i++) {
      const id = slug + '-' + i
      const project = await cms.create({ collection:'projects', data:{
        title:id,slug:id,summary:'Card summary',overview:body,results:'Case result',cover:media.id,
        featured:true,status:'active',sortOrder:-1000000 + i,category:category.id,stack:['Next.js'],
      } })
      projectIDs.push(project.id)
      const post = await cms.create({ collection:'posts', data:{
        title:id,slug:id,summary:'Card summary',body,cover:media.id,category:category.id,tags:[tag.id],
        _status:'published',publishedAt:`2999-01-0${i + 1}T00:00:00Z`,
      } })
      postIDs.push(post.id)
    }
    const draft = await cms.create({ collection:'posts', draft:true, data:{title:'Draft',slug:slug+'-draft',_status:'draft'} })
    postIDs.push(draft.id)
    const example = await cms.create({ collection:'posts', data:{
      title:'Example', slug:slug+'-example', summary:'示例文章 · 编辑器演示', body:paragraphs('Example'),
      category:category.id, _status:'published', publishedAt:'3000-01-01T00:00:00Z',
    } })
    postIDs.push(example.id)
    const [p0, p1, p2, p3, p4] = postIDs
    const pins = [projectIDs[3], projectIDs[1], projectIDs[4], projectIDs[0]]
    await withHomeTransaction(cms, async homeCMS => {
      await homeCMS.updateGlobal({ slug:'home-page', data:{
        sections:[{kind:'posts',visible:true},{kind:'projects',visible:true}],
        projects:[...pins,pins[0]], posts:[draft.id,p1,p3,p0,p4,p2],
      } })

      const fullPost = await cms.findByID({collection:'posts',id:p1,depth:1,overrideAccess:false})
      const fullProject = await cms.findByID({collection:'projects',id:pins[0],depth:1,overrideAccess:false})
      const requested = t.mock.method(cms, 'find')
      const home = await readHomePage(homeCMS)
      assert.deepEqual(home.sections.map(s => s.kind), ['posts','projects'])
      assert.deepEqual(home.projects.map(p => p.id), pins)
      assert.deepEqual(home.posts.map(p => p.id), [p1,p3,p0])
      assert.ok(!requested.mock.calls.some(call => call.arguments[0].sort === '-publishedAt'))
      assert.ok(home.projects.every(project => !('overview' in project) && !('results' in project)))
      assert.ok(home.posts.every(post => !('body' in post) && !('relatedProjects' in post)))
      const card = home.posts[0]
      assert.equal(typeof card.cover === 'object' && card.cover?.alt, media.alt)
      assert.equal(typeof card.cover === 'object' && card.cover?.url, media.url)
      assert.equal(typeof card.category === 'object' && card.category.name, category.name)
      assert.equal(card.tags?.map(t => typeof t === 'object' && t.slug)[0], slug)
      const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value))
      assert.ok(bytes(card) < bytes(fullPost))
      assert.ok(bytes(home.projects[0]) < bytes(fullProject))
      t.diagnostic(`Same 28,000-character fixture, serialized Local API bytes: post ${bytes(fullPost)} -> ${bytes(card)}; project ${bytes(fullProject)} -> ${bytes(home.projects[0])}.`)

      await homeCMS.updateGlobal({slug:'home-page',data:{posts:[p1,p3],projects:[]}})
      const mixed = await readHomePage(homeCMS)
      assert.deepEqual(mixed.posts.map(p => p.id),[p1,p3,p4])
      assert.deepEqual(mixed.projects.map(p => p.id),projectIDs.slice(0,2))

      await homeCMS.updateGlobal({slug:'home-page',data:{posts:[draft.id]}})
      const automatic = await readHomePage(homeCMS)
      assert.deepEqual(automatic.posts.map(p => p.id),[p4,p3,p2])

      await homeCMS.updateGlobal({slug:'home-page',data:{
        sections:[{kind:'posts',visible:false},{kind:'projects',visible:false},{kind:'intro',visible:true}],
      }})
      requested.mock.resetCalls()
      const hidden = await readHomePage(homeCMS)
      assert.deepEqual(hidden.sections.map(s=>s.kind),['intro'])
      assert.deepEqual(hidden.posts,[])
      assert.deepEqual(hidden.projects,[])
      assert.ok(!requested.mock.calls.some(call => ['posts','projects'].includes(call.arguments[0].collection)))
      requested.mock.restore()
    })
  } finally {
    try {
      for (const id of postIDs) await cms.delete({collection:'posts',id})
      for (const id of projectIDs) await cms.delete({collection:'projects',id})
      await cms.delete({collection:'media',id:media.id})
      await cms.delete({collection:'tags',id:tag.id})
      await cms.delete({collection:'categories',id:category.id})
    } finally { await cms.destroy() }
  }
})
