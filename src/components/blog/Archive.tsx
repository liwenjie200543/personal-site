import type { Metadata } from 'next'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import { pageMetadata } from '../../lib/page-metadata'
import { getCMS } from '../../lib/public-content'
import { archivePage, readArchive, type ArchiveFilter } from '../../lib/blog-queries'
import { PostEntry } from '../SiteContent'
import './blog.css'

type Props = { term?: { collection:'categories' | 'tags'; slug:string }; page?:string | string[] }

export async function Archive({term, page: value}: Props) {
  const page = archivePage(value)
  if (!page) notFound()
  const cms = await getCMS()
  const [categories, tags] = await Promise.all([
    cms.find({collection:'categories', overrideAccess:false, pagination:false, depth:0, sort:'name'}),
    cms.find({collection:'tags', overrideAccess:false, pagination:false, depth:0, sort:'name'}),
  ])
  let filter: ArchiveFilter | undefined
  if (term) {
    const category = term.collection === 'categories'
    const selected = (category ? categories : tags).docs.find(item => item.slug === term.slug)
    if (!selected) notFound()
    filter = category ? {field:'category', term:selected} : {field:'tags', term:selected}
  }
  const result = await readArchive(cms, page, filter)
  if (page > Math.max(result.totalPages,1)) notFound()
  const url = term ? '/blog/'+(term.collection === 'categories' ? 'category' : 'tag')+'/'+encodeURIComponent(term.slug) : '/blog'
  const href = (pageNumber: number) => pageNumber === 1 ? url : url+'?page='+pageNumber
  return <main className="wrap interior blog-archive">
    <header className="page-title">{term && <Link className="eyeline" href="/blog">博客归档</Link>}
      <h1>{filter?.term.name || '博客'}</h1>
      <p>{result.totalDocs} 篇文章</p>
    </header>
    <nav className="archive-tabs" aria-label="按分类浏览">
      <Link href="/blog" aria-current={!term ? 'page' : undefined}>全部文章</Link>
      {categories.docs.map(c=><Link key={c.id} href={'/blog/category/'+encodeURIComponent(c.slug)} aria-current={term?.collection==='categories' && c.slug===term.slug ? 'page' : undefined}>{c.name}</Link>)}
    </nav>
    {tags.docs.length > 0 && <nav className="tags archive-tags" aria-label="按标签浏览">{tags.docs.map(t=><Link key={t.id} href={'/blog/tag/'+encodeURIComponent(t.slug)} aria-current={term?.collection==='tags' && t.slug===term.slug ? 'page' : undefined}>#{t.name}</Link>)}</nav>}
    <div className="archive-results">
      {result.docs.length ? result.docs.map(post=><PostEntry key={post.id} post={post} heading="h2"/>) : <p className="empty">暂无已发布文章。</p>}
    </div>
    {result.totalPages > 1 && <nav className="blog-pages" aria-label="文章分页">
      {result.prevPage && <Link href={href(result.prevPage)}>上一页</Link>}
      <span>{page} / {result.totalPages}</span>
      {result.nextPage && <Link href={href(result.nextPage)}>下一页</Link>}
    </nav>}
  </main>
}
export async function taxonomyMetadata(collection:'tags'|'categories', slug:string, value?:string|string[]):Promise<Metadata> {
  const cms = await getCMS()
  const page = archivePage(value)
  if (!page) notFound()
  const {docs} = await cms.find({collection, where:{slug:{equals:slug}}, overrideAccess:false, limit:1, depth:0})
  if (!docs[0]) notFound()
  const base = '/blog/'+(collection==='categories' ? 'category' : 'tag')+'/'+encodeURIComponent(slug)
  return pageMetadata({title:docs[0].name+' · 博客', path:page===1 ? base : base+'?page='+page})
}
