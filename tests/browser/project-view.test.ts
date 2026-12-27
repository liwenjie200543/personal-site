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

test('phone visitors can choose a project category and come back from an empty list', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL: process.env.SITE_URL, viewport: { width: 375, height: 812 }, hasTouch: true, colorScheme: 'dark',
  })
  await page.goto('/en/projects')
  await expect(page.locator('.theme-button')).toBeEnabled()
  const toolbar = page.locator('.project-toolbar')
  const filters = page.getByRole('navigation', { name: 'Project categories' })
  const engineering = filters.getByRole('link', { name: 'Engineering' })
  const list = page.getByRole('radio', { name: 'Compact list' })
  assert.ok(await toolbar.evaluate(el => el.clientHeight <= 64))
  const target = await list.boundingBox()
  assert.ok(target && target.width >= 44 && target.height >= 44)
  const trigger = toolbar.getByRole('button')
  await expect(trigger).toContainText('All projects')
  await trigger.press('Enter')
  await expect(engineering).toBeVisible()
  await engineering.focus()
  await page.keyboard.press('Escape')
  await expect(engineering).toBeHidden()
  await expect(trigger).toBeFocused()
  await trigger.press('Space')
  await page.keyboard.press('Tab')
  const all = filters.getByRole('link', { name: 'All', exact: true })
  await expect(all).toBeFocused()
  await all.press('Enter')
  await expect(all).toBeHidden()
  await list.tap()
  await trigger.tap()
  await engineering.tap()
  await expect(page).toHaveURL(/\/en\/projects\?category=practice$/)
  await expect(page.getByRole('heading', { name: 'KuseCode' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Personal Site' })).toBeVisible()
  await expect(trigger).toContainText('Engineering')
  await expect(engineering).toBeHidden()
  await expect(list).toBeChecked()
  await trigger.tap()
  await expect(engineering).toHaveAttribute('aria-current', 'page')
  await filters.getByRole('link', { name: 'Projects and open source' }).press('Tab')
  await expect(list).toBeFocused()
  await expect(engineering).toBeHidden()
  await trigger.tap()
  await filters.getByRole('link', { name: 'Life and reflections' }).tap()
  await expect(trigger).toContainText('Life and reflections')
  await page.getByRole('link', { name: 'View all projects' }).tap()
  await expect(trigger).toContainText('All projects')
  await expect(list).toBeChecked()
  await trigger.tap()
  await expect(engineering).toBeVisible()
  await page.setViewportSize({ width: 768, height: 1024 })
  await expect(trigger).toBeHidden()
  await expect(engineering).toBeVisible()
  await expect(filters.getByRole('link')).toHaveCount(4)
  assert.ok(await engineering.evaluate(link => {
    const bounds = link.closest('nav')!.getBoundingClientRect()
    const { top, bottom } = link.getBoundingClientRect()
    return top >= bounds.top && bottom <= bounds.bottom
  }))
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(trigger).toBeVisible()
  await expect(engineering).toBeHidden()
})

test('narrow project category links work without scripts', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL: process.env.SITE_URL, viewport: { width: 320, height: 740 }, javaScriptEnabled: false,
  })
  await page.goto('/projects')
  await page.locator('.project-toolbar').getByRole('button', { name: /全部作品/ }).click()
  const categories = page.getByRole('navigation', { name: '作品分类' })
  await categories.getByRole('link', { name: '项目与开源' }).click()
  await expect(page).toHaveURL(/category=projects-open-source$/)
  await expect(page.getByRole('heading', { name: 'KuseCode' })).toBeVisible()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test('saved project layout applies before the client bundle loads', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL })
  await page.addInitScript(() => {
    if (!localStorage.getItem('project-view')) localStorage.setItem('project-view', 'list')
  })
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, route => route.abort())
  await page.goto('/en/projects')
  await expect(page.getByRole('radio', { name: 'Compact list' })).toBeChecked()
  await expect(page.locator('.project-copy > p').first()).toBeHidden()
  await page.getByRole('radio', { name: 'Grid view' }).check()
  await expect(page.locator('.project-copy > p').first()).toBeVisible()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Grid view' })).toBeChecked()
})
