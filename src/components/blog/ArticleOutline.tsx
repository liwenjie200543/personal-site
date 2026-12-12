'use client'

import { useEffect, useRef } from 'react'
import type { OutlineHeading } from '../../lib/blog-outline'
import { PixelIcon } from '../PixelIcon'
import { SiteIcon } from '../SiteIcon'

function HeadingLinks({ headings }: { headings: OutlineHeading[] }) {
  return (
    <ul>
      {headings.map(heading => (
        <li key={heading.id} data-level={heading.level}>
          <a href={'#' + heading.id}>{heading.label}</a>
        </li>
      ))}
    </ul>
  )
}

// Keep a long outline in sync without scrolling the document or moving focus.
function revealSection(nav: HTMLElement | null) {
  const link = nav?.querySelector<HTMLElement>('a[aria-current]')
  if (!nav || !link || !nav.clientHeight || nav.scrollHeight <= nav.clientHeight || nav.matches(':focus-within')) return
  if (link.offsetTop < nav.scrollTop || link.offsetTop + link.offsetHeight > nav.scrollTop + nav.clientHeight) {
    nav.scrollTop = link.offsetTop - nav.clientHeight / 3
  }
}

export function ArticleOutline({ headings, en = false }: { headings: OutlineHeading[]; en?: boolean }) {
  if (!headings.length) return null
  const long = headings.length > 5
  return (
    <nav className="article-toc" aria-label={en ? 'Table of contents' : '文章目录'} id="article-contents" tabIndex={-1}>
      <div className={long ? 'outline-desktop' : undefined}>
        <h2><PixelIcon name="note"/>{en ? 'On this page' : '本文目录'}</h2>
        <HeadingLinks headings={headings} />
      </div>
      {long && (
        <details className="outline-mobile">
          <summary>{en ? 'On this page' : '本文目录'} <span>{headings.length} {en ? 'sections' : '节'}</span></summary>
          <HeadingLinks headings={headings} />
        </details>
      )}
    </nav>
  )
}

export function ReadingTools({ headings, en }: { headings: OutlineHeading[]; en: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const tools = ref.current
    const main = tools?.closest('main')
    const prose = main?.querySelector<HTMLElement>('.blog-prose')
    const meter = tools?.querySelector<HTMLElement>('[role=progressbar]')
    if (!tools || !main || !prose || !meter) return

    const mast = document.querySelector('.mast')
    const sections = [...prose.querySelectorAll<HTMLElement>('[id^="section-"]')]
    const links = main.querySelectorAll<HTMLAnchorElement>('#article-contents a, .reading-menu a')
    let current: string | undefined
    let frame = 0
    const update = () => {
      frame = 0
      const offset = mast?.getBoundingClientRect().height ?? 0
      const box = prose.getBoundingClientRect()
      // Measure only the scroll needed to reveal the text. A large cover can
      // delay the start, and related links or the site footer never count.
      const remaining = box.bottom - window.innerHeight
      const distance = Math.min(box.height, window.scrollY + remaining)
      const percent = remaining <= 0.5 ? 100 : Math.max(0, Math.floor(100 * (1 - remaining / Math.max(1, distance))))
      const active = sections.findLast(section => section.getBoundingClientRect().top <= offset + 56) ?? sections[0]
      main.style.setProperty('--reading-offset', offset + 'px')
      tools.toggleAttribute('data-reading', window.scrollY > 100 && box.bottom > offset)
      if (meter.ariaValueNow !== String(percent)) {
        meter.ariaValueNow = String(percent)
        meter.textContent = percent + '%'
        tools.style.setProperty('--read', percent + '%')
      }
      if (current === active?.id) return
      current = active?.id
      links.forEach(link => {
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
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [headings])

  const top = en ? 'Back to top' : '返回顶部'
  const contents = en ? 'Contents' : '目录'
  return <div className="reading-tools" ref={ref}>
    <div className="reading-controls">
      {headings.length > 0 && <>
        <button type="button" popoverTarget="reading-menu"><PixelIcon name="note"/>{contents}</button>
        <nav className="reading-menu" id="reading-menu" aria-label={contents} popover="auto"
          onToggle={event => revealSection(event.currentTarget)}
          onClick={event => { if ((event.target as Element).closest('a')) event.currentTarget.hidePopover() }}>
          <HeadingLinks headings={headings}/>
        </nav>
        <a className="reading-index" href="#article-contents">{contents}</a>
      </>}
      <span role="progressbar" aria-label={en ? 'Reading progress' : '阅读进度'} aria-valuenow={0}>0%</span>
      <a href="#article-start" aria-label={top} title={top}><SiteIcon name="arrow"/></a>
    </div>
  </div>
}
