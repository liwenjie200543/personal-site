import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect, webkit } from '@playwright/test'

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' enables visitor controls only when their first action can run', async (t) => {
    const baseURL = process.env.SITE_URL
    assert.ok(baseURL)
    const browser = await engine.launch({
      channel: engine === chromium ? process.env.PLAYWRIGHT_CHANNEL : undefined,
    })
    const page = await browser.newPage({
      baseURL,
      colorScheme: 'dark',
      viewport: { width: 390, height: 844 },
    })
    const gate = Promise.withResolvers<void>()
    let blocked = 0
    await page.route('**/_next/static/**/*.js*', async (route) => {
      blocked++
      await gate.promise
      await route.continue()
    })
    t.after(async () => {
      gate.resolve()
      await page.unrouteAll({ behavior: 'wait' })
      await browser.close()
    })

    // A single successful activation opens the manual dialog when the API is absent.
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }),
    )
    await page.goto('/blog/draft-to-publication', { waitUntil: 'commit' })
    const names = ['深色模式', '复制分享链接', '复制代码', '复制邮箱', '菜单']
    const controls = names.map((name) => page.getByRole('button', { name, exact: true }))
    const [theme, share] = controls
    for (const control of controls) {
      await expect(control).toBeVisible()
      await expect(control).toBeDisabled()
    }
    await expect.poll(() => blocked).toBeGreaterThan(0)

    const link = page.locator('article .article-toc a:visible').first()
    const hash = await link.getAttribute('href')
    assert.ok(hash?.startsWith('#'))
    await link.click()
    await expect.poll(() => new URL(page.url()).hash).toBe(hash)
    await page.evaluate(() => window.scrollTo(0, 0))
    const positions = () => Promise.all(controls.map((control) => control.boundingBox()))
    const before = await positions()

    gate.resolve()
    for (const control of controls) await expect(control).toBeEnabled()
    assert.deepEqual(await positions(), before)
    await controls[4].click()
    await expect(controls[4]).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(controls[4]).toHaveAttribute('aria-expanded', 'false')
    await expect(controls[4]).toBeFocused()
    await expect(theme).toHaveAttribute('aria-pressed', 'true')
    await theme.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await share.click()
    const original = page.getByRole('dialog', { name: '手动复制分享链接' }).getByRole('textbox')
    await expect(original).toHaveValue(new URL('/blog/draft-to-publication', baseURL).href)
    await expect(original).toBeFocused()

    if (engine === chromium) {
      await page.keyboard.press('Escape')
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
      await page.evaluate(() => Reflect.deleteProperty(navigator, 'clipboard'))
      const code = await page.locator('article pre').textContent()
      await controls[2].click()
      await expect
        .poll(() => page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n')))
        .toBe(code)
    }
  })
}
