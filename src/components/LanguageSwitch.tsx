'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { languageHref, type SiteLanguage } from '../lib/language'

function watchHash(update: () => void) {
  window.addEventListener('hashchange', update)
  return () => window.removeEventListener('hashchange', update)
}

export function LanguageSwitch({ language }: { language: SiteLanguage }) {
  const path = usePathname()
  const search = useSearchParams().toString()
  const hash = useSyncExternalStore(watchHash, () => window.location.hash, () => '')
  if (path.startsWith('/preview/')) return null
  const next = language === 'en' ? 'zh-CN' : 'en'
  const href = languageHref(path + (search ? '?' + search : '') + hash, next)
  return <a className="language-switch" href={href} lang={next} hrefLang={next}>
    {next === 'en' ? 'English' : '中文'}
  </a>
}
