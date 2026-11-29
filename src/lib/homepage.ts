import type { Payload } from 'payload'
import type { Post } from '../payload-types'

const projectFields = {
  title: true, slug: true, summary: true, cover: true, category: true, featured: true,
  stack: true, status: true, demoURL: true, githubURL: true,
} as const
const postFields = {
  title: true, slug: true, summary: true, cover: true, category: true, tags: true,
  publishedAt: true, createdAt: true, featured: true,
} as const
const cardReads = {
  overrideAccess: false, depth: 1, pagination: false,
  populate: {
    categories: { name: true },
    tags: { name: true, slug: true },
    media: { url: true, filename: true, alt: true, width: true, height: true },
  },
} as const

function ids(items: (number | { id: number })[] | null | undefined) {
  return (items ?? []).map(item => typeof item === 'number' ? item : item.id)
}

function inEditorOrder<T extends { id: number }>(documents: T[], orderedIDs: number[]) {
  const byID = new Map(documents.map(doc => [doc.id, doc]))
  return orderedIDs.flatMap(id => {
    const doc = byID.get(id)
    return doc ? [doc] : []
  })
}

async function projectCards(cms: Payload, pinned: number[]) {
  const query = { ...cardReads, collection: 'projects', select: projectFields } as const
  if (pinned.length) {
    const { docs } = await cms.find({ ...query, where: { id: { in: pinned } }, limit: pinned.length })
    const ordered = inEditorOrder(docs, pinned)
    if (ordered.length) return ordered
  }
  const { docs } = await cms.find({ ...query, where: { featured: { equals: true } }, limit: 3, sort: 'sortOrder' })
  return docs
}

async function postCards(cms: Payload, pinned: number[]) {
  const size = 4
  const query = { ...cardReads, collection: 'posts', draft: false, select: postFields } as const
  const uniqueIDs = [...new Set(pinned)]
  type Card = Pick<Post, 'id' | keyof typeof postFields>
  const ordered: Card[] = []
  // Check pins in editor order. A draft or a deleted pin leaves a slot open
  // for a later public pin, even if the editor selected more than four IDs.
  for (let index = 0; index < uniqueIDs.length && ordered.length < size;) {
    const batch = uniqueIDs.slice(index, index + size - ordered.length)
    index += batch.length
    const { docs } = await cms.find({ ...query, where: {
      _status: { equals: 'published' }, id: { in: batch },
    }, limit: batch.length })
    ordered.push(...inEditorOrder(docs, batch))
  }
  if (ordered.length === size) return ordered
  const latest = await cms.find({ ...query, sort: '-publishedAt', limit: size - ordered.length,
    where: {
      _status: { equals: 'published' },
      ...(ordered.length ? { id: { not_in: ordered.map(post => post.id) } } : {}),
    },
  })
  return [...ordered, ...latest.docs]
}

export async function readHomePage(cms: Payload) {
  const global = { slug: 'home-page', overrideAccess: false, depth: 0 } as const
  const settings = await cms.findGlobal({ ...global, select: { sections: true } })
  const sections = (settings.sections ?? []).filter(section => section.visible)
  const visible = new Set(sections.map(section => section.kind))
  const select = {
    ...(visible.has('projects') && { projects: true as const }),
    ...(visible.has('posts') && { posts: true as const }),
    ...(visible.has('contributions') && { contributions: true as const }),
    ...(visible.has('updates') && { updates: true as const }),
  }
  const home = Object.keys(select).length ? await cms.findGlobal({ ...global, select }) : undefined
  const [projects, posts] = await Promise.all([
    visible.has('projects') ? projectCards(cms, ids(home?.projects)) : [],
    visible.has('posts') ? postCards(cms, ids(home?.posts)) : [],
  ])
  return { sections, projects, posts, contributions: home?.contributions, updates: home?.updates }
}
