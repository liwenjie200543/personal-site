import type { Payload, Where } from 'payload'
import type { Category, Post, Tag } from '../payload-types'

export type ArchiveFilter = { field: 'category'; term: Category } | { field: 'tags'; term: Tag }
export const postsPerPage = 12

export function archivePage(value?: string | string[]) {
  if (value === undefined) return 1
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null
  const page = Number(value)
  return Number.isSafeInteger(page) ? page : null
}

export async function readArchive(cms: Payload, page: number, filter?: ArchiveFilter) {
  const where: Where = { _status: { equals: 'published' } }
  if (filter) where[filter.field] = { equals: filter.term.id }
  return cms.find({
    collection: 'posts', where, draft: false, overrideAccess: false, depth: 1,
    limit: postsPerPage, page, sort: ['-publishedAt', '-id'],
    select: { title:true, slug:true, summary:true, cover:true, publishedAt:true, createdAt:true, category:true, tags:true, featured:true },
  })
}

export async function readPost(cms: Payload, slug: string) {
  const posts = await cms.find({ collection: 'posts', where: { slug: { equals: slug }, _status:{equals:'published'} },
    overrideAccess: false, draft:false, depth:2, limit:1 })
  return posts.docs[0] ?? null
}

export async function adjacentPosts(cms: Payload, post: Pick<Post, 'id' | 'publishedAt' | '_status'>) {
  if (post._status !== 'published') return { older: undefined, newer: undefined }
  const { id, publishedAt } = post
  // PostgreSQL puts NULL dates first in the archive's descending order. The ID
  // provides a stable cursor inside each equal-date group, including NULL.
  const noDate: Where = { publishedAt: { exists: false } }
  const sameDate: Where = publishedAt ? { publishedAt: { equals: publishedAt } } : noDate
  const olderThan: Where = { or: [
    { and: [sameDate, { id: { less_than: id } }] },
    { publishedAt: publishedAt ? { less_than: publishedAt } : { exists: true } },
  ] }
  const newerThan: Where = { or: [
    { and: [sameDate, { id: { greater_than: id } }] },
    ...(publishedAt ? [noDate, { publishedAt: { greater_than: publishedAt } }] : []),
  ] }

  async function nearest(where: Where, sort: string[]) {
    const { docs } = await cms.find({
      collection: 'posts', where: { and: [{ _status: { equals: 'published' } }, where] },
      draft: false, overrideAccess: false, pagination: false, limit: 1, depth: 0,
      sort, select: { slug: true, title: true },
    })
    return docs[0]
  }
  const [older, newer] = await Promise.all([
    nearest(olderThan, ['-publishedAt', '-id']),
    nearest(newerThan, ['publishedAt', 'id']),
  ])
  return { older, newer }
}
