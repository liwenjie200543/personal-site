import { getSiteLanguage } from '@/lib/site-language'
import Image from 'next/image'
import Link from 'next/link'
import type { ImageModel, PostCardModel, ProfileModel, ProjectCardModel } from '../lib/content-models'
import { formatDate } from '../lib/content-format'
import { CopyButton } from './SiteControls'
import { SiteIcon } from './SiteIcon'

export async function Picture({ media, className, sizes, eager = false }: {media: ImageModel; className?: string; sizes: string; eager?: boolean}) {
  const { t } = await getSiteLanguage()
  if (!media.url) return null
  return <Image loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} sizes={eager ? sizes : 'auto, ' + sizes} className={className} src={media.url} width={media.width} height={media.height} alt={t(media.alt)} />
}
export async function Contacts({profile, withIcons = false}: {profile:ProfileModel; withIcons?: boolean}) {
  const { t, en } = await getSiteLanguage()
  return <div className="contacts">
    {profile.githubURL && <a href={profile.githubURL}>{withIcons && <SiteIcon name="github"/>}GitHub</a>}
    {profile.linkedinURL && <a href={profile.linkedinURL}>{withIcons && <SiteIcon name="linkedin"/>}LinkedIn</a>}
    {profile.email && <span className="contact-email">
      <a href={'mailto:'+profile.email}>{withIcons && <SiteIcon name="mail"/>}{profile.email}</a>
      <CopyButton text={profile.email} label={t('复制邮箱')} en={en} iconOnly={withIcons}/>
    </span>}
  </div>
}
export const projectStatusLabels: Record<ProjectCardModel['status'], string> = {
  active: '进行中', completed: '已完成', archived: '已归档',
}

export async function PostEntry({post, heading: Heading = 'h3'}: {post:PostCardModel; heading?:'h2'|'h3'}) {
  const { t, href, en } = await getSiteLanguage()
  const cover = post.cover
  return <article className="post-entry">
    <div><div className="eyeline"><time dateTime={post.publishedAt || post.createdAt}>{formatDate(post.publishedAt || post.createdAt, en)}</time>
      {post.category && <span>{t(post.category.name)}</span>}{post.featured && <span>{t('精选')}</span>}</div>
      <Heading className="entry-heading"><Link href={href('/blog/'+encodeURIComponent(post.slug))}>{t(post.title)}</Link></Heading>
      <p>{t(post.summary)}</p>
      {!!post.tags.length && <div className="tags">{post.tags.map(tag => <Link key={tag.id} href={href('/blog/tag/'+encodeURIComponent(tag.slug))}>#{t(tag.name)}</Link>)}</div>}
    </div>{cover && <Picture className="post-cover" media={cover} sizes="min(26vw, 180px)"/>}
  </article>
}
