import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect, type Locator, type Page } from '@playwright/test'
import axe from 'axe-core'

declare global {
  interface Window {
    axe: typeof axe
  }
}

const article = '/blog/draft-to-publication'
const selectors = ['.blog-prose .lexical-table-container', '.blog-code pre']

async function scrollByKeyboard(page: Page, region: Locator) {
  // Walk the real focus order from the start of the page, then from the preceding region.
  for (let index = 0; index < 50; index++) {
    await page.keyboard.press('Tab')
    if (await region.evaluate((element) => element === document.activeElement)) {
      await page.keyboard.press('ArrowRight')
      await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
      return
    }
  }
  assert.fail('Tab did not reach the overflowing region')
}

test('article tables and code scroll by keyboard only when the layout needs it', async (t) => {
  const baseURL = process.env.SITE_URL
  assert.ok(baseURL)
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL, permissions: ['clipboard-read', 'clipboard-write'] })

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(article)
    await expect(page.getByRole('table')).toBeVisible()
    for (const selector of selectors) {
      const region = page.locator(selector)
      await expect(region).toHaveAttribute('tabindex', '0')
      await scrollByKeyboard(page, region)
    }
    await page.addScriptTag({ content: axe.source })
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run('.blog-prose', { runOnly: ['scrollable-region-focusable'] })
      return result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))
    })
    assert.deepEqual(violations, [])
  }

  const code = await page.locator('.blog-code pre code').textContent()
  await page.getByRole('button', { name: '复制代码' }).click()
  await expect
    .poll(() => page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n')))
    .toBe(code)
  await page.setViewportSize({ width: 1280, height: 900 })
  for (const selector of selectors) {
    const region = page.locator(selector)
    await expect(region).toHaveAttribute('tabindex', '-1')
    assert.ok(await region.evaluate((element) => element.scrollWidth <= element.clientWidth))
  }
  await page.setViewportSize({ width: 320, height: 844 })
  for (const selector of selectors) await expect(page.locator(selector)).toHaveAttribute('tabindex', '0')

  const staticPage = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 320, height: 844 },
  })
  await staticPage.goto(article)
  await expect(staticPage.getByRole('table')).toBeVisible()
  for (const selector of selectors) await scrollByKeyboard(staticPage, staticPage.locator(selector))
})
