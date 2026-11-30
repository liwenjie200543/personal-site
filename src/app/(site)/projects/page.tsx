import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ProjectEntry } from '@/components/SiteContent'
import { getCMS } from '@/lib/public-content'
import './projects.css'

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
    <header className="page-title"><h1>作品</h1><p>{projects.totalDocs} 件作品</p></header>
    <nav className="project-filters" aria-label="作品分类">
      <Link href="/projects" aria-current={!selected ? 'page' : undefined}>全部</Link>
      {categories.docs.map(item => <Link key={item.id} href={archiveURL(item.slug)}
        aria-current={item.id === selected?.id ? 'page' : undefined}>{item.name}</Link>)}
    </nav>
    <section className="project-grid" aria-label="作品列表">
      {projects.docs.map(project => <ProjectEntry key={project.id} project={project} heading="h2" />)}
      {!projects.totalDocs && <p className="project-empty">
        {selected ? '该分类暂无作品。' : '暂无公开作品。'} {selected && <Link href="/projects">查看全部作品</Link>}
      </p>}
    </section>
    {projects.totalPages > 1 && <nav className="project-pagination" aria-label="作品分页">
      {projects.prevPage && <Link href={archiveURL(category, projects.prevPage)}>上一页</Link>}
      <span>第 {page} 页，共 {projects.totalPages} 页</span>
      {projects.nextPage && <Link href={archiveURL(category, projects.nextPage)}>下一页</Link>}
    </nav>}
  </main>
}
