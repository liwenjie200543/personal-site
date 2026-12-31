import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect, type Request } from '@playwright/test'

test('the home page keeps the introduction and artwork legible as text grows', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL, reducedMotion: 'reduce' })
  await page.goto('/en/about')
  const name = await page.locator('h1').innerText()
  await page.goto('/en')

  await t.test('the English introduction uses the name on the about page', async () => {
    await expect(page.locator('.hero-title')).toHaveAccessibleName(name)
  })

  await t.test('contact icons offer finger-sized targets on a small phone', async () => {
    await page.setViewportSize({ width: 320, height: 760 })
    const actions = page.locator('.hero-socials a')
    await expect(actions.first()).toBeVisible()
    const sizes = await actions.evaluateAll(links => links.map(link => Math.min(link.clientWidth, link.clientHeight)))
    for (const size of sizes) assert.ok(size >= 44, `contact target is only ${size}px`)
  })

  await t.test('the default English name fits on one line at 200% text', { skip: name !== 'Wenjie Li' }, async () => {
    const heading = page.getByRole('heading', { name, exact: true })
    for (const width of [375, 390]) {
      await page.setViewportSize({ width, height: 812 })
      const { lines, overflow } = await heading.evaluate(async title => {
        document.documentElement.style.fontSize = '200%'
        await document.fonts.ready
        const lines = Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight))
        return { lines, overflow: title.scrollWidth - title.clientWidth }
      })
      assert.equal(lines, 1, `${width}px, ${name} took ${lines} lines`)
      assert.equal(overflow, 0, `${width}px, ${name} overflowed by ${overflow}px`)
    }
  })

  await t.test('enlarged text leaves the painted scene in proportion on tablets', async () => {
    for (const [width, size] of [[768, 100], [741, 200], [940, 155], [941, 200]]) {
      await page.setViewportSize({ width, height: 900 })
      const { ratio, overflow } = await page.locator('.coast-picture').evaluate(async (picture, size) => {
        const root = document.documentElement
        root.style.fontSize = size + '%'
        await document.fonts.ready
        const bounds = picture.getBoundingClientRect()
        return { ratio: bounds.width / bounds.height, overflow: root.scrollWidth - root.clientWidth }
      }, size)
      assert.ok(Math.abs(ratio - 1210 / 457) < .01, `${width}px, ${size}% type, aspect ratio ${ratio}`)
      assert.equal(overflow, 0)
    }
  })

  await t.test('section titles leave room for the archive links in both languages', async () => {
    await page.setViewportSize({ width: 320, height: 760 })
    for (const path of ['/en', '/']) {
      await page.goto(path)
      const groups = page.locator('.section-heading:has(a)')
      await expect(groups.first()).toBeVisible()
      const sizes = await groups.evaluateAll(async groups => {
        document.documentElement.style.fontSize = '200%'
        await document.fonts.ready
        return groups.map(group => {
          const title = group.querySelector('h2')!
          const link = group.querySelector('a')!.getBoundingClientRect()
          const bounds = title.getBoundingClientRect()
          return {
            lines: Math.round(bounds.height / parseFloat(getComputedStyle(title).lineHeight)),
            height: link.height,
            overlaps: link.top < bounds.bottom && link.left < bounds.right,
          }
        })
      })
      for (const { lines, height, overlaps } of sizes) {
        assert.ok(lines <= 2, `${path} heading took ${lines} lines`)
        assert.ok(!overlaps, `${path} archive link overlaps the heading`)
        assert.ok(height >= 44, `${path} archive target is ${height}px high`)
      }
    }
  })

  await t.test('the Chinese introduction uses the name on the about page', async () => {
    const heading = page.getByRole('heading', { level: 1 })
    await page.goto('/about')
    const aboutName = await heading.innerText()
    await expect(heading).toHaveAccessibleName(aboutName)
    await page.goto('/')
    await expect(heading).toHaveAccessibleName(aboutName)
  })

  await t.test('enlarged text gives the about story most of the tablet width', async () => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto('/en/about')
    const { width, viewport } = await page.locator('main section p').first().evaluate(async paragraph => {
      const root = document.documentElement
      root.style.fontSize = '200%'
      await document.fonts.ready
      return { width: paragraph.getBoundingClientRect().width, viewport: root.clientWidth }
    })
    assert.ok(width >= viewport * 2 / 3, `the story uses only ${width}px of ${viewport}px`)
  })

  await t.test('a first mobile visit downloads at most 64 KiB of self-hosted fonts', async () => {
    const phone = await browser.newPage({
      baseURL: process.env.SITE_URL, viewport: { width: 375, height: 812 }, isMobile: true,
    })
    const fonts: Request[] = []
    phone.on('request', request => {
      if (request.resourceType() === 'font') fonts.push(request)
    })
    await phone.goto('/en')
    const failed = await phone.evaluate(async () => {
      const faces = await document.fonts.ready
      return [...faces].filter(face => face.status === 'error').map(face => face.family)
    })

    const origin = new URL(phone.url()).origin
    let encodedBytes = 0
    for (const font of fonts) {
      const url = font.url()
      assert.equal(new URL(url).origin, origin, `external font ${url}`)
      const response = await font.response()
      const failure = font.failure()?.errorText
      assert.ok(!failure && response?.ok(), `font ${url} failed with ${failure ?? response?.status()}`)
      encodedBytes += (await font.sizes()).responseBodySize
    }
    assert.deepEqual(failed, [], 'the browser could not load these fonts')
    assert.ok(encodedBytes > 0, 'the first visit downloaded no font data')
    assert.ok(encodedBytes <= 64 * 1024, `the first visit downloaded ${encodedBytes} bytes of fonts`)
  })
})
