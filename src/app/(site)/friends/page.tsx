import { pageMetadata } from '../../../lib/page-metadata'
import { getCMS, mediaFile } from '../../../lib/public-content'
import { Picture } from '../../../components/SiteContent'

export const generateMetadata = () => pageMetadata({path:'/friends',title:'友情链接'})
export default async function Friends() {
  const cms = await getCMS()
  const {docs} = await cms.find({collection:'friends',overrideAccess:false,pagination:false,sort:['sortOrder','name'],depth:1})
  return <main className="wrap interior friends-page"><header className="page-title"><h1>友情链接</h1></header>
    {docs.length ? <ul className="friend-list">{docs.map(friend=>{
      const logo = mediaFile(friend.logo)
      return <li key={friend.id}>{logo ? <Picture media={logo} sizes="54px"/> : <span aria-hidden="true" className="friend-letter">{Array.from(friend.name)[0]}</span>}
        <div><h2><a href={friend.url}>{friend.name}</a></h2><p>{friend.summary}</p><small>{new URL(friend.url).host}</small></div></li>
    })}</ul> : <p className="empty">暂无公开的友情链接。</p>}
  </main>
}
