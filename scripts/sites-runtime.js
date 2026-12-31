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
  const filters = document.querySelector('.project-filters')
  const filterButton = filters?.querySelector('button')
  const filterMenu = filters?.querySelector('[popover]')
  if (filterButton && filterMenu?.hidePopover) {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === 0) filterMenu.hidePopover()
    })
    observer.observe(filterButton)
  }
  filters?.addEventListener('focusout', event => {
    if (event.relatedTarget && !filters.contains(event.relatedTarget)) {
      filterMenu?.hidePopover?.()
    }
  })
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

  document.querySelectorAll('.calendar-scroll img').forEach(image => {
    const failure = () => {
      const message = document.createElement('p'); message.setAttribute('role', 'status')
      message.textContent = text('贡献日历暂时无法加载，可前往 GitHub 查看。', 'The calendar is unavailable. View contributions on GitHub.')
      image.closest('.calendar-scroll')?.replaceWith(message)
    }
    image.addEventListener('error', failure)
    if (image.complete && !image.naturalWidth) failure()
  })
  document.querySelectorAll('.blog-code pre,.lexical-table-container').forEach(region => {
    const update = () => { region.tabIndex = region.scrollWidth > region.clientWidth ? 0 : -1 }
    const observer = new ResizeObserver(update)
    observer.observe(region)
    if (region.firstElementChild) observer.observe(region.firstElementChild)
    update()
  })
})()
