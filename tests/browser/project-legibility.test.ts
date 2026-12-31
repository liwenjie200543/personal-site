import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { chromium, expect, type Locator } from '@playwright/test'

async function openPage(t: TestContext) {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  return browser.newPage({
    baseURL: process.env.SITE_URL, viewport: { width: 375, height: 812 }, hasTouch: true, reducedMotion: 'reduce',
  })
}

test('the project heading, period and count fit over the harbour at larger text sizes', async t => {
  const page = await openPage(t)
  for (const path of ['/en/projects', '/projects']) {
    await page.goto(path)
    for (const [width, scale] of [[375, 150], [320, 200], [540, 200], [768, 200]]) {
      await page.setViewportSize({ width, height: 812 })
      const result = await page.locator('.collection-cover').evaluate(async (cover, scale) => {
        document.documentElement.style.fontSize = scale + '%'
        await document.fonts.ready
        const [heading, count] = Array.from(cover.querySelectorAll('h1, .cover-meta'), node =>
          Math.round(node.getBoundingClientRect().height / parseFloat(getComputedStyle(node).lineHeight)),
        )
        return {
          heading,
          count,
          painting: cover.querySelector('.cover-painting')!.getBoundingClientRect().width > 0,
          overflow: cover.scrollWidth - cover.clientWidth,
        }
      }, scale)
      assert.deepEqual(result, { heading: 1, count: 1, painting: true, overflow: 0 }, path + ' at ' + width + 'px')
    }
  }
})

function splitWord(label: Locator) {
  return label.evaluate(element => {
    const text = element.firstChild!
    const range = document.createRange()
    for (const word of text.textContent!.matchAll(/\S+/g)) {
      range.setStart(text, word.index)
      range.setEnd(text, word.index + word[0].length)
      if (range.getClientRects().length > 1) return word[0]
    }
    return null
  })
}

test('a project status leaves room for whole words in featured work and the grid', async t => {
  const page = await openPage(t)
  for (const path of ['/en', '/en/projects', '/', '/projects']) {
    await page.goto(path)
    await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%'
      await document.fonts.ready
    })
    for (const width of [320, 375, 768]) {
      await page.setViewportSize({ width, height: 812 })
      for (const name of ['KuseCode', 'Personal Site']) {
        const heading = page.getByRole('heading', { name, exact: true })
        const split = await splitWord(heading.getByRole('link'))
        assert.equal(split, null, path + ' at ' + width + 'px split a project name')
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
  }
})

test('the KuseCode title can wrap only between Kuse and Code at 200% text on a phone', async t => {
  const page = await openPage(t)
  await page.setViewportSize({ width: 320, height: 812 })
  await page.goto('/en/projects/kusecode')
  const title = page.getByRole('heading', { name: 'KuseCode', exact: true })
  const rendered = await title.evaluate(async element => {
    document.documentElement.style.fontSize = '200%'
    await document.fonts.ready
    const lines = new Map<number, string>()
    const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    while (text.nextNode()) {
      const node = text.currentNode
      const value = node.textContent!
      for (let i = 0; i < value.length; i++) {
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const { top, width } = range.getBoundingClientRect()
        if (width) lines.set(top, (lines.get(top) ?? '') + value[i])
      }
    }
    return [...lines.values()].join('\n')
  })
  assert.match(rendered, /^Kuse\n?Code$/)
})

test('source links include the visible action and project in their accessible name', async t => {
  const page = await openPage(t)
  for (const path of ['/en', '/en/projects', '/', '/projects']) {
    await page.goto(path)
    const action = path.startsWith('/en') ? 'GitHub source' : 'GitHub 源码'
    for (const name of ['KuseCode', 'Personal Site']) {
      const project = page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) })
      const source = project.getByRole('link').filter({ hasText: action })
      await expect(source).toBeVisible()
      await expect(source).toHaveAccessibleName(new RegExp(action))
      await expect(source).toHaveAccessibleName(new RegExp(name))
    }
  }
})

test('contribution names and dates stay readable with a usable pull request link', async t => {
  const page = await openPage(t)
  await page.goto('/en')
  const items = page.locator('.contributions li')
  await expect(items.first()).toBeVisible()
  for (const [width, scale] of [[375, 100], [320, 200], [768, 200]]) {
    await page.setViewportSize({ width, height: 812 })
    await page.evaluate(async scale => {
      document.documentElement.style.fontSize = scale + '%'
      await document.fonts.ready
    }, scale)
    for (const item of await items.all()) {
      for (const label of await item.locator('h3, .contribution-result').all()) {
        assert.equal(await splitWord(label), null, 'a contribution label wrapped inside a word at ' + width)
      }
      const link = await item.getByRole('link').boundingBox()
      assert.ok(link && link.width >= 44 && link.height >= 44)
      assert.ok(link.x >= 0 && link.x + link.width <= width)
    }
  }
})

test('phone visitors get a full touch target for project details and source links in both views', async t => {
  const page = await openPage(t)
  await page.goto('/en/projects')
  for (const name of ['Grid view', 'Compact list']) {
    await page.getByRole('radio', { name }).tap()
    for (const label of ['KuseCode project details', 'GitHub source for KuseCode']) {
      const link = page.getByRole('link', { name: label })
      const box = await link.boundingBox()
      assert.ok(box && box.height >= 44 && box.width >= 44, name + ' has a small target for ' + label)
    }
  }
})

test('tabbing through a compact project keeps the focus outline on screen', async t => {
  const page = await openPage(t)
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/projects')
  await page.evaluate(async () => {
    document.documentElement.style.fontSize = '200%'
    await document.fonts.ready
  })
  await page.getByRole('radio', { name: '紧凑列表' }).check()
  const first = page.locator('.project-entry').first()
  await first.locator('.project-visual').focus()
  for (const link of await first.locator('.project-copy a').all()) {
    await page.keyboard.press('Tab')
    const visible = await link.evaluate(node => {
      const style = getComputedStyle(node)
      const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
      return node.matches(':focus-visible') && node.getBoundingClientRect().bottom + ring <= innerHeight + 1
    })
    assert.ok(visible, 'The focus outline should fit below ' + await link.innerText())
  }
})
