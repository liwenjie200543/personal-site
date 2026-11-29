import assert from 'node:assert/strict'
import { test } from 'node:test'

const origin = new URL(process.env.SITE_URL || 'http://localhost:3000')

test('unmatched and missing public resources return a Chinese HTTP 404 with native recovery links', async () => {
  const paths = [
    '/this-page-does-not-exist', '/missing/nested/path', '/blog/missing-article',
    '/projects/missing-project', '/blog/category/missing-category', '/blog/tag/missing-tag',
    '/preview/posts/invalid', '/projects?category=unknown-category', '/blog?page=99999', '/projects?page=99999',
  ]
  for (const path of paths) {
    const response = await fetch(new URL(path, origin), { redirect: 'manual' })
    assert.equal(response.status, 404, path)
    const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/)?.[1] || ''
    assert.match(body, /<main[^>]*lang="zh-CN"/, path)
    if (html.includes('class="missing-fallback"')) {
      assert.match(html, /<meta name="site-missing-page" content="true"/, path)
      assert.match(body, /<noscript><div class="missing-fallback"[^>]*>[\s\S]*?<\/div><\/noscript>/, path)
    }
    assert.match(body, /<h1[^>]*>页面未找到<\/h1>/, path)
    const navigation = body.match(/<nav aria-label="缺页导航"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || ''
    for (const [href, label] of [['/', '返回首页'], ['/projects', '浏览作品'], ['/blog', '阅读博客']]) {
      assert.ok(navigation.includes('href="' + href + '"') && navigation.includes(label), path + ' ' + href)
    }
  }
})

test('the public missing-page boundary preserves Payload API and admin routing', async () => {
  const api = await fetch(new URL('/api/categories?limit=1', origin))
  assert.equal(api.status, 200)
  assert.ok(Array.isArray((await api.json()).docs))
  const admin = await fetch(new URL('/admin', origin))
  assert.equal(admin.status, 200)
  assert.match(await admin.text(), /payload/i)
})
