import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect } from '@playwright/test'

test('project layout changes density and survives filtering, refresh and language changes', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL })
  await page.goto('/projects')
  await expect(page.locator('.theme-button')).toBeEnabled()
  const grid = page.getByRole('radio', { name: '网格视图' })
  const list = page.getByRole('radio', { name: '紧凑列表' })
  const project = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Personal Site' }) })
  const summary = project.locator('.project-copy > p')
  await expect(grid).toBeChecked()
  await expect(summary).toBeVisible()
  const height = await project.evaluate(card => card.clientHeight)
  await grid.press('ArrowRight')
  await expect(list).toBeChecked()
  await expect(list).toBeFocused()
  await expect(summary).toBeHidden()
  assert.ok(await project.evaluate(card => card.clientHeight) < height / 2)
  await expect(project.locator('img')).toBeVisible()
  await expect(project.getByText('进行中')).toBeVisible()
  await expect(project.getByText('Next.js')).toBeVisible()
  await expect(project.getByRole('link', { name: '查看 Personal Site 的作品详情' })).toHaveAttribute('href', '/projects/personal-site')
  await expect(project.getByRole('link', { name: 'Personal Site 的 GitHub 源码' })).toBeVisible()

  const category = page.getByRole('navigation', { name: '作品分类' }).getByRole('link', { name: '技术实践' })
  await category.click()
  await expect(category).toHaveAttribute('aria-current', 'page')
  await expect(list).toBeChecked()
  await page.reload()
  await expect(list).toBeChecked()
  await page.locator('.language-switch').click()
  await expect(page.getByRole('radio', { name: 'Compact list' })).toBeChecked()
  await expect(summary).toBeHidden()
  await page.getByRole('radio', { name: 'Grid view' }).check()
  await expect(summary).toBeVisible()
  await page.reload()
  await expect(page.locator('.theme-button')).toBeEnabled()
  await expect(page.getByRole('radio', { name: 'Grid view' })).toBeChecked()
})

test('compact projects stay usable on narrow screens with scripts or storage blocked', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  for (const javaScriptEnabled of [false, true]) {
    const page = await browser.newPage({
      baseURL: process.env.SITE_URL, viewport: { width: 320, height: 740 },
      colorScheme: 'dark', hasTouch: true, javaScriptEnabled,
    })
    const errors: string[] = []
    if (javaScriptEnabled) {
      page.on('pageerror', error => errors.push(error.message))
      await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Storage blocked', 'SecurityError') },
      }))
    }
    await page.goto('/en/projects')
    if (javaScriptEnabled) await expect(page.locator('.theme-button')).toBeEnabled()
    await page.getByRole('radio', { name: 'Compact list' }).tap()
    await expect(page.locator('.project-copy > p').first()).toBeHidden()
    await page.locator('.project-entry .entry-heading a').first().evaluate(link => {
      link.textContent = 'LongProjectName'.repeat(8)
    })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.ok(await page.locator('.project-entry').first().evaluate(row =>
      Array.from(row.querySelectorAll('a')).every(link => link.getBoundingClientRect().right <= row.getBoundingClientRect().right + 1),
    ))
    await page.getByRole('radio', { name: 'Grid view' }).tap()
    await expect(page.locator('.project-copy > p').first()).toBeVisible()
    assert.deepEqual(errors, [])
    await page.close()
  }
})
