import { getSiteLanguage } from '@/lib/site-language'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ContributionList } from '@/components/ContributionList'
import { GitHubCalendar } from '@/components/GitHubCalendar'
import { PostEntry, ProjectEntry } from '@/components/SiteContent'
import { HeroSection } from '@/components/home/HeroSection'
import { profileModel, projectCardModel, postCardModel } from '@/lib/content-adapter'
import { readHomePage } from '@/lib/homepage'
import { pageMetadata } from '@/lib/page-metadata'
import { formatDate, getCMS, getProfile } from '@/lib/public-content'

export const generateMetadata = () => pageMetadata({path:'/'})
function Section({title, caption, href, link, children}: {title: string; caption: string; href?: string; link?: string; children: ReactNode}) {
  return <section className="home-section">
    <div className="section-heading"><div><p className="section-caption">{caption}</p><h2>{title}</h2></div>{href && <Link href={href}>{link}</Link>}</div>
    {children}
  </section>
}
export default async function Home() {
  const { t, href, en } = await getSiteLanguage()
  const home = await readHomePage(await getCMS())
  const projects = home.projects.map(projectCardModel)
  const posts = home.posts.map(postCardModel)
  const profile = home.sections.some(section => section.kind === 'intro' || section.kind === 'contributions') ? profileModel(await getProfile()) : null
  const introFirst = home.sections[0]?.kind === 'intro'
  const modules: Record<string, ReactNode> = {
    intro: profile && <HeroSection profile={profile} primary={introFirst}/>,
    projects: projects.length > 0 && <Section title={t('精选作品')} caption="Selected work" href={href('/projects')} link={t('全部作品')}>
      <div className="project-grid">{projects.map(project=><ProjectEntry key={project.id} project={project}/>)}</div>
    </Section>,
    posts: posts.length > 0 && <Section title={t('最新文章')} caption="Notes & ideas" href={href('/blog')} link={t('文章归档')}>
      {posts.map(post=><PostEntry key={post.id} post={post}/>)}
    </Section>,
    contributions: (profile?.githubURL || !!home.contributions?.length) && <Section title={t('开源贡献')} caption="In the open">
      {!!home.contributions?.length && <ContributionList items={home.contributions}/>}
      {profile?.githubURL && <GitHubCalendar profileURL={profile.githubURL} en={en}/>}
    </Section>,
    updates: !!home.updates?.length && <Section title={t('近期动态')} caption="Recently">
      {home.updates.map(update=><div className="note-row" key={update.id || update.date}><time dateTime={update.date}>{formatDate(update.date, en)}</time><p>{t(update.text)}</p></div>)}
    </Section>,
  }
  return <main className="wrap home">
    {!introFirst && <h1 className="sr-only">{t('首页')}</h1>}
    {home.sections.map(section=>modules[section.kind] ? <div key={section.kind}>{modules[section.kind]}</div> : null)}
  </main>
}
