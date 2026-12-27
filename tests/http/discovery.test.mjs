import assert from 'node:assert/strict'
import { test } from 'node:test'

const origin = process.env.SITE_URL
const url = new URL(origin)
assert.ok(['localhost','127.0.0.1'].includes(url.hostname),'use the local verification server')

test('published RSS, sitemap, and crawler directives are served with their real content types', async () => {
  const feed = await fetch(new URL('/rss.xml',origin))
  assert.equal(feed.status,200)
  assert.match(feed.headers.get('content-type'),/application\/rss\+xml/)
  assert.match(await feed.text(),/draft-to-publication/)
  const tag = feed.headers.get('etag')
  assert.ok(tag)
  assert.equal((await fetch(new URL('/rss.xml',origin),{headers:{'If-None-Match':tag}})).status,304)
  const map = await (await fetch(new URL('/sitemap.xml',origin))).text()
  assert.ok(map.includes(origin+'/blog/draft-to-publication'))
  assert.ok(!map.includes('/preview/'))
  const robots = await (await fetch(new URL('/robots.txt',origin))).text()
  assert.match(robots,/Disallow: \/admin/)
  assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'))
})

test('content pages advertise the correct canonical URL, RSS link, and sharing card', async () => {
  for (const path of ['/','/blog','/blog/draft-to-publication','/projects/personal-site','/about','/friends']) {
    const res = await fetch(new URL(path,origin),{headers:{'User-Agent':'Twitterbot/1.0'}})
    assert.equal(res.status,200,path)
    const html = await res.text()
    const canonical = html.match(/<link\b[^>]*\brel="canonical"[^>]*>/i)?.[0]
    const href = canonical?.match(/href="([^"]+)"/)?.[1]
    assert.ok(href, path+' canonical')
    assert.equal(new URL(href).href, new URL(path,origin).href)
    assert.ok(html.includes('application/rss+xml'),path+' alternate feed')
    assert.match(html,/<meta property="og:title"/)
    assert.match(html,/<meta name="twitter:card" content="summary_large_image"/)
  }
})

test('the sourced engineering note is linked from the blog, its project, and RSS', async () => {
  const path = '/blog/responsive-cover-sizes'
  const pages = await Promise.all([path, '/blog', '/projects/personal-site', '/rss.xml'].map(async (route) => {
    const response = await fetch(new URL(route, origin))
    assert.equal(response.status, 200, route)
    return response.text()
  }))
  const [article, blog, project, feed] = pages
  assert.ok(article.includes('href="https://github.com/liwenjie200543/personal-site/pull/29"'))
  assert.ok(article.includes('29,664 → 4,012 B'))
  assert.ok(article.includes('href="/projects/personal-site"'))
  assert.ok(blog.includes('href="' + path + '"'))
  assert.ok(project.includes('href="' + path + '"'))
  assert.ok(feed.includes(origin + path))
})

test('English public routes render translated content, links and metadata without JavaScript', async () => {
  const pages = [
    ['/en', 'Browse projects', '/en/projects'],
    ['/en/projects?category=practice', 'Project categories', '/en/projects'],
    ['/en/blog/draft-to-publication', 'Table of contents', '/en/blog'],
  ]
  for (const [path, label, link] of pages) {
    const response = await fetch(new URL(path, origin), {headers:{'User-Agent':'Twitterbot/1.0'}})
    assert.equal(response.status, 200, path)
    const html = await response.text()
    assert.match(html, /<html[^>]+lang="en"/)
    assert.ok(html.includes(label), path)
    assert.ok(html.includes('href="'+link+'"'),path)
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'), path)
  }
})

test('English aliases are limited to public pages and preserve repeated query values', async () => {
  for (const path of [
    '/en/admin', '/en/api/categories', '/en/preview/posts/1', '/en/about/missing',
    '/en/projects?category=life&category=practice',
  ]) {
    const response = await fetch(new URL(path, origin), { redirect: 'manual' })
    assert.equal(response.status, 404, path)
    await response.body.cancel()
  }
})
