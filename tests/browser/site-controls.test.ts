import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect } from '@playwright/test'

test('visitor controls preserve native navigation and support keyboard and touch copying', async (t) => {
  const baseURL = process.env.SITE_URL
  assert.ok(baseURL)
  const article = '/blog/draft-to-publication'
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())

  const staticPage = await browser.newPage({ baseURL, javaScriptEnabled: false, colorScheme: 'dark' })
  await staticPage.goto(article)
  for (const name of ['深色模式', '复制分享链接', '复制代码', '复制邮箱']) {
    await expect(staticPage.getByRole('button', { name, exact: true })).toHaveCount(0)
  }
  assert.equal(
    await staticPage.evaluate(() => getComputedStyle(document.documentElement).colorScheme),
    'dark',
  )
  await expect(staticPage.locator('a[href^="mailto:"]')).toBeVisible()
  await expect(staticPage.locator('article pre')).toBeVisible()
  await staticPage.locator('article a[href="/blog"]').click()
  await expect(staticPage).toHaveURL(new URL('/blog', baseURL).href)

  const mobile = await browser.newContext({ baseURL, viewport: { width: 320, height: 740 }, hasTouch: true })
  const page = await mobile.newPage()
  const session = await mobile.newCDPSession(page)
  const { targetInfo } = await session.send('Target.getTargetInfo')
  await session.send('Browser.setPermission', {
    permission: { name: 'clipboard-write' },
    setting: 'denied',
    origin: new URL(baseURL).origin,
    browserContextId: targetInfo.browserContextId,
  })
  await session.send('Browser.setPermission', {
    permission: { name: 'clipboard-read' },
    setting: 'granted',
    origin: new URL(baseURL).origin,
    browserContextId: targetInfo.browserContextId,
  })
  await page.goto(article)
  assert.equal(
    await page.evaluate(
      async () => (await navigator.permissions.query({ name: 'clipboard-write' as PermissionName })).state,
    ),
    'denied',
  )
  const code = await page.locator('article pre').textContent()
  const email = (await page.locator('a[href^="mailto:"]').getAttribute('href'))?.slice(7)
  assert.ok(code && email)
  const values = [
    ['复制分享链接', new URL(article, baseURL).href],
    ['复制代码', code],
    ['复制邮箱', email],
  ]

  for (const [name, original] of values) {
    const trigger = page.getByRole('button', { name, exact: true })
    if (name === '复制分享链接') await trigger.tap()
    else {
      await trigger.focus()
      await page.keyboard.press('Enter')
    }
    const dialog = page.getByRole('dialog', { name: '手动' + name })
    const field = dialog.getByRole('textbox', { name: '待复制的原文' })
    await expect(field).toBeFocused()
    await expect(field).toHaveValue(original)
    assert.equal(
      await field.evaluate((input: HTMLTextAreaElement) =>
        input.value.slice(input.selectionStart, input.selectionEnd),
      ),
      original,
    )
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+c' : 'Control+c')
    await expect
      .poll(() => page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n')))
      .toBe(original)
    await expect(dialog).toContainText('Ctrl+C')
    const box = await dialog.boundingBox()
    assert.ok(box && box.x >= 0 && box.x + box.width <= 320)
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: '完成' })).toBeFocused()
    await page.keyboard.press(name === '复制邮箱' ? 'Enter' : 'Escape')
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  }

  const unavailable = await browser.newPage({ baseURL })
  await unavailable.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await unavailable.goto(article)
  await unavailable.getByRole('button', { name: '复制分享链接' }).click()
  await expect(unavailable.getByRole('dialog').getByRole('textbox')).toHaveValue(
    new URL(article, baseURL).href,
  )
  await unavailable.close()

  const allowed = await browser.newPage({ baseURL, permissions: ['clipboard-read', 'clipboard-write'] })
  await allowed.goto(article)
  const share = allowed.getByRole('button', { name: '复制分享链接', exact: true })
  for (const sentinel of ['first write', 'second write']) {
    await allowed.evaluate((value) => navigator.clipboard.writeText(value), sentinel)
    await share.focus()
    await allowed.keyboard.press('Enter')
    await expect
      .poll(() => allowed.evaluate(() => navigator.clipboard.readText()))
      .toBe(new URL(article, baseURL).href)
    await expect(share).toHaveAccessibleName('复制分享链接')
    await expect(allowed.getByRole('status').filter({ hasText: '已复制' })).toBeVisible()
  }
})
