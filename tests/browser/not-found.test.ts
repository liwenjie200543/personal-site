import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect } from '@playwright/test'

test('keyboard recovery works with and without JavaScript and stays hidden on healthy pages', async (t) => {
  const origin = new URL(process.env.SITE_URL || 'http://localhost:3000')
  assert.ok(['127.0.0.1', 'localhost'].includes(origin.hostname))
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ baseURL: origin.origin, javaScriptEnabled, viewport: { width: 390, height: 844 } })
    try {
      const page = await context.newPage()
      for (const path of ['/this-page-does-not-exist', '/blog/missing-article', '/projects/missing-project', '/preview/posts/invalid']) {
        assert.equal((await page.goto(path))?.status(), 404, path)
        await expect(page.getByRole('heading', { name: '页面未找到' })).toBeVisible()
        const nav = page.getByRole('navigation', { name: '缺页导航' })
        await expect(nav.getByRole('link')).toHaveCount(3)
        await nav.getByRole('link', { name: '返回首页' }).focus()
        await page.keyboard.press('Tab')
        await expect(nav.getByRole('link', { name: '浏览作品' })).toBeFocused()
        await Promise.all([page.waitForURL('**/projects'), page.keyboard.press('Enter')])
        await expect(page.getByRole('heading', { name: '作品', exact: true })).toBeVisible()
        await expect(page.getByRole('navigation', { name: '缺页导航' })).toHaveCount(0)
      }
    } finally {
      await context.close()
    }
  }
})

test('English recovery works in dark mode and keeps the blog in English', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  for (const javaScriptEnabled of [false, true]) {
    const page = await browser.newPage({
      baseURL: process.env.SITE_URL, javaScriptEnabled, viewport: { width: 375, height: 812 },
      colorScheme: 'dark', reducedMotion: 'reduce',
    })
    for (const path of ['/en/lost-at-sea', '/en/projects/missing-project']) {
      assert.equal((await page.goto(path))?.status(), 404, path)
      await expect(page).toHaveTitle(/^Page not found(?: · |$)/)
      const nav = page.getByRole('navigation', { name: 'Page not found navigation' })
      await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
      await expect(nav.getByRole('link')).toHaveCount(3)
      const items = await nav.getByRole('link').evaluateAll(links => links.map(link => {
        const { left, right, bottom, height } = link.getBoundingClientRect()
        return left >= 0 && right <= innerWidth && bottom <= innerHeight && height >= 44
      }))
      assert.ok(items.every(Boolean), path)
      await nav.getByRole('link', { name: 'Browse projects' }).focus()
      await page.keyboard.press('Tab')
      await expect(nav.getByRole('link', { name: 'Read the blog' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/\/en\/blog$/)
      await expect(page.getByRole('heading', { name: 'Blog', exact: true })).toBeVisible()
      await expect(nav).toHaveCount(0)
    }
    await page.close()
  }
})

test('missing project links never appear as undersized targets while their stylesheet loads', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL, viewport: { width: 375, height: 812 } })
  const links = page.getByRole('navigation', { name: 'Page not found navigation' }).getByRole('link')
  const heights = () => links.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height))
  let pending: number[] = []
  await page.route('**/missing-page.css', async route => {
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    pending = await heights()
    await route.continue()
  })
  await Promise.all([page.waitForResponse('**/missing-page.css'), page.goto('/en/projects/missing-project')])
  assert.ok(pending.every(height => height >= 44), JSON.stringify(pending))
  await expect(links).toHaveCount(3)
  assert.ok((await heights()).every(height => height >= 44))
})

test('reading the public site does not fetch the error page stylesheet', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL })
  const assets: string[] = []
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/missing-page.css') assets.push(request.url())
  })
  await page.goto('/blog')
  await expect(page.locator('.theme-button')).toBeEnabled()
  assert.deepEqual(assets, [])
})

test('an invalid archive or preview keeps its error metadata after hydration', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL })
  for (const path of [
    '/en/blog?page=0', '/blog?page=99999', '/en/blog/category/practice?page=99999',
    '/en/projects?category=unknown-category', '/projects?page=99999', '/preview/posts/invalid',
  ]) {
    assert.equal((await page.goto(path))?.status(), 404, path)
    const name = path.startsWith('/en/') ? 'Page not found' : '页面未找到'
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(page.locator('.theme-button')).toBeEnabled()
    assert.ok((await page.title()).startsWith(name), path)
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
    const robots = await page.locator('meta[name="robots"]').evaluateAll(nodes => nodes.map(node => node.getAttribute('content')).join(' '))
    assert.match(robots, /noindex/, path)
    if (path.startsWith('/preview/')) assert.match(robots, /nofollow/, path)
  }

  assert.equal((await page.goto('/en/blog?page=1'))?.status(), 200)
  await expect(page.getByRole('heading', { name: 'Blog', exact: true })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en\/blog$/)
})
