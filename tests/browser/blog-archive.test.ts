import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect, type Locator } from '@playwright/test'

test('phone category headings keep the word and its punctuation together', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL, reducedMotion: 'reduce' })

  for (const [slug, name, maxLines] of [
    ['practice', 'Engineering', 1],
    ['life', 'Life and reflections', 2],
    ['projects-open-source', 'Projects and open source', 2],
  ] as const) {
    await page.goto('/en/blog/category/' + slug)
    const heading = page.getByRole('heading', { level: 1, name, exact: true })
    await expect(heading).toBeVisible()
    for (const width of [375, 320, 390]) {
      await page.setViewportSize({ width, height: 812 })
      const result = await heading.evaluate(async title => {
        await document.fonts.ready
        const range = document.createRange()
        range.selectNodeContents(title)
        return {
          lines: Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)),
          textLines: new Set([...range.getClientRects()].map(rect => rect.top)).size,
          overflow: document.documentElement.scrollWidth - innerWidth,
        }
      })
      assert.ok(result.lines <= maxLines, `${width}px: ${name} took ${result.lines} lines`)
      assert.equal(result.lines, result.textLines, name + ' left an empty line after the text')
      assert.equal(result.overflow, 0)
    }
  }
})

test('blog titles avoid short final lines on phones and tablets', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL, reducedMotion: 'reduce' })

  for (const path of ['/en/blog', '/blog']) {
    await page.goto(path)
    for (const width of [375, 768]) {
      await t.test(`${path} at ${width}px`, async () => {
        await page.setViewportSize({ width, height: 812 })
        for (const slug of ['responsive-cover-sizes', 'draft-to-publication']) {
          const title = page.getByRole('heading').locator(`a[href="${path}/${slug}"]`)
          const widths = await title.evaluate(async link => {
            await document.fonts.ready
            return Array.from(link.getClientRects(), rect => rect.width)
          })
          const last = widths.at(-1) ?? 0
          assert.ok(last > 0 && last >= Math.max(...widths) / 2, `${slug} line widths were ${widths.join(', ')}`)
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      })
    }
  }
})

function focusBounds(link: Locator) {
  return link.evaluate(node => {
    const style = getComputedStyle(node)
    const extent = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)
    const box = node.getBoundingClientRect()
    return { top: box.top - extent, bottom: box.bottom + extent }
  })
}

test('blog archive and RSS links are easy to reach with touch and keyboard', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  for (const en of [true, false]) {
    const page = await browser.newPage({
      baseURL: process.env.SITE_URL, viewport: { width: 375, height: 812 }, javaScriptEnabled: en,
    })
    const path = en ? '/en/blog' : '/blog'
    await page.goto(path + '/category/practice')
    const main = page.getByRole('main')
    const back = main.getByRole('link', { name: en ? 'Blog archive' : '博客归档' })
    const feed = main.getByRole('link', { name: en ? 'Subscribe via RSS' : '订阅 RSS' })
    await expect(back).toHaveAttribute('href', path)
    await expect(feed).toHaveAttribute('href', '/rss.xml')
    const heading = main.getByRole('heading', { level: 1 })
    for (const width of [375, 541]) {
      await page.setViewportSize({ width, height: 812 })
      const title = await heading.evaluate(async node => {
        await document.fonts.ready
        const range = document.createRange()
        range.selectNodeContents(node)
        return { top: node.getBoundingClientRect().top, textBottom: range.getBoundingClientRect().bottom }
      })
      for (const link of [back, feed]) {
        const rect = await link.boundingBox()
        assert.ok(rect && rect.width >= 44 && rect.height >= 44, `${await link.innerText()} is ${rect?.height}px high`)
      }
      await back.focus()
      await page.keyboard.press('Tab')
      await expect(feed).toBeFocused()
      assert.ok((await focusBounds(feed)).top > title.textBottom, `${width}px: RSS outline covers the heading`)
      await page.keyboard.press('Shift+Tab')
      await expect(back).toBeFocused()
      assert.ok((await focusBounds(back)).bottom <= title.top, `${width}px: archive outline covers the heading`)
    }
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new URL(path, process.env.SITE_URL).href)
    await expect(main.getByRole('heading', { level: 1, name: en ? 'Blog' : '博客', exact: true })).toBeVisible()
    await page.close()
  }
})
