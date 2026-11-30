import Image from 'next/image'
import Link from 'next/link'
import type { Media, Post, Profile, Project } from '../payload-types'
import { formatDate, mediaFile } from '../lib/public-content'
import { CopyButton } from './SiteControls'
import { SiteIcon } from './SiteIcon'

export function Picture({ media, className, sizes, eager = false }: {media: Media; className?: string; sizes: string; eager?: boolean}) {
  if (!media.url) return null
  const local = mediaFile(media)
  if (!local) return null
  return <Image loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} sizes={eager ? sizes : 'auto, ' + sizes} className={className} src={local.url} width={media.width || 800} height={media.height || 600} alt={media.alt || ''} />
}
export function Contacts({profile, withIcons = false}: {profile:Profile; withIcons?: boolean}) {
  return <div className="contacts">
    {profile.githubURL && <a href={profile.githubURL}>{withIcons && <SiteIcon name="github"/>}GitHub</a>}
    {profile.linkedinURL && <a href={profile.linkedinURL}>{withIcons && <SiteIcon name="linkedin"/>}LinkedIn</a>}
    {profile.email && <span className="contact-email">
      <a href={'mailto:'+profile.email}>{withIcons && <SiteIcon name="mail"/>}{profile.email}</a>
      <CopyButton text={profile.email} label="复制邮箱" iconOnly={withIcons}/>
    </span>}
  </div>
}
export const projectStatusLabels: Record<Project['status'], string> = {
  active: '进行中', completed: '已完成', archived: '已归档',
}

type ProjectSummary = Pick<Project, 'title' | 'slug' | 'cover' | 'summary' | 'category' | 'featured' | 'stack' | 'status' | 'githubURL' | 'demoURL'>
export function ProjectEntry({project, heading: Heading = 'h3'}: {project:ProjectSummary; heading?:'h2'|'h3'}) {
  const cover = mediaFile(project.cover)
  return <article className="project-entry">
    <Link className="project-visual" href={'/projects/'+encodeURIComponent(project.slug)} aria-label={project.title}>
      {cover ? <Picture media={cover} sizes="(max-width: 740px) 82vw, min(42vw, 500px)"/> : <div className="type-cover" aria-hidden="true"><span>{project.title}</span></div>}
    </Link>
    <div className="project-copy">
      <div className="eyeline">{typeof project.category === 'object' && project.category?.name} <span className="project-status">{projectStatusLabels[project.status]}</span></div>
      <Heading className="entry-heading"><Link href={'/projects/'+encodeURIComponent(project.slug)}>{project.title}</Link></Heading>
      <p>{project.summary}</p>
      <div className="tags">{project.stack?.map(s=><span key={s}>{s}</span>)}</div>
      <div className="card-links"><Link aria-label={'查看 '+project.title+' 的作品详情'} href={'/projects/'+encodeURIComponent(project.slug)}>作品详情</Link>{project.demoURL && <a href={project.demoURL}>在线体验</a>}{project.githubURL && <a aria-label={project.title+' 的 GitHub 源码'} href={project.githubURL}>GitHub 源码</a>}</div>
    </div>
  </article>
}
type PostSummary = Pick<Post,'slug'|'title'|'summary'|'cover'|'category'|'tags'|'publishedAt'|'createdAt'|'featured'>
export function PostEntry({post, heading: Heading = 'h3'}: {post:PostSummary; heading?:'h2'|'h3'}) {
  const cover = mediaFile(post.cover)
  return <article className="post-entry">
    <div><div className="eyeline"><time dateTime={post.publishedAt || post.createdAt}>{formatDate(post.publishedAt || post.createdAt)}</time>
      {typeof post.category === 'object' && <span>{post.category.name}</span>}{post.featured && <span>精选</span>}</div>
      <Heading className="entry-heading"><Link href={'/blog/'+encodeURIComponent(post.slug)}>{post.title}</Link></Heading>
      <p>{post.summary}</p>
      <div className="tags">{post.tags?.map(tag=> typeof tag==='object' && <Link key={tag.id} href={'/blog/tag/'+encodeURIComponent(tag.slug)}>#{tag.name}</Link>)}</div>
    </div>{cover && <Picture className="post-cover" media={cover} sizes="min(26vw, 180px)"/>}
  </article>
}
