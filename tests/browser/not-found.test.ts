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
