import { getSiteLanguage } from '@/lib/site-language'
import { pageMetadata } from '../../../lib/page-metadata'
import { getCMS } from '../../../lib/public-content'
import { friendModel } from '../../../lib/content-adapter'
import { PixelIcon } from '../../../components/PixelIcon'
import { Picture } from '../../../components/SiteContent'

export const generateMetadata = () => pageMetadata({path:'/friends',title:'友情链接'})
export default async function Friends() {
  const { t } = await getSiteLanguage()
  const cms = await getCMS()
  const {docs} = await cms.find({collection:'friends',overrideAccess:false,pagination:false,sort:['sortOrder','name'],depth:1})
  return <main className="wrap interior friends-page">
    <header className="page-title collection-title">
      <h1><PixelIcon name="message"/>{t('友情链接')}</h1>
    </header>
    {docs.length ? <ul className="friend-list">{docs.map(friendModel).map(friend=>{
      const logo = friend.logo
      return <li key={friend.id}>{logo ? <Picture media={logo} sizes="54px"/> : <span aria-hidden="true" className="friend-letter">{Array.from(friend.name)[0]}</span>}
        <div><h2><a href={friend.url}>{t(friend.name)}</a></h2><p>{t(friend.summary)}</p><small>{new URL(friend.url).host}</small></div></li>
    })}</ul> : <p className="empty"><PixelIcon name="letter"/>{t('暂无公开的友情链接。')}</p>}
  </main>
}
