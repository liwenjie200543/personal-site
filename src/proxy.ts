import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'
import payloadConfig from '@payload-config'
import { archivePage, postsPerPage } from './lib/blog-queries'
import { readPreviewPost } from './lib/preview-post'
import { parseProjectQuery, projectsPerPage } from './lib/project-query'

export const config = { matcher: ['/blog/:path*', '/projects/:path*', '/preview/posts/:id'] }

function param(query: URLSearchParams, name: string) {
  const all = query.getAll(name)
  return all.length > 1 ? all : all[0]
}

// Next's dynamic notFound() response leaves its HTML shell empty until hydration.
// Check direct document requests before rendering so a 404 contains real links.
async function missingDocument(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  let parts: string[]
  try {
    parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  } catch (error) {
    if (error instanceof URIError) return true
    throw error
  }
  const [section, segment, slug] = parts
  if (section === 'preview') return !(await readPreviewPost(slug, request.headers))

  const project = section === 'projects'
  const cms = () => getPayload({ config: payloadConfig })
  if (parts.length === 2) {
    const { totalDocs } = await (await cms()).count({
      collection: project ? 'projects' : 'posts', where: { slug: { equals: segment } }, overrideAccess: false,
    })
    return totalDocs === 0
  }

  const taxonomy = !project && parts.length === 3 && (segment === 'category' || segment === 'tag')
  if (parts.length !== 1 && !taxonomy) return false // Already handled by the global 404.
  const value = param(searchParams, 'page')
  const parsed = project ? parseProjectQuery({ page: value, category: param(searchParams, 'category') }) : null
  const page = project ? parsed?.page : archivePage(value)
  if (!page) return true
  const term = taxonomy ? slug : parsed?.category
  let termID: number | undefined
  if (term) {
    const { docs } = await (await cms()).find({
      collection: segment === 'tag' ? 'tags' : 'categories', where: { slug: { equals: term } },
      limit: 1, depth: 0, select: {}, overrideAccess: false,
    })
    if (!docs[0]) return true
    termID = docs[0].id
  }
  if (page === 1) return false
  const { totalDocs } = await (await cms()).count({
    collection: project ? 'projects' : 'posts', overrideAccess: false,
    where: termID ? { [segment === 'tag' ? 'tags' : 'category']: { equals: termID } } : undefined,
  })
  return page > Math.ceil(totalDocs / (project ? projectsPerPage : postsPerPage))
}

export async function proxy(request: NextRequest) {
  if (!['GET', 'HEAD'].includes(request.method) || request.headers.has('rsc')) return
  if (await missingDocument(request)) {
    const destination = request.nextUrl.clone()
    destination.pathname = '/_not-found'
    destination.search = ''
    return NextResponse.rewrite(destination, { status: 404 })
  }
}
