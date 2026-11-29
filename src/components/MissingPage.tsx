const destinations = [
  { href: '/', label: '返回首页' },
  { href: '/projects', label: '浏览作品' },
  { href: '/blog', label: '阅读博客' },
]

export function MissingPageStyles({ precedence }: { precedence?: string }) {
  // The same stylesheet must be available inside the standalone no-script response.
  // eslint-disable-next-line @next/next/no-css-tags
  return <link rel="stylesheet" href="/missing-page.css" precedence={precedence} />
}

export function MissingPage() {
  return (
    <main className="missing-page" lang="zh-CN" aria-label="页面未找到">
      <p className="missing-code" aria-label="错误代码 404">404</p>
      <div className="missing-copy">
        <h1>页面未找到</h1>
        <p>请检查地址是否正确，或从这里继续浏览。</p>
        <nav aria-label="缺页导航">
          {destinations.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
        </nav>
      </div>
    </main>
  )
}
