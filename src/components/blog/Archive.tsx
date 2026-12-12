import { getSiteLanguage } from '@/lib/site-language'
import type { Metadata } from 'next'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import { pageMetadata } from '../../lib/page-metadata'
import { getCMS } from '../../lib/public-content'
import { archivePage, readArchive, type ArchiveFilter } from '../../lib/blog-queries'
import { ArrowLeft, BookOpen, Rss } from 'lucide-react'
import { CollectionCover } from '../CollectionCover'
import { PostRow } from './PostRow'
import { postCardModel } from '../../lib/content-adapter'
import './blog.css'

type Props = { term?: { collection:'categories' | 'tags'; slug:string }; page?:string | string[] }

export async function Archive({term, page: value}: Props) {
  const { t, href, en } = await getSiteLanguage()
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
  const pageURL = (pageNumber: number) => pageNumber === 1 ? url : url+'?page='+pageNumber
  return <main className="wrap interior blog-archive">
    <CollectionCover image="journal" title={t(filter?.term.name || '博客')}
      parent={term && <Link href={href('/blog')}><ArrowLeft aria-hidden="true"/>{t('博客归档')}</Link>}>
      <span><BookOpen aria-hidden="true"/>{result.totalDocs} {en ? (result.totalDocs === 1 ? 'article' : 'articles') : '篇文章'}</span>
      <a href="/rss.xml"><Rss aria-hidden="true"/>{t('订阅 RSS')}</a>
    </CollectionCover>
    <nav className="archive-tabs filters" aria-label={t('按分类浏览')}>
      <Link href={href('/blog')} aria-current={!term ? 'page' : undefined}>{t('全部文章')}</Link>
      {categories.docs.map(c=><Link key={c.id} href={href('/blog/category/'+encodeURIComponent(c.slug))} aria-current={term?.collection==='categories' && c.slug===term.slug ? 'page' : undefined}>{t(c.name)}</Link>)}
    </nav>
    {tags.docs.length > 0 && <nav className="tags archive-tags" aria-label={t('按标签浏览')}>{tags.docs.map(tag=><Link key={tag.id} href={href('/blog/tag/'+encodeURIComponent(tag.slug))} aria-current={term?.collection==='tags' && tag.slug===term.slug ? 'page' : undefined}>#{t(tag.name)}</Link>)}</nav>}
    <div className="archive-results">
      {result.docs.length ? result.docs.map(postCardModel).map(post=><PostRow key={post.id} post={post} heading="h2"/>) : <p className="empty">{t('暂无已发布文章。')}</p>}
    </div>
    {result.totalPages > 1 && <nav className="blog-pages" aria-label={t('文章分页')}>
      {result.prevPage && <Link href={href(pageURL(result.prevPage))}>{t('上一页')}</Link>}
      <span>{page} / {result.totalPages}</span>
      {result.nextPage && <Link href={href(pageURL(result.nextPage))}>{t('下一页')}</Link>}
    </nav>}
  </main>
}
export async function taxonomyMetadata(collection:'tags'|'categories', slug:string, value?:string|string[]):Promise<Metadata> {
  const cms = await getCMS()
  const page = archivePage(value)
  if (!page) notFound()
  const {docs} = await cms.find({collection, where:{slug:{equals:slug}}, overrideAccess:false, limit:1, depth:0})
  if (!docs[0]) notFound()
  const { t } = await getSiteLanguage()
  const base = '/blog/'+(collection==='categories' ? 'category' : 'tag')+'/'+encodeURIComponent(slug)
  return pageMetadata({title:t(docs[0].name)+' · '+t('博客'), path:page===1 ? base : base+'?page='+page})
}
