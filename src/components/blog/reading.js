function revealSection(nav) {
  const link = nav?.querySelector('a[aria-current]')
  if (!link || !nav.clientHeight || nav.scrollHeight <= nav.clientHeight || nav.matches(':focus-within')) return
  if (link.offsetTop < nav.scrollTop || link.offsetTop + link.offsetHeight > nav.scrollTop + nav.clientHeight) {
    nav.scrollTop = link.offsetTop - nav.clientHeight / 3
  }
}

export function attachReading(tools) {
  const main = tools.closest('main')
  const prose = main?.querySelector('.blog-prose')
  const meter = tools.querySelector('[role=progressbar]')
  if (!prose || !meter) return

  const mast = document.querySelector('.mast')
  const sections = [...prose.querySelectorAll('[id^="section-"]')]
  const outline = main.querySelector('#article-contents')
  const menu = tools.querySelector('.reading-menu')
  const links = main.querySelectorAll('#article-contents a, .reading-menu a')
  const controller = new AbortController()
  const { signal } = controller
  menu?.addEventListener('toggle', () => revealSection(menu), { signal })
  menu?.addEventListener('click', event => {
    if (event.target.closest('a')) menu.hidePopover()
  }, { signal })

  let current
  let aligned
  let width = window.innerWidth
  let frame = 0
  const update = () => {
    frame = 0
    const offset = Math.max(0, mast?.getBoundingClientRect().bottom ?? 0)
    main.style.setProperty('--reading-offset', offset + 'px')
    const widthChanged = width !== window.innerWidth
    width = window.innerWidth
    if (widthChanged && aligned?.matches(':target:focus')) {
      aligned.scrollIntoView({ behavior: 'instant' })
    }

    const box = prose.getBoundingClientRect()
    const remaining = box.bottom - window.innerHeight
    const distance = Math.min(box.height, window.scrollY + remaining)
    const percent = remaining <= 0.5 ? 100 : Math.max(0, Math.floor(100 * (1 - remaining / Math.max(1, distance))))
    const active = sections.findLast(section => section.getBoundingClientRect().top <= offset + 56) ?? sections[0]
    aligned = active?.matches(':target:focus') &&
      Math.abs(active.getBoundingClientRect().top - parseFloat(getComputedStyle(active).scrollMarginTop)) < 1
      ? active : null

    tools.toggleAttribute('data-reading',
      window.scrollY > 100 && box.bottom > offset && main.getBoundingClientRect().bottom >= window.innerHeight)
    if (meter.ariaValueNow !== String(percent)) {
      meter.ariaValueNow = String(percent)
      meter.textContent = percent + '%'
      tools.style.setProperty('--read', percent + '%')
    }
    if (current === active?.id && !widthChanged) return
    current = active?.id
    links.forEach(link => {
      if (link.hash === '#' + current) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
    revealSection(outline)
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
  const observer = new ResizeObserver(schedule)
  observer.observe(main)
  observer.observe(prose)
  if (mast) observer.observe(mast)
  update()
  window.addEventListener('scroll', schedule, { passive: true, signal })
  window.addEventListener('resize', schedule, { signal })
  window.addEventListener('hashchange', schedule, { signal })
  return () => {
    controller.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
  }
}
