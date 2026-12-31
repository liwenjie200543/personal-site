import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { chromium, expect, type BrowserContextOptions } from '@playwright/test'

const article = '/blog/responsive-cover-sizes'

async function openReader(t: TestContext, width: number, height: number, options: BrowserContextOptions = {}) {
  const baseURL = process.env.SITE_URL
  assert.ok(baseURL)
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL, viewport: { width, height }, reducedMotion: 'reduce', ...options,
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { async writeText(text: string) { document.body.dataset.copied = text } },
    })
  })
  return page
}

test('a reader can copy the example from the last visible line on a phone', async t => {
  const page = await openReader(t, 375, 812)
  await page.goto('/en/blog/draft-to-publication')
  const copy = page.locator('.blog-prose button[data-copy-text]').first()
  await expect(copy).toBeEnabled()
  const text = await page.locator('.blog-code pre').first().textContent()
  assert.ok(text)
  await copy.evaluate(async button => {
    await document.fonts.ready
    const r = button.getBoundingClientRect()
    window.scrollBy(0, r.top + r.height / 2 - innerHeight + 43)
  })
  await expect(page.getByRole('link', { name: 'Back to top' })).toBeVisible()
  const box = await copy.boundingBox()
  assert.ok(box)
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(page.locator('body')).toHaveAttribute('data-copied', text)
})

test('the reading controls fit at enlarged type and Back to top restores the whole header in landscape', async t => {
  const page = await openReader(t, 320, 730)
  await page.goto('/en' + article)
  await page.evaluate(async () => {
    document.documentElement.style.fontSize = '200%'
    await document.fonts.ready
  })
  await page.locator('#section-1').evaluate(section => section.scrollIntoView())
  const contents = page.getByRole('button', { name: 'Contents', exact: true })
  const top = page.getByRole('link', { name: 'Back to top' })
  await expect(contents).toBeVisible()
  const lines = await contents.evaluate(button => {
    const range = document.createRange()
    const text = document.createTreeWalker(button, NodeFilter.SHOW_TEXT)
    while (text.nextNode()) {
      if (text.currentNode.textContent?.trim() !== 'Contents') continue
      range.selectNodeContents(text.currentNode)
      return range.getClientRects().length
    }
    return 0
  })
  assert.equal(lines, 1)
  await expect(contents).toBeInViewport({ ratio: 1 })
  await expect(top).toBeInViewport({ ratio: 1 })
  await contents.press('Enter')
  await page.locator('#reading-menu a[href="#section-2"]').press('Enter')
  await expect(page.locator('#section-2')).toBeFocused()
  await expect(page.locator('#article-contents [aria-current]')).toHaveAttribute('href', '#section-2')
  await page.setViewportSize({ width: 667, height: 375 })
  await expect(top).toBeVisible()
  await top.press('Enter')
  await expect(page.locator('#article-start')).toBeFocused()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})

test('a copy confirmation leaves the code example in place at large type', async t => {
  const page = await openReader(t, 320, 760)
  await page.goto('/en/blog/draft-to-publication')
  const example = page.locator('.blog-code pre').first()
  await example.evaluate(async el => {
    document.documentElement.style.fontSize = '200%'
    el.getBoundingClientRect()
    await document.fonts.ready
  })
  const position = () => example.evaluate(el => Math.round(el.getBoundingClientRect().top + scrollY))
  const before = await position()
  for (const name of ['Copy share link', 'Copy code']) {
    const control = page.getByRole('button', { name, exact: true })
    await expect(control).toBeEnabled()
    await control.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('.copy-control').filter({ has: control }).getByRole('status')).toHaveText('Copied')
    if (name === 'Copy code') {
      await expect(page.locator('#article-contents [aria-current]')).toHaveAttribute('href', '#section-3')
    }
    assert.equal(await position(), before, name)
  }
})

test('a link to a section leaves the heading visible with a magnified, script-free menu', async t => {
  const page = await openReader(t, 320, 690, { javaScriptEnabled: false })
  await page.goto('/en' + article)
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await page.locator('#article-contents a[href="#section-2"]').click()
  await expect(page).toHaveURL(/#section-2$/)
  const heading = page.locator('#section-2')
  await expect(heading).toBeInViewport()
  await expect.poll(() => heading.evaluate(el => {
    const mast = document.querySelector('header.mast')!.getBoundingClientRect()
    return el.getBoundingClientRect().top - Math.max(0, mast.bottom)
  })).toBeGreaterThanOrEqual(0)
  await page.getByRole('link', { name: 'Back to top' }).click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})

test('a reader keeps the chosen section visible after turning the phone', async t => {
  const page = await openReader(t, 844, 390)
  await page.goto('/en' + article)
  const selected = page.locator('#article-contents [aria-current]')
  const heading = page.locator('#section-2')
  await expect(selected).toHaveAttribute('href', '#section-1')
  await page.evaluate(() => document.fonts.ready)
  await page.locator('#article-contents a[href="#section-2"]').press('Enter')
  await expect(heading).toBeFocused()
  await expect(selected).toHaveAttribute('href', '#section-2')

  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(() => heading.evaluate(el => {
    const title = el.getBoundingClientRect()
    const mast = document.querySelector('.mast')!.getBoundingClientRect()
    const tools = document.querySelector('.reading-controls')!.getBoundingClientRect()
    return title.top >= mast.bottom && (title.top >= tools.bottom || title.bottom <= tools.top)
  })).toBe(true)
  await expect(heading).toBeInViewport({ ratio: 1 })
  await expect(heading).toBeFocused()
  await expect(selected).toHaveAttribute('href', '#section-2')

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(heading).not.toBeInViewport()
  await expect(selected).not.toHaveAttribute('href', '#section-2')
})

test('the footer link remains reachable after finishing an article', async t => {
  const page = await openReader(t, 1440, 960)
  await page.goto('/en' + article)
  await expect(page.locator('.theme-button')).toBeEnabled()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  const link = page.getByRole('link', { name: 'Top of page', exact: true })
  await expect(link).toBeInViewport({ ratio: 1 })
  const box = await link.boundingBox()
  assert.ok(box)
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(page.locator('#main-content')).toBeFocused()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})
