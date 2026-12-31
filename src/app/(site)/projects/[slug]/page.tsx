import { getSiteLanguage } from '@/lib/site-language'
import { cache, type ReactNode } from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { localizeRichText } from '@/lib/localize-rich-text'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { SiteIcon } from '@/components/SiteIcon'
import { PostRow } from '@/components/blog/PostRow'
import { Picture, projectStatusLabels } from '@/components/SiteContent'
import { ProjectTides } from '@/components/projects/ProjectTides'
import { getCMS } from '@/lib/public-content'
import { imageModel, postCardModel } from '@/lib/content-adapter'
import { ImageZoom } from '@/components/blog/ImageZoom'
import { ImageViewer } from '@/components/blog/ImageViewer'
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

function CaseSection({ title, children, gallery }: { title: string; children: ReactNode; gallery?: boolean }) {
  return (
    <section className="case-section" id={gallery ? 'project-gallery' : undefined} tabIndex={gallery ? -1 : undefined}>
      <h2><span className="case-number" aria-hidden="true"/>{title}</h2>
      <div className="case-section-body">{children}</div>
    </section>
  )
}

export default async function ProjectDetail({ params }: PageProps) {
  const { t, href, en } = await getSiteLanguage()
  const project = await findProject((await params).slug)
  const cms = await getCMS()
  const titleParts = t(project.title).split(/(?<=[\p{Ll}.])(?=\p{Lu})|(?<=[\p{Lu}\d])(?=\p{Lu}\p{Ll})/u)
  const category = typeof project.category === 'object' ? project.category : null
  const cover = imageModel(project.cover)
  const screenshots = (project.gallery ?? []).map(media => imageModel(media)).filter(media => media !== null)
  const articles = await readProjectArticles(cms, project)
  const sections = [
    ['核心功能', project.features], ['技术架构', project.architecture],
    ['关键实现', project.implementation], ['技术难点', project.challenges], ['项目成果', project.results],
  ] as const

  return <main className="wrap interior project-detail">
    <div className={cover ? 'case-intro with-cover' : 'case-intro'}>
      {!cover && <ProjectTides/>}
      <header className="page-title">
        <div className="case-byline">
          <nav aria-label={t('面包屑')} className="eyeline">
            <Link href={href('/projects')}>{t('作品')}</Link>
            {category && <Link href={href('/projects?category=' + encodeURIComponent(category.slug))}>{t(category.name)}</Link>}
          </nav>
          <span className="project-status" data-status={project.status}>{t(projectStatusLabels[project.status])}</span>
        </div>
        <h1>{titleParts.flatMap((part, i) => i ? [<wbr key={i}/>, part] : part)}</h1>
        <p>{t(project.summary)}</p>
        {(project.featured || !!project.stack?.length) && <div className="case-meta tags project-tags">
          {project.featured && <span className="project-category">{t('精选项目')}</span>}
          {project.stack?.map(tech => <span key={tech}>{t(tech)}</span>)}
        </div>}
        {(project.demoURL || project.githubURL || !!screenshots.length) && <div className="hero-actions">
          {project.githubURL && <a href={project.githubURL} className="primary"><SiteIcon name="github"/>{t('GitHub 源码')}</a>}
          {project.demoURL && <a href={project.demoURL} className="secondary">{t('在线体验')}<SiteIcon name="external"/></a>}
          {!!screenshots.length && <a href="#project-gallery" className="gallery-jump">
            <SiteIcon name="grid"/>{t('项目截图')}<span>{screenshots.length}</span>
          </a>}
        </div>}
      </header>
      {cover && <div className="case-cover project-mat">
        <ProjectTides/>
        <ImageZoom src={cover.url} alt={t(cover.alt)} en={en}>
          <Picture media={cover} sizes="(max-width: 880px) calc(88vw - 36px), min(44vw, 528px)" eager/>
        </ImageZoom>
      </div>}
    </div>
    {project.background && <CaseSection title={t('项目背景')}><p>{t(project.background)}</p></CaseSection>}
    {project.overview && <CaseSection title={t('项目介绍')}><RichText data={localizeRichText(project.overview, t, href)} /></CaseSection>}
    {sections.map(([title, text]) => text && <CaseSection key={title} title={t(title)}><p>{t(text)}</p></CaseSection>)}
    {!!screenshots.length && <CaseSection title={t('项目截图')} gallery>
      <div className="case-gallery">
        {screenshots.map(media => (
          <figure key={media.id}>
            <ImageZoom src={media.url} alt={t(media.alt)} en={en}>
              <Picture media={media} sizes={screenshots.length === 1
                ? 'min(92vw, 860px)'
                : '(max-width: 740px) calc(100vw - 36px), min(46vw, 540px)'}/>
            </ImageZoom>
            {media.alt && <figcaption>{t(media.alt)}</figcaption>}
          </figure>
        ))}
      </div>
    </CaseSection>}
    {!!articles.length && <CaseSection title={t('相关文章')}>
      {articles.map(postCardModel).map(post => <PostRow key={post.id} post={post} />)}
    </CaseSection>}
    {(cover || screenshots.length > 0) && <ImageViewer en={en}/>}
  </main>
}
