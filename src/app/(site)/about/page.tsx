import { BookOpen, Code, Compass, FileText, GraduationCap, Heart, Telescope } from 'lucide-react'
import { Contacts, Picture } from '@/components/SiteContent'
import { profileModel } from '@/lib/content-adapter'
import { pageMetadata } from '@/lib/page-metadata'
import { profileName } from '@/lib/profile-name'
import { getProfile } from '@/lib/public-content'
import { getSiteLanguage } from '@/lib/site-language'
import './about.css'

export const generateMetadata = () => pageMetadata({ path: '/about', title: '关于' })

export default async function About() {
  const { t, en } = await getSiteLanguage()
  const profile = profileModel(await getProfile())
  const { heading } = profileName(profile.name, { en, t })
  const { avatar, role, resumeURL, githubURL, email, linkedinURL } = profile
  const story = [
    { title: '个人简介', text: profile.bio || profile.tagline, icon: BookOpen },
    { title: '教育背景', text: profile.education, icon: GraduationCap },
    { title: '关注领域', text: profile.focus, icon: Telescope },
    { title: '个人兴趣', text: profile.interests, icon: Heart },
  ].filter(section => section.text.trim())
  const technical = [
    { title: '技术方向', items: profile.directions, icon: Compass, style: 'profile-directions' },
    { title: '技术能力', items: profile.skills, icon: Code, style: 'profile-skills' },
  ].filter(section => section.items.length)

  return (
    <main className="wrap interior profile-page">
      <header className="profile-cover" aria-label={t('关于')}>
        <div className="profile-identity">
          {avatar && <Picture className="profile-avatar" media={avatar} sizes="(max-width: 740px) 76px, 88px" eager/>}
          <h1>{heading}</h1>
          {role && <p>{t(role)}</p>}
          {(githubURL || linkedinURL || email || resumeURL) && (
            <div className="profile-contact" role="group" aria-label={t('联系')}>
              {(githubURL || linkedinURL || email) && <Contacts profile={profile} withIcons/>}
              {resumeURL && <a href={resumeURL}><FileText size={17} aria-hidden="true"/>{t('查看简历')}</a>}
            </div>
          )}
        </div>
      </header>
      {(story.length > 0 || technical.length > 0) && (
        <div className="profile-details">
          {story.length > 0 && (
            <div className="profile-story">
              {story.map(({ title, text, icon: Icon }) => (
                <section key={title}>
                  <h2><Icon aria-hidden="true"/>{t(title)}</h2>
                  <p>{t(text)}</p>
                </section>
              ))}
            </div>
          )}
          {technical.length > 0 && (
            <aside className="profile-technical">
              {technical.map(({ title, items, icon: Icon, style }) => (
                <section key={title}>
                  <h2><Icon aria-hidden="true"/>{t(title)}</h2>
                  <ul className={style}>
                    {items.map((item, index) => <li key={index}>{t(item)}</li>)}
                  </ul>
                </section>
              ))}
            </aside>
          )}
        </div>
      )}
    </main>
  )
}
