import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { chromium, expect, webkit } from '@playwright/test'

async function openPage(t: TestContext, width: number, height: number, { engine = chromium, javaScriptEnabled = true } = {}) {
  const browser = await engine.launch({ channel: engine === chromium ? process.env.PLAYWRIGHT_CHANNEL : undefined })
  t.after(() => browser.close())
  return browser.newPage({
    baseURL: process.env.SITE_URL, viewport: { width, height }, reducedMotion: 'reduce', javaScriptEnabled,
  })
}

test('the site name and language stay readable at twice the text size', async t => {
  const page = await openPage(t, 320, 740)
  for (const path of ['/en/blog', '/blog']) {
    await page.goto(path)
    await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%'
      await document.fonts.ready
    })
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 })
      const rows = await page.locator('.mast .wordmark, .language-switch').evaluateAll(links =>
        links.map(link => {
          const range = document.createRange()
          range.selectNodeContents(link.lastChild!)
          return new Set([...range.getClientRects()].map(rect => rect.top)).size
        }),
      )
      assert.deepEqual(rows, [1, 1], `${path} at ${width}px`)
    }
  }
})

test('phone navigation gives every link and button a full touch target', async t => {
  const page = await openPage(t, 320, 740)
  await page.goto('/en/blog')
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 740 })
    const small = await page.locator('.mast :is(a,button):visible').evaluateAll(controls =>
      controls.filter(el => el.getBoundingClientRect().width < 44 || el.getBoundingClientRect().height < 44)
        .map(el => el.getAttribute('aria-label') || el.textContent),
    )
    assert.deepEqual(small, [])
  }
})

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} keeps focus in view when tabbing out of the menu and escaping back`, async t => {
    const page = await openPage(t, 320, 320, { engine })
    await page.goto('/blog')
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    const menu = page.getByRole('button', { name: '菜单', exact: true })
    await menu.click()
    await page.locator('.theme-button').focus()
    await page.keyboard.press('Tab')
    const feed = page.locator('main a[href="/rss.xml"]')
    await expect(feed).toBeFocused()
    await expect.poll(() => feed.evaluate(link => {
      const { x, y, width, height } = link.getBoundingClientRect()
      return link.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    })).toBe(true)
    await page.keyboard.press('Escape')
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await expect(menu).toBeFocused()
    await expect(menu).toBeInViewport({ ratio: 1 })
  })
}

test('short-screen reading progress reaches the top as the header scrolls away', async t => {
  const page = await openPage(t, 568, 320)
  await page.goto('/blog/responsive-cover-sizes')
  await page.locator('.blog-prose').evaluate(el => el.scrollIntoView())
  await expect.poll(() => page.locator('.mast').evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0)
  await expect.poll(() => page.locator('.reading-tools').evaluate(el => getComputedStyle(el, '::before').top)).toBe('0px')
})

test('tablet navigation remains usable with larger text and scripts disabled', async t => {
  const page = await openPage(t, 768, 1024, { javaScriptEnabled: false })
  await page.goto('/en/blog')
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(nav.getByRole('link', { name: 'Projects' })).toBeVisible()
  await expect(page.locator('.mast .language-switch')).toBeVisible()
})
