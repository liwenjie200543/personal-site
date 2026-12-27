import { getSiteLanguage } from '@/lib/site-language'
import { cache } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Layers } from 'lucide-react'
import { CollectionCover } from '@/components/CollectionCover'
import { ProjectEntry } from '@/components/projects/ProjectEntry'
import { SiteIcon } from '@/components/SiteIcon'
import { projectCardModel } from '@/lib/content-adapter'
import { getCMS } from '@/lib/public-content'
import { ProjectFilters } from './ProjectFilters'
import { ProjectViewSwitch } from './ProjectViewSwitch'
import './project-index.css'

import { pageMetadata } from '@/lib/page-metadata'

type Query = { category?: string | string[]; page?: string | string[] }

function archiveURL(category?: string, page = 1) {
  const query = new URLSearchParams()
  if (category) query.set('category', category)
  if (page > 1) query.set('page', String(page))
  return query.size ? '/projects?' + query : '/projects'
}

function getArchive({ category, page: pageParam }: Query) {
  if (Array.isArray(category) || Array.isArray(pageParam)) notFound()
  const page = Number(pageParam ?? 1)
  if (!Number.isSafeInteger(page) || page < 1) notFound()

  return loadArchive(category, page)
}

const loadArchive = cache(async (category: string | undefined, page: number) => {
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
  return { category, page, categories, selected, projects }
})

export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }) {
  const { category, page } = await getArchive(await searchParams)
  return pageMetadata({ title: '作品', path: archiveURL(category, page) })
}

export default async function Projects({ searchParams }: { searchParams: Promise<Query> }) {
  const { t, href, en } = await getSiteLanguage()
  const { category, page, categories, selected, projects } = await getArchive(await searchParams)

  return <main className="wrap interior project-index">
    <CollectionCover image="harbour" title={t('作品')}>
      <span><Layers aria-hidden="true"/>{projects.totalDocs} {en ? (projects.totalDocs === 1 ? 'project' : 'projects') : '件作品'}</span>
    </CollectionCover>
    <div className="project-toolbar">
      <ProjectFilters label={t('作品分类')} current={t(selected?.name ?? '全部作品')}>
        <Link href={href('/projects')} aria-current={!selected ? 'page' : undefined}>{t('全部')}</Link>
        {categories.docs.map(item => <Link key={item.id} href={href(archiveURL(item.slug))}
          aria-current={item.id === selected?.id ? 'page' : undefined}>{t(item.name)}</Link>)}
      </ProjectFilters>
      {projects.totalDocs > 0 && <ProjectViewSwitch en={en}/>}
    </div>
    <section className="project-grid" aria-label={t('作品列表')}>
      {projects.docs.map(projectCardModel).map((project, index) => (
        <ProjectEntry key={project.id} project={project} heading="h2" eager={index === 0}/>
      ))}
      {!projects.totalDocs && <div className="project-empty">
        <svg aria-hidden="true" viewBox="0 0 144 58" width="144" height="58" fill="none">
          <circle cx="83" cy="21" r="15" fill="currentColor" opacity=".16"/>
          <path d="M41 35 63 4v29zM67 11l17 20-17 2zM35 39l54-4-7 7-40 2z" fill="currentColor"/>
          <path d="M5 45q22-5 41 0t41 0 52 0M31 53q16-3 28 0t33 0" stroke="currentColor" strokeLinecap="round"/>
        </svg>
        <p>{t(selected ? '该分类暂无作品。' : '暂无公开作品。')}</p>
        {selected && <Link href={href('/projects')}>{t('查看全部作品')}<SiteIcon name="arrow"/></Link>}
      </div>}
    </section>
    {projects.totalPages > 1 && <nav className="project-pagination" aria-label={t('作品分页')}>
      {projects.prevPage && <Link href={href(archiveURL(category, projects.prevPage))}>{t('上一页')}</Link>}
      <span>{en ? 'Page '+page+' of '+projects.totalPages : '第 '+page+' 页，共 '+projects.totalPages+' 页'}</span>
      {projects.nextPage && <Link href={href(archiveURL(category, projects.nextPage))}>{t('下一页')}</Link>}
    </nav>}
  </main>
}
