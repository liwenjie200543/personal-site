import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { chromium, expect as browserExpect, type Page } from '@playwright/test'
import { getPayload } from 'payload'
import sharp from 'sharp'

const timeout = 45_000
const expect = browserExpect.configure({ timeout: 20_000 })
const poll = (read: () => Promise<unknown>) => expect.poll(read, { timeout })

async function save(page: Page) {
  await page.getByRole('button', { name: 'Save', exact: true }).click()
}

test(
  'an administrator publishes from Lexical, updates content and verifies the visitor experience',
  { timeout: 240_000 },
  async (t) => {
    const database = new URL(process.env.DATABASE_URL ?? '')
    const origin = new URL(process.env.SITE_URL ?? '')
    const loopback = ['127.0.0.1', 'localhost']
    assert.ok(loopback.includes(database.hostname) && database.pathname === '/personal_site_test')
    assert.ok(loopback.includes(origin.hostname))
    process.env.DISABLE_PAYLOAD_HMR = 'true'
    const { default: config } = await import('../../src/payload.config')
    const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
    t.after(() => browser.close())
    const cms = await getPayload({ config })
    const token = randomUUID()
    const slug = 'browser-' + token
    const email = slug + '@example.test'
    const password = randomUUID()
    const admin = await cms.create({ collection: 'users', data: { email, password } })
    const profile = await cms.findGlobal({ slug: 'profile', depth: 0 })
    const displayName = ['Wenjie Li', 'Li Wenjie', '李文杰'].includes(profile.name) ? 'Li Wenjie' : profile.name
    const home = await cms.findGlobal({ slug: 'home-page', depth: 0 })
    t.after(async () => {
      try {
        await cms.updateGlobal({ slug: 'profile', data: { tagline: profile.tagline } })
        await cms.updateGlobal({ slug: 'home-page', data: { sections: home.sections, projects: home.projects, posts: home.posts } })
        await cms.delete({ collection: 'posts', where: { slug: { equals: slug } } })
        await cms.delete({ collection: 'tags', where: { slug: { equals: slug } } })
        await cms.delete({ collection: 'projects', where: { slug: { equals: slug } } })
        await cms.delete({ collection: 'friends', where: { name: { equals: slug } } })
        await cms.delete({ collection: 'media', where: { alt: { equals: slug } } })
        await cms.delete({ collection: 'users', id: admin.id })
      } finally {
        await cms.destroy()
      }
    })
    const editorContext = await browser.newContext({ baseURL: origin.origin, locale: 'en-US' })
    const editor = await editorContext.newPage()
    const visitor = await browser.newPage({ baseURL: origin.origin, viewport: { width: 390, height: 844 } })
    editor.setDefaultTimeout(timeout)
    visitor.setDefaultTimeout(timeout)

    await t.test('the admin login follows the browser language and respects an explicit preference', async () => {
      const chinese = await browser.newContext({ baseURL: origin.origin, locale: 'zh-CN' })
      try {
        const login = await chinese.newPage()
        await login.goto('/admin/login')
        await expect(login.locator('html')).toHaveAttribute('lang', 'zh')
        await expect(login.getByRole('button', { name: '登录', exact: true })).toBeVisible()
        await chinese.addCookies([{ name: 'payload-lng', value: 'en', url: origin.origin }])
        await login.reload()
        await expect(login.locator('html')).toHaveAttribute('lang', 'en')
        await expect(login.getByRole('button', { name: 'Login', exact: true })).toBeVisible()
      } finally {
        await chinese.close()
      }
    })

    await t.test('login and upload an actual PNG through the CMS', async () => {
      await editor.goto('/admin/login')
      await editor.locator('input[name=email]').fill(email)
      await editor.locator('input[name=password]').fill(password)
      await editor.locator('form button[type=submit]').click()
      await editor.waitForURL((url) => url.pathname === '/admin' || url.pathname === '/admin/')
      await editor.goto('/admin/collections/media/create')
      const data = await sharp({ create: { width: 96, height: 64, channels: 3, background: '#315e43' } })
        .png()
        .toBuffer()
      await editor
        .locator('input[type=file]')
        .first()
        .setInputFiles({ name: slug + '.png', mimeType: 'image/png', buffer: data })
      await editor.locator('input[name=alt]').fill(slug)
      await save(editor)
      await poll(
        async () =>
          (await cms.find({ collection: 'media', where: { alt: { equals: slug } }, limit: 1 })).totalDocs,
      ).toBe(1)
      const media = (await cms.find({ collection: 'media', where: { alt: { equals: slug } }, limit: 1 }))
        .docs[0]
      const response = await visitor.request.get(new URL(media.url!, origin).pathname)
      expect(response.ok()).toBeTruthy()
      const image = await sharp(await response.body()).metadata()
      expect([image.width, image.height]).toEqual([96, 64])
      const settings = await cms.findGlobal({ slug: 'site-settings', depth: 0 })
      try {
        await cms.updateGlobal({ slug: 'site-settings', data: { favicon: media.id } })
        await visitor.goto('/')
        const icon = visitor.locator('link[rel="icon"]')
        await expect(icon).toHaveAttribute('href', new URL(media.url!, origin).pathname)
        await cms.updateGlobal({ slug: 'site-settings', data: { favicon: null } })
        await visitor.reload()
        await expect(icon).toHaveAttribute('href', '/favicon.ico')
        const fallback = await visitor.request.get('/favicon.ico')
        expect(fallback.status()).toBe(200)
        expect(fallback.headers()['content-type']).toMatch(/^image\/(?:vnd\.microsoft\.icon|x-icon)/)
      } finally {
        await cms.updateGlobal({ slug: 'site-settings', data: { favicon: settings.favicon } })
      }
    })

    await t.test('a phone author can read the full slug error after saving an invalid project', async () => {
      const mobile = await editorContext.newPage()
      const gate = Promise.withResolvers<void>()
      try {
        mobile.setDefaultTimeout(timeout)
        await mobile.setViewportSize({ width: 390, height: 844 })
        const createPath = '/admin/collections/projects/create'
        await mobile.goto(createPath)
        const title = mobile.locator('[data-form-ready="true"] input[name=title]')
        await title.waitFor()
        let refreshOK: boolean | undefined
        await mobile.route(createPath, async route => {
          const request = route.request()
          if (refreshOK !== undefined || request.method() !== 'POST' || !request.postData()?.includes('"form-state"')) {
            return route.continue()
          }
          const response = await route.fetch()
          refreshOK = response.ok()
          await gate.promise
          await route.fulfill({ response })
        })
        await title.fill('Mobile project')
        await mobile.locator('textarea[name=summary]').fill('A project with a space in its slug.')
        const slugInput = mobile.locator('input[name=slug]')
        await slugInput.fill('invalid slug')
        await expect.poll(() => refreshOK).toBe(true)
        const [response] = await Promise.all([
          mobile.waitForResponse(res =>
            res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/projects',
          ),
          save(mobile),
        ])
        expect(response.status()).toBe(400)
        const [error] = (await response.json()).errors[0].data.errors
        expect(error.path).toBe('slug')
        expect(error.message).toMatch(/\S/)
        const field = mobile.locator('.field-type:has(#field-slug)')
        const message = field.getByText(error.message, { exact: true })
        await expect(message).toBeVisible()

        const releasedAt = await mobile.evaluate(() => performance.now())
        gate.resolve()
        await mobile.waitForFunction(
          mark => performance.getEntriesByName(location.href, 'resource').some(entry =>
            entry instanceof PerformanceResourceTiming && entry.initiatorType === 'fetch' && entry.responseEnd >= mark,
          ),
          releasedAt,
        )
        await mobile.evaluate(() => new Promise<void>(resolve => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        }))
        await expect(message).toBeVisible()
        await expect(message).toBeInViewport({ ratio: 1 })
        const overflow = await message.evaluate(el => ({
          x: el.scrollWidth - el.clientWidth,
          y: el.scrollHeight - el.clientHeight,
        }))
        expect(overflow).toEqual({ x: 0, y: 0 })
        await slugInput.fill('valid-slug')
        await expect(message).toBeHidden()
      } finally {
        gate.resolve()
        await mobile.unrouteAll({ behavior: 'wait' })
        await mobile.close()
      }
    })

    await t.test('the mobile menu keeps focus in the drawer and the dashboard in place', async () => {
      const mobile = await editorContext.newPage()
      try {
        await mobile.setViewportSize({ width: 375, height: 812 })
        await mobile.goto('/admin')
        await mobile.locator('.nav--nav-hydrated').waitFor({ state: 'attached' })
        const open = mobile.getByRole('button', { name: 'Open Menu', exact: true })
        await expect(open).toBeInViewport({ ratio: 1 })
        await mobile.keyboard.press('Tab')
        await expect(open).toBeFocused()
        const target = await open.boundingBox()
        assert.ok(target && target.width >= 44 && target.height >= 44)
        await open.click()
        const close = mobile.getByRole('button', { name: 'Close Menu', exact: true })
        await expect(close).toBeFocused()
        await expect(close).toBeInViewport({ ratio: 1 })
        await mobile.keyboard.press('Tab')
        const group = mobile.getByRole('button', { name: 'Collections', exact: true })
        await expect(group).toBeFocused()
        await expect(group).toBeInViewport({ ratio: 1 })
        const layout = await mobile.getByRole('banner', { includeHidden: true }).evaluate(header => {
          const { x, width } = header.getBoundingClientRect()
          const { scrollWidth, clientWidth } = document.documentElement
          return { x, width, overflow: scrollWidth - clientWidth }
        })
        expect(layout).toEqual({ x: 0, width: 375, overflow: 0 })
      } finally {
        await mobile.close()
      }
    })

    await t.test('autosave a new article, preview it privately and publish it', async () => {
      await editor.goto('/admin/collections/posts/create')
      await editor.locator('input[name=title]').fill('阅读验收 ' + token)
      await editor.locator('input[name=slug]').fill(slug)
      const summary = editor.locator('textarea[name=summary]')
      const body = editor.locator('[contenteditable=true][role=textbox]')
      await summary.fill('浏览器验收摘要')
      await body.fill('这段文字来自 Lexical 编辑器。')
      await editor.locator('#field-category input[role=combobox]').click()
      await editor.getByRole('option', { name: '技术实践', exact: true }).click()
      const draftQuery = () =>
        cms.find({ collection: 'posts', draft: true, where: { slug: { equals: slug } }, limit: 1 })
      // Observe the persisted version before issuing any save or publish action.
      await poll(async () => JSON.stringify((await draftQuery()).docs[0]?.body)).toContain(
        '这段文字来自 Lexical 编辑器。',
      )
      const draft = (await draftQuery()).docs[0]
      expect(draft._status).toBe('draft')
      const previewPath = '/preview/posts/' + draft.id
      expect((await visitor.request.get(previewPath)).status()).toBe(404)
      expect((await visitor.request.get('/blog/' + slug)).status()).toBe(404)
      const previewLink = editor.getByRole('link', { name: 'Preview', exact: true })
      await expect(previewLink).toHaveAttribute('href', previewPath)
      const publish = editor.getByRole('button', { name: 'Publish changes', exact: true })
      const actions = editor.locator('.doc-controls__popup').getByRole('button')
      const desktop = editor.viewportSize()!
      const largeType = await editor.addStyleTag({ content: 'html { font-size: 200% !important }' })
      try {
        await editor.setViewportSize({ width: 320, height: 680 })
        await body.evaluate(el => el.scrollIntoView({ block: 'center' }))
        for (const control of [previewLink, publish, actions]) {
          await expect(control).toBeInViewport({ ratio: 1 })
          const target = await control.evaluate(el => {
            const { left, right, top, width, height } = el.getBoundingClientRect()
            const reachable = [left + 2, left + width / 2, right - 2].every(x =>
              el.contains(document.elementFromPoint(x, top + height / 2)),
            )
            return { width, height, reachable, overflow: el.scrollWidth - el.clientWidth }
          })
          expect(Math.min(target.width, target.height), control.toString()).toBeGreaterThanOrEqual(44)
          expect(target.overflow, control.toString()).toBeLessThanOrEqual(1)
          expect(target.reachable, control.toString()).toBe(true)
        }
        assert.ok(await summary.evaluate(el => {
          const { fontSize, lineHeight } = getComputedStyle(el)
          return lineHeight === 'normal' || parseFloat(lineHeight) >= parseFloat(fontSize)
        }), 'summary lines must not overlap')
        const [preview] = await Promise.all([editor.waitForEvent('popup'), previewLink.click()])
        await expect(preview.locator('.blog-prose')).toContainText('这段文字来自 Lexical 编辑器。')
        await preview.close()
        await publish.click()
      } finally {
        await largeType.evaluate(style => {
          style.parentNode?.removeChild(style)
        })
        await editor.setViewportSize(desktop)
      }
      await poll(
        async () =>
          (
            await cms.find({
              collection: 'posts',
              overrideAccess: false,
              where: { slug: { equals: slug } },
              limit: 1,
            })
          ).totalDocs,
      ).toBe(1)
      await visitor.goto('/blog/' + slug)
      await expect(visitor.getByRole('heading', { level: 1 })).toHaveText('阅读验收 ' + token)
      await expect(visitor.locator('.blog-prose')).toContainText('这段文字来自 Lexical 编辑器。')
      await visitor.getByRole('link', { name: '技术实践', exact: true }).click()
      await visitor.waitForURL((url) => url.pathname === '/blog/category/practice')
      await expect(visitor.getByRole('link', { name: '阅读验收 ' + token, exact: true })).toBeVisible()
    })

    await t.test('open article actions by keyboard and return focus to More options', async () => {
      const post = (await cms.find({ collection: 'posts', where: { slug: { equals: slug } }, limit: 1 })).docs[0]
      await editor.goto('/admin/collections/posts/' + post.id)
      const more = editor.getByRole('button', { name: 'More options', exact: true })
      await expect(more).toBeEnabled()
      await expect(more).toHaveAttribute('aria-expanded', 'false')
      await more.press('Enter')
      const create = editor.getByRole('link', { name: 'Create New', exact: true })
      await expect(create).toBeFocused()
      await expect(more).toHaveAttribute('aria-expanded', 'true')
      await editor.keyboard.press('Escape')
      await expect(create).toBeHidden()
      await expect(more).toBeFocused()
      await expect(more).toHaveAttribute('aria-expanded', 'false')
    })

    await t.test('update the profile, create a friend, and verify mobile navigation', async () => {
      await editor.goto('/admin/globals/profile')
      await editor.locator('input[name=tagline]').fill('站点配置验收 ' + token)
      await save(editor)
      await poll(async () => (await cms.findGlobal({ slug: 'profile' })).tagline).toBe(
        '站点配置验收 ' + token,
      )
      await visitor.goto('/')
      await expect(visitor.locator('.hero')).toContainText('站点配置验收 ' + token)
      await visitor.getByRole('button', { name: '深色模式' }).click()
      await expect(visitor.locator('html')).toHaveAttribute('data-theme', 'dark')
      expect(await visitor.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
      await editor.goto('/admin/collections/friends/create')
      await editor.locator('input[name=name]').fill(slug)
      await editor.locator('input[name=url]').fill('https://example.org/')
      await editor.locator('textarea[name=summary]').fill('站主友链验收')
      await save(editor)
      await poll(
        async () => (await cms.count({ collection: 'friends', where: { name: { equals: slug } } })).totalDocs,
      ).toBe(1)
      await visitor.getByRole('button', { name: '菜单', exact: true }).click()
      await visitor.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '友链' }).click()
      const friendLink = { name: slug, exact: true }
      await expect(visitor.getByRole('main').getByRole('link', friendLink)).toHaveAttribute(
        'href',
        'https://example.org/',
      )
      await visitor.goto('/about')
      await expect(visitor.getByRole('heading', { level: 1 })).toHaveText(displayName)
      await expect(visitor.getByRole('contentinfo').getByRole('link', friendLink)).toHaveAttribute(
        'href',
        'https://example.org/',
      )
    })

    await t.test('archive entries are level two and related case-study entries are level three', async () => {
      const tag = await cms.create({ collection: 'tags', data: { slug, name: slug } })
      await cms.update({ collection: 'posts', where: { slug: { equals: slug } }, data: { tags: [tag.id] } })
      for (const path of ['/projects', '/blog', '/blog/category/practice', '/blog/tag/' + slug]) {
        await visitor.goto(path)
        const main = visitor.getByRole('main')
        await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1)
        const cards = main.getByRole('article')
        expect(await cards.count(), path).toBeGreaterThan(0)
        await expect(cards.getByRole('heading', { level: 2 })).toHaveCount(await cards.count())
      }
      await visitor.goto('/projects/personal-site')
      const related = visitor.getByRole('heading', { name: '相关文章', level: 2 }).locator('..')
      await expect(related.getByRole('heading', { level: 3 }).first()).toBeVisible()
    })

    await t.test('the homepage starts with one level-one heading for each intro position', async () => {
      const main = visitor.getByRole('main')
      const title = main.getByRole('heading', { level: 1 })
      const intro = { kind: 'intro', visible: true } as const
      const projects = { kind: 'projects', visible: true } as const
      for (const sections of [[intro, projects], [projects, intro], [{ ...intro, visible: false }, projects], []]) {
        await cms.updateGlobal({ slug: 'home-page', data: { sections } })
        await visitor.goto('/')
        const introFirst = sections[0]?.kind === 'intro' && sections[0].visible
        const name = introFirst ? displayName : '首页'
        await expect(title).toHaveCount(1)
        await expect(title).toHaveAccessibleName(name)
        await expect(main.getByRole('heading').first()).toHaveAccessibleName(name)
        if (sections.includes(projects)) {
          await expect(main.getByRole('heading', { level: 2, name: '精选作品' })).toBeVisible()
          await expect(main.getByRole('heading', { level: 3 }).first()).toBeVisible()
        }
        if (sections[1]?.kind === 'intro') {
          await expect(main.getByRole('heading', { level: 2, name: displayName })).toBeVisible()
        } else if (!introFirst) {
          await expect(main.getByRole('heading', { name: displayName })).toHaveCount(0)
        }
      }
      await cms.updateGlobal({ slug: 'home-page', data: { sections: home.sections } })
    })

    await t.test('hide a homepage module through its CMS visibility control', async () => {
      const index = home.sections?.findIndex((section) => section.kind === 'projects') ?? -1
      assert.ok(index >= 0, 'the test site must contain the default projects module')
      await visitor.goto('/')
      await expect(visitor.getByRole('heading', { name: '精选作品', exact: true })).toBeVisible()
      await editor.goto('/admin/globals/home-page')
      const checkbox = editor.locator('#field-sections__' + index + '__visible')
      await checkbox.uncheck()
      await save(editor)
      await poll(async () => (await cms.findGlobal({ slug: 'home-page' })).sections?.[index].visible).toBe(
        false,
      )
      await visitor.reload()
      await expect(visitor.getByRole('heading', { name: '精选作品', exact: true })).toHaveCount(0)
    })

    await t.test('create a project and follow its public case study link', async () => {
      await editor.goto('/admin/collections/projects/create')
      await editor.locator('input[name=title]').fill('作品验收 ' + token)
      await editor.locator('input[name=slug]').fill(slug)
      await editor.locator('textarea[name=summary]').fill('这是公开案例简介。')
      await save(editor)
      await poll(
        async () =>
          (await cms.count({ collection: 'projects', where: { slug: { equals: slug } } })).totalDocs,
      ).toBe(1)
      await visitor.goto('/projects')
      await visitor
        .getByRole('link', { name: '作品验收 ' + token, exact: true })
        .last()
        .click()
      await visitor.waitForURL((url) => url.pathname === '/projects/' + slug)
      await expect(visitor.getByRole('heading', { level: 1 })).toHaveText('作品验收 ' + token)
      await expect(visitor.locator('main')).toContainText('这是公开案例简介。')
    })

    await t.test('the CMS language changes project labels and keeps the saved content', async () => {
      const { docs } = await cms.find({ collection: 'projects', where: { slug: { equals: slug } }, limit: 1 })
      const path = '/admin/collections/projects/' + docs[0].id
      try {
        for (const { lang, title, summary, status } of [
          { lang: 'en', title: 'Project name', summary: 'Summary', status: 'Active' },
          { lang: 'zh', title: '项目名称', summary: '项目简介', status: '进行中' },
        ]) {
          if (lang === 'zh') {
            await editorContext.addCookies([{ name: 'payload-lng', value: lang, url: origin.origin }])
          }
          await editor.goto(path)
          await expect(editor.locator('html')).toHaveAttribute('lang', lang)
          await expect(editor.getByRole('textbox', { name: title })).toHaveValue('作品验收 ' + token)
          await expect(editor.getByRole('textbox', { name: summary })).toHaveValue('这是公开案例简介。')
          await expect(editor.getByText(status, { exact: true })).toBeVisible()
        }
      } finally {
        await editorContext.addCookies([{ name: 'payload-lng', value: 'en', url: origin.origin }])
      }
    })

    await t.test('technical titles wrap without losing card text, links or covers', async () => {
      const projectTitle = 'OpenTelemetry.Instrumentation.AspNetCore'
      const postTitle = '@opentelemetry/instrumentation-undici'
      const cover = (await cms.find({ collection: 'media', where: { alt: { equals: slug } }, limit: 1 })).docs[0]
      const where = { slug: { equals: slug } }
      const project = (await cms.update({ collection: 'projects', where, data: { title: projectTitle, cover: cover.id } })).docs[0]
      const post = (await cms.update({ collection: 'posts', where, data: { title: postTitle, cover: cover.id } })).docs[0]
      await cms.updateGlobal({ slug: 'home-page', data: {
        sections: [{ kind: 'projects', visible: true }, { kind: 'posts', visible: true }],
        projects: [project.id], posts: [post.id],
      } })

      for (const width of [320, 390]) {
        await visitor.setViewportSize({ width, height: 844 })
        for (const [archive, title] of [['/projects', projectTitle], ['/blog', postTitle]]) {
          for (const path of ['/', archive]) {
            await visitor.goto(path)
            const heading = visitor.getByRole('heading', { name: title, exact: true })
            const link = heading.getByRole('link')
            const card = visitor.getByRole('article').filter({ has: heading })
            const image = card.getByRole('img', { name: slug })
            await image.scrollIntoViewIfNeeded()
            await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
            const geometry = await link.evaluate(el => {
              const card = el.closest('article')!.getBoundingClientRect()
              const cover = el.closest('article')!.querySelector('img')!.getBoundingClientRect()
              const range = document.createRange()
              range.selectNodeContents(el)
              const lines = [...range.getClientRects()]
              return {
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                lines: lines.length, inside: lines.every(r => r.left >= card.left - 1 && r.right <= card.right + 1),
                coverInside: cover.left >= card.left - 1 && cover.right <= card.right + 1,
                coverRatio: cover.width / card.width,
              }
            })
            assert.equal(geometry.overflow, 0, path)
            assert.ok(geometry.lines > 1 && geometry.inside && geometry.coverInside, path)
            if (archive === '/projects') {
              assert.ok(geometry.coverRatio > 0.7 && geometry.coverRatio <= 1, 'framed cover remains legible at ' + path)
            } else {
              assert.ok(Math.abs(geometry.coverRatio - 0.26) < 0.01, path)
            }
            await expect(link).toHaveAttribute('href', archive + '/' + slug)
            await link.click()
            await expect(visitor.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
          }
        }
      }

      await cms.update({ collection: 'projects', id: project.id, data: { cover: null } })
      await visitor.setViewportSize({ width: 320, height: 844 })
      await visitor.goto('/projects')
      const placeholder = visitor.getByRole('article').filter({ has: visitor.getByRole('heading', { name: projectTitle }) }).locator('.type-cover')
      await expect(placeholder).toHaveText(projectTitle)
      assert.ok(await placeholder.evaluate(el => {
        const range = document.createRange()
        range.selectNodeContents(el.querySelector('span')!)
        const bounds = el.getBoundingClientRect()
        return [...range.getClientRects()].every(line => line.left >= bounds.left && line.right <= bounds.right)
      }))
    })
  },
)
