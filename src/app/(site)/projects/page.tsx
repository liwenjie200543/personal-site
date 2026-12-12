import { getSiteLanguage } from '@/lib/site-language'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PixelIcon } from '@/components/PixelIcon'
import { ProjectEntry } from '@/components/SiteContent'
import { projectCardModel } from '@/lib/content-adapter'
import { getCMS } from '@/lib/public-content'
import { ProjectViewSwitch } from './ProjectViewSwitch'
import './projects.css'
import './project-index.css'

import { pageMetadata } from '@/lib/page-metadata'

type Query = { category?: string | string[]; page?: string | string[] }

function archiveURL(category?: string, page = 1) {
  const query = new URLSearchParams()
  if (category) query.set('category', category)
  if (page > 1) query.set('page', String(page))
  return query.size ? '/projects?' + query : '/projects'
}

function parseQuery({ category, page: pageParam }: Query) {
  if (Array.isArray(category) || Array.isArray(pageParam)) notFound()
  const page = Number(pageParam ?? 1)
  if (!Number.isSafeInteger(page) || page < 1) notFound()

  return { category, page }
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }) {
  const { category, page } = parseQuery(await searchParams)
  return pageMetadata({ title: '作品', path: archiveURL(category, page) })
}

export default async function Projects({ searchParams }: { searchParams: Promise<Query> }) {
  const { t, href, en } = await getSiteLanguage()
  const { category, page } = parseQuery(await searchParams)
  const cms = await getCMS()
  const categories = await cms.find({
    collection: 'categories', pagination: false, sort: 'name', depth: 0, overrideAccess: false,
    select: { name: true, slug: true },
  })
  const selected = category ? categories.docs.find(item => item.slug === category) : undefined
  if (category && !selected) notFound()
  const projects = await cms.find({
    collection: 'projects', sort: ['sortOrder', 'title', 'id'], limit: 12, page,
    where: selected ? { category: { equals: selected.id } } : undefined,
    depth: 1, overrideAccess: false,
    select: {
      title: true, slug: true, cover: true, summary: true, category: true, featured: true,
      stack: true, status: true, githubURL: true, demoURL: true,
    },
  })
  if (page > Math.max(1, projects.totalPages)) notFound()

  return <main className="wrap interior project-index">
    <div className="project-toolbar">
      <header className="page-title collection-title">
        <h1><PixelIcon name="folder"/>{t('作品')}</h1>
        <p>{projects.totalDocs} {en ? (projects.totalDocs === 1 ? 'project' : 'projects') : '件作品'}</p>
      </header>
      <nav className="project-filters filters" aria-label={t('作品分类')}>
        <Link href={href('/projects')} aria-current={!selected ? 'page' : undefined}>{t('全部')}</Link>
        {categories.docs.map(item => <Link key={item.id} href={href(archiveURL(item.slug))}
          aria-current={item.id === selected?.id ? 'page' : undefined}>{t(item.name)}</Link>)}
      </nav>
      {projects.totalDocs > 0 && <ProjectViewSwitch en={en}/>}
    </div>
    <section className="project-grid" aria-label={t('作品列表')}>
      {projects.docs.map(projectCardModel).map((project, index) => (
        <ProjectEntry key={project.id} project={project} heading="h2" eager={index === 0}/>
      ))}
      {!projects.totalDocs && <p className="project-empty">
        {t(selected ? '该分类暂无作品。' : '暂无公开作品。')} {selected && <Link href={href('/projects')}>{t('查看全部作品')}</Link>}
      </p>}
    </section>
    {projects.totalPages > 1 && <nav className="project-pagination" aria-label={t('作品分页')}>
      {projects.prevPage && <Link href={href(archiveURL(category, projects.prevPage))}>{t('上一页')}</Link>}
      <span>{en ? 'Page '+page+' of '+projects.totalPages : '第 '+page+' 页，共 '+projects.totalPages+' 页'}</span>
      {projects.nextPage && <Link href={href(archiveURL(category, projects.nextPage))}>{t('下一页')}</Link>}
    </nav>}
  </main>
}
