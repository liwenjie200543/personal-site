import { getSiteLanguage } from '@/lib/site-language'
import { pageMetadata } from '../../../lib/page-metadata'
import { getProfile } from '../../../lib/public-content'
import { profileModel } from '../../../lib/content-adapter'
import { Contacts, Picture } from '../../../components/SiteContent'
import { SiteIcon } from '../../../components/SiteIcon'

export const generateMetadata = () => pageMetadata({path:'/about',title:'关于'})

export default async function About() {
  const { t } = await getSiteLanguage()
  const profile = profileModel(await getProfile())
  const avatar = profile.avatar
  return <main className="wrap interior about-page">
    <header className="page-title about-title">
      <div><p className="eyeline">{t('关于')}</p><h1>{t(profile.name)}</h1>{profile.role && <p>{t(profile.role)}</p>}</div>
      {avatar && <Picture className="portrait" media={avatar} sizes="100px"/>}
    </header>
    <div className="about-spread"><div className="about-story">
      <section><h2>{t('个人简介')}</h2><p>{t(profile.bio || '个人简介待补充。')}</p></section>
      {profile.education && <section><h2>{t('教育背景')}</h2><p>{t(profile.education)}</p></section>}
      {profile.focus && <section><h2>{t('关注领域')}</h2><p>{t(profile.focus)}</p></section>}
      {profile.interests && <section><h2>{t('个人兴趣')}</h2><p>{t(profile.interests)}</p></section>}
    </div>
    <aside className="about-aside">
      {!!profile.directions?.length && <section><h2><SiteIcon name="layers"/>{t('技术方向')}</h2><ul>{profile.directions.map(item=><li key={item}>{t(item)}</li>)}</ul></section>}
      {!!profile.skills?.length && <section><h2><SiteIcon name="code"/>{t('技术能力')}</h2><div className="tags">{profile.skills.map(item=><span key={item}>{t(item)}</span>)}</div></section>}
      <section><h2><SiteIcon name="mail"/>{t('联系')}</h2><Contacts profile={profile} withIcons/>
        {profile.resumeURL && <a href={profile.resumeURL}>{t('查看简历')}</a>}
        {!profile.email && !profile.githubURL && !profile.linkedinURL && !profile.resumeURL && <p>{t('暂无公开联系方式。')}</p>}
      </section>
    </aside></div>
  </main>
}
