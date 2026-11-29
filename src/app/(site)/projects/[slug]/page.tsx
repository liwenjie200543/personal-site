import { cache, type ReactNode } from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { Picture, PostEntry, projectStatusLabels } from '@/components/SiteContent'
import { getCMS, mediaFile } from '@/lib/public-content'
import { pageMetadata } from '@/lib/page-metadata'
import '../projects.css'

type PageProps = { params: Promise<{ slug: string }> }

const findProject = cache(async (slug: string) => {
  const cms = await getCMS()
  const { docs } = await cms.find({
    collection: 'projects', where: { slug: { equals: slug } }, limit: 1, depth: 1, overrideAccess: false,
  })
  if (!docs[0]) notFound()
  return docs[0]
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
  const project = await findProject((await params).slug)
  const cms = await getCMS()
  const category = typeof project.category === 'object' ? project.category : null
  const cover = mediaFile(project.cover)
  const screenshots = (project.gallery ?? []).map(mediaFile).filter(media => media !== null)
  const postIDs = (project.relatedPosts ?? []).map(post => typeof post === 'number' ? post : post.id)
  const articles = await cms.find({
    collection: 'posts', overrideAccess: false, depth: 1, pagination: false, sort: ['-publishedAt', 'id'],
    where: { or: [
      { relatedProjects: { contains: project.id } },
      ...(postIDs.length ? [{ id: { in: postIDs } }] : []),
    ] },
  })
  const sections = [
    ['核心功能', project.features], ['技术架构', project.architecture],
    ['关键实现', project.implementation], ['技术难点', project.challenges], ['项目成果', project.results],
  ] as const

  return <main className="wrap interior project-detail">
    <header className="page-title">
      <nav aria-label="面包屑" className="eyeline">
        <Link href="/projects">作品</Link>
        {category && <Link href={'/projects?category=' + encodeURIComponent(category.slug)}>{category.name}</Link>}
      </nav>
      <h1>{project.title}</h1><p>{project.summary}</p>
      <div className="case-meta">
        <span>{projectStatusLabels[project.status]}</span>{project.featured && <span>精选作品</span>}
        {project.stack?.map(tech => <span key={tech}>{tech}</span>)}
      </div>
    </header>
    {cover && <div className="case-cover"><Picture media={cover} sizes="(max-width: 740px) calc(100vw - 36px), min(91vw, 1160px)" /></div>}
    {project.background && <CaseSection title="项目背景"><p>{project.background}</p></CaseSection>}
    {project.overview && <CaseSection title="项目介绍"><RichText data={project.overview} /></CaseSection>}
    {sections.map(([title, text]) => text && <CaseSection key={title} title={title}><p>{text}</p></CaseSection>)}
    {!!screenshots.length && <CaseSection title="项目截图">
      <div className="case-gallery">{screenshots.map(media => <figure key={media.id}>
        <a href={media.url!}><Picture media={media} sizes="(max-width: 740px) calc(100vw - 36px), min(68vw, 850px)" /></a>{media.alt && <figcaption>{media.alt}</figcaption>}
      </figure>)}</div>
    </CaseSection>}
    {(project.demoURL || project.githubURL) && <CaseSection title="相关链接"><div className="contacts">
      {project.demoURL && <a href={project.demoURL}>在线体验</a>}
      {project.githubURL && <a href={project.githubURL}>GitHub 源码</a>}
    </div></CaseSection>}
    {!!articles.docs.length && <CaseSection title="相关文章">
      {articles.docs.map(post => <PostEntry key={post.id} post={post} />)}
    </CaseSection>}
  </main>
}
