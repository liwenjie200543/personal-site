import Link from 'next/link'
import type { ProjectCardModel } from '@/lib/content-models'
import { getSiteLanguage } from '@/lib/site-language'
import { Picture, projectStatusLabels } from '../SiteContent'
import { SiteIcon } from '../SiteIcon'
import { ProjectTides } from './ProjectTides'

type ProjectEntryProps = {
  project: ProjectCardModel
  heading?: 'h2' | 'h3'
  eager?: boolean
}

export async function ProjectEntry({ project, heading: Heading = 'h3', eager = false }: ProjectEntryProps) {
  const { t, href, en } = await getSiteLanguage()
  const { cover, status, category, stack } = project
  const title = t(project.title)
  const sourceLabel = t('GitHub 源码')
  const url = href('/projects/' + encodeURIComponent(project.slug))

  return (
    <article className="project-entry">
      <Link className="project-visual project-mat" href={url} aria-label={title}>
        <ProjectTides/>
        {cover ? (
          <div className="project-window">
            <Picture media={cover} sizes="(max-width: 740px) calc(88vw - 32px), min(40vw, 472px)" eager={eager}/>
          </div>
        ) : (
          <div className="type-cover" aria-hidden="true"><span>{title}</span></div>
        )}
      </Link>
      <div className="project-copy">
        <div className="project-heading">
          <Heading className="entry-heading"><Link href={url}>{title}</Link></Heading>
          <span className="project-status" data-status={status}>{t(projectStatusLabels[status])}</span>
        </div>
        <p>{t(project.summary)}</p>
        {(category || stack.length > 0) && (
          <div className="tags project-tags">
            {category && <span className="project-category">{t(category.name)}</span>}
            {stack.map(tech => <span key={tech}>{t(tech)}</span>)}
          </div>
        )}
        <div className="card-links">
          <Link aria-label={en ? title + ' project details' : '查看 ' + title + ' 的作品详情'} href={url}>
            {t('作品详情')}<SiteIcon name="arrow"/>
          </Link>
          {project.demoURL && <a href={project.demoURL}>{t('在线体验')}<SiteIcon name="external"/></a>}
          {project.githubURL && (
            <a aria-label={en ? sourceLabel + ' for ' + title : title + ' 的 ' + sourceLabel} href={project.githubURL}>
              <SiteIcon name="github"/>{sourceLabel}
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
