import type { Metadata } from 'next'
import { MissingPage, MissingPageStyles } from '../components/MissingPage'
import { initialThemeScript } from '../lib/theme'

export const metadata: Metadata = { title: '页面未找到', robots: { index: false } }

export default function GlobalNotFound() {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <MissingPageStyles />
        <script dangerouslySetInnerHTML={{ __html: initialThemeScript }} />
      </head>
      <body className="missing-document"><MissingPage /></body>
    </html>
  )
}
