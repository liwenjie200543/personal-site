'use client'

import { ArrowLeft } from 'lucide-react'
import { languageHref } from '../lib/language'

const destinations = [
  { href: '/', label: '返回首页', english: 'Back to home' },
  { href: '/projects', label: '浏览作品', english: 'Browse projects' },
  { href: '/blog', label: '阅读博客', english: 'Read the blog' },
]

export function MissingPageStyles({ precedence }: { precedence?: string }) {
  // The same stylesheet must be available inside the standalone no-script response.
  // eslint-disable-next-line @next/next/no-css-tags
  return <link rel="stylesheet" href="/missing-page.css" precedence={precedence} />
}

export function MissingPage({ en = false }: { en?: boolean }) {
  const language = en ? 'en' : 'zh-CN'
  const title = en ? 'Page not found' : '页面未找到'
  return (
    <main className="missing-page" lang={language} aria-label={title}>
      <div className="missing-copy">
        <p className="missing-code">404</p>
        <h1>{title}</h1>
        <p>{en ? 'Check the address or continue exploring below.' : '请检查地址是否正确，或从这里继续浏览。'}</p>
        <nav aria-label={en ? 'Page not found navigation' : '缺页导航'}>
          {destinations.map(({ href, label, english }) => (
            <a key={href} href={languageHref(href, language)}>
              {href === '/' && <ArrowLeft aria-hidden="true" />}
              {en ? english : label}
            </a>
          ))}
        </nav>
      </div>
    </main>
  )
}
