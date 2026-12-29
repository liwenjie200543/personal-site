import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { chromium, expect, type Page } from '@playwright/test'

test('site search is on demand, keyboard accessible and language aware', async t => {
  const baseURL = process.env.SITE_URL
  assert.ok(baseURL)
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL })
  const requests: string[] = []
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/search.json') requests.push(request.url())
  })
  await page.goto('/projects')
  const trigger = page.getByRole('button', { name: '站内搜索' })
  await expect(trigger).toBeEnabled()
  const shortcut = trigger.locator('kbd')
  await expect(shortcut).toBeVisible()
  await expect(trigger).toHaveAccessibleName(/站内搜索\s*(Ctrl|⌘) K/)
  assert.equal(await shortcut.evaluate(key => {
    const range = document.createRange()
    range.selectNodeContents(key)
    return range.getClientRects().length
  }), 1)
  assert.deepEqual(requests, [])
  await trigger.focus()
  await page.keyboard.press('Control+k')
  const search = page.getByRole('dialog', { name: '站内搜索' })
  const input = search.getByRole('combobox')
  await expect(input).toBeFocused()
  await expect(search.getByRole('group', { name: '作品' })).toBeVisible()
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant', 'search-option-1')
  await input.fill('not-a-real-project-or-blog-entry')
  await expect(search.getByRole('status')).toContainText('没有找到')
  await input.fill('kusecode 类型不存在')
  await expect(search.getByRole('option')).toHaveCount(0)
  await input.fill('KUSECODE typescript')
  await expect(search.getByRole('option')).toHaveCount(1)
  assert.deepEqual(requests, [new URL('/search.json', baseURL).href])
  await input.press('Escape')
  await expect(trigger).toBeFocused()

  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/en/projects')
  const mobileTrigger = page.getByRole('button', { name: 'Search this site' })
  await expect(mobileTrigger.locator('kbd')).toBeHidden()
  await mobileTrigger.click()
  const english = page.getByRole('dialog', { name: 'Search this site' })
  await english.getByRole('combobox').fill('从草稿到发布')
  await expect(english.getByRole('option')).toHaveAttribute('href', '/en/blog/draft-to-publication')
  await expect(english.getByRole('option')).toContainText('published post')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new URL('/en/blog/draft-to-publication', baseURL).href)

  await page.route('**/search.json', route => route.abort())
  await page.getByRole('button', { name: 'Search this site' }).click()
  await expect(english.getByRole('status')).toContainText('Unable to load')
  await english.getByRole('option', { name: 'Home', exact: true }).click()
  await expect(page).toHaveURL(new URL('/en', baseURL).href)
  const noScript = await browser.newPage({ baseURL, javaScriptEnabled: false })
  await noScript.goto('/projects')
  await expect(noScript.locator('.search-trigger')).toBeHidden()
  await expect(noScript.locator('#site-navigation')).toBeVisible()
})

async function openPage(t: TestContext) {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  return browser.newPage({ baseURL: process.env.SITE_URL, reducedMotion: 'reduce' })
}

async function holdIndex(page: Page, status: 200 | 503 = 200) {
  const gate = Promise.withResolvers<void>()
  await page.route('**/search.json', async route => {
    await gate.promise
    if (status === 503) await route.fulfill({ status })
    else await route.continue()
  }, { times: 1 })
  return gate.resolve
}

test('late results keep the page selected with the keyboard', async t => {
  const baseURL = process.env.SITE_URL
  assert.ok(baseURL)
  const page = await openPage(t)
  const release = await holdIndex(page)
  await page.goto('/en/about')
  const trigger = page.getByRole('button', { name: 'Search this site' })
  const input = page.getByRole('combobox')
  try {
    await expect(trigger).toBeEnabled()
    await page.keyboard.press('Control+k')
    await expect(input).toBeFocused()
    await input.press('ArrowDown')
    await input.press('ArrowDown')
    await expect(page.getByRole('option', { selected: true })).toHaveAttribute('href', '/en/blog')
  } finally {
    release()
  }
  await expect(page.getByRole('group', { name: 'Articles' })).toBeVisible()
  await input.press('Enter')
  await expect(page).toHaveURL(new URL('/en/blog', baseURL).href)
})

test('titles are searchable with grouped, fullwidth and compact numbers', async t => {
  const page = await openPage(t)
  await page.goto('/en/projects')
  await page.getByRole('button', { name: 'Search this site' }).click()
  const search = page.getByRole('dialog', { name: 'Search this site' })
  const input = search.getByRole('combobox')
  for (const query of ['1,920 cover', '1920 cover', '１９２０ cover', '354 像素', '354像素']) {
    await input.fill(query)
    await expect(search.getByRole('option', { selected: true }), query).toHaveAttribute('href', '/en/blog/responsive-cover-sizes')
  }
  await input.fill('no-match-here-82841162')
  await expect(search.getByRole('option')).toHaveCount(0)
  await expect(input).not.toHaveAttribute('aria-activedescendant')
})

test('failed search keeps the current page option and can reload without closing', async t => {
  const page = await openPage(t)
  const release = await holdIndex(page, 503)
  await page.goto('/en/about')
  const trigger = page.getByRole('button', { name: 'Search this site' })
  const input = page.getByRole('combobox')
  const dialog = page.getByRole('dialog', { name: 'Search this site' })
  const selected = dialog.getByRole('option', { selected: true })
  try {
    await trigger.click()
    await input.press('ArrowUp')
    await expect(selected).toHaveAttribute('href', '/en/friends')
  } finally {
    release()
  }
  await expect(dialog.getByRole('status')).toContainText('Unable to load')
  await expect(selected).toHaveAttribute('href', '/en/friends')
  await dialog.getByRole('button', { name: /retry|try again/i }).click()
  await expect(dialog.getByRole('group', { name: 'Projects' })).toBeVisible()
  await expect(selected).toHaveAttribute('href', '/en/friends')
  await expect(input).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(page.getByRole('combobox', { includeHidden: true })).not.toHaveAttribute('aria-activedescendant')
})

test('a page link pressed before the index arrives still opens on release', async t => {
  const page = await openPage(t)
  const release = await holdIndex(page)
  await page.goto('/en/about')
  try {
    await page.getByRole('button', { name: 'Search this site' }).click()
    await page.getByRole('option', { name: 'Blog', exact: true }).hover()
    await page.mouse.down()
  } finally {
    release()
  }
  await expect(page.getByRole('group', { name: 'Articles' })).toBeVisible()
  await page.mouse.up()
  await expect(page).toHaveURL(/\/en\/blog\/?$/)
})

test('wrapping back to the first result also brings the page heading into view', async t => {
  const page = await openPage(t)
  await page.setViewportSize({ width: 375, height: 475 })
  await page.goto('/en/about')
  await page.getByRole('button', { name: 'Search this site' }).click()
  const input = page.getByRole('combobox')
  await expect(page.getByRole('group', { name: 'Articles' })).toBeVisible()
  await input.press('ArrowUp')
  await expect(page.getByRole('option').last()).toHaveAttribute('aria-selected', 'true')
  await input.press('ArrowDown')
  const pages = page.getByRole('group', { name: 'Pages' })
  await expect(pages.getByRole('option', { selected: true })).toHaveAttribute('href', '/en')
  await expect(pages.getByText(/^Pages/)).toBeInViewport({ ratio: 1 })
})
