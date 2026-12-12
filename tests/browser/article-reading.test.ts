import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect } from '@playwright/test'

const article = '/blog/responsive-cover-sizes'

test('reading progress follows the text, and section navigation works with a keyboard', async t => {
  const baseURL = process.env.SITE_URL
  assert.ok(baseURL)
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())

  for (const width of [1280, 390, 320]) {
    const en = width === 320
    const page = await browser.newPage({
      baseURL, viewport: { width, height: 740 }, reducedMotion: 'reduce',
      colorScheme: en ? 'dark' : 'light',
    })
    await page.goto((en ? '/en' : '') + article)
    const meter = page.getByRole('progressbar', { name: en ? 'Reading progress' : '阅读进度' })
    const top = page.getByRole('link', { name: en ? 'Back to top' : '返回顶部' })
    const contents = page.getByRole('button', { name: en ? 'Contents' : '目录', exact: true })
    const outline = page.locator('#article-contents')
    const prose = page.locator('.blog-prose')
    await expect(meter).toHaveAttribute('aria-valuenow', '0')
    await expect(outline.locator('[aria-current=location]')).toHaveAttribute('href', '#section-1')
    await prose.evaluate(el => window.scrollBy(0, (el.getBoundingClientRect().bottom - innerHeight) / 2))
    await expect.poll(async () => Number(await meter.getAttribute('aria-valuenow'))).toBeGreaterThan(0)
    assert.ok(Number(await meter.getAttribute('aria-valuenow')) < 100)
    await expect(top).toBeVisible()
    let links = outline
    if (width < 800) {
      links = page.locator('#reading-menu')
      await contents.focus()
      await page.keyboard.press('Enter')
      await expect(links).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(contents).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(links).toBeVisible()
    } else {
      await expect(contents).toBeHidden()
    }
    await links.locator('a[href="#section-2"]').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#section-2')).toBeFocused()
    await expect(outline.locator('[aria-current=location]')).toHaveAttribute('href', '#section-2')
    await expect(page.locator('#reading-menu')).toBeHidden()
    assert.ok(await page.evaluate(() => {
      const heading = document.getElementById('section-2')!.getBoundingClientRect()
      return heading.top >= document.querySelector('.mast')!.getBoundingClientRect().bottom &&
        document.documentElement.scrollWidth <= innerWidth
    }))

    // The last line is visible before the related links and the site footer.
    await prose.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + 10))
    await expect(meter).toHaveAttribute('aria-valuenow', '100')
    await page.setViewportSize({ width, height: 560 })
    await expect.poll(async () => Number(await meter.getAttribute('aria-valuenow'))).toBeLessThan(100)
    await top.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#article-start')).toBeFocused()
    await expect(meter).toHaveAttribute('aria-valuenow', '0')
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await page.close()
  }

  const plain = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 744 } })
  await plain.goto(article)
  await expect(plain.getByRole('progressbar')).toHaveCount(0)
  await plain.locator('#article-contents a[href="#section-2"]').click()
  await expect(plain).toHaveURL(/#section-2$/)
  await plain.getByRole('link', { name: '返回顶部' }).click()
  await expect(plain).toHaveURL(/#article-start$/)
})
