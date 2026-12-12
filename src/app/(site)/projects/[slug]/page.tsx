import { getSiteLanguage } from '@/lib/site-language'
import { cache, type ReactNode } from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { localizeRichText } from '@/lib/localize-rich-text'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { SiteIcon } from '@/components/SiteIcon'
import { Picture, PostEntry, projectStatusLabels } from '@/components/SiteContent'
import { getCMS } from '@/lib/public-content'
import { imageModel, postCardModel } from '@/lib/content-adapter'
import { ImageZoom } from '@/components/blog/ImageZoom'
import { pageMetadata } from '@/lib/page-metadata'
import { readProject, readProjectArticles } from '@/lib/project-queries'
import '../projects.css'

type PageProps = { params: Promise<{ slug: string }> }

const findProject = cache(async (slug: string) => {
  const project = await readProject(await getCMS(), slug)
  if (!project) notFound()
  return project
})

export async function generateMetadata({ params }: PageProps) {
  const project = await findProject((await params).slug)
  return pageMetadata({
    path: '/projects/' + encodeURIComponent(project.slug),
    title: project.seo?.title || project.title,
    description: project.seo?.description || project.summary,
    cover: project.cover,
  })
}

function CaseSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="case-section"><h2>{title}</h2><div className="case-section-body">{children}</div></section>
}

export default async function ProjectDetail({ params }: PageProps) {
  const { t, href, en } = await getSiteLanguage()
  const project = await findProject((await params).slug)
  const cms = await getCMS()
  const category = typeof project.category === 'object' ? project.category : null
  const cover = imageModel(project.cover)
  const screenshots = (project.gallery ?? []).map(media => imageModel(media)).filter(media => media !== null)
  const articles = await readProjectArticles(cms, project)
  const sections = [
    ['核心功能', project.features], ['技术架构', project.architecture],
    ['关键实现', project.implementation], ['技术难点', project.challenges], ['项目成果', project.results],
  ] as const

  return <main className="wrap interior project-detail">
    <div className={cover ? "case-intro with-cover" : "case-intro"}><header className="page-title">
      <nav aria-label={t('面包屑')} className="eyeline">
        <Link href={href('/projects')}>{t('作品')}</Link>
        {category && <Link href={href('/projects?category=' + encodeURIComponent(category.slug))}>{t(category.name)}</Link>}
      </nav>
      <h1>{t(project.title)}</h1><p>{t(project.summary)}</p>
      <div className="case-meta">
        <span>{t(projectStatusLabels[project.status])}</span>{project.featured && <span>{t('精选作品')}</span>}
        {project.stack?.map(tech => <span key={tech}>{t(tech)}</span>)}
      </div>
      {(project.demoURL || project.githubURL) && <div className="hero-actions">
        {project.githubURL && <a href={project.githubURL} className="primary"><SiteIcon name="github"/>{t('GitHub 源码')}</a>}
        {project.demoURL && <a href={project.demoURL} className="secondary">{t('在线体验')}<SiteIcon name="external"/></a>}
      </div>}
    </header>
    {cover && <div className="case-cover"><ImageZoom src={cover.url} alt={t(cover.alt)} en={en}><Picture media={cover} sizes="(max-width: 880px) 82vw, min(44vw, 530px)" eager/></ImageZoom></div>}</div>
    {project.background && <CaseSection title={t('项目背景')}><p>{t(project.background)}</p></CaseSection>}
    {project.overview && <CaseSection title={t('项目介绍')}><RichText data={localizeRichText(project.overview, t, href)} /></CaseSection>}
    {sections.map(([title, text]) => text && <CaseSection key={title} title={t(title)}><p>{t(text)}</p></CaseSection>)}
    {!!screenshots.length && <CaseSection title={t('项目截图')}>
      <div className="case-gallery">{screenshots.map(media => <figure key={media.id}>
        <ImageZoom src={media.url} alt={t(media.alt)} en={en}><Picture media={media} sizes="(max-width: 740px) calc(100vw - 36px), min(68vw, 850px)" /></ImageZoom>{media.alt && <figcaption>{t(media.alt)}</figcaption>}
      </figure>)}</div>
    </CaseSection>}
    {!!articles.length && <CaseSection title={t('相关文章')}>
      {articles.map(postCardModel).map(post => <PostEntry key={post.id} post={post} />)}
    </CaseSection>}
  </main>
}
