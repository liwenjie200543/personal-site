import Link from 'next/link'
import type { ProfileModel } from '../../lib/content-models'
import { getSiteLanguage } from '../../lib/site-language'
import { Picture } from '../SiteContent'
import { SiteIcon } from '../SiteIcon'

export async function HeroSection({ profile, primary }: { profile: ProfileModel; primary: boolean }) {
  const { t, href, en } = await getSiteLanguage()
  const Heading = primary ? 'h1' : 'h2'
  const knownName = ['Wenjie Li', 'Li Wenjie', '李文杰'].includes(profile.name)
  return <section className="hero" aria-label={en ? 'Introduction' : '个人介绍'}>
    <p className="hero-kicker">{en ? 'Building, learning, sharing' : '开发 · 记录 · 分享'}</p>
    {profile.avatar && <Picture className="hero-avatar" media={profile.avatar} sizes="72px" eager/>}
    <Heading className="hero-title">{knownName ? 'Li Wenjie' : t(profile.name)}<span aria-hidden="true">.</span></Heading>
    {knownName && <p className="hero-name" lang="zh-CN">李文杰</p>}
    {profile.role && <p className="hero-role">{t(profile.role)}</p>}
    {(profile.tagline || profile.bio) && <p className="hero-description">{t(profile.tagline || profile.bio)}</p>}
    <div className="hero-actions">
      <Link className="primary" href={href('/projects')}>{t('浏览作品')}</Link>
      <Link className="secondary" href={href('/blog')}>{t('阅读博客')}</Link>
    </div>
    <div className="hero-socials" aria-label={t('联系')}>
      {profile.githubURL && <a href={profile.githubURL}><SiteIcon name="github"/>GitHub</a>}
      {profile.email && <a href={'mailto:' + profile.email}><SiteIcon name="mail"/>{en ? 'Email' : '邮箱'}</a>}
      {profile.linkedinURL && <a href={profile.linkedinURL}><SiteIcon name="linkedin"/>LinkedIn</a>}
      {profile.resumeURL && <a href={profile.resumeURL}>{t('查看简历')}</a>}
    </div>
  </section>
}
