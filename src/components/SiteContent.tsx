import { getSiteLanguage } from '@/lib/site-language'
import Image from 'next/image'
import Link from 'next/link'
import type { Media, Post, Profile, Project } from '../payload-types'
import { formatDate, mediaFile } from '../lib/public-content'
import { CopyButton } from './SiteControls'
import { SiteIcon } from './SiteIcon'

export async function Picture({ media, className, sizes, eager = false }: {media: Media; className?: string; sizes: string; eager?: boolean}) {
  const { t } = await getSiteLanguage()
  if (!media.url) return null
  const local = mediaFile(media)
  if (!local) return null
  return <Image loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} sizes={eager ? sizes : 'auto, ' + sizes} className={className} src={local.url} width={media.width || 800} height={media.height || 600} alt={t(media.alt)} />
}
export async function Contacts({profile, withIcons = false}: {profile:Profile; withIcons?: boolean}) {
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
export const projectStatusLabels: Record<Project['status'], string> = {
  active: '进行中', completed: '已完成', archived: '已归档',
}

type ProjectSummary = Pick<Project, 'title' | 'slug' | 'cover' | 'summary' | 'category' | 'featured' | 'stack' | 'status' | 'githubURL' | 'demoURL'>
export async function ProjectEntry({project, heading: Heading = 'h3'}: {project:ProjectSummary; heading?:'h2'|'h3'}) {
  const { t, href, en } = await getSiteLanguage()
  const cover = mediaFile(project.cover)
  return <article className="project-entry">
    <Link className="project-visual" href={href('/projects/'+encodeURIComponent(project.slug))} aria-label={t(project.title)}>
      {cover ? <Picture media={cover} sizes="(max-width: 740px) 82vw, min(42vw, 500px)"/> : <div className="type-cover" aria-hidden="true"><span>{t(project.title)}</span></div>}
    </Link>
    <div className="project-copy">
      <div className="eyeline">{typeof project.category === 'object' && t(project.category?.name)} <span className="project-status">{t(projectStatusLabels[project.status])}</span></div>
      <Heading className="entry-heading"><Link href={href('/projects/'+encodeURIComponent(project.slug))}>{t(project.title)}</Link></Heading>
      <p>{t(project.summary)}</p>
      <div className="tags">{project.stack?.map(s=><span key={s}>{t(s)}</span>)}</div>
      <div className="card-links"><Link aria-label={en ? t(project.title) + ' project details' : '查看 '+project.title+' 的作品详情'} href={href('/projects/'+encodeURIComponent(project.slug))}>{t('作品详情')}</Link>{project.demoURL && <a href={project.demoURL}>{t('在线体验')}</a>}{project.githubURL && <a aria-label={en ? t(project.title) + ' on GitHub' : project.title+' 的 GitHub 源码'} href={project.githubURL}>{t('GitHub 源码')}</a>}</div>
    </div>
  </article>
}
type PostSummary = Pick<Post,'slug'|'title'|'summary'|'cover'|'category'|'tags'|'publishedAt'|'createdAt'|'featured'>
export async function PostEntry({post, heading: Heading = 'h3'}: {post:PostSummary; heading?:'h2'|'h3'}) {
  const { t, href, en } = await getSiteLanguage()
  const cover = mediaFile(post.cover)
  return <article className="post-entry">
    <div><div className="eyeline"><time dateTime={post.publishedAt || post.createdAt}>{formatDate(post.publishedAt || post.createdAt, en)}</time>
      {typeof post.category === 'object' && <span>{t(post.category.name)}</span>}{post.featured && <span>{t('精选')}</span>}</div>
      <Heading className="entry-heading"><Link href={href('/blog/'+encodeURIComponent(post.slug))}>{t(post.title)}</Link></Heading>
      <p>{t(post.summary)}</p>
      <div className="tags">{post.tags?.map(tag=> typeof tag==='object' && <Link key={tag.id} href={href('/blog/tag/'+encodeURIComponent(tag.slug))}>#{t(tag.name)}</Link>)}</div>
    </div>{cover && <Picture className="post-cover" media={cover} sizes="min(26vw, 180px)"/>}
  </article>
}
