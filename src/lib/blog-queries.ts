import type { Payload, Where } from 'payload'
import type { Category, Tag } from '../payload-types'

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

export async function adjacentPosts(cms: Payload, id: number) {
  // A compact ordered index handles legacy null dates and equal publication timestamps consistently.
  const {docs} = await cms.find({collection:'posts', where:{_status:{equals:'published'}},
    draft:false, overrideAccess:false, pagination:false, depth:0, sort:['-publishedAt','-id'],
    select:{slug:true,title:true},
  })
  const i = docs.findIndex(post => post.id === id)
  return { older: i < 0 ? undefined : docs[i+1], newer: i < 1 ? undefined : docs[i-1] }
}
