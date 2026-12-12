// Progressive enhancement for the separately exported public Sites snapshot.
// CMS editing, authentication and preview remain on the Next/Payload deployment.
(() => {
  const legacy = new URL(location.href)
  if (/^\/(en\/)?projects\/?$/.test(legacy.pathname) && legacy.searchParams.has('category')) {
    const route = legacy.pathname.replace(/\/$/, '') + '/category/' + encodeURIComponent(legacy.searchParams.get('category'))
    const page = legacy.searchParams.get('page')
    location.replace(route + (page && page !== '1' ? '/page/' + encodeURIComponent(page) : '') + legacy.hash)
    return
  }
  if (/^\/(en\/)?(?:blog|friends)(?:\/(?:category|tag)\/[^/]+)?\/?$/.test(legacy.pathname) && /^[2-9]\d*$|^1\d+$/.test(legacy.searchParams.get('page') || '')) {
    location.replace(legacy.pathname.replace(/\/$/, '') + '/page/' + legacy.searchParams.get('page') + legacy.hash)
    return
  }
  document.querySelectorAll('.project-view input').forEach(input => {
    try {
      if (localStorage.getItem(input.name) === input.value) input.checked = true
    } catch {}
    input.addEventListener('input', () => {
      try { localStorage.setItem(input.name, input.value) } catch {}
    })
  })
  const en = document.documentElement.lang.startsWith('en')
  const text = (zh, english) => en ? english : zh
  const root = document.documentElement
  const themeButton = document.querySelector('.theme-button')
  const system = matchMedia('(prefers-color-scheme: dark)')
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : system.matches
  const searchButton = document.querySelector('.search-trigger')
  if (searchButton) searchButton.title = text('站内搜索', 'Search this site')
  const syncTheme = () => {
    if (!themeButton) return
    const dark = isDark()
    themeButton.setAttribute('aria-pressed', String(dark))
    themeButton.title = dark ? text('切换到浅色模式', 'Switch to light mode') : text('切换到深色模式', 'Switch to dark mode')
  }
  if (themeButton) {
    themeButton.disabled = false
    syncTheme()
    themeButton.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark'
      try { localStorage.setItem('theme', root.dataset.theme) } catch {}
      syncTheme()
    })
    system.addEventListener('change', syncTheme)
    addEventListener('storage', () => {
      try {
        const value = localStorage.getItem('theme')
        if (value === 'light' || value === 'dark') root.dataset.theme = value
        else delete root.dataset.theme
      } catch {}
      syncTheme()
    })
  }
  const navigation = document.querySelector('.navigation-shell')
  const menu = navigation?.querySelector('.menu-toggle')
  const setMenu = open => {
    navigation.dataset.open = String(open)
    menu.setAttribute('aria-expanded', String(open))
    menu.querySelector('path').setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16')
  }
  if (menu) {
    menu.disabled = false
    navigation.dataset.ready = 'true'
    setMenu(false)
    menu.addEventListener('click', () => setMenu(navigation.dataset.open !== 'true'))
    addEventListener('keydown', event => {
      if (event.key === 'Escape' && navigation.dataset.open === 'true' && !document.querySelector('dialog[open]')) { setMenu(false); menu.focus() }
    })
    navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)))
  }
  const language = document.querySelector('.language-switch')
  const syncLanguage = () => {
    if (!language) return
    const url = new URL(language.href)
    url.hash = location.hash
    language.href = url.href
  }
  syncLanguage()
  addEventListener('hashchange', syncLanguage)

  const button = (label, action) => {
    const element = document.createElement('button')
    element.type = 'button'; element.textContent = label
    element.addEventListener('click', action)
    return element
  }
  document.querySelectorAll('[data-copy-text]').forEach(trigger => {
    trigger.disabled = false
    let timer
    trigger.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(trigger.dataset.copyText)
        const status = trigger.closest('.copy-control').querySelector('[role=status]')
        clearTimeout(timer)
        status.textContent = text('已复制', 'Copied')
        timer = setTimeout(() => { status.textContent = '' }, 2500)
      } catch {
        const dialog = document.createElement('dialog')
        dialog.className = 'copy-dialog'
        dialog.setAttribute('aria-label', text('手动复制', 'Copy manually'))
        const heading = document.createElement('h2')
        heading.textContent = text('手动复制', 'Copy manually')
        const help = document.createElement('p')
        help.textContent = text('原文已选中。按 Ctrl+C（Mac 用 ⌘C）复制，手机上可长按选中文字。', 'The text is selected. Press Ctrl+C (⌘C on Mac), or touch and hold to copy.')
        const field = document.createElement('textarea')
        field.readOnly = true; field.rows = trigger.dataset.copyText.includes('\n') ? 6 : 3
        field.value = trigger.dataset.copyText
        field.setAttribute('aria-label', text('待复制的原文', 'Text to copy'))
        const close = button(text('完成', 'Done'), () => dialog.close())
        close.className = 'copy-dismiss'
        dialog.append(heading, help, field, close)
        dialog.addEventListener('close', () => { dialog.remove(); trigger.focus() })
        document.body.append(dialog); dialog.showModal(); field.focus(); field.select()
      }
    })
  })
  document.querySelectorAll('.zoom-link').forEach(trigger => {
    trigger.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      const dialog = document.createElement('dialog')
      dialog.className = 'image-dialog'
      dialog.setAttribute('aria-label', text('图片查看器', 'Image viewer'))
      const toolbar = document.createElement('div'); toolbar.className = 'image-toolbar'
      const image = document.createElement('img'); image.src = trigger.href; image.alt = trigger.querySelector('img')?.alt || ''
      const status = document.createElement('span'); status.setAttribute('aria-live', 'polite')
      let scale = 1
      const update = () => {
        image.style.width = scale * 100 + '%'; image.style.maxWidth = 'none'
        status.textContent = scale * 100 + '%'; less.disabled = scale === 1; more.disabled = scale === 3
      }
      const less = button('−', () => { scale = Math.max(1, scale - .5); update() })
      less.setAttribute('aria-label', text('缩小', 'Zoom out'))
      const more = button('+', () => { scale = Math.min(3, scale + .5); update() })
      more.setAttribute('aria-label', text('放大', 'Zoom in'))
      const close = button(text('关闭', 'Close'), () => dialog.close()); close.className = 'image-close'
      toolbar.append(less, status, more, close)
      const viewport = document.createElement('div'); viewport.className = 'image-viewport'; viewport.tabIndex = 0
      viewport.setAttribute('role', 'region'); viewport.setAttribute('aria-label', text('图片，可滚动查看', 'Image, scroll to explore'))
      viewport.append(image)
      const caption = document.createElement('p'); caption.className = 'image-caption'; caption.textContent = image.alt
      dialog.append(toolbar, viewport, caption)
      dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() })
      dialog.addEventListener('close', () => { dialog.remove(); trigger.focus() })
      document.body.append(dialog); update(); dialog.showModal()
    })
  })
  document.querySelectorAll('.calendar-scroll img').forEach(image => {
    const failure = () => {
      const message = document.createElement('p'); message.setAttribute('role', 'status')
      message.textContent = text('贡献日历暂时无法加载，可前往 GitHub 查看。', 'The calendar is unavailable. View contributions on GitHub.')
      image.closest('.calendar-scroll')?.replaceWith(message)
    }
    image.addEventListener('error', failure)
    if (image.complete && !image.naturalWidth) failure()
  })
  const outline = document.querySelectorAll('#article-contents a, .reading-menu a')
  document.querySelectorAll('.blog-code pre,.lexical-table-container').forEach(region => {
    const update = () => { region.tabIndex = region.scrollWidth > region.clientWidth ? 0 : -1 }
    const observer = new ResizeObserver(update)
    observer.observe(region)
    if (region.firstElementChild) observer.observe(region.firstElementChild)
    update()
  })
  const tools = document.querySelector('.reading-tools')
  const prose = document.querySelector('.blog-prose')
  if (tools && prose) {
    const main = tools.closest('main')
    const mast = document.querySelector('.mast')
    const meter = tools.querySelector('[role=progressbar]')
    const sections = [...prose.querySelectorAll('[id^="section-"]')]
    const menu = tools.querySelector('.reading-menu')
    const revealSection = nav => {
      const link = nav?.querySelector('a[aria-current]')
      if (!link || !nav.clientHeight || nav.scrollHeight <= nav.clientHeight || nav.matches(':focus-within')) return
      if (link.offsetTop < nav.scrollTop || link.offsetTop + link.offsetHeight > nav.scrollTop + nav.clientHeight) {
        nav.scrollTop = link.offsetTop - nav.clientHeight / 3
      }
    }
    menu?.addEventListener('toggle', () => revealSection(menu))
    menu?.addEventListener('click', event => { if (event.target.closest('a')) menu.hidePopover() })
    let current
    let frame = 0
    const update = () => {
      frame = 0
      const offset = mast?.getBoundingClientRect().height ?? 0
      const box = prose.getBoundingClientRect()
      const remaining = box.bottom - innerHeight
      const distance = Math.min(box.height, scrollY + remaining)
      const percent = remaining <= 0.5 ? 100 : Math.max(0, Math.floor(100 * (1 - remaining / Math.max(1, distance))))
      const active = sections.findLast(section => section.getBoundingClientRect().top <= offset + 56) ?? sections[0]
      main.style.setProperty('--reading-offset', offset + 'px')
      tools.toggleAttribute('data-reading', scrollY > 100 && box.bottom > offset)
      if (meter.ariaValueNow !== String(percent)) {
        meter.ariaValueNow = String(percent)
        meter.textContent = percent + '%'
        tools.style.setProperty('--read', percent + '%')
      }
      if (current === active?.id) return
      current = active?.id
      outline.forEach(link => {
        if (link.hash === '#' + current) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
      revealSection(main.querySelector('#article-contents'))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const observer = new ResizeObserver(schedule)
    observer.observe(main)
    observer.observe(prose)
    if (mast) observer.observe(mast)
    update(); addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule)
  }
})()
