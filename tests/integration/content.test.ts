import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { getPayload } from 'payload'
import sharp from 'sharp'
import { paragraphs } from '../../src/lib/paragraphs'
import { withHomeTransaction } from './home-transaction'

test('publishing, relationships, global editing, friend visibility and media persist in PostgreSQL', async () => {
  const url = new URL(process.env.DATABASE_URL ?? '')
  assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && url.pathname === '/personal_site_test')
  const prefix = randomUUID()
  const directory = await mkdtemp(path.join(tmpdir(), 'personal-site-media-'))
  process.env.MEDIA_DIR = directory
  const { default: config } = await import('../../src/payload.config')
  const cms = await getPayload({config})
  try {
    const user = await cms.create({collection:'users',data:{email:prefix+'@example.test',password:randomUUID()}})
    const edit = {user, overrideAccess:false}
    const anonymous = {overrideAccess:false}
    const category = await cms.create({collection:'categories',...edit,data:{name:prefix,slug:prefix}})
    const project = await cms.create({collection:'projects',...edit,data:{title:prefix,slug:prefix,summary:'示例',status:'active'}})
    const draft = await cms.create({collection:'posts',...edit,draft:true,data:{
      title:'草稿',slug:prefix,summary:'示例',body:paragraphs('正文'),category:category.id,relatedProjects:[project.id],
    }})
    const filter = {collection:'posts' as const,where:{id:{equals:draft.id}}}
    assert.equal((await cms.find({...filter,...anonymous})).totalDocs,0)
    await cms.update({collection:'posts',id:draft.id,...edit,data:{title:'公开版',_status:'published'}})
    await cms.update({collection:'posts',id:draft.id,...edit,draft:true,data:{title:'待审版',_status:'draft'}})
    assert.equal((await cms.find({...filter,...anonymous})).docs[0].title,'公开版')
    assert.equal((await cms.findByID({collection:'posts',id:draft.id,...edit,draft:true})).title,'待审版')
    const friend = await cms.create({collection:'friends',...edit,data:{name:prefix,url:'https://example.org',visible:false}})
    assert.equal((await cms.find({collection:'friends',...anonymous,where:{id:{equals:friend.id}}})).totalDocs,0)
    await withHomeTransaction(cms, async homeCMS => {
      await homeCMS.updateGlobal({slug:'home-page',...edit,data:{projects:[project.id]}})
      const home = await homeCMS.findGlobal({slug:'home-page',...anonymous,depth:0})
      assert.deepEqual(home.projects,[project.id])
    })
    await assert.rejects(cms.updateGlobal({slug:'profile',...anonymous,data:{name:'anonymous'}}),{status:403})
    const data = await sharp({create:{width:8,height:8,channels:3,background:'#107481'}}).png().toBuffer()
    const media = await cms.create({collection:'media',...edit,data:{alt:'示例上传'},file:{data,name:prefix+'.png',mimetype:'image/png',size:data.length}})
    assert.equal((await cms.findByID({collection:'media',id:media.id,...anonymous})).alt,'示例上传')
    assert.ok((await readFile(path.join(directory,media.filename!))).length)
    await cms.delete({collection:'media',id:media.id,...edit})
    await cms.delete({collection:'posts',id:draft.id,...edit})
    await cms.delete({collection:'projects',id:project.id,...edit})
    await cms.delete({collection:'categories',id:category.id,...edit})
    await cms.delete({collection:'friends',id:friend.id,...edit})
    await cms.delete({collection:'users',id:user.id})
  } finally {
    await cms.destroy()
    await rm(directory,{recursive:true,force:true})
  }
})
