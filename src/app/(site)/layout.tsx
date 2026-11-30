import { getSiteLanguage } from '@/lib/site-language'
import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { siteOrigin } from '../../lib/discovery'
import { getProfile, getSettings, mediaFile } from '../../lib/public-content'
import { Contacts, Picture } from '../../components/SiteContent'
import { SiteIcon } from '../../components/SiteIcon'
import { SiteNavigation } from '../../components/SiteNavigation'
import { initialThemeScript } from '../../lib/theme'
import { LanguageSwitch } from '../../components/LanguageSwitch'
import { ThemeSwitch } from '../../components/SiteControls'
import { NoScriptRecovery } from '../../components/NoScriptRecovery'
import './site.css'

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const { t, en } = await getSiteLanguage()
  const settings = await getSettings()
  const icon = mediaFile(settings.favicon)
  const description = t(settings.seo?.description || '作品、技术写作与个人近况。')
  return { metadataBase: new URL(siteOrigin()), alternates:{types:{'application/rss+xml':'/rss.xml'}},
    openGraph:{type:'website',siteName:t(settings.title),locale:en ? 'en_US' : 'zh_CN',title:t(settings.seo?.title || settings.title),description,images:['/images/portfolio-cover.webp']},
    twitter:{card:'summary_large_image'}, title: {default:t(settings.seo?.title || settings.title), template:'%s · '+t(settings.title)}, description, icons:icon?.url || '/favicon.ico' }
}
export default async function SiteLayout({children}: {children:ReactNode}) {
  const { language } = await getSiteLanguage()
  return <html lang={language} suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{__html:initialThemeScript}}/>
      <noscript><style>{'.theme-button,.copy-control{display:none!important}'}</style></noscript>
    </head>
    <body><NoScriptRecovery en={language === 'en'}/><SiteChrome>{children}</SiteChrome></body>
  </html>
}

async function SiteChrome({children}: {children:ReactNode}) {
  const { t, href, language, en } = await getSiteLanguage()
  const [settings, profile] = await Promise.all([getSettings(),getProfile()])
  const logo = mediaFile(settings.logo)
  const nav = (settings.navigation ?? []).map(item => ({ ...item, url: href(item.url), label: t(item.label) }))
  return <>
    <a href="#main-content" className="skip">{t('跳到正文')}</a>
    <header className="mast"><div className="wrap mast-inner">
      <Link href={href('/')} className="wordmark">{logo ? <Picture media={logo} sizes="31px"/> : <span className="monogram" aria-hidden="true"><SiteIcon name="mark"/></span>}{t(settings.title)}</Link>
      <SiteNavigation en={en} links={nav} origin={new URL(process.env.SITE_URL!).origin}/><div className="mast-tools"><LanguageSwitch language={language}/><ThemeSwitch en={en}/></div>
    </div></header>
    <div id="main-content" tabIndex={-1}>{children}</div>
    <footer className="wrap footer"><div><strong>{t(settings.title)}</strong><p>{t(settings.footer || '作品、手记与开源记录')}</p><small>© {new Date().getFullYear()} {t(profile.name)}</small></div><div><nav aria-label={t('页脚导航')}>{nav.map(item=><Link key={item.id || item.url} href={item.url}>{item.label}</Link>)}</nav><Contacts profile={profile}/><a href="/rss.xml" className="feed-link">{t('订阅 RSS')}</a></div></footer>
  </>
}
