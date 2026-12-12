// Used by both React and the standalone HTML snapshot. Only the public index
// crosses the network. Search terms stay in this dialog.
export function attachSearch(root) {
  const en = document.documentElement.lang === 'en'
  const trigger = root.querySelector('.search-trigger')
  const dialog = root.querySelector('dialog')
  const input = dialog.querySelector('input')
  const list = dialog.querySelector('[role=listbox]')
  const status = dialog.querySelector('[role=status]')
  const listeners = new AbortController()
  const { signal } = listeners
  const pages = new Map([[en ? '/en' : '/', en ? 'Home' : '首页']])
  for (const link of document.querySelectorAll('#site-navigation a')) {
    const url = new URL(link.href)
    if (url.origin === location.origin && /^\/(en\/)?(projects|blog|about|friends)(\/|$)/.test(url.pathname)) {
      pages.set(url.pathname + url.search + url.hash, link.textContent)
    }
  }
  const navigation = Array.from(pages, ([href, title]) => ({ href, title }))
  const normalize = value => value.normalize('NFKC').toLowerCase()
  let request
  let groups = []
  let options = []
  let active = 0
  let previousFocus

  function select(index) {
    options[active]?.setAttribute('aria-selected', 'false')
    active = index
    const option = options[active]
    if (!option) {
      input.removeAttribute('aria-activedescendant')
      return
    }
    option.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', option.id)
    option.scrollIntoView({ block: 'nearest' })
  }

  function render() {
    const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean)
    list.replaceChildren()
    options = []
    for (const [label, items] of groups) {
      const hits = terms.length ? items.filter(item => terms.every(term => item.text.includes(term))) : items.slice(0, 5)
      if (!hits.length) continue
      const group = document.createElement('div')
      group.setAttribute('role', 'group')
      group.setAttribute('aria-label', label)
      const heading = document.createElement('div')
      heading.className = 'search-label'
      heading.setAttribute('aria-hidden', 'true')
      heading.textContent = label
      group.append(heading)
      for (const hit of hits) {
        const link = document.createElement('a')
        link.id = 'search-option-' + options.length
        link.tabIndex = -1
        link.href = hit.href
        link.setAttribute('role', 'option')
        link.setAttribute('aria-selected', 'false')
        link.textContent = hit.title
        if (hit.summary) {
          const detail = document.createElement('small')
          detail.textContent = hit.summary
          link.append(detail)
        }
        options.push(link)
        group.append(link)
      }
      list.append(group)
    }
    list.scrollTop = 0
    select(0)
    if (groups.length === 1) {
      status.textContent = request ? (en ? 'Loading the index…' : '正在加载索引…') :
        (en ? 'Unable to load projects and articles. Reopen to retry.' : '作品和文章加载失败，请重新打开搜索重试。')
    } else {
      status.textContent = options.length ? '' : (en ? 'No matches. Try a different keyword.' : '没有找到相关内容，试试其他关键词。')
    }
  }

  function documents(items, path) {
    return items.map(item => ({
      href: (en ? '/en' : '') + path + encodeURIComponent(item.slug),
      title: (en && item.titleEn) || item.title,
      summary: (en && item.summaryEn) || item.summary,
      text: normalize([item.title, item.titleEn, item.slug, item.summary, item.summaryEn, item.keywords].join(' ')),
    }))
  }

  async function open() {
    if (document.querySelector('dialog[open]')) return
    previousFocus = document.activeElement === document.body ? trigger : document.activeElement
    const controller = new AbortController()
    request = controller
    input.value = ''
    groups = [[en ? 'Pages' : '站内导航', navigation.map(page => ({ ...page, text: normalize(page.title + ' ' + page.href) }))]]
    dialog.showModal()
    input.focus()
    render()
    try {
      const response = await fetch('/search.json', { signal: controller.signal })
      if (!response.ok) throw Error('Index unavailable')
      const { projects, posts } = await response.json()
      if (controller.signal.aborted) return
      groups.push([en ? 'Projects' : '作品', documents(projects, '/projects/')],
        [en ? 'Articles' : '文章', documents(posts, '/blog/')])
    } catch {
      if (controller.signal.aborted) return
    }
    request = undefined
    render()
  }

  if (/Mac|iPhone|iPad/.test(navigator.platform)) trigger.querySelector('kbd').textContent = '⌘ K'
  trigger.addEventListener('click', open, { signal })
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey ||
      !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' ||
      event.target.closest?.('input, textarea, select, [contenteditable], [role=textbox]') ||
      document.querySelector('dialog[open]')) return
    event.preventDefault()
    open()
  }, { signal })
  input.addEventListener('input', render, { signal })
  input.addEventListener('keydown', event => {
    if (event.isComposing || !options.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      select((active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      options[active].click()
    }
  }, { signal })
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('a, .search-close')) dialog.close()
  }, { signal })
  dialog.addEventListener('close', () => {
    request?.abort()
    input.value = ''
    groups = []
    options = []
    list.replaceChildren()
    previousFocus?.focus({ preventScroll: true })
  }, { signal })
  trigger.disabled = false
  return () => {
    trigger.disabled = true
    listeners.abort()
    request?.abort()
  }
}
