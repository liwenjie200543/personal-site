import type { Payload } from 'payload'
import type { Project } from '../payload-types'
import { cardPopulate, detailPopulate, postCardFields } from './content-projections'

export async function readProject(cms: Payload, slug: string) {
  const { docs } = await cms.find({
    collection: 'projects', where: { slug: { equals: slug } }, limit: 1,
    depth: 1, overrideAccess: false, populate: detailPopulate,
  })
  return docs[0] ?? null
}

export async function readProjectArticles(cms: Payload, project: Pick<Project, 'id' | 'relatedPosts'>) {
  const postIDs = (project.relatedPosts ?? []).map(post => typeof post === 'number' ? post : post.id)
  const { docs } = await cms.find({
    collection: 'posts', overrideAccess: false, draft: false, depth: 1, pagination: false,
    select: postCardFields, populate: cardPopulate, sort: ['-publishedAt', 'id'],
    where: { or: [
      { relatedProjects: { contains: project.id } },
      ...(postIDs.length ? [{ id: { in: postIDs } }] : []),
    ] },
  })
  return docs
}
