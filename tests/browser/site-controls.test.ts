import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect } from '@playwright/test'

test('primary navigation returns to the current language homepage', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  for (const en of [false, true]) {
    const page = await browser.newPage({
      baseURL: process.env.SITE_URL, viewport: { width: en ? 320 : 811, height: 889 },
    })
    const path = en ? '/en' : '/'
    await page.goto(en ? '/en/projects' : '/projects')
    const theme = page.getByRole('button', { name: en ? 'Dark mode' : '深色模式' })
    await expect(theme).toBeEnabled()
    await theme.focus()
    await expect(page.getByRole('tooltip')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)
    await expect(theme).toBeFocused()
    const top = page.getByRole('link', { name: en ? 'Top of page' : '回到顶部', exact: true })
    await top.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#main-content')).toBeFocused()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    const nav = page.getByRole('navigation', { name: en ? 'Main navigation' : '主导航' })
    const menu = page.getByRole('button', { name: en ? 'Menu' : '菜单', exact: true })
    if (en) await menu.click()
    const home = nav.getByRole('link', { name: en ? 'Home' : '首页', exact: true })
    await expect(home).toHaveAttribute('href', path)
    await expect(nav.getByRole('link').first()).toHaveText(en ? 'Home' : '首页')
    await expect(nav.locator('[aria-current]')).toHaveAttribute('href', en ? '/en/projects' : '/projects')
    assert.equal(await nav.evaluate(el => new Set([...el.querySelectorAll('a')].map(a => a.offsetTop)).size), 1)
    await home.click()
    await expect(page).toHaveURL(new URL(path, process.env.SITE_URL).href)
    if (en) await menu.click()
    await expect(home).toHaveAttribute('aria-current', 'page')
    await page.close()
  }
})

test('pages load only the active painting until the visitor switches themes', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const scenes = { '/en/projects': 'harbour', '/en/blog': 'journal', '/en/friends': 'postbox' }
  for (const [path, scene] of Object.entries(scenes)) {
    const day = `/images/${scene}.webp`
    const night = `/images/${scene}-night.webp`
    for (const [colorScheme, first, next] of [['dark', night, day], ['light', day, night]] as const) {
      const page = await browser.newPage({ baseURL: process.env.SITE_URL, colorScheme })
      const loaded = new Map<string, boolean>()
      page.on('request', request => loaded.set(new URL(request.url()).pathname, false))
      page.on('response', response => loaded.set(new URL(response.url()).pathname, response.ok()))
      await page.goto(path)
      const theme = page.getByRole('button', { name: 'Dark mode' })
      await expect(theme).toBeEnabled()
      assert.equal(loaded.get(first), true, `${path} should load ${first}`)
      assert.equal(loaded.has(next), false, `${path} requested ${next} before the switch`)
      await theme.click()
      await expect.poll(() => loaded.get(next), { message: `${path} should load ${next}` }).toBe(true)
      await page.close()
    }
  }
})

test('the current project filter remains visible in forced colors', async (t) => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL, forcedColors: 'active', javaScriptEnabled: false })
  await page.goto('/projects')
  const filters = page.getByRole('navigation', { name: '作品分类' })
  const all = filters.getByRole('link', { name: '全部', exact: true })
  const category = filters.getByRole('link').nth(1)
  await expect(all).toHaveCSS('text-decoration-line', 'underline')
  await expect(category).toHaveCSS('text-decoration-line', 'none')
  await all.focus()
  await page.keyboard.press('Tab')
  await expect(category).toBeFocused()
  await expect(category).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(category).toHaveAttribute('aria-current', 'page')
  await expect(category).toHaveCSS('text-decoration-line', 'underline')
  await expect(all).toHaveCSS('text-decoration-line', 'none')
})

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
  await expect(share).toBeEnabled()
  for (const sentinel of ['first write', 'second write']) {
    await allowed.evaluate((value) => navigator.clipboard.writeText(value), sentinel)
    await share.focus()
    await expect(share).toBeFocused()
    await allowed.keyboard.press('Enter')
    await expect
      .poll(() => allowed.evaluate(() => navigator.clipboard.readText()))
      .toBe(new URL(article, baseURL).href)
    await expect(share).toHaveAccessibleName('复制分享链接')
    await expect(allowed.getByRole('status').filter({ hasText: '已复制' })).toBeVisible()
  }
})

