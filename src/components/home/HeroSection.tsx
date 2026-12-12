import Image from 'next/image'
import Link from 'next/link'
import type { ProfileModel } from '../../lib/content-models'
import { getSiteLanguage } from '../../lib/site-language'
import { Picture } from '../SiteContent'
import { SiteIcon } from '../SiteIcon'

export async function HeroSection({ profile, primary }: { profile: ProfileModel; primary: boolean }) {
  const { t, href, en } = await getSiteLanguage()
  const Heading = primary ? 'h1' : 'h2'
  const knownName = ['Wenjie Li', 'Li Wenjie', '李文杰'].includes(profile.name)
  const email = en ? 'Email' : '邮箱'

  return (
    <section className="hero" aria-label={en ? 'Introduction' : '个人介绍'}>
      <div className="hero-copy">
        <div className="hero-greeting">
          {profile.avatar && <Picture className="hero-avatar" media={profile.avatar} sizes="36px" eager={primary}/>}
          <p>{en ? 'Hi, I’m' : knownName ? '你好，我是李文杰' : '你好，我是'}</p>
        </div>
        <Heading className="hero-title">
          {knownName ? 'Li Wenjie' : t(profile.name)}<span aria-hidden="true">.</span>
        </Heading>
        {profile.role && <p className="hero-role">{t(profile.role)}</p>}
        {(profile.tagline || profile.bio) && (
          <p className="hero-description">{t(profile.tagline || profile.bio)}</p>
        )}
        <div className="hero-links">
          <div className="hero-actions">
            <Link className="primary" href={href('/projects')}>{t('浏览作品')}<SiteIcon name="arrow"/></Link>
            <Link className="secondary" href={href('/blog')}><SiteIcon name="book"/>{t('阅读博客')}</Link>
          </div>
          {(profile.githubURL || profile.email || profile.linkedinURL || profile.resumeURL) && (
            <div className="hero-socials" role="group" aria-label={t('联系')}>
              {profile.githubURL && <a href={profile.githubURL} aria-label="GitHub" title="GitHub"><SiteIcon name="github"/></a>}
              {profile.email && <a href={'mailto:' + profile.email} aria-label={email} title={profile.email}><SiteIcon name="mail"/></a>}
              {profile.linkedinURL && <a href={profile.linkedinURL} aria-label="LinkedIn" title="LinkedIn"><SiteIcon name="linkedin"/></a>}
              {profile.resumeURL && <a href={profile.resumeURL}>{t('查看简历')}<SiteIcon name="external"/></a>}
            </div>
          )}
        </div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <Image src="/images/pixel-desk.webp" width={1536} height={1024} alt=""
          sizes="(max-width: 740px) min(78vw, 340px), (max-width: 1200px) 44vw, 520px"
          loading={primary ? 'eager' : 'lazy'} fetchPriority={primary ? 'high' : 'auto'}/>
        <span className="cat-nap"><span>z</span><span>z</span><span>Z</span></span>
      </div>
    </section>
  )
}
