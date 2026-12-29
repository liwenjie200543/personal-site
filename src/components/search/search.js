function normalize(text) {
  return text.normalize('NFKC').toLowerCase().replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
}

function searchText(...fields) {
  return normalize(fields.join('\n'))
    .replace(/(\d) +(?=\p{Script=Han}|\d{3}(?!\d))/gu, '$1')
    .replace(/(\p{Script=Han}) +(?=\d)/gu, '$1')
}

export function attachSearch(root) {
  const en = document.documentElement.lang === 'en'
  const trigger = root.querySelector('.search-trigger')
  const dialog = root.querySelector('dialog')
  const input = dialog.querySelector('input')
  const list = dialog.querySelector('[role=listbox]')
  const status = dialog.querySelector('[role=status]')
  const retry = dialog.querySelector('.search-retry')
  const listeners = new AbortController()
  const { signal } = listeners
  const pages = new Map([[en ? '/en' : '/', en ? 'Home' : '首页']])
  for (const link of document.querySelectorAll('#site-navigation a')) {
    const url = new URL(link.href)
    if (url.origin === location.origin && /^\/(en\/)?(projects|blog|about|friends)(\/|$)/.test(url.pathname)) {
      pages.set(url.pathname + url.search + url.hash, link.textContent)
    }
  }
  const navigation = Array.from(pages, ([href, title]) => ({ href, title, text: searchText(title, href) }))
  const options = []
  let active
  let index
  let request

  function select(link) {
    if (active === link) return
    active?.setAttribute('aria-selected', 'false')
    active = link
    input.setAttribute('aria-expanded', String(!!active))
    if (!active) {
      input.removeAttribute('aria-activedescendant')
      return
    }
    active.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', active.id)
  }

  function appendGroup(label, items) {
    const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean)
    const hits = terms.length ? items.filter(item => terms.every(term => item.text.includes(term))) : items.slice(0, 5)
    if (!hits.length) return
    const group = document.createElement('div')
    group.setAttribute('role', 'group')
    group.setAttribute('aria-label', label)
    const heading = document.createElement('div')
    heading.className = 'search-label'
    heading.setAttribute('aria-hidden', 'true')
    heading.textContent = label
    const count = document.createElement('span')
    count.textContent = !terms.length && hits.length < items.length ? hits.length + ' / ' + items.length : hits.length
    heading.append(' ', count)
    const links = document.createElement('div')
    links.className = items === navigation ? 'search-pages' : 'search-documents'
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
      links.append(link)
    }
    group.append(heading, links)
    list.append(group)
  }

  function clearResults() {
    select(null)
    options.length = 0
    list.replaceChildren()
    list.scrollTop = 0
  }

  function showPages() {
    clearResults()
    appendGroup(en ? 'Pages' : '站内导航', navigation)
  }

  function showIndex() {
    retry.hidden = index !== 'failed'
    if (index === 'loading') {
      status.textContent = en ? 'Loading projects and articles…' : '正在加载作品和文章…'
    } else if (index === 'failed') {
      status.textContent = en ? 'Unable to load projects and articles.' : '作品和文章加载失败。'
    } else {
      for (const [label, items] of index) appendGroup(label, items)
      const count = options.length
      status.textContent = count
        ? (en ? `${count} ${count === 1 ? 'result' : 'results'} shown` : `已显示 ${count} 条结果`)
        : (en ? 'No matches. Try another keyword.' : '没有找到相关内容，试试其他关键词。')
    }
    status.classList.toggle('sr-only', Array.isArray(index) && options.length > 0)
    select(active ?? options[0])
  }

  function documents(items, path) {
    return items.flatMap(item => {
      const title = (en && item?.titleEn) || item?.title
      if (typeof title !== 'string' || !title.trim() || typeof item.slug !== 'string' ||
        !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(item.slug)) return []
      return {
        href: (en ? '/en' : '') + path + encodeURIComponent(item.slug),
        title,
        summary: (en && item.summaryEn) || item.summary,
        text: searchText(item.title, item.titleEn, item.slug, item.summary, item.summaryEn, item.keywords),
      }
    })
  }

  async function load() {
    request?.abort()
    request = new AbortController()
    const { signal } = request
    input.focus({ preventScroll: true })
    index = 'loading'
    showIndex()
    try {
      const response = await fetch('/search.json', { signal })
      if (!response.ok) throw Error('Index unavailable')
      const { projects, posts } = await response.json()
      if (signal.aborted || !dialog.open) return
      index = [
        [en ? 'Projects' : '作品', documents(projects, '/projects/')],
        [en ? 'Articles' : '文章', documents(posts, '/blog/')],
      ]
    } catch {
      if (signal.aborted || !dialog.open) return
      index = 'failed'
    }
    showIndex()
  }

  function open(event) {
    if (document.querySelector('dialog[open]')) return
    if (event?.currentTarget === trigger || document.activeElement === document.body) trigger.focus({ preventScroll: true })
    input.value = ''
    showPages()
    dialog.classList.toggle('has-gutter', window.innerWidth > document.documentElement.clientWidth)
    dialog.showModal()
    load()
  }

  if (/Mac|iPhone|iPad/.test(navigator.platform)) trigger.querySelector('kbd').textContent = '⌘ K'
  trigger.addEventListener('click', open, { signal })
  retry.addEventListener('click', load, { signal })
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey ||
      !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' ||
      event.target.closest?.('input, textarea, select, [contenteditable], [role=textbox], [role=dialog]') ||
      document.querySelector('dialog[open]')) return
    event.preventDefault()
    open()
  }, { signal })
  input.addEventListener('input', () => {
    showPages()
    showIndex()
  }, { signal })
  input.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229 || !active) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = options.indexOf(active) + (event.key === 'ArrowDown' ? 1 : -1)
      select(options[(next + options.length) % options.length])
      if (active === options[0]) list.scrollTop = 0
      else active.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter') {
      event.preventDefault()
      active.click()
    }
  }, { signal })
  dialog.addEventListener('click', event => {
    const link = event.target.closest('a')
    if (link) {
      select(link)
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        input.focus({ preventScroll: true })
        return
      }
    }
    if (link || event.target === dialog || event.target.closest('.search-close')) dialog.close()
  }, { signal })
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    request?.abort()
    clearResults()
    input.value = ''
    index = null
  }, { signal })
  trigger.disabled = false
  return () => {
    trigger.disabled = true
    listeners.abort()
    request?.abort()
  }
}
