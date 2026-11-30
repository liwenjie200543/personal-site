import { getSiteLanguage } from '@/lib/site-language'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ContributionList } from '../../components/ContributionList'
import { GitHubCalendar } from '../../components/GitHubCalendar'
import { Picture, PostEntry, ProjectEntry } from '../../components/SiteContent'
import { SiteIcon, type SiteIconName } from '../../components/SiteIcon'
import { readHomePage } from '../../lib/homepage'
import { pageMetadata } from '../../lib/page-metadata'
import { formatDate, getCMS, getProfile, mediaFile } from '../../lib/public-content'

export const generateMetadata = () => pageMetadata({path:'/'})

function Section({title, icon, href, link, children}: {
  title: string; icon: SiteIconName; href?: string; link?: string; children: ReactNode
}) {
  return <section className="home-section">
    <div className="section-heading"><h2><SiteIcon name={icon}/>{title}</h2>{href && <Link href={href}>{link}</Link>}</div>
    {children}
  </section>
}

export default async function Home() {
  const { t, href, en } = await getSiteLanguage()
  const home = await readHomePage(await getCMS())
  const { projects, posts } = home
  const profile = home.sections.some(section => section.kind === 'intro' || section.kind === 'contributions')
    ? await getProfile() : null
  const introFirst = home.sections[0]?.kind === 'intro'
  const IntroHeading = introFirst ? 'h1' : 'h2'
  const avatar = mediaFile(profile?.avatar)
  const lead = projects[0]
  const primaryCover = mediaFile(lead?.cover)
  const alternate = home.spotlight?.gallery?.map(mediaFile).find(media => media && media.id !== primaryCover?.id)
  const cover = alternate || primaryCover
  const modules: Record<string, ReactNode> = {
    intro: profile && <section className={'hero' + (lead ? '' : ' identity-only')}>
      <div className="hero-copy">
        <div className="hero-kicker">{avatar && <Picture media={avatar} sizes="36px"/>}{t('个人作品集')}</div>
        <IntroHeading className="hero-title">{t(profile.name)}<i aria-hidden="true">.</i></IntroHeading>
        {profile.role && <p className="hero-role">{t(profile.role)}</p>}
        <p className="hero-description">{t(profile.tagline || profile.bio)}</p>
        <div className="hero-actions">
          <Link className="primary" href={href('/projects')}><SiteIcon name="grid"/>{t('浏览作品')}</Link>
          <Link className="secondary" href={href('/blog')}><SiteIcon name="book"/>{t('阅读博客')}</Link>
        </div>
      </div>
      {lead && <Link className="spotlight" href={href('/projects/'+encodeURIComponent(lead.slug))} aria-label={en ? 'About ' + t(lead.title) : '了解 ' + lead.title}>
        <div className="spotlight-heading"><span><SiteIcon name="layers"/>{t('精选项目')}</span>{lead.stack?.[0] && <span>{lead.stack[0]}</span>}</div>
        <div className="spotlight-screen">
          <div className="screen-bar"><SiteIcon name="code"/><span>{t(lead.title)}</span></div>
          {cover ? <Picture media={cover} sizes="(max-width:740px) 84vw, min(40vw, 490px)" eager/> : <div className="screen-type">{t(lead.title)}</div>}
        </div>
        <div className="spotlight-caption"><strong>{t(lead.title)}</strong><p>{t((alternate && home.spotlight?.implementation) || lead.summary)}</p></div>
      </Link>}
    </section>,
    projects: <Section title={t('精选作品')} icon="grid" href={href('/projects')} link={t('全部作品')}>
      {projects.length ? <div className="project-grid">{projects.map(project=><ProjectEntry key={project.id} project={project}/>)}</div> : <p className="empty">{t('精选作品整理中。')}</p>}
    </Section>,
    posts: <Section title={t('最新文章')} icon="book" href={href('/blog')} link={t('文章归档')}>
      {posts.length ? posts.map(post=><PostEntry key={post.id} post={post}/>) : <p className="empty">{t('文章整理中。')}</p>}
    </Section>,
    contributions: <>
      {profile?.githubURL && <GitHubCalendar key={profile.githubURL} profileURL={profile.githubURL} en={en}/>}
      <Section title={t('开源贡献')} icon="branch">{home.contributions?.length
        ? <ContributionList items={home.contributions}/> : <p className="empty">{t('暂无公开的贡献记录。')}</p>}</Section>
    </>,
    updates: <Section title={t('近期动态')} icon="activity">{home.updates?.length
      ? home.updates.map(update=><div className="note-row" key={update.id || update.date}><time dateTime={update.date}>{formatDate(update.date, en)}</time><p>{t(update.text)}</p></div>)
      : <p className="empty">{t('暂无近期动态。')}</p>}</Section>,
  }
  return <main className="wrap home">
    {!introFirst && <h1 className="sr-only">{t('首页')}</h1>}
    {home.sections.map(section=><div key={section.kind}>{modules[section.kind]}</div>)}
  </main>
}
