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
  return (
    <main className="missing-page" lang={en ? 'en' : 'zh-CN'} aria-label={en ? 'Page not found' : '页面未找到'}>
      <p className="missing-code" aria-label={en ? 'Error 404' : '错误代码 404'}>404</p>
      <div className="missing-copy">
        <h1>{en ? 'Page not found' : '页面未找到'}</h1>
        <p>{en ? 'Check the address or continue exploring below.' : '请检查地址是否正确，或从这里继续浏览。'}</p>
        <nav aria-label={en ? 'Page not found navigation' : '缺页导航'}>
          {destinations.map(({ href, label, english }) => <a key={href} href={en ? languageHref(href, 'en') : href}>{en ? english : label}</a>)}
        </nav>
      </div>
    </main>
  )
}
