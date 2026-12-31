import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {test} from 'node:test'
import {getPayload} from 'payload'
import sharp from 'sharp'
import {paragraphs} from '../../src/lib/paragraphs'

test('published archive, taxonomies, article navigation and authenticated preview', async () => {
  process.env.DISABLE_PAYLOAD_HMR = 'true'
  const database = new URL(process.env.DATABASE_URL || '')
  const origin = new URL(process.env.SITE_URL || '')
  const local = ['127.0.0.1','localhost']
  assert.ok(local.includes(origin.hostname) && local.includes(database.hostname) && database.pathname === '/personal_site_test')
  const {default:config}=await import('../../src/payload.config')
  const cms=await getPayload({config})
  const prefix='qa-'+randomUUID()
  const privateSummary='Private draft summary '+randomUUID()
  const body=paragraphs('测试正文')
  const paragraph=body.root.children[0]
  const heading={...paragraph,type:'heading',tag:'h2'}
  body.root.children=[heading,paragraph,heading,{
    type:'block',version:2,format:'',fields:{blockType:'Code',language:'javascript',code:'const answer = 42;'},
  }]
  const posts:number[]=[]
  const term=await cms.create({collection:'categories',data:{name:prefix,slug:prefix}})
  const tag=await cms.create({collection:'tags',data:{name:prefix,slug:prefix}})
  const password=randomUUID()
  const user=await cms.create({collection:'users',data:{email:prefix+'@example.test',password}})
  const image=await sharp({create:{width:12,height:8,channels:3,background:'#b1b0b0'}}).png().toBuffer()
  const media=await cms.create({collection:'media',data:{alt:'Embedded '+prefix},
    file:{data:image,name:prefix+'.png',size:image.length,mimetype:'image/png'}})
  const get=(path:string, headers?:Record<string,string>)=>fetch(new URL(path,origin),{headers})
  try {
    for(const [url,message,label,href] of [
      ['/blog/category/'+prefix,'这个分类下还没有文章。','查看全部文章','/blog'],
      ['/en/blog/tag/'+prefix,'No articles with this tag yet.','View all articles','/en/blog'],
    ]){
      const response=await get(url)
      assert.equal(response.status,200,url)
      assert.match(response.headers.get('content-type') || '',/^text\/html\b/i,url)
      const html=(await response.text()).replace(/<(script|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,'')
      assert.ok(html.replace(/<[^>]+>/g,'').includes(message),url+' '+message)
      const links=Array.from(html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi))
      assert.ok(links.some(([,target,text])=>target===href && text.replace(/<[^>]+>/g,'').trim()===label),url+' '+label)
    }
    for(const suffix of ['older','draft','newer']) {
      const published=suffix!=='draft'
      const created=await cms.create({collection:'posts',draft:!published,data:{
        title:prefix+'-'+suffix,slug:prefix+'-'+suffix,category:term.id,tags:[tag.id],summary:published?prefix:privateSummary,body,
        _status:published?'published':'draft',publishedAt:'2030-01-01T00:00:00.000Z',
      }})
      posts.push(created.id)
    }
    body.root.children.push(
      {type:'upload',version:3,relationTo:'media',value:media.id,fields:{}},
      {...paragraph,children:[{...paragraph,type:'link',version:3,
        fields:{linkType:'internal',doc:{relationTo:'posts',value:posts[0]}},
        children:paragraphs('Linked article in body').root.children[0].children}]},
    )
    await cms.update({collection:'posts',id:posts[2],data:{body,relatedPosts:[posts[0],posts[1]]}})
    for(const url of ['/blog','/blog/category/'+prefix,'/blog/tag/'+prefix]){
      const response=await get(url)
      assert.equal(response.status,200)
      const html=await response.text()
      assert.ok(html.includes(prefix+'-newer'))
      assert.ok(!html.includes(prefix+'-draft'))
    }
    const html=await (await get('/blog/'+prefix+'-newer')).text()
    for(const expected of ['id="section-1"','id="section-2"','href="#section-2"','hljs-keyword','复制代码','复制分享链接','上一篇','相关文章',prefix+'-older']){
      assert.ok(html.includes(expected),expected)
    }
    assert.ok(html.includes('alt="Embedded '+prefix+'"'))
    assert.ok(html.includes('/api/media/file/'+media.filename))
    assert.match(html,new RegExp('<a[^>]*href="/blog/'+prefix+'-older"[^>]*>Linked article in body</a>'))
    assert.ok(!html.includes(prefix+'-draft'))
    for(const url of ['/blog/'+prefix+'-draft','/preview/posts/'+posts[1],'/blog/tag/missing-'+prefix]){
      const response=await get(url)
      assert.equal(response.status,404,url)
      const missingHTML=await response.text()
      assert.ok(missingHTML.includes('页面未找到') && !missingHTML.includes(privateSummary),url)
    }
    const login=await cms.login({collection:'users',data:{email:user.email,password}})
    const preview=await get('/preview/posts/'+posts[1],{Authorization:'JWT '+login.token})
    assert.equal(preview.status,200)
    const previewHTML=await preview.text()
    assert.ok(previewHTML.includes(prefix+'-draft') && previewHTML.includes('hljs-keyword'))
    assert.ok(!previewHTML.includes('复制分享链接'))
  } finally {
    for(const id of posts.reverse()) await cms.delete({collection:'posts',id})
    await cms.delete({collection:'media',id:media.id})
    await cms.delete({collection:'categories',id:term.id})
    await cms.delete({collection:'tags',id:tag.id})
    await cms.delete({collection:'users',id:user.id})
    await cms.destroy()
  }
})
