'use client'

import { useEffect, useRef } from 'react'
import type { OutlineHeading } from '../../lib/blog-outline'
import { SiteIcon } from '../SiteIcon'
import { attachReading } from './reading.js'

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
  if (!headings.length) return null
  const long = headings.length > 5
  return (
    <nav className="article-toc" aria-label={en ? 'Table of contents' : '文章目录'} id="article-contents" tabIndex={-1}>
      <div className={long ? 'outline-desktop' : undefined}>
        <h2><SiteIcon name="book"/>{en ? 'On this page' : '本文目录'}</h2>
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
    if (ref.current) return attachReading(ref.current)
  }, [headings])

  const top = en ? 'Back to top' : '返回顶部'
  const contents = en ? 'Contents' : '目录'
  return <div className="reading-tools" ref={ref}>
    <div className="reading-controls">
      {headings.length > 0 && <>
        <button type="button" popoverTarget="reading-menu"><SiteIcon name="book"/>{contents}</button>
        <nav className="reading-menu" id="reading-menu" aria-label={contents} popover="auto">
          <HeadingLinks headings={headings}/>
        </nav>
        <a className="reading-index" href="#article-contents">{contents}</a>
      </>}
      <span role="progressbar" aria-label={en ? 'Reading progress' : '阅读进度'} aria-valuenow={0}>0%</span>
      <a href="#article-start" aria-label={top} title={top}><SiteIcon name="arrow"/></a>
    </div>
  </div>
}
