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
        <div className="hero-kicker">{avatar && <Picture media={avatar} sizes="36px"/>}个人作品集</div>
        <IntroHeading className="hero-title">{profile.name}<i aria-hidden="true">.</i></IntroHeading>
        {profile.role && <p className="hero-role">{profile.role}</p>}
        <p className="hero-description">{profile.tagline || profile.bio}</p>
        <div className="hero-actions">
          <Link className="primary" href="/projects"><SiteIcon name="grid"/>浏览作品</Link>
          <Link className="secondary" href="/blog"><SiteIcon name="book"/>阅读博客</Link>
        </div>
      </div>
      {lead && <Link className="spotlight" href={'/projects/'+encodeURIComponent(lead.slug)} aria-label={'了解 '+lead.title}>
        <div className="spotlight-heading"><span><SiteIcon name="layers"/>精选项目</span>{lead.stack?.[0] && <span>{lead.stack[0]}</span>}</div>
        <div className="spotlight-screen">
          <div className="screen-bar"><SiteIcon name="code"/><span>{lead.title}</span></div>
          {cover ? <Picture media={cover} sizes="(max-width:740px) 84vw, min(40vw, 490px)" eager/> : <div className="screen-type">{lead.title}</div>}
        </div>
        <div className="spotlight-caption"><strong>{lead.title}</strong><p>{(alternate && home.spotlight?.implementation) || lead.summary}</p></div>
      </Link>}
    </section>,
    projects: <Section title="精选作品" icon="grid" href="/projects" link="全部作品">
      {projects.length ? <div className="project-grid">{projects.map(project=><ProjectEntry key={project.id} project={project}/>)}</div> : <p className="empty">精选作品整理中。</p>}
    </Section>,
    posts: <Section title="最新文章" icon="book" href="/blog" link="文章归档">
      {posts.length ? posts.map(post=><PostEntry key={post.id} post={post}/>) : <p className="empty">文章整理中。</p>}
    </Section>,
    contributions: <>
      {profile?.githubURL && <GitHubCalendar key={profile.githubURL} profileURL={profile.githubURL}/>}
      <Section title="开源贡献" icon="branch">{home.contributions?.length
        ? <ContributionList items={home.contributions}/> : <p className="empty">暂无公开的贡献记录。</p>}</Section>
    </>,
    updates: <Section title="近期动态" icon="activity">{home.updates?.length
      ? home.updates.map(update=><div className="note-row" key={update.id || update.date}><time dateTime={update.date}>{formatDate(update.date)}</time><p>{update.text}</p></div>)
      : <p className="empty">暂无近期动态。</p>}</Section>,
  }
  return <main className="wrap home">
    {!introFirst && <h1 className="sr-only">首页</h1>}
    {home.sections.map(section=><div key={section.kind}>{modules[section.kind]}</div>)}
  </main>
}
