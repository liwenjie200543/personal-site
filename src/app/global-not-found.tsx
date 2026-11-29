import type { Metadata } from 'next'
import { MissingPage } from '../components/MissingPage'
import { initialThemeScript } from '../lib/theme'
import './(site)/site.css'

export const metadata: Metadata = { title: '页面未找到', robots: { index: false } }

export default function GlobalNotFound() {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: initialThemeScript }} /></head>
      <body><MissingPage /></body>
    </html>
  )
}
