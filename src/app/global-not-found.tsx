import type { Metadata } from 'next'
import { getSiteLanguage } from '../lib/site-language'
import { MissingPage, MissingPageStyles } from '../components/MissingPage'
import { initialThemeScript } from '../lib/theme'

export const metadata: Metadata = { title: '页面未找到', robots: { index: false } }

export default async function GlobalNotFound() {
  const { language, en } = await getSiteLanguage()
  return (
    <html lang={language} suppressHydrationWarning>
      <head>
        <MissingPageStyles />
        <script dangerouslySetInnerHTML={{ __html: initialThemeScript }} />
      </head>
      <body className="missing-document"><MissingPage en={en} /></body>
    </html>
  )
}
