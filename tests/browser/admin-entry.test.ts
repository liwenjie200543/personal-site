import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect } from '@playwright/test'

test('the admin entry keeps the form usable and links back in the selected language', async t => {
  const baseURL = process.env.SITE_URL
  assert.ok(baseURL)
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  for (const [locale, label, path, width] of [
    ['zh-CN', '返回网站', '/', 375],
    ['en-US', 'Back to site', '/en', 1280],
  ] as const) {
    const page = await browser.newPage({ baseURL, locale, viewport: { width, height: 800 } })
    await page.goto('/admin')
    const email = page.locator('form input[name=email]')
    await expect(email).toBeEditable()
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
    const home = page.getByRole('link', { name: label, exact: true })
    await expect(home).toHaveAttribute('href', path)
    await page.evaluate(() => document.fonts.ready)
    for (const control of [email, page.locator('form button[type=submit]'), home]) {
      const box = await control.boundingBox()
      assert.ok(box && box.height >= 44 && box.width >= 44)
      assert.ok(box.x >= 0 && box.x + box.width <= width)
    }
    await home.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new URL(path, baseURL).href)
    await expect(page.getByRole('main')).toBeVisible()
    await page.close()
  }
})
