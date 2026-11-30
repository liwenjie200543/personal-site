import { languageHref } from './language'
import { getSiteLanguage } from '@/lib/site-language'
import type { Metadata } from 'next'
import type { Media } from '../payload-types'
import { getSettings, mediaFile } from './public-content'
import { siteOrigin } from './discovery'

type PageInfo = {
  path: string
  title?: string | null
  description?: string | null
  cover?: number | Media | null
  article?: { publishedTime?: string | null; modifiedTime?: string | null }
}

export async function pageMetadata(info: PageInfo): Promise<Metadata> {
  const { t, href, en } = await getSiteLanguage()
  const settings = await getSettings()
  const url = new URL(href(info.path),siteOrigin()).href
  const label = t(info.title || settings.seo?.title || settings.title)
  const description = t(info.description || settings.seo?.description || '个人作品、技术文章和开源记录。')
  const image = mediaFile(info.cover)
  const images = [image?.url || '/images/portfolio-cover.webp']
  const shared = { title:label,description,url,siteName:t(settings.title),locale:en ? 'en_US' : 'zh_CN',images }
  return {
    title:info.path==='/' ? {absolute:label} : label,description,
    alternates:{canonical:url,languages:{'zh-CN':info.path,en:languageHref(info.path,'en')},types:{'application/rss+xml':'/rss.xml'}},
    openGraph:info.article ? {...shared,type:'article',publishedTime:info.article.publishedTime || undefined,
      modifiedTime:info.article.modifiedTime || undefined} : {...shared,type:'website'},
    twitter:{card:'summary_large_image',title:label,description,images},
  }
}
