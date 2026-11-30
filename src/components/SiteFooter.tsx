import Link from 'next/link'
import type { Friend, Profile, SiteSetting } from '../payload-types'
import { Contacts } from './SiteContent'
import { SiteIcon } from './SiteIcon'

type FooterProps = {
  settings: SiteSetting
  profile: Profile
  friends: Pick<Friend, 'id' | 'name' | 'url'>[]
  hasMoreFriends: boolean
}

export function SiteFooter({ settings, profile, friends, hasMoreFriends }: FooterProps) {
  const navigation = settings.navigation ?? []
  return (
    <footer id="site-footer" className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-intro">
            <Link className="footer-brand" href="/">{settings.title}</Link>
            <p>{settings.footer || profile.tagline || '作品、手记与开源记录'}</p>
          </div>
          <nav aria-label="页脚导航">
            <h2>站内导航</h2>
            <ul className="footer-list">
              {navigation.map(item => (
                <li key={item.id || item.url}><Link href={item.url}>{item.label}</Link></li>
              ))}
              {!navigation.length && <li><Link href="/">首页</Link></li>}
            </ul>
          </nav>
          <section>
            <h2>友情链接</h2>
            {friends.length ? (
              <ul className="footer-list">
                {friends.map(friend => (
                  <li key={friend.id}>
                    <a href={friend.url}><SiteIcon name="external"/>{friend.name}</a>
                  </li>
                ))}
                {hasMoreFriends && <li><Link href="/friends">全部友链 →</Link></li>}
              </ul>
            ) : <p>暂无公开友链</p>}
          </section>
          <section className="footer-contact">
            <h2>联系</h2>
            <Contacts profile={profile} withIcons/>
            <a href="/rss.xml"><SiteIcon name="rss"/>订阅 RSS</a>
          </section>
        </div>
        <p className="footer-copyright"><small>© {new Date().getFullYear()} {profile.name}</small></p>
      </div>
    </footer>
  )
}
