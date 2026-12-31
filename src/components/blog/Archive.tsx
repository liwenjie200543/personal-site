import { getSiteLanguage } from '@/lib/site-language'
import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import { pageMetadata } from '../../lib/page-metadata'
import { getCMS } from '../../lib/public-content'
import { archivePage, readArchive, type ArchiveFilter } from '../../lib/blog-queries'
import { ArrowLeft, BookOpen, Rss } from 'lucide-react'
import { CollectionCover } from '../CollectionCover'
import { SiteIcon } from '../SiteIcon'
import { PostRow } from './PostRow'
import { postCardModel } from '../../lib/content-adapter'
import './blog.css'

type Collection = 'categories' | 'tags'
type Props = { term?: { collection: Collection; slug: string }; page?: string | string[] }

const emptyMessages = {
  category: '这个分类下还没有文章。',
  tags: '这个标签下还没有文章。',
}

function getArchive({ term, page: value }: Props) {
  const page = archivePage(value)
  if (!page) notFound()
  return loadArchive(page, term?.collection, term?.slug)
}

const loadArchive = cache(async (page: number, collection?: Collection, slug?: string) => {
  const cms = await getCMS()
  const [categories, tags] = await Promise.all([
    cms.find({collection:'categories', overrideAccess:false, pagination:false, depth:0, sort:'name'}),
    cms.find({collection:'tags', overrideAccess:false, pagination:false, depth:0, sort:'name'}),
  ])
  let filter: ArchiveFilter | undefined
  if (collection) {
    const category = collection === 'categories'
    const selected = (category ? categories : tags).docs.find(item => item.slug === slug)
    if (!selected) notFound()
    filter = category ? {field:'category', term:selected} : {field:'tags', term:selected}
  }
  const result = await readArchive(cms, page, filter)
  if (page > Math.max(result.totalPages,1)) notFound()
  const url = filter ? '/blog/'+(filter.field === 'category' ? 'category' : 'tag')+'/'+encodeURIComponent(filter.term.slug) : '/blog'
  const pageURL = (pageNumber: number) => pageNumber === 1 ? url : url+'?page='+pageNumber
  return { categories, tags, filter, result, page, pageURL }
})

export async function archiveMetadata(props: Props): Promise<Metadata> {
  const { filter, page, pageURL } = await getArchive(props)
  const { t } = await getSiteLanguage()
  const title = filter ? t(filter.term.name) + ' · ' + t('博客') : t('博客')
  return pageMetadata({ title, path: pageURL(page) })
}

export async function Archive(props: Props) {
  const { term } = props
  const { t, href, en } = await getSiteLanguage()
  const { categories, tags, filter, result, page, pageURL } = await getArchive(props)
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
      {result.docs.length ? result.docs.map(postCardModel).map(post=><PostRow key={post.id} post={post} heading="h2"/>) : (
        <div className="archive-empty">
          <svg aria-hidden="true" viewBox="0 0 144 64" width="144" height="64" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path fill="var(--pixel-mid)" d="M46 14q15 0 25 9v22Q59 36 42 36z"/>
            <path fill="currentColor" d="M73 23q10-9 25-9l4 22q-17 0-29 9z"/>
            <path stroke="var(--paper)" strokeWidth="1.5" d="M51 22q8 1 14 5m-15 0q9 1 15 5"/>
            <path fill="#ed8948" d="M86 16q3-1 6-1l1 15-4-3-3 4z"/>
            <path stroke="currentColor" strokeWidth="2" d="M39 22l-4 19q21-1 37 8 16-9 37-8l-4-19"/>
            <path stroke="currentColor" strokeWidth="1.5" d="M76 7q7-1 11 3 3-6 10-6m9 9q4 0 6 3 2-4 7-4"/>
            <path stroke="var(--pixel-mid)" d="M6 51c24-7 35 3 50 1s23 5 37 0 27 2 45-3M37 58c12-3 22 4 35 1s22 1 35-1"/>
          </svg>
          <p>{t(filter ? emptyMessages[filter.field] : '暂无已发布文章。')}</p>
          {filter && <Link href={href('/blog')}>{t('查看全部文章')}<SiteIcon name="arrow"/></Link>}
        </div>
      )}
    </div>
    {result.totalPages > 1 && <nav className="blog-pages" aria-label={t('文章分页')}>
      {result.prevPage && <Link href={href(pageURL(result.prevPage))}>{t('上一页')}</Link>}
      <span>{page} / {result.totalPages}</span>
      {result.nextPage && <Link href={href(pageURL(result.nextPage))}>{t('下一页')}</Link>}
    </nav>}
  </main>
}
