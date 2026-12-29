import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, expect } from '@playwright/test'

test('the boat turns on demand and redraws at night with reduced motion', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL: process.env.SITE_URL, reducedMotion: 'reduce', colorScheme: 'light',
  })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  const boat = page.getByRole('slider', { name: '帆船朝向' })
  const hint = page.locator('.on-water > [aria-hidden=true]')
  const pixels = () => boat.evaluate(c => (c as HTMLCanvasElement).toDataURL())
  await expect(boat).toBeVisible()
  await expect.poll(async () => (await pixels()).length).toBeGreaterThan(3000)
  const day = await pixels()
  await boat.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.ok(day === await pixels())

  const bounds = await boat.boundingBox()
  assert.ok(bounds)
  const { x, y, width, height } = bounds
  await page.mouse.move(x + width / 2, y + height / 2)
  await expect(hint).toBeVisible()
  await expect(hint).toContainText('左右拖动', { useInnerText: true })
  await page.mouse.down()
  await page.mouse.move(x + width * .8, y + height / 2, { steps: 6 })
  await page.mouse.up()
  assert.ok(Number(await boat.getAttribute('aria-valuenow')) > 90)
  assert.ok(day !== await pixels())
  await boat.press('Enter')
  await expect(boat).toHaveAttribute('aria-valuenow', '24')
  await boat.press('ArrowRight')
  await expect(boat).toHaveAttribute('aria-valuenow', '36')
  await expect(hint).toBeVisible()
  await expect(hint).toContainText(/36°.*回车/s, { useInnerText: true })
  await boat.press('Enter')
  await expect(hint).toContainText('24°', { useInnerText: true })
  assert.ok(day === await pixels())
  await page.locator('.theme-button').click()
  await expect.poll(async () => day !== await pixels()).toBe(true)
  assert.deepEqual(errors, [])
})

test('touch turns the boat without covering the mobile links', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL: process.env.SITE_URL, viewport: { width: 320, height: 760 }, hasTouch: true,
  })
  await page.goto('/en')
  const boat = page.getByRole('slider', { name: 'Sailboat heading' })
  const hint = page.locator('.on-water > [aria-hidden=true]')
  await expect(boat).toBeVisible()
  const box = await boat.boundingBox()
  const links = await page.locator('.hero-links').boundingBox()
  assert.ok(links && box && box.y > links.y + links.height)
  const touch = await page.context().newCDPSession(page)
  const y = box.y + box.height / 2
  const x = box.x + box.width / 3
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 42, y }] })
  await expect.poll(async () => Number(await boat.getAttribute('aria-valuenow'))).toBeGreaterThan(90)
  await expect(hint).toBeVisible()
  const degrees = await boat.getAttribute('aria-valuetext')
  assert.ok(degrees)
  await expect(hint).toContainText(degrees, { useInnerText: true })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(hint).toBeHidden()
  const toggle = await page.locator('.coast-motion').boundingBox()
  assert.ok(toggle && Math.min(toggle.width, toggle.height) >= 44)
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await boat.press('End')
  await expect(hint).toBeVisible()
  await expect(hint).toContainText(/360°.*Enter/s, { useInnerText: true })
  const label = await hint.boundingBox()
  const controls = await page.locator('.hero-links').boundingBox()
  assert.ok(label && controls && label.x >= 0 && label.x + label.width <= 320)
  assert.ok(label.y > controls.y + controls.height)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test('tabbing to the boat keeps its heading in view on a short landscape screen', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL: process.env.SITE_URL, viewport: { width: 844, height: 390 }, reducedMotion: 'reduce',
  })
  await page.goto('/en')
  const boat = page.getByRole('slider', { name: 'Sailboat heading' })
  await expect(boat).toBeVisible()
  await page.evaluate(async () => {
    document.documentElement.style.fontSize = '200%'
    await document.fonts.ready
  })
  await page.locator('.hero-links a').last().focus()
  await page.keyboard.press('Tab')
  await expect(boat).toBeFocused()
  await expect(page.locator('.on-water > [aria-hidden=true]')).toBeInViewport({ ratio: 1 })
})

test('the boat keeps drifting during a turn', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: process.env.SITE_URL, reducedMotion: 'no-preference' })
  await page.goto('/')
  const boat = page.getByRole('slider', { name: '帆船朝向' })
  await expect(boat).toBeVisible()
  const center = () => boat.evaluate(el => {
    const { x, width } = el.getBoundingClientRect()
    return x + width / 2
  })
  const box = await boat.boundingBox()
  assert.ok(box)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * .75, box.y + box.height / 2)
  await expect(boat).not.toHaveAttribute('aria-valuenow', '24')
  const start = await center()
  await expect.poll(async () => Math.abs(await center() - start)).toBeGreaterThan(1)
  await page.mouse.up()
})
