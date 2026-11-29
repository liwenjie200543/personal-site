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

export function ArticleOutline({ headings }: { headings: OutlineHeading[] }) {
  if (!headings.length) return null
  const long = headings.length > 5
  return (
    <nav className="article-toc" aria-label="文章目录" id="article-contents">
      <div className={long ? 'outline-desktop' : undefined}>
        <h2>本文目录</h2>
        <HeadingLinks headings={headings} />
      </div>
      {long && (
        <details className="outline-mobile">
          <summary>本文目录 <span>{headings.length} 节</span></summary>
          <HeadingLinks headings={headings} />
        </details>
      )}
    </nav>
  )
}
