import Link from 'next/link'
import styles from './MissingPage.module.css'

export function MissingPage() {
  return (
    <main className={styles.page} aria-labelledby="missing-title">
      <p className={styles.code} aria-label="错误代码 404">404</p>
      <div className={styles.copy}>
        <h1 id="missing-title">页面未找到</h1>
        <p>请检查地址是否正确，或从这里继续浏览。</p>
        <nav aria-label="缺页导航" className={styles.links}>
          <Link href="/" prefetch={false} className="primary">返回首页</Link>
          <Link href="/projects" prefetch={false}>浏览作品</Link>
          <Link href="/blog" prefetch={false}>阅读博客</Link>
        </nav>
      </div>
    </main>
  )
}
