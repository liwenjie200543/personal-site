import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { chromium, expect } from '@playwright/test'
import { getPayload } from 'payload'
import sharp from 'sharp'
import { paragraphs } from '../../src/lib/paragraphs'

test('CMS diagrams, image zoom and reading metadata work with keyboard and both themes', { timeout:120_000 }, async t => {
  const db = new URL(process.env.DATABASE_URL || '')
  assert.ok(['localhost','127.0.0.1'].includes(db.hostname) && db.pathname==='/personal_site_test')
  process.env.DISABLE_PAYLOAD_HMR='true'
  const {default:config}=await import('../../src/payload.config')
  const cms=await getPayload({config})
  const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || undefined})
  const slug='reading-media-'+randomUUID()
  const category=await cms.create({collection:'categories',data:{name:'阅读测试',slug}})
  const data=await sharp({create:{width:200,height:120,channels:3,background:'#216655'}}).png().toBuffer()
  const media=await cms.create({collection:'media',data:{alt:'阅读图片验收'},file:{data,name:slug+'.png',size:data.length,mimetype:'image/png'}})
  t.after(async()=>{
    await browser.close()
    try {
      await cms.delete({collection:'posts',where:{slug:{equals:slug}}})
      await cms.delete({collection:'media',id:media.id})
      await cms.delete({collection:'categories',id:category.id})
    } finally { await cms.destroy() }
  })
  const body=paragraphs('独立测试库中的阅读交互。')
  body.root.children.push(
    {type:'block',version:2,fields:{blockType:'Code',language:'mermaid',code:'graph LR\n  CMS --> Adapter\n  Adapter --> UI'}},
    {type:'block',version:2,fields:{blockType:'Code',language:'mermaid',code:'not-a-valid-diagram'}},
  )
  await cms.create({collection:'posts',data:{title:'阅读交互验收',slug,summary:'临时回归数据',category:category.id,body,cover:media.id,_status:'published'}})
  const page=await browser.newPage({baseURL:process.env.SITE_URL,viewport:{width:390,height:844},reducedMotion:'reduce'})
  await page.goto('/blog/'+slug)
  const diagram=page.locator('.mermaid-canvas svg').first()
  await expect(diagram).toBeVisible({timeout:45_000})
  await expect(page.locator('.mermaid-figure').last().getByRole('status')).toContainText('图表暂时无法显示')
  await expect(page.locator('.article-meta')).toContainText('分钟阅读')
  const before=await diagram.getAttribute('id')
  await page.getByRole('button',{name:'深色模式',exact:true}).click()
  await expect.poll(()=>diagram.getAttribute('id')).not.toBe(before)
  const zoom=page.getByRole('link',{name:'放大查看：阅读图片验收'})
  await zoom.focus()
  await page.keyboard.press('Enter')
  const viewer=page.getByRole('dialog',{name:'图片查看器'})
  await expect(viewer).toBeVisible()
  await viewer.getByRole('button',{name:'放大',exact:true}).click()
  await expect(viewer).toContainText('150%')
  await page.keyboard.press('Escape')
  await expect(viewer).not.toBeVisible()
  await expect(zoom).toBeFocused()
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.goto('/en/blog/'+slug)
  await expect(page.locator('.article-meta')).toContainText('min read')
  await expect(page.getByRole('link',{name:'Enlarge: 阅读图片验收'})).toBeVisible()
  const plain=await browser.newPage({baseURL:process.env.SITE_URL,javaScriptEnabled:false})
  await plain.goto('/blog/'+slug)
  await expect(plain.getByRole('link',{name:'放大查看：阅读图片验收'})).toHaveAttribute('href',/\/api\/media\/file\//)
  await plain.locator('.diagram-source').first().locator('summary').click()
  await expect(plain.locator('.diagram-source').first().locator('pre')).toContainText('CMS --> Adapter')
})
