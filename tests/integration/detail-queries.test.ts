import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { getPayload } from 'payload'
import sharp from 'sharp'
import { demoArticle } from '../../scripts/demo-article'
import { readPost } from '../../src/lib/blog-queries'
import { paragraphs } from '../../src/lib/paragraphs'
import { readProject, readProjectArticles } from '../../src/lib/project-queries'

test('public details keep rich content and project only their linked documents', async t => {
  const database = new URL(process.env.DATABASE_URL ?? '')
  assert.ok(['localhost', '127.0.0.1'].includes(database.hostname))
  assert.ok(['/personal_site_test', '/personal_site_home_test'].includes(database.pathname))
  process.env.DISABLE_PAYLOAD_HMR = 'true'
  const { default: config } = await import('../../src/payload.config')
  const cms = await getPayload({ config })
  const slug = 'detail-' + randomUUID()
  const bytes = (doc: unknown) => Buffer.byteLength(JSON.stringify(doc), 'utf8')
  const term = await cms.create({collection:'categories',data:{name:slug,slug}})
  const tag = await cms.create({collection:'tags',data:{name:slug,slug}})
  const image = await sharp({create:{width:16,height:12,channels:3,background:'#dedede'}}).png().toBuffer()
  const media = await cms.create({collection:'media',data:{alt:'Detail upload'},
    file:{data:image,name:slug+'.png',size:image.length,mimetype:'image/png'}})
  const upload = {type:'upload',version:3,relationTo:'media',value:media.id,fields:{}}
  const long = paragraphs('技术正文'.repeat(7000))
  const overview = paragraphs('技术概览'.repeat(7000))
  overview.root.children.push(upload)
  const project = await cms.create({collection:'projects',data:{title:'Detailed project',slug,category:term.id,
    summary:'Case summary',status:'completed',cover:media.id,gallery:[media.id],overview}})
  const postIDs: number[] = []
  try {
    for (let i = 0; i < 3; i++) {
      const post = await cms.create({collection:'posts',data:{
        title:'Linked '+i,slug:slug+'-'+i,category:term.id,tags:[tag.id],summary:'Card summary',body:long,cover:media.id,
        _status:'published',publishedAt:`2030-01-0${i+1}T12:00:00Z`,
      }})
      postIDs.push(post.id)
    }
    const [a,b,c] = postIDs
    const draft = await cms.create({collection:'posts',draft:true,data:{title:'Unpublished',slug:slug+'-draft',_status:'draft'}})
    postIDs.push(draft.id)
    const body = demoArticle()
    const text = paragraphs('Internal project link').root.children[0]
    body.root.children.push(upload,{...text,children:[{...text,type:'link',version:3,
      fields:{linkType:'internal',doc:{relationTo:'projects',value:project.id}},children:text.children}]})
    const main = await cms.create({collection:'posts',data:{
      title:'Main article',slug,summary:'Primary summary',body,cover:media.id,category:term.id,tags:[tag.id],
      _status:'published',publishedAt:'2030-01-04T12:00:00Z',relatedPosts:[c,draft.id,a,b],relatedProjects:[project.id],
    }})
    postIDs.push(main.id)
    await cms.update({collection:'projects',id:project.id,data:{relatedPosts:[c,draft.id,a,b]}})

    const article = await readPost(cms,slug)
    const detail = await readProject(cms,slug)
    assert.ok(article && detail)
    assert.equal(await readPost(cms, draft.slug), null)
    const link = (id:number, index:number) => ({id,title:'Linked '+index,slug:slug+'-'+index,_status:'published'})
    assert.deepEqual(article.relatedPosts, [link(c,2),draft.id,link(a,0),link(b,1)])
    assert.deepEqual(article.relatedProjects,[{id:project.id,title:project.title,slug}])
    assert.deepEqual(detail.relatedPosts,article.relatedPosts)
    const expectedUpload = { id:media.id,alt:media.alt,mimeType:media.mimeType,filename:media.filename,url:media.url,width:16,height:12,sizes:media.sizes }
    for (const node of [article.body.root.children.find(n=>n.type==='upload'),detail.overview?.root.children.find(n=>n.type==='upload')]) {
      assert.partialDeepStrictEqual(node, {type:'upload',relationTo:'media',value:expectedUpload})
    }
    assert.partialDeepStrictEqual(article.body.root.children.at(-1),{children:[{type:'link',fields:{doc:{relationTo:'projects',value:{id:project.id,slug}}}}]})
    assert.deepEqual(article.body.root.children.find(n=>n.type==='table'),body.root.children.find(n=>n.type==='table'))
    assert.deepEqual(detail.overview?.root.children[0],overview.root.children[0])
    assert.partialDeepStrictEqual(detail.gallery,[expectedUpload])
    assert.partialDeepStrictEqual(detail.cover,expectedUpload)
    assert.partialDeepStrictEqual(article.cover,expectedUpload)

    const cards = await readProjectArticles(cms, detail)
    assert.deepEqual(cards.map(p=>p.id),[main.id,c,b,a])
    assert.ok(cards.every(p=>!('body' in p) && !('relatedPosts' in p) && !('relatedProjects' in p)))
    assert.partialDeepStrictEqual(cards[1],{summary:'Card summary',cover:{alt:media.alt,url:media.url},
      category:{name:term.name},tags:[{name:tag.name,slug}]})

    const beforeArticle = await cms.findByID({collection:'posts',id:main.id,depth:2,overrideAccess:false,draft:false})
    const beforeProject = await cms.findByID({collection:'projects',id:project.id,depth:1,overrideAccess:false})
    const beforeCards = await cms.find({collection:'posts',depth:1,overrideAccess:false,pagination:false,
      where:{or:[{relatedProjects:{contains:project.id}},{id:{in:[a,b,c,draft.id]}}]}})
    assert.ok(bytes(beforeArticle) > bytes(article) && bytes(beforeProject) > bytes(detail) && bytes(beforeCards.docs) > bytes(cards))
    t.diagnostic(`Serialized Local API bytes before -> after: article ${bytes(beforeArticle)} -> ${bytes(article)}, project ${bytes(beforeProject)} -> ${bytes(detail)}, related cards ${bytes(beforeCards.docs)} -> ${bytes(cards)}.`)
  } finally {
    try {
      for (const id of postIDs.reverse()) await cms.delete({collection:'posts',id})
      await cms.delete({collection:'projects',id:project.id})
      await cms.delete({collection:'media',id:media.id})
      await cms.delete({collection:'tags',id:tag.id})
      await cms.delete({collection:'categories',id:term.id})
    } finally { await cms.destroy() }
  }
})
