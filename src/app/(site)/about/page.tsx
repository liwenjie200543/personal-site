import { pageMetadata } from '../../../lib/page-metadata'
import { getProfile, mediaFile } from '../../../lib/public-content'
import { Contacts, Picture } from '../../../components/SiteContent'

export const generateMetadata = () => pageMetadata({path:'/about',title:'关于'})
export default async function About() {
  const profile = await getProfile()
  const avatar = mediaFile(profile.avatar)
  const sections = [['教育背景',profile.education],['技术方向',profile.directions?.join(' · ')],['技术能力',profile.skills?.join(' · ')],['关注领域',profile.focus],['个人兴趣',profile.interests]].filter(([,value])=>value)
  return <main className="wrap interior"><header className="page-title about-title">
    <p className="eyeline">关于</p><h1>{profile.name}</h1>{profile.role && <p>{profile.role}</p>}
    {avatar && <Picture className="portrait" media={avatar} sizes="clamp(62px, 10vw, 112px)"/>}
    </header>
    <section className="note-row"><h2>个人简介</h2><p>{profile.bio || '个人简介待补充。'}</p></section>
    {sections.map(([label,value])=><section className="note-row" key={label}><h2>{label}</h2><p>{value}</p></section>)}
    <section className="note-row"><h2>联系</h2><div><Contacts profile={profile}/>{profile.resumeURL && <a href={profile.resumeURL}>查看简历</a>}</div></section>
  </main>
}
