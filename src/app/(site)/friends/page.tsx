import { ArrowUpRight, Globe, Mail, Send } from 'lucide-react'
import { getSiteLanguage } from '@/lib/site-language'
import { pageMetadata } from '@/lib/page-metadata'
import { getCMS, getProfile } from '@/lib/public-content'
import { friendModel, profileModel } from '@/lib/content-adapter'
import { Picture } from '@/components/SiteContent'
import { CopyButton } from '@/components/SiteControls'
import './friends.css'

export const generateMetadata = () => pageMetadata({ path: '/friends', title: '友情链接' })

export default async function Friends() {
  const { t, en } = await getSiteLanguage()
  const cms = await getCMS()
  const [profile, result] = await Promise.all([
    getProfile(),
    cms.find({ collection: 'friends', overrideAccess: false, pagination: false, sort: ['sortOrder', 'name'], depth: 1 }),
  ])
  const { email } = profileModel(profile)
  const friends = result.docs.map(friendModel)
  const subject = en ? 'Link exchange' : '交换友链'

  return (
    <main className="wrap interior friends-page">
      <header className="postcard">
        <div className="postcard-copy">
          <h1>{t('友情链接')}</h1>
          {friends.length ? (
            <p><Globe aria-hidden="true" size={17}/>{friends.length} {en ? (friends.length === 1 ? 'site' : 'sites') : '个站点'}</p>
          ) : <p>{t('暂无公开的友情链接。')}</p>}
          {email && <div className="postcard-contact">
            <p>{en ? 'Want to swap links? Tell me about your site.' : '想交换友链？欢迎来信介绍你的网站。'}</p>
            <div>
              <a className="primary" href={'mailto:' + email + '?subject=' + encodeURIComponent(subject)}>
                <Send size={17} aria-hidden="true"/>{en ? 'Write to me' : '给我写信'}
              </a>
              <CopyButton text={email} label={t('复制邮箱')} en={en}/>
            </div>
          </div>}
          {!email && !friends.length && <Mail aria-hidden="true" size={32}/>}
        </div>
      </header>
      {friends.length > 0 && <ul className="friend-list">
        {friends.map(({ id, url, logo, name, summary }) => {
          const label = t(name)
          return <li key={id}>
            {logo ? <Picture media={logo} sizes="56px"/> :
              <span aria-hidden="true" className="friend-letter">{Array.from(label)[0]}</span>}
            <div>
              <h2><a href={url}>{label}<ArrowUpRight aria-hidden="true" size={20}/></a></h2>
              {summary && <p>{t(summary)}</p>}
              <small>{new URL(url).host}</small>
            </div>
          </li>
        })}
      </ul>}
    </main>
  )
}
