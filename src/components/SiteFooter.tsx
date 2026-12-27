import { getSiteLanguage } from '../lib/site-language'
import Link from 'next/link'
import { ArrowUp } from 'lucide-react'
import { FooterCoast } from './FooterCoast'
import type { ProfileModel, SettingsModel } from '../lib/content-models'
import { Contacts, Picture } from './SiteContent'
import { SiteIcon } from './SiteIcon'
import { PixelIcon } from './PixelIcon'

type FooterProps = {
  settings: SettingsModel
  profile: ProfileModel
  friends: { id: number; name: string; url: string }[]
  hasMoreFriends: boolean
}

export async function SiteFooter({ settings, profile, friends, hasMoreFriends }: FooterProps) {
  const { t, href, en } = await getSiteLanguage()
  const navigation = settings.navigation ?? []
  return (
    <footer id="site-footer" className="footer">
      <FooterCoast/>
      <div className="wrap">
        <div className={'footer-grid' + (friends.length ? '' : ' footer-without-friends')}>
          <div className="footer-intro">
            <Link className="footer-brand" href={href('/')}>
              {settings.logo ? <Picture media={settings.logo} sizes="32px"/> : <PixelIcon name="sail"/>}
              {t(settings.title)}
            </Link>
            <p>{t(settings.footer || profile.tagline || '作品、手记与开源记录')}</p>
          </div>
          <nav aria-label={t('页脚导航')}>
            <h2>{t('站内导航')}</h2>
            <ul className="footer-list">
              {navigation.map(item => (
                <li key={item.id || item.url}><Link href={href(item.url)}>{t(item.label)}</Link></li>
              ))}
              {!navigation.length && <li><Link href={href('/')}>{t('首页')}</Link></li>}
            </ul>
          </nav>
          {friends.length > 0 && <section>
            <h2>{t('友情链接')}</h2>
            {friends.length ? (
              <ul className="footer-list">
                {friends.map(friend => (
                  <li key={friend.id}>
                    <a href={friend.url}><SiteIcon name="external"/>{t(friend.name)}</a>
                  </li>
                ))}
                {hasMoreFriends && <li><Link href={href('/friends')}>{t('全部友链 →')}</Link></li>}
              </ul>
            ) : <p>{t('暂无公开友链')}</p>}
          </section>}
          <section className="footer-contact">
            <h2>{t('联系')}</h2>
            <Contacts profile={profile} withIcons/>
            <a href="/rss.xml"><SiteIcon name="rss"/>{t('订阅 RSS')}</a>
          </section>
        </div>
        <div className="footer-copyright">
          <small>© {new Date().getFullYear()} {t(profile.name)}</small>
          <a className="footer-top" href="#main-content">{en ? 'Top of page' : '回到顶部'}<ArrowUp size={28} aria-hidden="true"/></a>
        </div>
      </div>
    </footer>
  )
}
