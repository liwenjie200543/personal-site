'use client'

import { useEffect } from 'react'
import type { OutlineHeading } from '../../lib/blog-outline'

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

export function ArticleOutline({ headings, en = false }: { headings: OutlineHeading[]; en?: boolean }) {
  useEffect(()=>{
    let frame = 0
    const update = () => {
      frame = 0
      const active = headings.filter(item => (document.getElementById(item.id)?.getBoundingClientRect().top ?? Infinity) <= 140).at(-1) || headings[0]
      document.querySelectorAll<HTMLAnchorElement>('#article-contents a').forEach(link=>{
        if(link.hash === '#' + active?.id) link.setAttribute('aria-current','location')
        else link.removeAttribute('aria-current')
      })
    }
    const schedule = () => { if(!frame) frame=requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule)}
  },[headings])
  if (!headings.length) return null
  const long = headings.length > 5
  return (
    <nav className="article-toc" aria-label={en ? 'Table of contents' : '文章目录'} id="article-contents">
      <div className={long ? 'outline-desktop' : undefined}>
        <h2>{en ? 'On this page' : '本文目录'}</h2>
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
