import { getSiteLanguage } from '@/lib/site-language'
import { profileModel, settingsModel } from '@/lib/content-adapter'
import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { currentNavigationIndex } from '../../lib/navigation'
import { siteOrigin } from '../../lib/discovery'
import { getFooterFriends, getProfile, getSettings, mediaFile } from '../../lib/public-content'
import { Picture } from '../../components/SiteContent'
import { SiteFooter } from '../../components/SiteFooter'
import { PixelIcon } from '../../components/PixelIcon'
import { SiteNavigation } from '../../components/SiteNavigation'
import { initialThemeScript } from '../../lib/theme'
import { LanguageSwitch } from '../../components/LanguageSwitch'
import { ThemeSwitch } from '../../components/SiteControls'
import { NoScriptRecovery } from '../../components/NoScriptRecovery'
import { SiteSearch } from '../../components/search/SiteSearch'
import { HintProvider } from '@/components/ControlHint'
import './site.css'
import './navigation.css'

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
      <noscript><style>{'.theme-button,.copy-control,.menu-toggle,.site-search{display:none!important}@media(max-width:740px){.navigation-shell[data-open=false] nav{display:flex}.navigation-shell[data-open=false]{height:auto}}'}</style></noscript>
    </head>
    <body><NoScriptRecovery en={language === 'en'}/><SiteChrome>{children}</SiteChrome></body>
  </html>
}

async function SiteChrome({children}: {children:ReactNode}) {
  const { t, href, language, en } = await getSiteLanguage()
  const [settings, profile, friends] = await Promise.all([getSettings(), getProfile(), getFooterFriends()])
  const logo = settingsModel(settings).logo
  const origin = new URL(process.env.SITE_URL!).origin
  const home = href('/')
  const nav = (settings.navigation ?? []).map(item => ({ ...item, url: href(item.url), label: t(item.label) }))
  if (currentNavigationIndex(nav, home, origin) === -1) {
    nav.unshift({ label: t('首页'), url: home })
  }
  return <>
    <a href="#main-content" className="skip">{t('跳到正文')}</a>
    <header className="mast"><div className="wrap mast-inner">
      <Link href={home} className="wordmark">
        {logo ? <Picture media={logo} sizes="36px"/> : <PixelIcon name="sail"/>}
        {t(settings.title)}
      </Link>
      <SiteNavigation en={en} links={nav} origin={origin}/>
      <div className="mast-tools">
        <HintProvider delayDuration={450}>
          <SiteSearch en={en}/>
          <LanguageSwitch language={language}/>
          <ThemeSwitch en={en}/>
        </HintProvider>
      </div>
    </div></header>
    <div id="main-content" tabIndex={-1}>{children}</div>
    <SiteFooter settings={settingsModel(settings)} profile={profileModel(profile)} friends={friends.docs} hasMoreFriends={friends.hasNextPage}/>
  </>
}