test('email copying works by touch on the postcard and keeps the footer still on Enter', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL: process.env.SITE_URL, viewport: { width: 375, height: 812 }, hasTouch: true, reducedMotion: 'reduce',
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText(value: string) { document.body.dataset.copied = value },
    } })
  })
  await page.goto('/en/friends')
  const postcard = page.getByRole('main')
  const copy = postcard.getByRole('button', { name: 'Copy email' })
  await expect(copy).toBeEnabled()
  await copy.tap({ timeout: 5000 })
  await expect(postcard.getByRole('status')).toHaveText('Copied')
  const copied = await page.locator('body').getAttribute('data-copied')
  await page.locator('body').evaluate(body => body.removeAttribute('data-copied'))

  const footer = page.getByRole('contentinfo')
  const button = footer.getByRole('button', { name: 'Copy email' })
  await expect(button).toBeEnabled()
  await button.focus()
  const mail = footer.locator('a[href^="mailto:"]')
  const href = await mail.getAttribute('href')
  assert.ok(href)
  const email = decodeURIComponent(href.slice(7).split('?')[0])
  assert.equal(copied, email)
  const address = await mail.boundingBox()
  const start = await button.boundingBox()
  assert.ok(address && start)
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  await page.keyboard.press('Enter')
  await expect(footer.getByRole('status')).toContainText('Copied')
  await expect(page.locator('body')).toHaveAttribute('data-copied', email)
  await expect(button).toBeFocused()
  assert.deepEqual(await mail.boundingBox(), address)
  assert.deepEqual(await button.boundingBox(), start)
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), height)
  assert.ok(Math.min(start.width, start.height) >= 44)
})

for (const retry of [false, true]) {
  const scenario = retry ? 'manual copying can reopen immediately' : 'closing a manual copy does not reclaim keyboard focus'
  test(scenario, async t => {
    const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
    t.after(() => browser.close())
    const page = await browser.newPage({
      baseURL: process.env.SITE_URL, viewport: { width: 320, height: 740 }, hasTouch: true,
    })
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await page.goto('/blog/draft-to-publication')
    const share = page.getByRole('button', { name: '复制分享链接', exact: true })
    const code = page.getByRole('button', { name: '复制代码', exact: true })
    const dialog = page.getByRole('dialog')
    const field = dialog.getByRole('textbox')
    await share.tap()
    await expect(field).toBeFocused()
    const original = retry ? page.url() : await page.locator('article pre').innerText()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: '完成' })).toBeFocused()
    await share.evaluate((button: HTMLButtonElement, next) => {
      button.addEventListener('focus', () => {
        queueMicrotask(() => next ? next.focus() : button.click())
      }, { once: true })
    }, retry ? null : await code.elementHandle())
    await page.keyboard.press('Escape')
    await page.evaluate(() => new Promise<void>(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    }))
    if (!retry) {
      await expect(code).toBeFocused()
      await page.keyboard.press('Enter')
    }
    await expect(field).toBeFocused()
    await expect(field).toHaveValue(original)
    assert.equal(await field.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd)), original)
    await page.keyboard.press('Escape')
    await expect(retry ? share : code).toBeFocused()
  })
}

test('leaving an article dismisses manual copies from the article and footer', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL, viewport: { width: 375, height: 812 } })
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.goto('/blog')
  await expect(page.getByRole('button', { name: '深色模式' })).toBeEnabled()
  for (const label of ['复制代码', '复制邮箱']) {
    await page.locator('a[href="/blog/draft-to-publication"]').click()
    await expect(page.getByRole('button', { name: '复制代码', exact: true })).toBeEnabled()
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.getByRole('dialog', { name: '手动' + label })).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(/\/blog$/)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: '博客', exact: true })).toBeVisible()
  }
})

for (const action of ['another copy', 'going back']) {
  test('a late clipboard denial cannot open a dialog after ' + action, async t => {
    const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
    t.after(() => browser.close())
    const page = await browser.newPage({ baseURL: process.env.SITE_URL })
    await page.goto('/blog')
    await expect(page.getByRole('button', { name: '深色模式' })).toBeEnabled()
    await page.locator('a[href="/blog/draft-to-publication"]').click()
    const code = page.getByRole('button', { name: '复制代码', exact: true })
    await expect(code).toBeEnabled()
    await page.evaluate(() => {
      let first = true
      Object.defineProperty(navigator, 'clipboard', { value: {
        async writeText() {
          if (first) {
            first = false
            await new Promise<void>(resolve => addEventListener('deny-copy', () => resolve(), { once: true }))
          }
          throw new DOMException('Denied', 'NotAllowedError')
        },
      } })
    })
    await page.getByRole('button', { name: '复制邮箱', exact: true }).click()
    if (action === 'going back') {
      await page.goBack()
      await expect(page.getByRole('heading', { name: '博客', exact: true })).toBeVisible()
    } else {
      await code.click()
      await expect(page.getByRole('dialog', { name: '手动复制代码' })).toBeVisible()
    }
    await page.evaluate(() => dispatchEvent(new Event('deny-copy')))
    if (action === 'another copy') {
      await expect(page.getByRole('textbox')).toHaveValue(await page.locator('article pre').innerText())
      await page.keyboard.press('Escape')
      await expect(code).toBeFocused()
    }
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })
}
