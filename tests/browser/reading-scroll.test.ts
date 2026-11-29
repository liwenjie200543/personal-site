import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test, type TestContext } from 'node:test'
import { getPayload } from 'payload'
import { demoArticle } from '../../scripts/demo-article'
import { paragraph, row } from '../../scripts/article-nodes'
import { chromium, expect, type Locator, type Page } from '@playwright/test'
import axe from 'axe-core'

declare global {
  interface Window {
    axe: typeof axe
  }
}

const identifier = 'responsiveImageAssetManifestFingerprintForProductionArtifact'
const selectors = ['.blog-prose .lexical-table-container', '.blog-code pre']

async function wideArticle(t: TestContext) {
  const db = new URL(process.env.DATABASE_URL ?? '')
  assert.ok(['127.0.0.1', 'localhost'].includes(db.hostname) && db.pathname === '/personal_site_test')
  process.env.DISABLE_PAYLOAD_HMR = 'true'
  const { default: config } = await import('../../src/payload.config')
  const cms = await getPayload({ config })
  const slug = 'reading-layout-' + randomUUID()
  t.after(async () => {
    try {
      await cms.delete({ collection: 'posts', where: { slug: { equals: slug } } })
    } finally {
      await cms.destroy()
    }
  })
  const categories = await cms.find({
    collection: 'categories',
    where: { slug: { equals: 'practice' } },
    limit: 1,
  })
  const detail = row([identifier, '记录构建环境。'])
  detail.children[1].children.push(paragraph('比对完整标识。'))
  const body = demoArticle()
  body.root.children = [
    { type: 'table', version: 1, children: [row(['构建标识', '复核说明'], true), detail] },
    ...body.root.children.filter((node) => node.type === 'block'),
  ]
  await cms.create({
    collection: 'posts',
    data: {
      title: '技术表格验收',
      summary: '临时验收文章',
      slug,
      category: categories.docs[0].id,
      body,
      _status: 'published',
    },
  })
  return '/blog/' + slug
}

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
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
  const article = await wideArticle(t)
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    permissions: ['clipboard-read', 'clipboard-write'],
  })

  for (const [width, colorScheme] of [
    [320, 'dark'],
    [390, 'light'],
    [1280, 'dark'],
  ] as const) {
    await page.setViewportSize({ width, height: 844 })
    await page.emulateMedia({ colorScheme })
    for (const path of ['/blog/responsive-cover-sizes', '/blog/draft-to-publication']) {
      await page.goto(path)
      const region = page.locator(selectors[0])
      await expect(region).toHaveAttribute('tabindex', '-1')
      assert.ok(await region.evaluate((el) => el.scrollWidth <= el.clientWidth))
      assert.equal(
        await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme),
        colorScheme,
      )
      const first = region.locator('td > p').first()
      assert.equal(await first.evaluate((el) => getComputedStyle(el).marginBlockStart), '0px')
      assert.equal(await first.evaluate((el) => getComputedStyle(el).marginBlockEnd), '0px')
    }
  }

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

  const region = page.locator(selectors[0])
  const cell = region.getByRole('cell', { name: identifier })
  assert.ok(
    await cell.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el.querySelector('p')!)
      return (
        range.getClientRects().length === 1 &&
        range.getBoundingClientRect().right <= el.getBoundingClientRect().right
      )
    }),
  )
  const gap = await region
    .getByText('比对完整标识。')
    .evaluate(
      (el) => el.getBoundingClientRect().top - el.previousElementSibling!.getBoundingClientRect().bottom,
    )
  assert.ok(gap > 0, 'separate paragraphs inside a cell keep their reading space')
  await region.scrollIntoViewIfNeeded()
  await region.evaluate((el) => {
    el.scrollLeft = 0
  })
  const bounds = await region.boundingBox()
  assert.ok(bounds)
  const session = await page.context().newCDPSession(page)
  const startX = Math.round(bounds.x + bounds.width * 0.8)
  const y = Math.round(bounds.y + bounds.height / 2)
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: startX, y }] })
  for (const offset of [30, 70, 110, 140]) {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: startX - offset, y }],
    })
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
  const size = await region.evaluate((el) => ({
    visible: el.clientWidth,
    content: el.scrollWidth,
    offset: el.scrollLeft,
  }))
  t.diagnostic(
    `Wide table at 390 px: ${size.content} px in ${size.visible} px, touch offset ${size.offset} px, paragraph gap ${Math.round(gap)} px.`,
  )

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
