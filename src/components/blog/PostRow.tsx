import Link from 'next/link'
import { formatDate } from '../../lib/content-format'
import type { PostCardModel } from '../../lib/content-models'
import { getSiteLanguage } from '../../lib/site-language'
import { Picture } from '../SiteContent'
import { SiteIcon } from '../SiteIcon'
import { PostPrint } from './PostPrint'
import './post-row.css'

export async function PostRow({ post, heading: Heading = 'h3' }: { post: PostCardModel; heading?: 'h2' | 'h3' }) {
  const { t, href, en } = await getSiteLanguage()
  const date = post.publishedAt || post.createdAt
  return <article className="post-entry post-row">
    <div className="post-art">
      {post.cover
        ? <Picture className="post-cover" media={post.cover} sizes="min(26vw, 222px)"/>
        : <PostPrint slug={post.slug}/>}
    </div>
    <div className="eyeline">
      {post.category && <span className="post-category">{t(post.category.name)}</span>}
      <time dateTime={date}>{formatDate(date, en)}</time>
      {post.featured && <span className="post-featured"><span aria-hidden="true">✦</span>{t('精选')}</span>}
    </div>
    <Heading className="entry-heading">
      <Link href={href('/blog/' + encodeURIComponent(post.slug))}>{t(post.title)}</Link>
    </Heading>
    <p>{t(post.summary)}</p>
    {post.tags.length > 0 && <div className="tags">
      {post.tags.map(tag => <Link key={tag.id} href={href('/blog/tag/' + encodeURIComponent(tag.slug))}>#{t(tag.name)}</Link>)}
    </div>}
    <SiteIcon name="arrow"/>
  </article>
}
