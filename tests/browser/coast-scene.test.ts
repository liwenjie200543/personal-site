import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect, type Page } from '@playwright/test'

// Compare each layer with itself, independent of the renderer and device scale.
async function frame(page: Page) {
  return page.locator('.hero').evaluate(async hero => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const thumbnail = document.createElement('canvas')
    thumbnail.width = 128
    thumbnail.height = 72
    const ctx = thumbnail.getContext('2d')!
    const [coast, boat] = ['.coast-scene', '.sailboat'].map(selector => {
      ctx.clearRect(0, 0, thumbnail.width, thumbnail.height)
      ctx.drawImage(hero.querySelector<HTMLCanvasElement>(selector)!, 0, 0, thumbnail.width, thumbnail.height)
      return thumbnail.toDataURL()
    })
    return { coast, boat }
  })
}

async function expectMotion(page: Page) {
  const start = await frame(page)
  await expect.poll(async () => {
    const next = await frame(page)
    return { coast: next.coast !== start.coast, boat: next.boat !== start.boat }
  }).toEqual({ coast: true, boat: true })
}

async function expectStill(page: Page) {
  const start = await frame(page)
  // Observe across several animation ticks even when rendering below 60 fps.
  await page.waitForTimeout(300)
  const next = await frame(page)
  assert.ok(next.coast === start.coast, 'the coast should stay still')
  assert.ok(next.boat === start.boat, 'the sailboat should stay still')
}

test('the coast and sailboat stay paused across languages and respect reduced motion on reload', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const baseURL = process.env.SITE_URL
  for (const reduced of [false, true]) {
    const page = await browser.newPage({ baseURL, reducedMotion: reduced ? 'reduce' : 'no-preference' })
    await page.goto(reduced ? '/en' : '/')
    const coast = page.locator('.hero canvas.coast-scene')
    const toggle = page.locator('button.coast-motion')
    const pause = reduced ? 'Pause scene animation' : '暂停场景动画'
    const play = reduced ? 'Play scene animation' : '播放场景动画'
    await expect(coast).toHaveAttribute('aria-hidden', 'true')
    await expect(coast).toHaveAttribute('data-ready', 'true')
    await expect(coast).toBeVisible()
    await expect(page.locator('.hero canvas.sailboat')).toBeVisible()
    if (!reduced) {
      await expect(toggle).toHaveAttribute('aria-label', pause)
      await expectMotion(page)
      await toggle.click()
    }
    await expect(toggle).toHaveAttribute('aria-label', play)
    await expectStill(page)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-label', pause)
    await expectMotion(page)

    if (!reduced) {
      await toggle.click()
      await expect(toggle).toHaveAccessibleName(play)
      await page.getByRole('link', { name: 'English', exact: true }).click()
      await expect(coast).toHaveAttribute('data-ready', 'true')
      await expect(toggle).toHaveAccessibleName('Play scene animation')
      await expectStill(page)
      await toggle.click()
      await expect(toggle).toHaveAccessibleName('Pause scene animation')
      await expectMotion(page)
      await toggle.click()
    }
    await page.reload()
    await expect(coast).toHaveAttribute('data-ready', 'true')
    await expect(toggle).toHaveAccessibleName('Play scene animation')
    await expectStill(page)
    await page.close()
  }

  const fallback = await browser.newPage({ baseURL, javaScriptEnabled: false })
  const hero = fallback.locator('.hero')
  for (const [name, path] of [['浏览作品', '/projects'], ['阅读博客', '/blog']]) {
    await fallback.goto('/')
    await expect(hero.getByRole('heading')).toBeVisible()
    await fallback.evaluate(() => document.fonts.ready.then(() => undefined))
    // A hit at the centre must reach the native link through the scene layers.
    const box = await hero.getByRole('link', { name }).boundingBox()
    assert.ok(box)
    await fallback.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await fallback.waitForURL('**' + path)
  }
})
