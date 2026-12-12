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

export async function ProjectEntry({project, heading: Heading = 'h3', eager = false}: {
  project: ProjectCardModel
  heading?: 'h2' | 'h3'
  eager?: boolean
}) {
  const { t, href, en } = await getSiteLanguage()
  const { cover, status, category } = project
  const title = t(project.title)
  const url = href('/projects/' + encodeURIComponent(project.slug))
  return <article className="project-entry">
    <Link className="project-visual" href={url} aria-label={title}>
      {cover ? (
        <div className="project-window">
          <div className="window-bar" aria-hidden="true"><span/></div>
          <Picture media={cover} sizes="(max-width: 740px) 76vw, min(40vw, 450px)" eager={eager}/>
        </div>
      ) : <div className="type-cover" aria-hidden="true"><span>{title}</span></div>}
    </Link>
    <div className="project-copy">
      <div className="project-heading">
        <Heading className="entry-heading"><Link href={url}>{title}</Link></Heading>
        <span className="project-status" data-status={status}>{t(projectStatusLabels[status])}</span>
      </div>
      <p>{t(project.summary)}</p>
      <div className="tags">
        {category && <span className="project-category">{t(category.name)}</span>}
        {project.stack.map(tech => <span key={tech}>{t(tech)}</span>)}
      </div>
      <div className="card-links">
        <Link aria-label={en ? title + ' project details' : '查看 ' + title + ' 的作品详情'} href={url}>
          {t('作品详情')}<SiteIcon name="arrow"/>
        </Link>
        {project.demoURL && <a href={project.demoURL}>{t('在线体验')}<SiteIcon name="external"/></a>}
        {project.githubURL && (
          <a aria-label={en ? title + ' on GitHub' : title + ' 的 GitHub 源码'} href={project.githubURL}>
            <SiteIcon name="github"/>{t('GitHub 源码')}
          </a>
        )}
      </div>
    </div>
  </article>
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
