import { cache } from 'react'
import { headers } from 'next/headers'
import english from './english.json'
import { languageHref, type SiteLanguage } from './language'

const translations: Record<string, string> = english

export const getSiteLanguage = cache(async () => {
  const language: SiteLanguage = (await headers()).get('x-site-language') === 'en' ? 'en' : 'zh-CN'
  const en = language === 'en'
  const t = (source?: string | null): string => {
    if (!source || !en) return source ?? ''
    return Object.hasOwn(translations, source) ? translations[source] : source
  }
  return { language, en, t, href: (path: string) => languageHref(path, language) }
})

export type Translate = (source?: string | null) => string
